BEGIN;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash TEXT;

CREATE OR REPLACE FUNCTION foreman_lookup_user_for_login(
  p_email TEXT,
  p_tenant_id UUID DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  tenant_id UUID,
  email TEXT,
  full_name TEXT,
  role TEXT,
  password_hash TEXT
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.id, u.tenant_id, u.email, u.full_name, u.role, u.password_hash
  FROM users u
  WHERE lower(u.email) = lower(trim(p_email))
    AND (p_tenant_id IS NULL OR u.tenant_id = p_tenant_id)
  ORDER BY u.created_at ASC
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION foreman_lookup_user_for_login(TEXT, UUID) TO foreman_app;

COMMIT;
