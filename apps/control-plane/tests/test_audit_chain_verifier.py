from datetime import UTC, datetime
from decimal import Decimal
from uuid import uuid4

from foreman_cp.features.audit.domain.entities.audit_entities import AuditEventEntity
from foreman_cp.features.audit.domain.services.impl.sha256_audit_chain_verifier_impl import (
    Sha256AuditChainVerifierImpl,
)

HASH_1 = "a" * 64
HASH_2 = "b" * 64


def _make_event(seq: int, prev_hash: str, event_hash: str) -> AuditEventEntity:
    return AuditEventEntity(
        id=uuid4(),
        tenant_id=uuid4(),
        sequence_num=seq,
        agent_id=uuid4(),
        agent_name="test-agent",
        policy_id=None,
        target_system="openai",
        tool_name="/v1/chat/completions",
        decision="ALLOW",
        reason="Passed",
        estimated_cost_usd=Decimal("0.01"),
        payload={},
        prev_hash=prev_hash,
        event_hash=event_hash,
        created_at=datetime.now(UTC),
    )


def test_verifies_valid_chain_from_genesis() -> None:
    verifier = Sha256AuditChainVerifierImpl()
    events = [
        _make_event(1, "GENESIS", HASH_1),
        _make_event(2, HASH_1, HASH_2),
    ]

    res = verifier.verify_chain(events)
    assert res.valid is True
    assert res.total_events == 2
    assert res.latest_event_hash == HASH_2
    assert res.broken_at_sequence is None


def test_detects_tampered_prev_hash_link() -> None:
    verifier = Sha256AuditChainVerifierImpl()
    events = [
        _make_event(1, "GENESIS", HASH_1),
        _make_event(2, "f" * 64, HASH_2),
    ]

    res = verifier.verify_chain(events)
    assert res.valid is False
    assert res.broken_at_sequence == 2
    assert res.failure_reason is not None
    assert "Hash chain link broken" in res.failure_reason


def test_detects_sequence_gap_from_deleted_row() -> None:
    verifier = Sha256AuditChainVerifierImpl()
    events = [
        _make_event(1, "GENESIS", HASH_1),
        _make_event(3, HASH_1, HASH_2),
    ]

    res = verifier.verify_chain(events)
    assert res.valid is False
    assert res.broken_at_sequence == 3
    assert res.failure_reason is not None
    assert "Sequence discontinuity" in res.failure_reason
