from abc import ABC, abstractmethod
from dataclasses import dataclass
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.vault.domain.entities.credential_entity import CredentialEntity


@dataclass(frozen=True)
class StoreCredentialInput:
    tenant_id: UUID
    name: str
    provider: str
    plaintext_secret: str
    upstream_base_url: str
    auth_header_name: str
    auth_scheme: str


class StoreCredentialUseCase(ABC):
    @abstractmethod
    async def execute(self, command: StoreCredentialInput) -> Result[CredentialEntity]:
        raise NotImplementedError
