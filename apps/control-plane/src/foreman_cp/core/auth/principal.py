from dataclasses import dataclass
from typing import Literal, get_args
from uuid import UUID

Role = Literal["admin", "approver", "auditor", "viewer"]
VALID_ROLES: tuple[Role, ...] = get_args(Role)


@dataclass(frozen=True)
class AuthenticatedPrincipal:
    user_id: str
    tenant_id: UUID
    email: str
    role: Role
    auth_method: Literal["jwt", "dev_header"]
