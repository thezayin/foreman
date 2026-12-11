from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.vault.domain.entities.credential_entity import CredentialEntity
from foreman_cp.features.vault.domain.repositories.vault_repository import VaultRepository
from foreman_cp.features.vault.domain.usecases.list_credentials_usecase import (
    ListCredentialsUseCase,
)


class ListCredentialsUseCaseImpl(ListCredentialsUseCase):
    def __init__(self, repository: VaultRepository) -> None:
        self._repository = repository

    async def execute(self, tenant_id: UUID) -> Result[list[CredentialEntity]]:
        return await self._repository.list_credentials(tenant_id)
