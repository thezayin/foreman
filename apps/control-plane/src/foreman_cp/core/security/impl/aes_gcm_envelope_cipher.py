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

    def decrypt(
        self,
        tenant_id: UUID,
        encrypted_secret: bytes,
        wrapped_dek: bytes,
        iv: bytes,
    ) -> str:
        if len(wrapped_dek) < 28:
            raise ValueError("Wrapped DEK payload is too short")

        aad = str(tenant_id).encode("utf-8")
        dek_nonce = wrapped_dek[:12]
        dek_ciphertext = wrapped_dek[12:]

        dek = self._master_aes.decrypt(dek_nonce, dek_ciphertext, aad)
        dek_aes = AESGCM(dek)
        plaintext_bytes = dek_aes.decrypt(iv, encrypted_secret, aad)
        return plaintext_bytes.decode("utf-8")

    def decrypt_packed_blob(self, tenant_id: UUID, packed_blob: bytes) -> str:
        # Layout produced by Go gateway: 12-byte secret IV + 60-byte wrapped DEK + ciphertext
        if len(packed_blob) < 73:
            raise ValueError("Packed envelope blob is too short")
        secret_iv = packed_blob[:12]
        wrapped_dek = packed_blob[12:72]
        encrypted_secret = packed_blob[72:]
        return self.decrypt(tenant_id, encrypted_secret, wrapped_dek, secret_iv)
