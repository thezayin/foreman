from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status

from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles
from foreman_cp.core.result.result import Failure
from foreman_cp.core.security.key_wrapping_provider import KeyWrappingProvider
from foreman_cp.features.vault.data.dtos.credential_dtos import (
    CreateCredentialRequestDto,
    CredentialResponseDto,
)
from foreman_cp.features.vault.data.mappers.credential_mapper import CredentialMapper
from foreman_cp.features.vault.domain.usecases.list_credentials_usecase import (
    ListCredentialsUseCase,
)
from foreman_cp.features.vault.domain.usecases.store_credential_usecase import (
    StoreCredentialInput,
    StoreCredentialUseCase,
)

router = APIRouter(prefix="/v1/vault", tags=["vault"])


def get_store_credential_use_case(request: Request) -> StoreCredentialUseCase:
    use_case: StoreCredentialUseCase = request.app.state.store_credential_use_case
    return use_case


def get_list_credentials_use_case(request: Request) -> ListCredentialsUseCase:
    use_case: ListCredentialsUseCase = request.app.state.list_credentials_use_case
    return use_case


StoreCredentialDep = Annotated[StoreCredentialUseCase, Depends(get_store_credential_use_case)]
ListCredentialsDep = Annotated[ListCredentialsUseCase, Depends(get_list_credentials_use_case)]
AdminPrincipalDep = Annotated[AuthenticatedPrincipal, Depends(require_roles("admin"))]


@router.get("/kms-status")
async def get_kms_status(
    request: Request,
    principal: CurrentPrincipalDep,
) -> dict[str, str]:
    provider: KeyWrappingProvider | None = getattr(
        request.app.state,
        "key_wrapping_provider",
        None,
    )
    provider_name = provider.provider_name if provider is not None else "local"
    return {
        "tenant_id": str(principal.tenant_id),
        "kms_provider": provider_name,
        "envelope_algorithm": "AES-256-GCM",
        "tenant_aad_binding": "enabled",
    }


@router.post(
    "/credentials",
    response_model=CredentialResponseDto,
    status_code=status.HTTP_201_CREATED,
)
async def create_credential(
    body: CreateCredentialRequestDto,
    principal: AdminPrincipalDep,
    use_case: StoreCredentialDep,
) -> CredentialResponseDto:
    result = await use_case.execute(
        StoreCredentialInput(
            tenant_id=principal.tenant_id,
            name=body.name,
            provider=body.provider,
            plaintext_secret=body.plaintext_secret,
            upstream_base_url=body.upstream_base_url,
            auth_header_name=body.auth_header_name,
            auth_scheme=body.auth_scheme,
        )
    )
    if isinstance(result, Failure):
        code = (
            status.HTTP_409_CONFLICT
            if result.error.code == "DUPLICATE_CREDENTIAL"
            else status.HTTP_400_BAD_REQUEST
        )
        raise HTTPException(status_code=code, detail=result.error.message)

    return CredentialMapper.to_response_dto(result.value)


@router.get("/credentials", response_model=list[CredentialResponseDto])
async def list_credentials(
    principal: CurrentPrincipalDep,
    use_case: ListCredentialsDep,
) -> list[CredentialResponseDto]:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return [CredentialMapper.to_response_dto(item) for item in result.value]
