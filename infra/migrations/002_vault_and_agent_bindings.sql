ALTER TABLE credentials
  ADD COLUMN IF NOT EXISTS upstream_base_url TEXT NOT NULL DEFAULT 'https://api.openai.com',
  ADD COLUMN IF NOT EXISTS auth_header_name TEXT NOT NULL DEFAULT 'Authorization',
  ADD COLUMN IF NOT EXISTS auth_scheme TEXT NOT NULL DEFAULT 'Bearer';

ALTER TABLE agents
  ADD COLUMN IF NOT EXISTS default_credential_id UUID REFERENCES credentials(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_credentials_tenant_provider ON credentials (tenant_id, provider);
