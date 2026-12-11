BEGIN;
SELECT set_config('app.current_tenant_id', '00000000-0000-0000-0000-000000000001', true);
INSERT INTO tenants (id, name, slug, plan_tier, data_region, status)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Foreman Local Dev',
  'foreman-local-dev',
  'enterprise',
  'eu-west-2',
  'active'
)
ON CONFLICT (id) DO NOTHING;
COMMIT;
