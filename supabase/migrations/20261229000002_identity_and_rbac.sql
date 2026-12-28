-- DreamGuide Migration 002: Identity, RBAC, preferences, KVKK consents, devices & lifecycle
-- Security rule: profiles intentionally excludes email (lives in auth.users)
-- and subscription_tier (lives in server-verified user_entitlements).

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR char_length(display_name) <= 80),
  username text CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,30}$'),
  bio text CHECK (bio IS NULL OR char_length(bio) <= 280),
  avatar_path text,
  birth_year smallint CHECK (birth_year IS NULL OR birth_year BETWEEN 1900 AND 2026),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX idx_profiles_username_lower
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Separate RBAC table prevents users from escalating their own role via profile updates.
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'editor', 'moderator', 'admin', 'super_admin')),
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE INDEX idx_user_roles_user_id ON public.user_roles (user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles (role);

CREATE OR REPLACE FUNCTION public.has_role(required_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND (
        ur.role = required_role
        OR ur.role = 'super_admin'
        OR (required_role IN ('editor', 'moderator') AND ur.role = 'admin')
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role IN ('editor', 'moderator', 'admin', 'super_admin')
  );
$$;

CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  timezone text NOT NULL DEFAULT 'Europe/Istanbul',
  theme_mode text NOT NULL DEFAULT 'system' CHECK (theme_mode IN ('system', 'light', 'dark')),
  onboarding_completed_at timestamptz,
  ai_personalization_enabled boolean NOT NULL DEFAULT true,
  default_dream_privacy text NOT NULL DEFAULT 'private'
    CHECK (default_dream_privacy IN ('private', 'anonymous_community', 'friends')),
  analytics_consent boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Append-only KVKK / GDPR consent ledger.
CREATE TABLE public.user_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type text NOT NULL CHECK (
    consent_type IN (
      'terms_of_service',
      'privacy_policy',
      'kvkk_explicit_data',
      'ai_processing',
      'voice_processing',
      'analytics',
      'marketing'
    )
  ),
  document_version text NOT NULL,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  is_granted boolean NOT NULL,
  source text NOT NULL DEFAULT 'mobile_app'
    CHECK (source IN ('mobile_app', 'web_app', 'admin_record')),
  granted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_consents_lookup
  ON public.user_consents (user_id, consent_type, granted_at DESC);

CREATE TRIGGER trg_user_consents_immutable
  BEFORE UPDATE ON public.user_consents
  FOR EACH ROW EXECUTE FUNCTION public.tg_reject_mutation();

CREATE TABLE public.user_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_identifier text NOT NULL CHECK (char_length(device_identifier) BETWEEN 8 AND 128),
  platform text NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  push_token text,
  push_provider text CHECK (push_provider IS NULL OR push_provider IN ('expo', 'apns', 'fcm')),
  app_version text,
  os_version text,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  is_active boolean NOT NULL DEFAULT true,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, device_identifier)
);

CREATE UNIQUE INDEX idx_user_devices_push_token
  ON public.user_devices (push_token)
  WHERE push_token IS NOT NULL;

CREATE INDEX idx_user_devices_active_user
  ON public.user_devices (user_id)
  WHERE is_active = true;

CREATE TRIGGER trg_user_devices_updated_at
  BEFORE UPDATE ON public.user_devices
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- 30-day default grace period for account deletion (KVKK & App Store compliance).
CREATE TABLE public.account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'cancelled', 'processing', 'completed', 'failed')),
  reason_code text CHECK (reason_code IS NULL OR char_length(reason_code) <= 64),
  requested_at timestamptz NOT NULL DEFAULT now(),
  scheduled_purge_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  completed_at timestamptz
);

CREATE UNIQUE INDEX idx_account_deletion_one_active
  ON public.account_deletion_requests (user_id)
  WHERE status IN ('pending', 'processing');

CREATE INDEX idx_account_deletion_due
  ON public.account_deletion_requests (scheduled_purge_at)
  WHERE status = 'pending';

CREATE TABLE public.data_export_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'processing', 'ready', 'expired', 'failed')),
  format text NOT NULL DEFAULT 'json' CHECK (format IN ('json', 'zip')),
  storage_path text,
  expires_at timestamptz,
  error_code text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX idx_data_export_requests_user
  ON public.data_export_requests (user_id, requested_at DESC);

-- Bootstrap safe profile, default preferences, and 'user' role on signup.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    NULLIF(left(btrim(coalesce(NEW.raw_user_meta_data ->> 'display_name', '')), 80), '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
