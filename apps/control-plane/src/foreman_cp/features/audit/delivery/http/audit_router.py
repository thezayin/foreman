from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status

from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles
from foreman_cp.core.result.result import Failure
from foreman_cp.features.audit.data.dtos.audit_dtos import (
    AuditChainVerificationResponseDto,
    AuditComplianceReportResponseDto,
    AuditEventResponseDto,
)
from foreman_cp.features.audit.data.mappers.audit_mapper import AuditMapper
from foreman_cp.features.audit.domain.entities.audit_entities import AuditDecision
from foreman_cp.features.audit.domain.usecases.build_audit_report_usecase import (
    BuildAuditReportUseCase,
)
from foreman_cp.features.audit.domain.usecases.list_audit_events_usecase import (
    ListAuditEventsUseCase,
)
from foreman_cp.features.audit.domain.usecases.verify_audit_chain_usecase import (
    VerifyAuditChainUseCase,
)

router = APIRouter(prefix="/v1/audit", tags=["audit"])


def get_list_audit_events_use_case(request: Request) -> ListAuditEventsUseCase:
    use_case: ListAuditEventsUseCase = request.app.state.list_audit_events_use_case
    return use_case


def get_verify_audit_chain_use_case(request: Request) -> VerifyAuditChainUseCase:
    use_case: VerifyAuditChainUseCase = request.app.state.verify_audit_chain_use_case
    return use_case


def get_build_audit_report_use_case(request: Request) -> BuildAuditReportUseCase:
    use_case: BuildAuditReportUseCase = request.app.state.build_audit_report_use_case
    return use_case


ListAuditDep = Annotated[ListAuditEventsUseCase, Depends(get_list_audit_events_use_case)]
VerifyChainDep = Annotated[VerifyAuditChainUseCase, Depends(get_verify_audit_chain_use_case)]
BuildReportDep = Annotated[BuildAuditReportUseCase, Depends(get_build_audit_report_use_case)]
AuditorPrincipalDep = Annotated[
    AuthenticatedPrincipal,
    Depends(require_roles("admin", "approver", "auditor")),
]


@router.get("/events", response_model=list[AuditEventResponseDto])
async def list_audit_events(
    principal: CurrentPrincipalDep,
    use_case: ListAuditDep,
    decision: Annotated[AuditDecision | None, Query()] = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 100,
) -> list[AuditEventResponseDto]:
    result = await use_case.execute(
        tenant_id=principal.tenant_id,
        decision_filter=decision,
        limit=limit,
    )
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return [AuditMapper.to_event_dto(ev) for ev in result.value]


@router.get("/verify", response_model=AuditChainVerificationResponseDto)
async def verify_audit_chain(
    principal: AuditorPrincipalDep,
    use_case: VerifyChainDep,
) -> AuditChainVerificationResponseDto:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return AuditMapper.to_verification_dto(result.value)


@router.get("/report", response_model=AuditComplianceReportResponseDto)
async def get_audit_report(
    principal: AuditorPrincipalDep,
    use_case: BuildReportDep,
) -> AuditComplianceReportResponseDto:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return AuditMapper.to_report_dto(result.value)


@router.get("/export")
async def export_audit_report(
    principal: AuditorPrincipalDep,
    use_case: BuildReportDep,
    export_format: Annotated[Literal["json", "csv"], Query(alias="format")] = "json",
) -> Response:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )

    if export_format == "csv":
        csv_body = AuditMapper.to_csv_text(result.value)
        return Response(
            content=csv_body,
            media_type="text/csv",
            headers={
                "Content-Disposition": 'attachment; filename="foreman-audit-report.csv"'
            },
        )

    dto = AuditMapper.to_report_dto(result.value)
    return Response(
        content=dto.model_dump_json(indent=2),
        media_type="application/json",
        headers={
            "Content-Disposition": 'attachment; filename="foreman-audit-report.json"'
        },
    )
