from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from foreman_cp.core.auth.principal import Role


@dataclass(frozen=True)
class TenantUserEntity:
    id: UUID
    tenant_id: UUID
    email: str
    full_name: str
    role: Role
    external_auth_id: str | None
    created_at: datetime


@dataclass(frozen=True)
class UserAuthRecord:
    id: UUID
    tenant_id: UUID
    email: str
    full_name: str
    role: Role
    password_hash: str | None
