from pydantic import BaseModel, ConfigDict


class DependencyStatusDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    name: str
    healthy: bool
    latency_ms: int
    detail: str


class HealthResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    service: str
    status: str
    region: str
    dependencies: list[DependencyStatusDto]
    checked_at: str
