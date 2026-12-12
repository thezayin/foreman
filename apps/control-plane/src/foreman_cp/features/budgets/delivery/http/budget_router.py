from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status

from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles
from foreman_cp.core.result.result import Failure
from foreman_cp.features.budgets.data.dtos.budget_dtos import (
    AgentBudgetSummaryResponseDto,
    TenantSpendOverviewResponseDto,
    UpdateAgentBudgetRequestDto,
)
from foreman_cp.features.budgets.data.mappers.budget_mapper import BudgetMapper
from foreman_cp.features.budgets.domain.usecases.get_spend_overview_usecase import (
    GetSpendOverviewUseCase,
)
from foreman_cp.features.budgets.domain.usecases.update_agent_budget_usecase import (
    UpdateAgentBudgetInput,
    UpdateAgentBudgetUseCase,
)

router = APIRouter(prefix="/v1/budgets", tags=["budgets"])


def get_spend_overview_use_case(request: Request) -> GetSpendOverviewUseCase:
    use_case: GetSpendOverviewUseCase = request.app.state.get_spend_overview_use_case
    return use_case


def get_update_agent_budget_use_case(request: Request) -> UpdateAgentBudgetUseCase:
    use_case: UpdateAgentBudgetUseCase = request.app.state.update_agent_budget_use_case
    return use_case


SpendOverviewDep = Annotated[GetSpendOverviewUseCase, Depends(get_spend_overview_use_case)]
UpdateBudgetDep = Annotated[UpdateAgentBudgetUseCase, Depends(get_update_agent_budget_use_case)]
AdminPrincipalDep = Annotated[AuthenticatedPrincipal, Depends(require_roles("admin"))]


@router.get("/overview", response_model=TenantSpendOverviewResponseDto)
async def get_spend_overview(
    principal: CurrentPrincipalDep,
    use_case: SpendOverviewDep,
) -> TenantSpendOverviewResponseDto:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return BudgetMapper.to_overview_dto(result.value)


@router.patch("/agents/{agent_id}", response_model=AgentBudgetSummaryResponseDto)
async def update_agent_budget(
    agent_id: UUID,
    body: UpdateAgentBudgetRequestDto,
    principal: AdminPrincipalDep,
    use_case: UpdateBudgetDep,
) -> AgentBudgetSummaryResponseDto:
    result = await use_case.execute(
        UpdateAgentBudgetInput(
            tenant_id=principal.tenant_id,
            agent_id=agent_id,
            daily_budget_usd=body.daily_budget_usd,
            monthly_budget_usd=body.monthly_budget_usd,
        )
    )
    if isinstance(result, Failure):
        code = (
            status.HTTP_404_NOT_FOUND
            if result.error.code == "BUDGET_AGENT_NOT_FOUND"
            else status.HTTP_400_BAD_REQUEST
        )
        raise HTTPException(status_code=code, detail=result.error.message)
    return BudgetMapper.to_agent_dto(result.value)
