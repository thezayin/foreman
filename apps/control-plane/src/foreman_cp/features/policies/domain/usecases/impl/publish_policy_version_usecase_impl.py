from foreman_cp.core.result.result import Failure, Result
from foreman_cp.features.policies.domain.entities.policy_entities import PolicyEntity
from foreman_cp.features.policies.domain.repositories.policy_cache_repository import (
    PolicyCacheRepository,
)
from foreman_cp.features.policies.domain.repositories.policy_repository import PolicyRepository
from foreman_cp.features.policies.domain.usecases.publish_policy_version_usecase import (
    PublishPolicyVersionInput,
    PublishPolicyVersionUseCase,
)


class PublishPolicyVersionUseCaseImpl(PublishPolicyVersionUseCase):
    def __init__(
        self,
        repository: PolicyRepository,
        cache_repository: PolicyCacheRepository,
    ) -> None:
        self._repository = repository
        self._cache_repository = cache_repository

    async def execute(self, command: PublishPolicyVersionInput) -> Result[PolicyEntity]:
        pub_res = await self._repository.publish_version(
            tenant_id=command.tenant_id,
            policy_id=command.policy_id,
            version_id=command.version_id,
        )
        if isinstance(pub_res, Failure):
            return pub_res

        bundles_res = await self._repository.get_active_rego_bundles(command.tenant_id)
        if not isinstance(bundles_res, Failure):
            await self._cache_repository.publish_active_bundle(
                tenant_id=command.tenant_id,
                active_policies=bundles_res.value,
            )

        return pub_res
