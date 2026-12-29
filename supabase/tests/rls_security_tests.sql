-- DreamGuide pgTAP RLS & Security Test Suite (Phase B-6)
-- Run locally with: supabase test db

BEGIN;
SELECT plan(13);

-- Verify RLS is enabled on key sensitive tables
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.profiles'::regclass),
  'RLS is enabled on profiles'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.dreams'::regclass),
  'RLS is enabled on dreams'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.dream_analyses'::regclass),
  'RLS is enabled on dream_analyses'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.subscriptions'::regclass),
  'RLS is enabled on subscriptions'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.user_entitlements'::regclass),
  'RLS is enabled on user_entitlements'
);
SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.credit_ledger'::regclass),
  'RLS is enabled on credit_ledger'
);

-- Seed two isolated test users as superuser
INSERT INTO auth.users (id, email)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'alice@dreamguide.test'),
  ('00000000-0000-0000-0000-000000000002', 'bob@dreamguide.test')
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES (
  '00000000-0000-0000-0000-000000000003',
  'google@dreamguide.test',
  '{"full_name":"Google Test User"}'
) ON CONFLICT (id) DO NOTHING;

SELECT is(
  (SELECT display_name FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000003'),
  'Google Test User',
  'Google OAuth metadata initializes the profile display name'
);

INSERT INTO public.dreams (id, user_id, title, content, primary_mood)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  '00000000-0000-0000-0000-000000000001',
  'Alice Rüyası',
  'Bu sadece Alice tarafından görülebilecek gizli bir rüyadır.',
  'calm'
) ON CONFLICT (id) DO NOTHING;

-- Switch to Bob (authenticated)
SET LOCAL role = authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

SELECT is(
  (SELECT count(*)::int FROM public.dreams WHERE id = '11111111-1111-1111-1111-111111111111'),
  0,
  'Bob cannot read Alice private dream'
);

SELECT throws_ok(
  $$INSERT INTO public.dream_favorites (user_id, dream_id) VALUES ('00000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111')$$,
  '42501',
  NULL,
  'Bob cannot favorite Alice dream'
);

SELECT throws_ok(
  $$INSERT INTO public.user_roles (user_id, role) VALUES ('00000000-0000-0000-0000-000000000002', 'super_admin')$$,
  '42501',
  NULL,
  'Standard user cannot escalate own role'
);

SELECT throws_ok(
  $$INSERT INTO public.subscriptions (user_id, plan_code, store_provider, original_transaction_id, environment, status)
    VALUES ('00000000-0000-0000-0000-000000000002', 'premium', 'apple_app_store', 'fake-tx', 'sandbox', 'active')$$,
  '42501',
  NULL,
  'Client cannot forge active subscription row'
);

SELECT throws_ok(
  $$SELECT public.apply_credit_delta('00000000-0000-0000-0000-000000000002', 999, 'promotion', 'fake-key')$$,
  '42501',
  NULL,
  'Authenticated client cannot invoke apply_credit_delta RPC'
);

-- Switch to Alice: can read own dream
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
SELECT is(
  (SELECT count(*)::int FROM public.dreams WHERE id = '11111111-1111-1111-1111-111111111111'),
  1,
  'Alice can read her own dream'
);

SELECT * FROM finish();
ROLLBACK;
