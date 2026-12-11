from pydantic import BaseModel, ConfigDict, Field


class CreateCredentialRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    name: str = Field(min_length=1, max_length=120)
    provider: str = Field(min_length=1, max_length=60)
    plaintext_secret: str = Field(min_length=8, max_length=4096)
    upstream_base_url: str = Field(default="https://api.openai.com", max_length=512)
    auth_header_name: str = Field(default="Authorization", max_length=120)
    auth_scheme: str = Field(default="Bearer", max_length=60)


class CredentialResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    tenant_id: str
    name: str
    provider: str
    upstream_base_url: str
    auth_header_name: str
    auth_scheme: str
    key_version: int
    created_at: str
