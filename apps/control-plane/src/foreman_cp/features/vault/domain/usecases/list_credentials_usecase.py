from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.vault.domain.entities.credential_entity import CredentialEntity


class ListCredentialsUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID) -> Result[list[CredentialEntity]]:
        raise NotImplementedError
