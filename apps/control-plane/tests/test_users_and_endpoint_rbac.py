from datetime import UTC, datetime
from uuid import UUID, uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient

from foreman_cp.core.auth.jwt_verifier import JwtTokenVerifier, JwtVerifierConfig
from foreman_cp.core.auth.principal import Role
from foreman_cp.core.config.settings import Settings
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.core.security.password_hasher import hash_password
from foreman_cp.features.users.delivery.http.user_router import auth_router, users_router
from foreman_cp.features.users.domain.entities.user_entities import (
    TenantUserEntity,
    UserAuthRecord,
)
from foreman_cp.features.users.domain.errors.user_errors import UserNotFoundError
from foreman_cp.features.users.domain.repositories.user_repository import UserRepository
from foreman_cp.features.users.domain.usecases.impl.user_usecases_impl import (
    AuthenticateUserUseCaseImpl,
    CreateTenantUserUseCaseImpl,
    DeleteTenantUserUseCaseImpl,
    ListTenantUsersUseCaseImpl,
    UpdateTenantUserRoleUseCaseImpl,
)


class InMemoryUserRepository(UserRepository):
    def __init__(self) -> None:
        self.users: dict[UUID, TenantUserEntity] = {}
        self.passwords: dict[UUID, str | None] = {}

    async def create_user(
        self,
        tenant_id: UUID,
        email: str,
        full_name: str,
        role: Role,
        external_auth_id: str | None,
        password_hash: str | None = None,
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
        self.passwords[entity.id] = password_hash
        return Success(entity)

    async def find_user_for_login(
        self,
        email: str,
        tenant_id: UUID | None = None,
    ) -> Result[UserAuthRecord | None]:
        for user in self.users.values():
            if user.email == email and (tenant_id is None or user.tenant_id == tenant_id):
                return Success(
                    UserAuthRecord(
                        id=user.id,
                        tenant_id=user.tenant_id,
                        email=user.email,
                        full_name=user.full_name,
                        role=user.role,
                        password_hash=self.passwords.get(user.id),
                    )
                )
        return Success(None)

    async def ensure_bootstrap_admin(
        self,
        tenant_id: UUID,
        email: str,
        full_name: str,
        password_hash: str,
    ) -> None:
        await self.create_user(tenant_id, email, full_name, "admin", None, password_hash)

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
        self.passwords.pop(user_id, None)
        return Success(True)


def test_dev_token_mint_and_user_role_rbac_flow() -> None:
    secret = "unit_test_jwt_secret_key"
    repo = InMemoryUserRepository()

    app = FastAPI()
    app.state.jwt_verifier = JwtTokenVerifier(JwtVerifierConfig(hs256_secret=secret))
    app.state.jwt_hs256_secret = secret
    app.state.allow_dev_header_auth = True
    app.state.authenticate_user_use_case = AuthenticateUserUseCaseImpl(repo)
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
        json={
            "email": "new@acme.co.uk",
            "full_name": "New Member",
            "role": "approver",
            "password": "StrongPassword123!",
        },
    )
    assert created.status_code == 201
    user_id = created.json()["id"]

    bad_login = client.post(
        "/v1/auth/login",
        json={"email": "new@acme.co.uk", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    good_login = client.post(
        "/v1/auth/login",
        json={"email": "new@acme.co.uk", "password": "StrongPassword123!"},
    )
    assert good_login.status_code == 200
    assert good_login.json()["role"] == "approver"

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


def test_production_env_locks_down_dev_header_auth() -> None:
    prod_settings = Settings(app_env="production", allow_dev_header_auth=True)
    assert prod_settings.is_production is True
    assert prod_settings.effective_allow_dev_header_auth is False

    secret = "prod_test_jwt_secret"
    repo = InMemoryUserRepository()
    repo.users[uuid4()] = TenantUserEntity(
        id=uuid4(),
        tenant_id=UUID("00000000-0000-0000-0000-000000000001"),
        email="admin@acme.co.uk",
        full_name="Prod Admin",
        role="admin",
        external_auth_id=None,
        created_at=datetime.now(UTC),
    )
    only_id = next(iter(repo.users))
    repo.passwords[only_id] = hash_password("ProdPass123!")

    app = FastAPI()
    app.state.app_env = "production"
    app.state.jwt_verifier = JwtTokenVerifier(JwtVerifierConfig(hs256_secret=secret))
    app.state.jwt_hs256_secret = secret
    app.state.allow_dev_header_auth = prod_settings.effective_allow_dev_header_auth
    app.state.authenticate_user_use_case = AuthenticateUserUseCaseImpl(repo)
    app.include_router(auth_router)

    client = TestClient(app)
    spoofed = client.get(
        "/v1/auth/me",
        headers={
            "X-Tenant-ID": "00000000-0000-0000-0000-000000000001",
            "X-User-Role": "admin",
        },
    )
    assert spoofed.status_code == 401

    dev_mint = client.post("/v1/auth/dev-token", json={})
    assert dev_mint.status_code == 403
