import os
from uuid import UUID

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from foreman_cp.core.security.envelope_cipher import EncryptedEnvelope, EnvelopeCipher
from foreman_cp.core.security.key_wrapping_provider import (
    KeyWrappingProvider,
    LocalMasterKeyProvider,
)


class AesGcmEnvelopeCipher(EnvelopeCipher):
    def __init__(self, master_key_b64: str, key_version: int = 1) -> None:
        self._local_provider = LocalMasterKeyProvider(master_key_b64)
        self._key_version = key_version

    def encrypt(self, tenant_id: UUID, plaintext_secret: str) -> EncryptedEnvelope:
        aad = str(tenant_id).encode("utf-8")
        dek = os.urandom(32)
        secret_iv = os.urandom(12)

        dek_aes = AESGCM(dek)
        encrypted_secret = dek_aes.encrypt(secret_iv, plaintext_secret.encode("utf-8"), aad)
        wrapped_dek = self._local_provider.wrap_dek_sync(tenant_id, dek)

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
        aad = str(tenant_id).encode("utf-8")
        dek = self._local_provider.unwrap_dek_sync(tenant_id, wrapped_dek)
        dek_aes = AESGCM(dek)
        plaintext_bytes = dek_aes.decrypt(iv, encrypted_secret, aad)
        return plaintext_bytes.decode("utf-8")

    def decrypt_packed_blob(self, tenant_id: UUID, packed_blob: bytes) -> str:
        if len(packed_blob) < 73:
            raise ValueError("Packed envelope blob is too short")
        secret_iv = packed_blob[:12]
        wrapped_dek = packed_blob[12:72]
        encrypted_secret = packed_blob[72:]
        return self.decrypt(tenant_id, encrypted_secret, wrapped_dek, secret_iv)


class ProviderEnvelopeCipher:
    def __init__(self, provider: KeyWrappingProvider, key_version: int = 1) -> None:
        self._provider = provider
        self._key_version = key_version

    @property
    def provider_name(self) -> str:
        return self._provider.provider_name

    async def encrypt(self, tenant_id: UUID, plaintext_secret: str) -> EncryptedEnvelope:
        aad = str(tenant_id).encode("utf-8")
        dek = os.urandom(32)
        secret_iv = os.urandom(12)

        dek_aes = AESGCM(dek)
        encrypted_secret = dek_aes.encrypt(secret_iv, plaintext_secret.encode("utf-8"), aad)
        wrapped_dek = await self._provider.wrap_dek(tenant_id, dek)

        return EncryptedEnvelope(
            encrypted_secret=encrypted_secret,
            wrapped_dek=wrapped_dek,
            iv=secret_iv,
            key_version=self._key_version,
        )

    async def decrypt(
        self,
        tenant_id: UUID,
        encrypted_secret: bytes,
        wrapped_dek: bytes,
        iv: bytes,
    ) -> str:
        aad = str(tenant_id).encode("utf-8")
        dek = await self._provider.unwrap_dek(tenant_id, wrapped_dek)
        dek_aes = AESGCM(dek)
        plaintext_bytes = dek_aes.decrypt(iv, encrypted_secret, aad)
        return plaintext_bytes.decode("utf-8")
