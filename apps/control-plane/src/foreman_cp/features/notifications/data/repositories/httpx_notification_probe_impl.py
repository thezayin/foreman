import hashlib
import hmac
import json
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import httpx

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
    NotificationTestResultEntity,
)
from foreman_cp.features.notifications.domain.errors.notification_errors import (
    NotificationDeliveryError,
)
from foreman_cp.features.notifications.domain.repositories.notification_probe_repository import (
    NotificationProbeRepository,
)


def compute_hmac_signature(secret: str, timestamp_unix: int, raw_body: bytes) -> str:
    signed_payload = f"{timestamp_unix}.".encode() + raw_body
    digest = hmac.new(secret.encode("utf-8"), signed_payload, hashlib.sha256).hexdigest()
    return f"t={timestamp_unix},v1={digest}"


class HttpxNotificationProbeRepositoryImpl(NotificationProbeRepository):
    def __init__(self, http_client: httpx.AsyncClient | None = None) -> None:
        self._client = http_client

    async def send_test_hold_alert(
        self,
        channel: NotificationChannelEntity,
        dashboard_url: str,
    ) -> Result[NotificationTestResultEntity]:
        now = datetime.now(UTC)
        ts_unix = int(now.timestamp())
        sample_ticket_id = str(uuid4())
        approvals_url = f"{dashboard_url.rstrip('/')}/approvals"

        payload: dict[str, Any]
        if channel.channel_type == "slack_webhook":
            payload = {
                "text": "Foreman Test Alert: treasury-bot requested create_payout ($6,200)",
                "blocks": [
                    {
                        "type": "header",
                        "text": {
                            "type": "plain_text",
                            "text": "Test Alert: Agent Action Held",
                            "emoji": True,
                        },
                    },
                    {
                        "type": "section",
                        "fields": [
                            {"type": "mrkdwn", "text": "*Agent:*\ntreasury-bot"},
                            {"type": "mrkdwn", "text": "*Target System:*\nstripe"},
                            {
                                "type": "mrkdwn",
                                "text": "*Action:*\n`create_payout` (`POST /v1/payouts`)",
                            },
                            {"type": "mrkdwn", "text": f"*Ticket ID:*\n`{sample_ticket_id}`"},
                        ],
                    },
                    {
                        "type": "section",
                        "text": {
                            "type": "mrkdwn",
                            "text": "*Policy Trigger:*\nHOLD rule triggered: amount exceeds 5000",
                        },
                    },
                    {
                        "type": "actions",
                        "elements": [
                            {
                                "type": "button",
                                "text": {
                                    "type": "plain_text",
                                    "text": "Review in Foreman",
                                    "emoji": True,
                                },
                                "url": approvals_url,
                                "style": "primary",
                            }
                        ],
                    },
                ],
            }
        else:
            payload = {
                "event_type": "approval.hold.created",
                "is_test": True,
                "ticket_id": sample_ticket_id,
                "tenant_id": str(channel.tenant_id),
                "agent_id": "00000000-0000-0000-0000-000000000000",
                "agent_name": "treasury-bot",
                "target_system": "stripe",
                "tool_name": "create_payout",
                "http_method": "POST",
                "request_path": "/v1/payouts",
                "reasons": ["HOLD rule triggered: amount exceeds 5000"],
                "summary": {"amount": 6200, "currency": "USD"},
                "approvals_url": approvals_url,
                "occurred_at": now.isoformat().replace("+00:00", "Z"),
            }

        raw_body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        headers: dict[str, str] = {
            "Content-Type": "application/json",
            "User-Agent": "Foreman-ControlPlane-Notifier/1.0",
            "X-Foreman-Event": "approval.hold.created",
            "X-Foreman-Delivery": sample_ticket_id,
            "X-Foreman-Timestamp": str(ts_unix),
        }
        if channel.signing_secret:
            headers["X-Foreman-Signature"] = compute_hmac_signature(
                channel.signing_secret,
                ts_unix,
                raw_body,
            )

        try:
            if self._client is not None:
                resp = await self._client.post(
                    channel.webhook_url,
                    content=raw_body,
                    headers=headers,
                )
            else:
                async with httpx.AsyncClient(timeout=8.0) as client:
                    resp = await client.post(
                        channel.webhook_url,
                        content=raw_body,
                        headers=headers,
                    )
        except httpx.HTTPError as exc:
            return Failure(
                NotificationDeliveryError(
                    f"Failed to connect to webhook endpoint: {exc}",
                    str(exc),
                )
            )

        delivered = 200 <= resp.status_code < 300
        detail = (
            f"Test HOLD alert delivered (HTTP {resp.status_code})"
            if delivered
            else f"Webhook endpoint returned HTTP {resp.status_code}"
        )
        return Success(
            NotificationTestResultEntity(
                channel_id=channel.id,
                channel_name=channel.name,
                channel_type=channel.channel_type,
                delivered=delivered,
                upstream_status_code=resp.status_code,
                detail=detail,
            )
        )
