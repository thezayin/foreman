from datetime import UTC, datetime
from uuid import UUID, uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient

from foreman_cp.core.auth.jwt_verifier import JwtTokenVerifier, JwtVerifierConfig
from foreman_cp.core.auth.principal import Role
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.users.delivery.http.user_router import auth_router, users_router
from foreman_cp.features.users.domain.entities.user_entities import TenantUserEntity
from foreman_cp.features.users.domain.errors.user_errors import UserNotFoundError
from foreman_cp.features.users.domain.repositories.user_repository import UserRepository
from foreman_cp.features.users.domain.usecases.impl.user_usecases_impl import (
    CreateTenantUserUseCaseImpl,
    DeleteTenantUserUseCaseImpl,
    ListTenantUsersUseCaseImpl,
    UpdateTenantUserRoleUseCaseImpl,
)


class InMemoryUserRepository(UserRepository):
    def __init__(self) -> None:
        self.users: dict[UUID, TenantUserEntity] = {}

    async def create_user(
        self,
        tenant_id: UUID,
        email: str,
        full_name: str,
        role: Role,
        external_auth_id: str | None,
    ) -> Result[TenantUserEntity]:
        entity = TenantUserEntity(
            id=uuid4(),
            tenant_id=tenant_id,
            email=email,
            full_name=full_name,
            role=role,
            external_auth_id=external_auth_id,
            created_at=datetime.now(UTC),
        )
        self.users[entity.id] = entity
        return Success(entity)

    async def list_users(self, tenant_id: UUID) -> Result[list[TenantUserEntity]]:
        return Success([u for u in self.users.values() if u.tenant_id == tenant_id])

    async def update_user_role(
        self,
        tenant_id: UUID,
        user_id: UUID,
        role: Role,
    ) -> Result[TenantUserEntity]:
        found = self.users.get(user_id)
        if found is None or found.tenant_id != tenant_id:
            return Failure(UserNotFoundError(str(user_id)))
        updated = TenantUserEntity(
            id=found.id,
            tenant_id=found.tenant_id,
            email=found.email,
            full_name=found.full_name,
            role=role,
            external_auth_id=found.external_auth_id,
            created_at=found.created_at,
        )
        self.users[user_id] = updated
        return Success(updated)

    async def delete_user(self, tenant_id: UUID, user_id: UUID) -> Result[bool]:
        found = self.users.get(user_id)
        if found is None or found.tenant_id != tenant_id:
            return Failure(UserNotFoundError(str(user_id)))
        del self.users[user_id]
        return Success(True)


def test_dev_token_mint_and_user_role_rbac_flow() -> None:
    secret = "unit_test_jwt_secret_key"
    repo = InMemoryUserRepository()

    app = FastAPI()
    app.state.jwt_verifier = JwtTokenVerifier(JwtVerifierConfig(hs256_secret=secret))
    app.state.jwt_hs256_secret = secret
    app.state.allow_dev_header_auth = True
    app.state.create_user_use_case = CreateTenantUserUseCaseImpl(repo)
    app.state.list_users_use_case = ListTenantUsersUseCaseImpl(repo)
    app.state.update_user_role_use_case = UpdateTenantUserRoleUseCaseImpl(repo)
    app.state.delete_user_use_case = DeleteTenantUserUseCaseImpl(repo)
    app.include_router(auth_router)
    app.include_router(users_router)

    client = TestClient(app)
    tenant_id = "00000000-0000-0000-0000-000000000001"

    admin_tok = client.post(
        "/v1/auth/dev-token",
        json={"tenant_id": tenant_id, "email": "admin@acme.co.uk", "role": "admin"},
    ).json()["access_token"]

    viewer_tok = client.post(
        "/v1/auth/dev-token",
        json={"tenant_id": tenant_id, "email": "viewer@acme.co.uk", "role": "viewer"},
    ).json()["access_token"]

    denied = client.post(
        "/v1/users",
        headers={"Authorization": f"Bearer {viewer_tok}"},
        json={"email": "new@acme.co.uk", "full_name": "New Member", "role": "approver"},
    )
    assert denied.status_code == 403

    created = client.post(
        "/v1/users",
        headers={"Authorization": f"Bearer {admin_tok}"},
        json={"email": "new@acme.co.uk", "full_name": "New Member", "role": "approver"},
    )
    assert created.status_code == 201
    user_id = created.json()["id"]

    listed = client.get("/v1/users", headers={"Authorization": f"Bearer {viewer_tok}"})
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    promoted = client.patch(
        f"/v1/users/{user_id}/role",
        headers={"Authorization": f"Bearer {admin_tok}"},
        json={"role": "auditor"},
    )
    assert promoted.status_code == 200
    assert promoted.json()["role"] == "auditor"
