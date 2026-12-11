from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response, status

from foreman_cp.core.result.result import Failure
from foreman_cp.features.health.data.dtos.health_status_dto import HealthResponseDto
from foreman_cp.features.health.data.mappers.health_mapper import HealthMapper
from foreman_cp.features.health.domain.usecases.check_system_health_usecase import (
    CheckSystemHealthUseCase,
)

router = APIRouter(tags=["health"])


def get_health_use_case(request: Request) -> CheckSystemHealthUseCase:
    use_case: CheckSystemHealthUseCase = request.app.state.check_health_use_case
    return use_case


HealthUseCaseDep = Annotated[CheckSystemHealthUseCase, Depends(get_health_use_case)]


@router.get("/healthz", response_model=HealthResponseDto)
async def get_health(
    response: Response,
    use_case: HealthUseCaseDep,
) -> HealthResponseDto:
    result = await use_case.execute()
    if isinstance(result, Failure):
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return HealthResponseDto(
            service="foreman-control-plane",
            status="unhealthy",
            region="unknown",
            dependencies=[],
            checked_at="",
        )

    dto = HealthMapper.to_response_dto(result.value)
    if dto.status != "healthy":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return dto
