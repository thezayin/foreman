import base64
import os
from uuid import UUID

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from foreman_cp.core.security.envelope_cipher import EncryptedEnvelope, EnvelopeCipher


class AesGcmEnvelopeCipher(EnvelopeCipher):
    def __init__(self, master_key_b64: str, key_version: int = 1) -> None:
        raw_key = base64.b64decode(master_key_b64)
        if len(raw_key) != 32:
            raise ValueError("Master key must decode to exactly 32 bytes for AES-256-GCM")
        self._master_aes = AESGCM(raw_key)
        self._key_version = key_version

    def encrypt(self, tenant_id: UUID, plaintext_secret: str) -> EncryptedEnvelope:
        aad = str(tenant_id).encode("utf-8")
        dek = os.urandom(32)
        secret_iv = os.urandom(12)
        dek_iv = os.urandom(12)

        dek_aes = AESGCM(dek)
        encrypted_secret = dek_aes.encrypt(secret_iv, plaintext_secret.encode("utf-8"), aad)
        wrapped_dek_body = self._master_aes.encrypt(dek_iv, dek, aad)
        wrapped_dek = dek_iv + wrapped_dek_body

        return EncryptedEnvelope(
            encrypted_secret=encrypted_secret,
            wrapped_dek=wrapped_dek,
            iv=secret_iv,
            key_version=self._key_version,
        )
