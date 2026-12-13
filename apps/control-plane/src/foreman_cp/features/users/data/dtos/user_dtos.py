from pydantic import BaseModel, ConfigDict, Field

from foreman_cp.core.auth.principal import Role


class CreateTenantUserRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    email: str = Field(min_length=5, max_length=254)
    full_name: str = Field(min_length=1, max_length=160)
    role: Role = "viewer"
    external_auth_id: str | None = Field(default=None, max_length=256)
    password: str | None = Field(default=None, min_length=8, max_length=128)


class UpdateTenantUserRoleRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    role: Role


class TenantUserResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    tenant_id: str
    email: str
    full_name: str
    role: Role
    external_auth_id: str | None = None
    created_at: str


class PrincipalResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    user_id: str
    tenant_id: str
    email: str
    role: Role
    auth_method: str


class LoginRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)
    tenant_id: str | None = None


class LoginResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    access_token: str
    token_type: str
    expires_in: int
    user_id: str
    tenant_id: str
    email: str
    full_name: str
    role: Role


class AuthModeResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    app_env: str
    dev_header_auth_enabled: bool
    password_login_enabled: bool
    default_tenant_id: str


class MintDevTokenRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    tenant_id: str = "00000000-0000-0000-0000-000000000001"
    email: str = "operator@acme.co.uk"
    role: Role = "admin"
    ttl_seconds: int = Field(default=3600, ge=60, le=86400)


class MintDevTokenResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    access_token: str
    token_type: str
    expires_in: int
    role: Role
    tenant_id: str
    email: str
