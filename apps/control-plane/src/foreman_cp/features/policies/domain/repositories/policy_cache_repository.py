from abc import ABC, abstractmethod
from typing import Any
from uuid import UUID


class PolicyCacheRepository(ABC):
    @abstractmethod
    async def publish_active_bundle(
        self,
        tenant_id: UUID,
        active_policies: list[dict[str, Any]],
    ) -> None:
        raise NotImplementedError
