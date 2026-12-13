import time
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status

from foreman_cp.core.auth.jwt_verifier import mint_hs256_jwt
from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles
from foreman_cp.core.result.result import Failure
from foreman_cp.features.users.data.dtos.user_dtos import (
    AuthModeResponseDto,
    CreateTenantUserRequestDto,
    LoginRequestDto,
    LoginResponseDto,
    MintDevTokenRequestDto,
    MintDevTokenResponseDto,
    PrincipalResponseDto,
    TenantUserResponseDto,
    UpdateTenantUserRoleRequestDto,
)
from foreman_cp.features.users.data.mappers.user_mapper import UserMapper
from foreman_cp.features.users.domain.usecases.user_usecases import (
    AuthenticateUserInput,
    AuthenticateUserUseCase,
    CreateTenantUserInput,
    CreateTenantUserUseCase,
    DeleteTenantUserUseCase,
    ListTenantUsersUseCase,
    UpdateTenantUserRoleUseCase,
)

auth_router = APIRouter(prefix="/v1/auth", tags=["auth"])
users_router = APIRouter(prefix="/v1/users", tags=["users"])

SESSION_TTL_SECONDS = 28_800


def get_authenticate_user_uc(request: Request) -> AuthenticateUserUseCase:
    uc: AuthenticateUserUseCase = request.app.state.authenticate_user_use_case
    return uc


def get_create_user_uc(request: Request) -> CreateTenantUserUseCase:
    uc: CreateTenantUserUseCase = request.app.state.create_user_use_case
    return uc


def get_list_users_uc(request: Request) -> ListTenantUsersUseCase:
    uc: ListTenantUsersUseCase = request.app.state.list_users_use_case
    return uc


def get_update_user_role_uc(request: Request) -> UpdateTenantUserRoleUseCase:
    uc: UpdateTenantUserRoleUseCase = request.app.state.update_user_role_use_case
    return uc


def get_delete_user_uc(request: Request) -> DeleteTenantUserUseCase:
    uc: DeleteTenantUserUseCase = request.app.state.delete_user_use_case
    return uc


AuthenticateUserDep = Annotated[AuthenticateUserUseCase, Depends(get_authenticate_user_uc)]
CreateUserDep = Annotated[CreateTenantUserUseCase, Depends(get_create_user_uc)]
ListUsersDep = Annotated[ListTenantUsersUseCase, Depends(get_list_users_uc)]
UpdateUserRoleDep = Annotated[UpdateTenantUserRoleUseCase, Depends(get_update_user_role_uc)]
DeleteUserDep = Annotated[DeleteTenantUserUseCase, Depends(get_delete_user_uc)]
AdminPrincipalDep = Annotated[AuthenticatedPrincipal, Depends(require_roles("admin"))]


@auth_router.get("/mode", response_model=AuthModeResponseDto)
async def get_auth_mode(request: Request) -> AuthModeResponseDto:
    app_env: str = getattr(request.app.state, "app_env", "local")
    allow_dev: bool = getattr(request.app.state, "allow_dev_header_auth", False)
    default_tenant: str = getattr(
        request.app.state,
        "default_tenant_id",
        "00000000-0000-0000-0000-000000000001",
    )
    return AuthModeResponseDto(
        app_env=app_env,
        dev_header_auth_enabled=allow_dev,
        password_login_enabled=True,
        default_tenant_id=default_tenant,
    )


@auth_router.post("/login", response_model=LoginResponseDto)
async def login_with_password(
    body: LoginRequestDto,
    request: Request,
    use_case: AuthenticateUserDep,
) -> LoginResponseDto:
    secret: str | None = getattr(request.app.state, "jwt_hs256_secret", None)
    if not secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="JWT signing secret is not configured",
        )

    tenant_uuid: UUID | None = None
    if body.tenant_id and body.tenant_id.strip():
        try:
            tenant_uuid = UUID(body.tenant_id.strip())
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="tenant_id must be a valid UUID",
            ) from exc

    result = await use_case.execute(
        AuthenticateUserInput(
            email=body.email,
            password=body.password,
            tenant_id=tenant_uuid,
        )
    )
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    user = result.value
    now = int(time.time())
    token = mint_hs256_jwt(
        {
            "sub": str(user.id),
            "tenant_id": str(user.tenant_id),
            "email": user.email,
            "role": user.role,
            "iat": now,
            "exp": now + SESSION_TTL_SECONDS,
        },
        secret,
    )
    return LoginResponseDto(
        access_token=token,
        token_type="Bearer",
        expires_in=SESSION_TTL_SECONDS,
        user_id=str(user.id),
        tenant_id=str(user.tenant_id),
        email=user.email,
        full_name=user.full_name,
        role=user.role,
    )


@auth_router.get("/me", response_model=PrincipalResponseDto)
async def get_current_user_principal(
    principal: CurrentPrincipalDep,
) -> PrincipalResponseDto:
    return PrincipalResponseDto(
        user_id=principal.user_id,
        tenant_id=str(principal.tenant_id),
        email=principal.email,
        role=principal.role,
        auth_method=principal.auth_method,
    )


@auth_router.post("/dev-token", response_model=MintDevTokenResponseDto)
async def mint_local_dev_jwt(
    body: MintDevTokenRequestDto,
    request: Request,
) -> MintDevTokenResponseDto:
    allow_dev: bool = getattr(request.app.state, "allow_dev_header_auth", False)
    secret: str | None = getattr(request.app.state, "jwt_hs256_secret", None)
    if not allow_dev or not secret:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local dev JWT minting is disabled in this environment",
        )
    try:
        tenant_uuid = UUID(body.tenant_id.strip())
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="tenant_id must be a valid UUID",
        ) from exc

    now = int(time.time())
    token = mint_hs256_jwt(
        {
            "sub": f"dev-{body.role}",
            "tenant_id": str(tenant_uuid),
            "email": body.email.strip(),
            "role": body.role,
            "iat": now,
            "exp": now + body.ttl_seconds,
        },
        secret,
    )
    return MintDevTokenResponseDto(
        access_token=token,
        token_type="Bearer",
        expires_in=body.ttl_seconds,
        role=body.role,
        tenant_id=str(tenant_uuid),
        email=body.email.strip(),
    )


@users_router.post(
    "",
    response_model=TenantUserResponseDto,
    status_code=status.HTTP_201_CREATED,
)
async def create_tenant_user(
    body: CreateTenantUserRequestDto,
    principal: AdminPrincipalDep,
    use_case: CreateUserDep,
) -> TenantUserResponseDto:
    result = await use_case.execute(
        CreateTenantUserInput(
            tenant_id=principal.tenant_id,
            email=body.email,
            full_name=body.full_name,
            role=body.role,
            external_auth_id=body.external_auth_id,
            password=body.password,
        )
    )
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.error.message,
        )
    return UserMapper.to_dto(result.value)


@users_router.get("", response_model=list[TenantUserResponseDto])
async def list_tenant_users(
    principal: CurrentPrincipalDep,
    use_case: ListUsersDep,
) -> list[TenantUserResponseDto]:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return [UserMapper.to_dto(u) for u in result.value]


@users_router.patch("/{user_id}/role", response_model=TenantUserResponseDto)
async def update_tenant_user_role(
    user_id: UUID,
    body: UpdateTenantUserRoleRequestDto,
    principal: AdminPrincipalDep,
    use_case: UpdateUserRoleDep,
) -> TenantUserResponseDto:
    result = await use_case.execute(principal.tenant_id, user_id, body.role)
    if isinstance(result, Failure):
        code = (
            status.HTTP_404_NOT_FOUND
            if result.error.code == "USER_NOT_FOUND"
            else status.HTTP_500_INTERNAL_SERVER_ERROR
        )
        raise HTTPException(status_code=code, detail=result.error.message)
    return UserMapper.to_dto(result.value)


@users_router.delete("/{user_id}")
async def delete_tenant_user(
    user_id: UUID,
    principal: AdminPrincipalDep,
    use_case: DeleteUserDep,
) -> dict[str, str | bool]:
    result = await use_case.execute(principal.tenant_id, user_id)
    if isinstance(result, Failure):
        code = (
            status.HTTP_404_NOT_FOUND
            if result.error.code == "USER_NOT_FOUND"
            else status.HTTP_500_INTERNAL_SERVER_ERROR
        )
        raise HTTPException(status_code=code, detail=result.error.message)
    return {"deleted": True, "id": str(user_id)}
