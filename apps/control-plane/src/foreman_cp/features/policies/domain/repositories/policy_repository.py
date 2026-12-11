from abc import ABC, abstractmethod
from typing import Any
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.policies.domain.entities.policy_entities import (
    PolicyEnforcementMode,
    PolicyEntity,
    PolicyVersionEntity,
)


class PolicyRepository(ABC):
    @abstractmethod
    async def create_policy_with_initial_version(
        self,
        tenant_id: UUID,
        name: str,
        description: str | None,
        enforcement_mode: PolicyEnforcementMode,
        english_prompt: str,
        compiled_rego: str,
        test_cases: list[dict[str, Any]],
    ) -> Result[PolicyEntity]:
        raise NotImplementedError

    @abstractmethod
    async def list_policies(self, tenant_id: UUID) -> Result[list[PolicyEntity]]:
        raise NotImplementedError

    @abstractmethod
    async def publish_version(
        self,
        tenant_id: UUID,
        policy_id: UUID,
        version_id: UUID,
    ) -> Result[PolicyEntity]:
        raise NotImplementedError

    @abstractmethod
    async def get_active_rego_bundles(
        self,
        tenant_id: UUID,
    ) -> Result[list[dict[str, Any]]]:
        raise NotImplementedError

    @abstractmethod
    async def get_version_by_id(
        self,
        tenant_id: UUID,
        version_id: UUID,
    ) -> Result[PolicyVersionEntity]:
        raise NotImplementedError
