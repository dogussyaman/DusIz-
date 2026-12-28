-- DreamGuide Migration 005: Row Level Security policies for core tables
-- Principle of least privilege:
-- - Staff/admins CANNOT read users' private dreams.
-- - Users CANNOT escalate roles or mutate immutable audit/consent logs.

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_export_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dreams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id AND deleted_at IS NULL);

-- user_roles (writes restricted to super_admin or service_role)
CREATE POLICY user_roles_select_own_or_admin ON public.user_roles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));

CREATE POLICY user_roles_insert_super ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role('super_admin'));

CREATE POLICY user_roles_update_super ON public.user_roles
  FOR UPDATE TO authenticated
  USING (public.has_role('super_admin'))
  WITH CHECK (public.has_role('super_admin'));

CREATE POLICY user_roles_delete_super ON public.user_roles
  FOR DELETE TO authenticated
  USING (public.has_role('super_admin'));

-- user_preferences
CREATE POLICY user_preferences_select_own ON public.user_preferences
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY user_preferences_insert_own ON public.user_preferences
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY user_preferences_update_own ON public.user_preferences
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- user_consents (append-only)
CREATE POLICY user_consents_select_own_or_admin ON public.user_consents
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));

CREATE POLICY user_consents_insert_own ON public.user_consents
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND source IN ('mobile_app', 'web_app'));

-- user_devices
CREATE POLICY user_devices_select_own ON public.user_devices
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY user_devices_insert_own ON public.user_devices
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY user_devices_update_own ON public.user_devices
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY user_devices_delete_own ON public.user_devices
  FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- account_deletion_requests
CREATE POLICY account_deletion_select_own_or_admin ON public.account_deletion_requests
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));

CREATE POLICY account_deletion_insert_own ON public.account_deletion_requests
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND status = 'pending');

CREATE POLICY account_deletion_cancel_own ON public.account_deletion_requests
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id AND status = 'pending')
  WITH CHECK ((SELECT auth.uid()) = user_id AND status = 'cancelled');

-- data_export_requests (created/processed via Edge Functions)
CREATE POLICY data_export_select_own_or_admin ON public.data_export_requests
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));

-- emotions (public read lookup)
CREATE POLICY emotions_select_active ON public.emotions
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

CREATE POLICY emotions_manage_admin ON public.emotions
  FOR ALL TO authenticated
  USING (public.has_role('admin'))
  WITH CHECK (public.has_role('admin'));

-- dreams (strictly owner-only; even admins cannot read private dream text)
CREATE POLICY dreams_select_own ON public.dreams
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY dreams_insert_own ON public.dreams
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY dreams_update_own ON public.dreams
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY dreams_delete_own ON public.dreams
  FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- dream_favorites (owner must also own referenced dream)
CREATE POLICY dream_favorites_select_own ON public.dream_favorites
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY dream_favorites_insert_own ON public.dream_favorites
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.dreams d
      WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY dream_favorites_update_own ON public.dream_favorites
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY dream_favorites_delete_own ON public.dream_favorites
  FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- audit_logs (read-only for admins; inserts via service_role or triggers)
CREATE POLICY audit_logs_select_admin ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.has_role('admin'));

-- system_settings
CREATE POLICY system_settings_select_public ON public.system_settings
  FOR SELECT TO anon, authenticated
  USING (is_public = true OR public.has_role('admin'));

CREATE POLICY system_settings_manage_admin ON public.system_settings
  FOR ALL TO authenticated
  USING (public.has_role('admin'))
  WITH CHECK (public.has_role('admin'));
