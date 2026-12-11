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
