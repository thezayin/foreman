from abc import ABC, abstractmethod

from foreman_cp.core.result.result import Result
from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
    NotificationTestResultEntity,
)


class NotificationProbeRepository(ABC):
    @abstractmethod
    async def send_test_hold_alert(
        self,
        channel: NotificationChannelEntity,
        dashboard_url: str,
    ) -> Result[NotificationTestResultEntity]:
        raise NotImplementedError
