from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.policies.domain.entities.policy_entities import PolicyEntity
from foreman_cp.features.policies.domain.repositories.policy_repository import PolicyRepository
from foreman_cp.features.policies.domain.usecases.list_policies_usecase import ListPoliciesUseCase


class ListPoliciesUseCaseImpl(ListPoliciesUseCase):
    def __init__(self, repository: PolicyRepository) -> None:
        self._repository = repository

    async def execute(self, tenant_id: UUID) -> Result[list[PolicyEntity]]:
        return await self._repository.list_policies(tenant_id)
