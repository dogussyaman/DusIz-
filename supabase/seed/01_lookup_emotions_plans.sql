-- DreamGuide Seed 01: Canonical emotions, plans, draft usage limits & public system settings
-- Idempotent: safe to run multiple times across dev/staging/prod.

INSERT INTO public.emotions (code, polarity, labels, is_core_mood, sort_order, is_active)
VALUES
  ('calm',       'positive', '{"tr":"Huzurlu","en":"Calm"}'::jsonb,          true,  1, true),
  ('curious',    'positive', '{"tr":"Meraklı","en":"Curious"}'::jsonb,       true,  2, true),
  ('joyful',     'positive', '{"tr":"Neşeli","en":"Joyful"}'::jsonb,         true,  3, true),
  ('anxious',    'negative', '{"tr":"Kaygılı","en":"Anxious"}'::jsonb,       true,  4, true),
  ('mysterious', 'neutral',  '{"tr":"Gizemli","en":"Mysterious"}'::jsonb,    true,  5, true),
  ('reflective', 'neutral',  '{"tr":"Düşünceli","en":"Reflective"}'::jsonb,  true,  6, true),
  ('unsettling', 'negative', '{"tr":"Tedirgin","en":"Unsettling"}'::jsonb,   true,  7, true),
  ('nostalgic',  'neutral',  '{"tr":"Nostaljik","en":"Nostalgic"}'::jsonb,   false, 8, true),
  ('hopeful',    'positive', '{"tr":"Umutlu","en":"Hopeful"}'::jsonb,        false, 9, true),
  ('sad',        'negative', '{"tr":"Hüzünlü","en":"Sad"}'::jsonb,           false, 10, true),
  ('angry',      'negative', '{"tr":"Öfkeli","en":"Angry"}'::jsonb,          false, 11, true),
  ('peaceful',   'positive', '{"tr":"Dingin","en":"Peaceful"}'::jsonb,       false, 12, true)
ON CONFLICT (code) DO UPDATE SET
  polarity = EXCLUDED.polarity,
  labels = EXCLUDED.labels,
  is_core_mood = EXCLUDED.is_core_mood,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

INSERT INTO public.plans (code, labels, rank, is_active)
VALUES
  ('free',    '{"tr":"Ücretsiz","en":"Free"}'::jsonb,    0, true),
  ('premium', '{"tr":"Premium","en":"Premium"}'::jsonb,  1, true)
ON CONFLICT (code) DO UPDATE SET
  labels = EXCLUDED.labels,
  rank = EXCLUDED.rank,
  is_active = EXCLUDED.is_active;

-- Initial draft quota placeholders (final pricing/limits remain configurable in DB)
INSERT INTO public.usage_limits (plan_code, feature_key, period_unit, max_count)
VALUES
  ('free',    'ai_analysis_standard',      'month', 3),
  ('free',    'ai_analysis_deep',          'month', 0),
  ('free',    'voice_transcription_mins',  'month', 5),
  ('premium', 'ai_analysis_standard',      'month', 60),
  ('premium', 'ai_analysis_deep',          'month', 30),
  ('premium', 'voice_transcription_mins',  'month', 120)
ON CONFLICT (plan_code, feature_key, period_unit) DO UPDATE SET
  max_count = EXCLUDED.max_count;

INSERT INTO public.system_settings (key, value_json, is_public, description)
VALUES
  ('app.default_locale',          '"tr"'::jsonb,   true,  'Varsayılan uygulama dili'),
  ('app.min_supported_version',   '"0.1.0"'::jsonb, true, 'Desteklenen en düşük mobil uygulama sürümü'),
  ('rag.enabled',                 'false'::jsonb,  false, 'B-9 fazında pgvector RAG aramasını açar'),
  ('ai.default_provider',         '"google_gemini"'::jsonb, false, 'Varsayılan AI sağlayıcısı'),
  ('ai.max_retries',              '3'::jsonb,      false, 'Geçici AI hatalarında en fazla yeniden deneme sayısı'),
  ('account.deletion_grace_days', '30'::jsonb,     true,  'Hesap silme bekleme süresi (gün)')
ON CONFLICT (key) DO UPDATE SET
  value_json = EXCLUDED.value_json,
  is_public = EXCLUDED.is_public,
  description = EXCLUDED.description;

-- Default Turkish notification templates
INSERT INTO public.notification_templates (template_key, locale, channel, category, title_template, body_template, is_active)
VALUES
  ('morning_dream_reminder', 'tr', 'push', 'dream_reminder',
   'Günaydın, rüyanı hatırlıyor musun?',
   'Unutmadan birkaç cümleyle rüya günlüğüne kaydedebilirsin.', true),
  ('analysis_ready', 'tr', 'push', 'analysis_ready',
   'Rüya analizin hazır',
   '{{dream_title}} başlıklı rüyan için sembolik analiz oluşturuldu.', true),
  ('weekly_insight_ready', 'tr', 'in_app', 'weekly_insight',
   'Haftalık rüya özetin hazır',
   'Son 7 gündeki duygu dengen ve tekrar eden temalarını keşfet.', true)
ON CONFLICT (template_key, locale, channel) DO UPDATE SET
  title_template = EXCLUDED.title_template,
  body_template = EXCLUDED.body_template,
  is_active = EXCLUDED.is_active;
