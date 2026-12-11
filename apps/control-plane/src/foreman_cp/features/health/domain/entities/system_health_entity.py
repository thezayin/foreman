from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class DependencyStatus:
    name: str
    healthy: bool
    latency_ms: int
    detail: str


@dataclass(frozen=True)
class SystemHealthEntity:
    service: str
    status: str
    region: str
    dependencies: list[DependencyStatus]
    checked_at: datetime
