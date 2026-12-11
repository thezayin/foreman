ALTER TABLE audit_events
  DROP CONSTRAINT IF EXISTS audit_events_decision_check;

ALTER TABLE audit_events
  ADD CONSTRAINT audit_events_decision_check
  CHECK (decision IN ('ALLOW', 'HOLD', 'BLOCK', 'APPROVE', 'REJECT'));
