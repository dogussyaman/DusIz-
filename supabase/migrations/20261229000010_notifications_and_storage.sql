-- DreamGuide Migration 010: Notifications, Moderation Reports & Storage Buckets/Policies (Phase B-11)

CREATE TABLE public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key text NOT NULL,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  channel text NOT NULL CHECK (channel IN ('push', 'in_app', 'email')),
  category text NOT NULL,
  title_template text NOT NULL,
  body_template text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (template_key, locale, channel)
);

CREATE TABLE public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (
    category IN ('dream_reminder', 'analysis_ready', 'weekly_insight', 'subscription', 'system', 'editorial')
  ),
  channel text NOT NULL CHECK (channel IN ('push', 'in_app', 'email')),
  is_enabled boolean NOT NULL DEFAULT true,
  reminder_local_time time,
  days_of_week smallint[] CHECK (
    days_of_week IS NULL OR (days_of_week <@ ARRAY[1,2,3,4,5,6,7]::smallint[])
  ),
  timezone text NOT NULL DEFAULT 'Europe/Istanbul',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, category, channel)
);

CREATE TRIGGER trg_notification_prefs_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  template_key text,
  category text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  deep_link text,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'sent', 'failed', 'cancelled')),
  scheduled_for timestamptz,
  sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_inbox
  ON public.notifications (user_id, read_at NULLS FIRST, created_at DESC);

CREATE INDEX idx_notifications_due
  ON public.notifications (scheduled_for)
  WHERE status = 'scheduled';

CREATE TABLE public.notification_delivery_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  device_id uuid REFERENCES public.user_devices(id) ON DELETE SET NULL,
  provider text,
  status text NOT NULL CHECK (status IN ('queued', 'accepted', 'delivered', 'failed', 'invalid_token')),
  error_code text,
  attempt_count smallint NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Future community & AI safety reporting queue
CREATE TABLE public.moderation_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  target_type text NOT NULL,
  target_id uuid NOT NULL,
  reason_code text NOT NULL,
  details text CHECK (details IS NULL OR char_length(details) <= 1000),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolution_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX idx_moderation_reports_status ON public.moderation_reports (status, created_at ASC);

-- Row Level Security
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_delivery_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY notification_templates_admin ON public.notification_templates
  FOR ALL TO authenticated USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));

CREATE POLICY notification_prefs_all_own ON public.notification_preferences
  FOR ALL TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY notifications_delete_own ON public.notifications
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY notification_delivery_logs_admin ON public.notification_delivery_logs
  FOR SELECT TO authenticated USING (public.has_role('admin'));

CREATE POLICY moderation_reports_insert_own ON public.moderation_reports
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = reporter_id);

CREATE POLICY moderation_reports_select_own_or_mod ON public.moderation_reports
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = reporter_id OR public.has_role('moderator'));

CREATE POLICY moderation_reports_update_mod ON public.moderation_reports
  FOR UPDATE TO authenticated USING (public.has_role('moderator')) WITH CHECK (public.has_role('moderator'));

-- Storage buckets and access policies (guarded so plain PostgreSQL tests also pass)
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES
      ('content-media', 'content-media', true, 5242880, ARRAY['image/webp', 'image/png', 'image/jpeg']),
      ('avatars', 'avatars', false, 2097152, ARRAY['image/webp', 'image/png', 'image/jpeg']),
      ('dream-audio', 'dream-audio', false, 15728640, ARRAY['audio/m4a', 'audio/mp4', 'audio/aac', 'audio/wav']),
      ('dream-attachments', 'dream-attachments', false, 10485760, ARRAY['image/webp', 'image/png', 'image/jpeg']),
      ('data-exports', 'data-exports', false, 52428800, ARRAY['application/json', 'application/zip'])
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;
  END IF;

  IF to_regclass('storage.objects') IS NOT NULL THEN
    -- Public content-media (editorial assets)
    DROP POLICY IF EXISTS content_media_public_read ON storage.objects;
    CREATE POLICY content_media_public_read ON storage.objects
      FOR SELECT TO anon, authenticated
      USING (bucket_id = 'content-media');

    DROP POLICY IF EXISTS content_media_editor_write ON storage.objects;
    CREATE POLICY content_media_editor_write ON storage.objects
      FOR ALL TO authenticated
      USING (bucket_id = 'content-media' AND public.has_role('editor'))
      WITH CHECK (bucket_id = 'content-media' AND public.has_role('editor'));

    -- Private user-scoped buckets: avatars, dream-audio, dream-attachments
    DROP POLICY IF EXISTS user_private_objects_all_own ON storage.objects;
    CREATE POLICY user_private_objects_all_own ON storage.objects
      FOR ALL TO authenticated
      USING (
        bucket_id IN ('avatars', 'dream-audio', 'dream-attachments')
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      )
      WITH CHECK (
        bucket_id IN ('avatars', 'dream-audio', 'dream-attachments')
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );

    -- Private data-exports: users may only download their own exports; service_role creates them
    DROP POLICY IF EXISTS data_exports_select_own ON storage.objects;
    CREATE POLICY data_exports_select_own ON storage.objects
      FOR SELECT TO authenticated
      USING (
        bucket_id = 'data-exports'
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
      );
  END IF;
END $$;
