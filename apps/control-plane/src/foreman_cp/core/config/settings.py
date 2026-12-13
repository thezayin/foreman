from pathlib import Path
from typing import Literal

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
    kms_provider: Literal["local", "aws_kms", "vault_transit"] = "local"
    aws_region: str = "eu-west-2"
    aws_kms_key_id: str | None = None
    aws_kms_endpoint_url: str | None = None
    vault_addr: str | None = None
    vault_token: str | None = None
    vault_transit_mount: str = "transit"
    vault_transit_key: str = "foreman-tenant-kek"
    jwt_hs256_secret: str = "foreman-local-dev-jwt-secret-change-in-prod"
    jwt_rsa_public_key_pem: str | None = None
    jwt_expected_issuer: str | None = None
    jwt_expected_audience: str | None = None
    allow_dev_header_auth: bool = True
    default_tenant_id: str = "00000000-0000-0000-0000-000000000001"
    bootstrap_admin_email: str = "admin@acme.co.uk"
    bootstrap_admin_password: str = "ForemanAdmin123!"

    @property
    def is_production(self) -> bool:
        return self.app_env.strip().lower() in {"prod", "production"}

    @property
    def effective_allow_dev_header_auth(self) -> bool:
        if self.is_production:
            return False
        return self.allow_dev_header_auth


def get_settings() -> Settings:
    return Settings()
