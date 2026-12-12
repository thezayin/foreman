from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status

from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles
from foreman_cp.core.result.result import Failure
from foreman_cp.features.agents.data.dtos.agent_dtos import (
    AgentResponseDto,
    CreateAgentRequestDto,
    CreatedAgentResponseDto,
    UpdateAgentStatusRequestDto,
)
from foreman_cp.features.agents.data.mappers.agent_mapper import AgentMapper
from foreman_cp.features.agents.domain.usecases.list_agents_usecase import ListAgentsUseCase
from foreman_cp.features.agents.domain.usecases.register_agent_usecase import (
    RegisterAgentInput,
    RegisterAgentUseCase,
)
from foreman_cp.features.agents.domain.usecases.update_agent_status_usecase import (
    UpdateAgentStatusInput,
    UpdateAgentStatusUseCase,
)

router = APIRouter(prefix="/v1/agents", tags=["agents"])


def get_register_agent_use_case(request: Request) -> RegisterAgentUseCase:
    use_case: RegisterAgentUseCase = request.app.state.register_agent_use_case
    return use_case


def get_list_agents_use_case(request: Request) -> ListAgentsUseCase:
    use_case: ListAgentsUseCase = request.app.state.list_agents_use_case
    return use_case


def get_update_agent_status_use_case(request: Request) -> UpdateAgentStatusUseCase:
    use_case: UpdateAgentStatusUseCase = request.app.state.update_agent_status_use_case
    return use_case


RegisterAgentDep = Annotated[RegisterAgentUseCase, Depends(get_register_agent_use_case)]
ListAgentsDep = Annotated[ListAgentsUseCase, Depends(get_list_agents_use_case)]
UpdateStatusDep = Annotated[UpdateAgentStatusUseCase, Depends(get_update_agent_status_use_case)]
AdminPrincipalDep = Annotated[AuthenticatedPrincipal, Depends(require_roles("admin"))]
KillSwitchPrincipalDep = Annotated[
    AuthenticatedPrincipal,
    Depends(require_roles("admin", "approver")),
]


@router.post(
    "",
    response_model=CreatedAgentResponseDto,
    status_code=status.HTTP_201_CREATED,
)
async def register_agent(
    body: CreateAgentRequestDto,
    principal: AdminPrincipalDep,
    use_case: RegisterAgentDep,
) -> CreatedAgentResponseDto:
    result = await use_case.execute(
        RegisterAgentInput(
            tenant_id=principal.tenant_id,
            name=body.name,
            team_name=body.team_name,
            description=body.description,
            default_credential_id=body.default_credential_id,
            daily_budget_usd=body.daily_budget_usd,
            monthly_budget_usd=body.monthly_budget_usd,
        )
    )
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.error.message,
        )
    return AgentMapper.to_created_dto(result.value)


@router.get("", response_model=list[AgentResponseDto])
async def list_agents(
    principal: CurrentPrincipalDep,
    use_case: ListAgentsDep,
) -> list[AgentResponseDto]:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return [AgentMapper.to_response_dto(agent) for agent in result.value]


@router.patch("/{agent_id}/status", response_model=AgentResponseDto)
async def update_agent_status(
    agent_id: UUID,
    body: UpdateAgentStatusRequestDto,
    principal: AdminPrincipalDep,
    use_case: UpdateStatusDep,
) -> AgentResponseDto:
    result = await use_case.execute(
        UpdateAgentStatusInput(
            tenant_id=principal.tenant_id,
            agent_id=agent_id,
            status=body.status,
        )
    )
    if isinstance(result, Failure):
        code = (
            status.HTTP_404_NOT_FOUND
            if result.error.code == "AGENT_NOT_FOUND"
            else status.HTTP_500_INTERNAL_SERVER_ERROR
        )
        raise HTTPException(status_code=code, detail=result.error.message)
    return AgentMapper.to_response_dto(result.value)


@router.post("/{agent_id}/kill-switch", response_model=AgentResponseDto)
async def trigger_kill_switch(
    agent_id: UUID,
    principal: KillSwitchPrincipalDep,
    use_case: UpdateStatusDep,
) -> AgentResponseDto:
    result = await use_case.execute(
        UpdateAgentStatusInput(
            tenant_id=principal.tenant_id,
            agent_id=agent_id,
            status="kill_switched",
        )
    )
    if isinstance(result, Failure):
        code = (
            status.HTTP_404_NOT_FOUND
            if result.error.code == "AGENT_NOT_FOUND"
            else status.HTTP_500_INTERNAL_SERVER_ERROR
        )
        raise HTTPException(status_code=code, detail=result.error.message)
    return AgentMapper.to_response_dto(result.value)
