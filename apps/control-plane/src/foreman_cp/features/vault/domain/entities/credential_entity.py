from dataclasses import dataclass
from datetime import datetime
from uuid import UUID


@dataclass(frozen=True)
class CredentialEntity:
    id: UUID
    tenant_id: UUID
    name: str
    provider: str
    upstream_base_url: str
    auth_header_name: str
    auth_scheme: str
    key_version: int
    created_at: datetime
