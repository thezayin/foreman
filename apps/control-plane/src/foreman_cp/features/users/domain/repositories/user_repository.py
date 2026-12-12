from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.auth.principal import Role
from foreman_cp.core.result.result import Result
from foreman_cp.features.users.domain.entities.user_entities import TenantUserEntity


class UserRepository(ABC):
    @abstractmethod
    async def create_user(
        self,
        tenant_id: UUID,
        email: str,
        full_name: str,
        role: Role,
        external_auth_id: str | None,
    ) -> Result[TenantUserEntity]:
        raise NotImplementedError

    @abstractmethod
    async def list_users(self, tenant_id: UUID) -> Result[list[TenantUserEntity]]:
        raise NotImplementedError

    @abstractmethod
    async def update_user_role(
        self,
        tenant_id: UUID,
        user_id: UUID,
        role: Role,
    ) -> Result[TenantUserEntity]:
        raise NotImplementedError

    @abstractmethod
    async def delete_user(self, tenant_id: UUID, user_id: UUID) -> Result[bool]:
        raise NotImplementedError
