CREATE OR REPLACE FUNCTION resolve_agent_by_token_hash(p_token_hash TEXT)
RETURNS TABLE (
  id UUID,
  tenant_id UUID,
  name TEXT,
  team_name TEXT,
  default_credential_id UUID,
  daily_budget_usd NUMERIC,
  monthly_budget_usd NUMERIC,
  status TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.id,
    a.tenant_id,
    a.name,
    a.team_name,
    a.default_credential_id,
    a.daily_budget_usd,
    a.monthly_budget_usd,
    a.status
  FROM agents a
  WHERE a.token_hash = p_token_hash
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION resolve_agent_by_token_hash(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION resolve_agent_by_token_hash(TEXT) TO foreman_app;
