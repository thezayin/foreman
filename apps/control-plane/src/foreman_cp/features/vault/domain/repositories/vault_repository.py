from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.core.security.envelope_cipher import EncryptedEnvelope
from foreman_cp.features.vault.domain.entities.credential_entity import CredentialEntity


class VaultRepository(ABC):
    @abstractmethod
    async def save_credential(
        self,
        tenant_id: UUID,
        name: str,
        provider: str,
        upstream_base_url: str,
        auth_header_name: str,
        auth_scheme: str,
        envelope: EncryptedEnvelope,
    ) -> Result[CredentialEntity]:
        raise NotImplementedError

    @abstractmethod
    async def list_credentials(self, tenant_id: UUID) -> Result[list[CredentialEntity]]:
        raise NotImplementedError
