from abc import ABC, abstractmethod
from dataclasses import dataclass
from uuid import UUID


@dataclass(frozen=True)
class EncryptedEnvelope:
    encrypted_secret: bytes
    wrapped_dek: bytes
    iv: bytes
    key_version: int


class EnvelopeCipher(ABC):
    @abstractmethod
    def encrypt(self, tenant_id: UUID, plaintext_secret: str) -> EncryptedEnvelope:
        raise NotImplementedError

    @abstractmethod
    def decrypt(
        self,
        tenant_id: UUID,
        encrypted_secret: bytes,
        wrapped_dek: bytes,
        iv: bytes,
    ) -> str:
        raise NotImplementedError

    @abstractmethod
    def decrypt_packed_blob(self, tenant_id: UUID, packed_blob: bytes) -> str:
        raise NotImplementedError
