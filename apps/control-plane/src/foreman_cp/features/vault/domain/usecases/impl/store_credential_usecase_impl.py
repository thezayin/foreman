from foreman_cp.core.result.result import Failure, Result
from foreman_cp.core.security.envelope_cipher import EnvelopeCipher
from foreman_cp.features.vault.domain.entities.credential_entity import CredentialEntity
from foreman_cp.features.vault.domain.errors.vault_errors import VaultValidationError
from foreman_cp.features.vault.domain.repositories.vault_repository import VaultRepository
from foreman_cp.features.vault.domain.usecases.store_credential_usecase import (
    StoreCredentialInput,
    StoreCredentialUseCase,
)


class StoreCredentialUseCaseImpl(StoreCredentialUseCase):
    def __init__(self, repository: VaultRepository, cipher: EnvelopeCipher) -> None:
        self._repository = repository
        self._cipher = cipher

    async def execute(self, command: StoreCredentialInput) -> Result[CredentialEntity]:
        clean_name = command.name.strip()
        clean_secret = command.plaintext_secret.strip()
        clean_url = command.upstream_base_url.strip().rstrip("/")

        if not clean_name:
            return Failure(VaultValidationError("Credential name must not be empty"))
        if len(clean_secret) < 8:
            return Failure(VaultValidationError("Secret value is too short"))
        if not (clean_url.startswith("https://") or clean_url.startswith("http://")):
            return Failure(VaultValidationError("Upstream base URL must use http or https"))

        try:
            envelope = self._cipher.encrypt(command.tenant_id, clean_secret)
        except ValueError as exc:
            return Failure(VaultValidationError("Failed to encrypt secret", str(exc)))

        return await self._repository.save_credential(
            tenant_id=command.tenant_id,
            name=clean_name,
            provider=command.provider.strip().lower(),
            upstream_base_url=clean_url,
            auth_header_name=command.auth_header_name.strip() or "Authorization",
            auth_scheme=command.auth_scheme.strip(),
            envelope=envelope,
        )
