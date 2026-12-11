import httpx

from foreman_cp.features.approvals.domain.repositories.replay_forwarder_repository import (
    ReplayForwarderRepository,
    ReplayHttpResponse,
)


class HttpxReplayForwarderRepositoryImpl(ReplayForwarderRepository):
    async def replay_request(
        self,
        method: str,
        upstream_base_url: str,
        request_path: str,
        raw_query: str,
        auth_header_name: str,
        auth_scheme: str,
        plaintext_secret: str,
        raw_body: str,
    ) -> ReplayHttpResponse:
        clean_base = upstream_base_url.rstrip("/")
        clean_path = request_path if request_path.startswith("/") else f"/{request_path}"
        target_url = f"{clean_base}{clean_path}"
        if raw_query:
            target_url = f"{target_url}?{raw_query}"

        scheme = auth_scheme.strip()
        auth_val = f"{scheme} {plaintext_secret}" if scheme else plaintext_secret
        headers = {
            "Content-Type": "application/json",
            auth_header_name: auth_val,
            "X-Foreman-Replayed": "true",
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.request(
                method=method.upper(),
                url=target_url,
                headers=headers,
                content=raw_body.encode("utf-8"),
            )
            return ReplayHttpResponse(
                status_code=resp.status_code,
                body_text=resp.text[:4096],
            )
