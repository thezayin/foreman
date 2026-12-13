from abc import ABC, abstractmethod
from dataclasses import dataclass
from uuid import UUID

from foreman_cp.core.auth.principal import Role
from foreman_cp.core.result.result import Result
from foreman_cp.features.users.domain.entities.user_entities import (
    TenantUserEntity,
    UserAuthRecord,
)


@dataclass(frozen=True)
class CreateTenantUserInput:
    tenant_id: UUID
    email: str
    full_name: str
    role: Role
    external_auth_id: str | None = None
    password: str | None = None


@dataclass(frozen=True)
class AuthenticateUserInput:
    email: str
    password: str
    tenant_id: UUID | None = None


class CreateTenantUserUseCase(ABC):
    @abstractmethod
    async def execute(self, command: CreateTenantUserInput) -> Result[TenantUserEntity]:
        raise NotImplementedError


class AuthenticateUserUseCase(ABC):
    @abstractmethod
    async def execute(self, command: AuthenticateUserInput) -> Result[UserAuthRecord]:
        raise NotImplementedError


class ListTenantUsersUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID) -> Result[list[TenantUserEntity]]:
        raise NotImplementedError


class UpdateTenantUserRoleUseCase(ABC):
    @abstractmethod
    async def execute(
        self,
        tenant_id: UUID,
        user_id: UUID,
        role: Role,
    ) -> Result[TenantUserEntity]:
        raise NotImplementedError


class DeleteTenantUserUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID, user_id: UUID) -> Result[bool]:
        raise NotImplementedError
