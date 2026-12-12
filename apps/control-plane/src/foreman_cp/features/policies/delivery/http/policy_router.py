from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status

from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles
from foreman_cp.core.result.result import Failure
from foreman_cp.features.policies.data.dtos.policy_dtos import (
    CreatePolicyRequestDto,
    PolicyResponseDto,
    PolicySimulationResponseDto,
    SimulatePolicyRequestDto,
)
from foreman_cp.features.policies.data.mappers.policy_mapper import PolicyMapper
from foreman_cp.features.policies.domain.usecases.create_and_compile_policy_usecase import (
    CreateAndCompilePolicyUseCase,
    CreatePolicyInput,
)
from foreman_cp.features.policies.domain.usecases.list_policies_usecase import ListPoliciesUseCase
from foreman_cp.features.policies.domain.usecases.publish_policy_version_usecase import (
    PublishPolicyVersionInput,
    PublishPolicyVersionUseCase,
)
from foreman_cp.features.policies.domain.usecases.simulate_policy_usecase import (
    SimulatePolicyInput,
    SimulatePolicyUseCase,
)

router = APIRouter(prefix="/v1/policies", tags=["policies"])


def get_create_policy_use_case(request: Request) -> CreateAndCompilePolicyUseCase:
    use_case: CreateAndCompilePolicyUseCase = request.app.state.create_policy_use_case
    return use_case


def get_list_policies_use_case(request: Request) -> ListPoliciesUseCase:
    use_case: ListPoliciesUseCase = request.app.state.list_policies_use_case
    return use_case


def get_publish_policy_use_case(request: Request) -> PublishPolicyVersionUseCase:
    use_case: PublishPolicyVersionUseCase = request.app.state.publish_policy_version_use_case
    return use_case


def get_simulate_policy_use_case(request: Request) -> SimulatePolicyUseCase:
    use_case: SimulatePolicyUseCase = request.app.state.simulate_policy_use_case
    return use_case


CreatePolicyDep = Annotated[CreateAndCompilePolicyUseCase, Depends(get_create_policy_use_case)]
ListPoliciesDep = Annotated[ListPoliciesUseCase, Depends(get_list_policies_use_case)]
PublishPolicyDep = Annotated[PublishPolicyVersionUseCase, Depends(get_publish_policy_use_case)]
SimulatePolicyDep = Annotated[SimulatePolicyUseCase, Depends(get_simulate_policy_use_case)]
AdminPrincipalDep = Annotated[AuthenticatedPrincipal, Depends(require_roles("admin"))]
SimulatePrincipalDep = Annotated[
    AuthenticatedPrincipal,
    Depends(require_roles("admin", "approver", "auditor")),
]


@router.post(
    "",
    response_model=PolicyResponseDto,
    status_code=status.HTTP_201_CREATED,
)
async def create_policy(
    body: CreatePolicyRequestDto,
    principal: AdminPrincipalDep,
    use_case: CreatePolicyDep,
) -> PolicyResponseDto:
    result = await use_case.execute(
        CreatePolicyInput(
            tenant_id=principal.tenant_id,
            name=body.name,
            description=body.description,
            enforcement_mode=body.enforcement_mode,
            english_prompt=body.english_prompt,
            clauses=[PolicyMapper.to_clause_entity(c) for c in body.clauses],
            test_cases=body.test_cases,
        )
    )
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.error.message,
        )
    return PolicyMapper.to_policy_dto(result.value)


@router.get("", response_model=list[PolicyResponseDto])
async def list_policies(
    principal: CurrentPrincipalDep,
    use_case: ListPoliciesDep,
) -> list[PolicyResponseDto]:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return [PolicyMapper.to_policy_dto(p) for p in result.value]


@router.post(
    "/{policy_id}/versions/{version_id}/publish",
    response_model=PolicyResponseDto,
)
async def publish_policy_version(
    policy_id: UUID,
    version_id: UUID,
    principal: AdminPrincipalDep,
    use_case: PublishPolicyDep,
) -> PolicyResponseDto:
    result = await use_case.execute(
        PublishPolicyVersionInput(
            tenant_id=principal.tenant_id,
            policy_id=policy_id,
            version_id=version_id,
        )
    )
    if isinstance(result, Failure):
        code = (
            status.HTTP_404_NOT_FOUND
            if result.error.code == "POLICY_NOT_FOUND"
            else status.HTTP_500_INTERNAL_SERVER_ERROR
        )
        raise HTTPException(status_code=code, detail=result.error.message)
    return PolicyMapper.to_policy_dto(result.value)


@router.post("/simulate", response_model=PolicySimulationResponseDto)
async def simulate_policy(
    body: SimulatePolicyRequestDto,
    principal: SimulatePrincipalDep,
    use_case: SimulatePolicyDep,
) -> PolicySimulationResponseDto:
    result = await use_case.execute(
        SimulatePolicyInput(
            tenant_id=principal.tenant_id,
            english_prompt=body.english_prompt,
            compiled_rego=body.compiled_rego,
            clauses=[PolicyMapper.to_clause_entity(c) for c in body.clauses],
            sample_input=body.sample_input,
        )
    )
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.error.message,
        )
    return PolicyMapper.to_simulation_dto(result.value)
