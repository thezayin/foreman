from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status

from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles
from foreman_cp.core.result.result import Failure
from foreman_cp.features.notifications.data.dtos.notification_dtos import (
    CreateNotificationChannelRequestDto,
    NotificationChannelResponseDto,
    NotificationTestResponseDto,
    UpdateNotificationChannelRequestDto,
)
from foreman_cp.features.notifications.data.mappers.notification_mapper import NotificationMapper
from foreman_cp.features.notifications.domain.usecases.notification_usecases import (
    CreateNotificationChannelInput,
    CreateNotificationChannelUseCase,
    DeleteNotificationChannelUseCase,
    ListNotificationChannelsUseCase,
    TestNotificationChannelUseCase,
    UpdateNotificationChannelInput,
    UpdateNotificationChannelUseCase,
)

router = APIRouter(prefix="/v1/notifications", tags=["notifications"])


def get_create_channel_uc(request: Request) -> CreateNotificationChannelUseCase:
    uc: CreateNotificationChannelUseCase = request.app.state.create_notification_channel_use_case
    return uc


def get_list_channels_uc(request: Request) -> ListNotificationChannelsUseCase:
    uc: ListNotificationChannelsUseCase = request.app.state.list_notification_channels_use_case
    return uc


def get_update_channel_uc(request: Request) -> UpdateNotificationChannelUseCase:
    uc: UpdateNotificationChannelUseCase = request.app.state.update_notification_channel_use_case
    return uc


def get_delete_channel_uc(request: Request) -> DeleteNotificationChannelUseCase:
    uc: DeleteNotificationChannelUseCase = request.app.state.delete_notification_channel_use_case
    return uc


def get_test_channel_uc(request: Request) -> TestNotificationChannelUseCase:
    uc: TestNotificationChannelUseCase = request.app.state.test_notification_channel_use_case
    return uc


CreateChannelDep = Annotated[CreateNotificationChannelUseCase, Depends(get_create_channel_uc)]
ListChannelsDep = Annotated[ListNotificationChannelsUseCase, Depends(get_list_channels_uc)]
UpdateChannelDep = Annotated[UpdateNotificationChannelUseCase, Depends(get_update_channel_uc)]
DeleteChannelDep = Annotated[DeleteNotificationChannelUseCase, Depends(get_delete_channel_uc)]
TestChannelDep = Annotated[TestNotificationChannelUseCase, Depends(get_test_channel_uc)]
AdminPrincipalDep = Annotated[AuthenticatedPrincipal, Depends(require_roles("admin"))]
TestAlertPrincipalDep = Annotated[
    AuthenticatedPrincipal,
    Depends(require_roles("admin", "approver")),
]


@router.post(
    "/channels",
    response_model=NotificationChannelResponseDto,
    status_code=status.HTTP_201_CREATED,
)
async def create_notification_channel(
    body: CreateNotificationChannelRequestDto,
    principal: AdminPrincipalDep,
    use_case: CreateChannelDep,
) -> NotificationChannelResponseDto:
    result = await use_case.execute(
        CreateNotificationChannelInput(
            tenant_id=principal.tenant_id,
            name=body.name,
            channel_type=body.channel_type,
            webhook_url=body.webhook_url,
            signing_secret=body.signing_secret,
            enabled=body.enabled,
        )
    )
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.error.message,
        )
    return NotificationMapper.to_channel_dto(result.value, include_secret=True)


@router.get("/channels", response_model=list[NotificationChannelResponseDto])
async def list_notification_channels(
    principal: CurrentPrincipalDep,
    use_case: ListChannelsDep,
) -> list[NotificationChannelResponseDto]:
    result = await use_case.execute(principal.tenant_id)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return [NotificationMapper.to_channel_dto(ch) for ch in result.value]


@router.patch("/channels/{channel_id}", response_model=NotificationChannelResponseDto)
async def update_notification_channel(
    channel_id: UUID,
    body: UpdateNotificationChannelRequestDto,
    principal: AdminPrincipalDep,
    use_case: UpdateChannelDep,
) -> NotificationChannelResponseDto:
    result = await use_case.execute(
        UpdateNotificationChannelInput(
            tenant_id=principal.tenant_id,
            channel_id=channel_id,
            name=body.name,
            webhook_url=body.webhook_url,
            signing_secret=body.signing_secret,
            enabled=body.enabled,
        )
    )
    if isinstance(result, Failure):
        code = (
            status.HTTP_404_NOT_FOUND
            if result.error.code == "NOTIFICATION_CHANNEL_NOT_FOUND"
            else status.HTTP_400_BAD_REQUEST
        )
        raise HTTPException(status_code=code, detail=result.error.message)
    return NotificationMapper.to_channel_dto(
        result.value,
        include_secret=bool(body.signing_secret),
    )


@router.delete("/channels/{channel_id}")
async def delete_notification_channel(
    channel_id: UUID,
    principal: AdminPrincipalDep,
    use_case: DeleteChannelDep,
) -> dict[str, str | bool]:
    result = await use_case.execute(principal.tenant_id, channel_id)
    if isinstance(result, Failure):
        code = (
            status.HTTP_404_NOT_FOUND
            if result.error.code == "NOTIFICATION_CHANNEL_NOT_FOUND"
            else status.HTTP_500_INTERNAL_SERVER_ERROR
        )
        raise HTTPException(status_code=code, detail=result.error.message)
    return {"deleted": True, "id": str(channel_id)}


@router.post("/channels/{channel_id}/test", response_model=NotificationTestResponseDto)
async def test_notification_channel(
    channel_id: UUID,
    principal: TestAlertPrincipalDep,
    use_case: TestChannelDep,
) -> NotificationTestResponseDto:
    result = await use_case.execute(principal.tenant_id, channel_id)
    if isinstance(result, Failure):
        if result.error.code == "NOTIFICATION_CHANNEL_NOT_FOUND":
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=result.error.message,
            )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=result.error.message,
        )
    return NotificationMapper.to_test_dto(result.value)
