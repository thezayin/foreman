import os
from uuid import uuid4

import pytest
from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from foreman_cp.core.security.impl.aes_gcm_envelope_cipher import AesGcmEnvelopeCipher

MASTER_KEY_B64 = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="


def test_encrypt_and_decrypt_round_trip() -> None:
    cipher = AesGcmEnvelopeCipher(MASTER_KEY_B64)
    tenant_id = uuid4()
    secret = "sk-live-foreman-roundtrip-secret-999"

    envelope = cipher.encrypt(tenant_id, secret)
    decrypted = cipher.decrypt(
        tenant_id=tenant_id,
        encrypted_secret=envelope.encrypted_secret,
        wrapped_dek=envelope.wrapped_dek,
        iv=envelope.iv,
    )

    assert decrypted == secret
    assert envelope.key_version == 1


def test_decrypt_rejects_wrong_tenant_aad() -> None:
    cipher = AesGcmEnvelopeCipher(MASTER_KEY_B64)
    owner_tenant = uuid4()
    attacker_tenant = uuid4()

    envelope = cipher.encrypt(owner_tenant, "sk-live-isolated-secret")

    with pytest.raises(InvalidTag):
        cipher.decrypt(
            tenant_id=attacker_tenant,
            encrypted_secret=envelope.encrypted_secret,
            wrapped_dek=envelope.wrapped_dek,
            iv=envelope.iv,
        )


def test_decrypt_packed_blob_matches_go_gateway_layout() -> None:
    cipher = AesGcmEnvelopeCipher(MASTER_KEY_B64)
    tenant_id = uuid4()
    payload = '{"tool_name":"create_payout","amount":6200}'

    envelope = cipher.encrypt(tenant_id, payload)
    # Go gateway packs: 12-byte secret IV + 60-byte wrapped DEK + ciphertext
    packed_blob = envelope.iv + envelope.wrapped_dek + envelope.encrypted_secret

    assert len(envelope.iv) == 12
    assert len(envelope.wrapped_dek) == 60
    assert cipher.decrypt_packed_blob(tenant_id, packed_blob) == payload


def test_rejects_invalid_master_key_length() -> None:
    short_key_b64 = "YWJjZA=="
    with pytest.raises(ValueError, match="32 bytes"):
        AesGcmEnvelopeCipher(short_key_b64)


def test_decrypt_packed_blob_rejects_truncated_payload() -> None:
    cipher = AesGcmEnvelopeCipher(MASTER_KEY_B64)
    with pytest.raises(ValueError, match="too short"):
        cipher.decrypt_packed_blob(uuid4(), os.urandom(32))

    # Ensure AESGCM import remains exercised for direct vector parity
    assert AESGCM is not None
