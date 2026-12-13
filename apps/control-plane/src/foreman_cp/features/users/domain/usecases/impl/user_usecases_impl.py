from uuid import UUID

from foreman_cp.core.auth.principal import Role
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.core.security.password_hasher import hash_password, verify_password
from foreman_cp.features.users.domain.entities.user_entities import (
    TenantUserEntity,
    UserAuthRecord,
)
from foreman_cp.features.users.domain.errors.user_errors import UserValidationError
from foreman_cp.features.users.domain.repositories.user_repository import UserRepository
from foreman_cp.features.users.domain.usecases.user_usecases import (
    AuthenticateUserInput,
    AuthenticateUserUseCase,
    CreateTenantUserInput,
    CreateTenantUserUseCase,
    DeleteTenantUserUseCase,
    ListTenantUsersUseCase,
    UpdateTenantUserRoleUseCase,
)


class CreateTenantUserUseCaseImpl(CreateTenantUserUseCase):
    def __init__(self, repository: UserRepository) -> None:
        self._repository = repository

    async def execute(self, command: CreateTenantUserInput) -> Result[TenantUserEntity]:
        clean_email = command.email.strip().lower()
        if "@" not in clean_email or len(clean_email) < 5:
            return Failure(UserValidationError("A valid email address is required"))
        clean_name = command.full_name.strip()
        if not clean_name:
            return Failure(UserValidationError("full_name must not be empty"))
        clean_ext = command.external_auth_id.strip() if command.external_auth_id else None
        pwd_hash = hash_password(command.password) if command.password else None
        return await self._repository.create_user(
            tenant_id=command.tenant_id,
            email=clean_email,
            full_name=clean_name,
            role=command.role,
            external_auth_id=clean_ext or None,
            password_hash=pwd_hash,
        )


class AuthenticateUserUseCaseImpl(AuthenticateUserUseCase):
    def __init__(self, repository: UserRepository) -> None:
        self._repository = repository

    async def execute(self, command: AuthenticateUserInput) -> Result[UserAuthRecord]:
        clean_email = command.email.strip().lower()
        if "@" not in clean_email or not command.password:
            return Failure(UserValidationError("Invalid email or password"))
        lookup = await self._repository.find_user_for_login(
            email=clean_email,
            tenant_id=command.tenant_id,
        )
        if isinstance(lookup, Failure):
            return lookup
        record = lookup.value
        if record is None or not verify_password(command.password, record.password_hash):
            return Failure(UserValidationError("Invalid email or password"))
        return Success(record)


class ListTenantUsersUseCaseImpl(ListTenantUsersUseCase):
    def __init__(self, repository: UserRepository) -> None:
        self._repository = repository

    async def execute(self, tenant_id: UUID) -> Result[list[TenantUserEntity]]:
        return await self._repository.list_users(tenant_id)


class UpdateTenantUserRoleUseCaseImpl(UpdateTenantUserRoleUseCase):
    def __init__(self, repository: UserRepository) -> None:
        self._repository = repository

    async def execute(
        self,
        tenant_id: UUID,
        user_id: UUID,
        role: Role,
    ) -> Result[TenantUserEntity]:
        return await self._repository.update_user_role(tenant_id, user_id, role)


class DeleteTenantUserUseCaseImpl(DeleteTenantUserUseCase):
    def __init__(self, repository: UserRepository) -> None:
        self._repository = repository

    async def execute(self, tenant_id: UUID, user_id: UUID) -> Result[bool]:
        return await self._repository.delete_user(tenant_id, user_id)
