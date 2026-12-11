import string

from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditChainVerificationEntity,
    AuditEventEntity,
)
from foreman_cp.features.audit.domain.services.audit_chain_verifier import AuditChainVerifier

HEX_CHARS = frozenset(string.hexdigits.lower())


class Sha256AuditChainVerifierImpl(AuditChainVerifier):
    def verify_chain(self, ordered_events: list[AuditEventEntity]) -> AuditChainVerificationEntity:
        if not ordered_events:
            return AuditChainVerificationEntity(
                valid=True,
                total_events=0,
                genesis_prev_hash="GENESIS",
                latest_event_hash=None,
                broken_at_sequence=None,
                failure_reason=None,
            )

        expected_prev_hash = "GENESIS"
        for idx, event in enumerate(ordered_events):
            expected_seq = idx + 1
            if event.sequence_num != expected_seq:
                return AuditChainVerificationEntity(
                    valid=False,
                    total_events=len(ordered_events),
                    genesis_prev_hash=ordered_events[0].prev_hash,
                    latest_event_hash=ordered_events[-1].event_hash,
                    broken_at_sequence=event.sequence_num,
                    failure_reason=(
                        f"Sequence discontinuity at index {idx}: "
                        f"expected sequence_num {expected_seq}, got {event.sequence_num}"
                    ),
                )

            if event.prev_hash != expected_prev_hash:
                return AuditChainVerificationEntity(
                    valid=False,
                    total_events=len(ordered_events),
                    genesis_prev_hash=ordered_events[0].prev_hash,
                    latest_event_hash=ordered_events[-1].event_hash,
                    broken_at_sequence=event.sequence_num,
                    failure_reason=(
                        f"Hash chain link broken at sequence {event.sequence_num}: "
                        f"expected prev_hash '{expected_prev_hash[:12]}...', "
                        f"got '{event.prev_hash[:12]}...'"
                    ),
                )

            if not self._is_valid_sha256_hex(event.event_hash):
                return AuditChainVerificationEntity(
                    valid=False,
                    total_events=len(ordered_events),
                    genesis_prev_hash=ordered_events[0].prev_hash,
                    latest_event_hash=ordered_events[-1].event_hash,
                    broken_at_sequence=event.sequence_num,
                    failure_reason=(
                        f"Malformed SHA-256 event_hash at sequence {event.sequence_num}"
                    ),
                )

            expected_prev_hash = event.event_hash

        return AuditChainVerificationEntity(
            valid=True,
            total_events=len(ordered_events),
            genesis_prev_hash=ordered_events[0].prev_hash,
            latest_event_hash=ordered_events[-1].event_hash,
            broken_at_sequence=None,
            failure_reason=None,
        )

    @staticmethod
    def _is_valid_sha256_hex(value: str) -> bool:
        return len(value) == 64 and all(ch in HEX_CHARS for ch in value)
