-- DreamGuide Migration 004: Immutable audit logs and system settings
-- Privacy rule: NEVER store raw dream text, tokens, or emails in audit_logs.

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text,
  action text NOT NULL CHECK (char_length(action) BETWEEN 2 AND 100),
  target_table text,
  target_id uuid,
  metadata_safe jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_target
  ON public.audit_logs (target_table, target_id, created_at DESC);

CREATE INDEX idx_audit_logs_actor
  ON public.audit_logs (actor_id, created_at DESC);

CREATE INDEX idx_audit_logs_action
  ON public.audit_logs (action, created_at DESC);

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.tg_reject_mutation();

CREATE TABLE public.system_settings (
  key text PRIMARY KEY CHECK (key ~ '^[a-z0-9._-]{2,80}$'),
  value_json jsonb NOT NULL,
  is_public boolean NOT NULL DEFAULT false,
  description text,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_system_settings_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
