from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV = Path(__file__).resolve().parents[5] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_ENV),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "local"
    data_residency_region: str = "eu-west-2"
    control_plane_port: int = 8000
    dashboard_port: int = 3000
    database_url: str = "postgresql://foreman_app:foreman_local_dev_pw@localhost:15432/foreman"
    redis_url: str = "redis://localhost:16379/0"
    local_vault_master_key: str = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="


def get_settings() -> Settings:
    return Settings()
