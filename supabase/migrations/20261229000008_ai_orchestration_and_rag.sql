-- DreamGuide Migration 008: Provider-agnostic AI Orchestration, 1:N Analyses, RAG & Insights (Phase B-9)
-- Security rules:
-- - Mobile clients NEVER call AI providers directly.
-- - Raw dream text is NEVER stored in ai_requests logs.
-- - Past dream_analyses are immutable (1:N per dream) and preserve exact model/prompt/citation lineage.

CREATE TABLE public.ai_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9_-]{2,40}$'),
  display_name text NOT NULL,
  api_base_url text,
  is_enabled boolean NOT NULL DEFAULT false,
  supports_structured_output boolean NOT NULL DEFAULT true,
  supports_embeddings boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_ai_providers_updated_at
  BEFORE UPDATE ON public.ai_providers
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.ai_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.ai_providers(id) ON DELETE RESTRICT,
  model_code text NOT NULL,
  display_name text NOT NULL,
  modality text NOT NULL CHECK (modality IN ('text', 'audio_stt', 'embedding', 'multimodal')),
  context_window_tokens integer,
  input_cost_per_1m_usd numeric(10, 4) NOT NULL DEFAULT 0 CHECK (input_cost_per_1m_usd >= 0),
  output_cost_per_1m_usd numeric(10, 4) NOT NULL DEFAULT 0 CHECK (output_cost_per_1m_usd >= 0),
  capabilities jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT false,
  is_default_for_modality boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider_id, model_code)
);

CREATE UNIQUE INDEX idx_ai_models_default_modality
  ON public.ai_models (modality)
  WHERE is_default_for_modality = true;

CREATE TRIGGER trg_ai_models_updated_at
  BEFORE UPDATE ON public.ai_models
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.ai_analysis_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  labels jsonb NOT NULL,
  descriptions jsonb NOT NULL DEFAULT '{}'::jsonb,
  requires_premium boolean NOT NULL DEFAULT false,
  credit_cost integer NOT NULL DEFAULT 1 CHECK (credit_cost >= 0),
  default_model_id uuid REFERENCES public.ai_models(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE public.ai_prompt_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_type_id uuid REFERENCES public.ai_analysis_types(id) ON DELETE RESTRICT,
  template_key text NOT NULL,
  version_number integer NOT NULL CHECK (version_number >= 1),
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  system_prompt text NOT NULL,
  user_prompt_template text NOT NULL,
  response_schema_version text NOT NULL DEFAULT 'v1',
  response_schema jsonb NOT NULL,
  temperature numeric(3, 2) CHECK (temperature IS NULL OR temperature BETWEEN 0 AND 2),
  max_output_tokens integer CHECK (max_output_tokens IS NULL OR max_output_tokens > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'deprecated')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (template_key, version_number, locale)
);

CREATE UNIQUE INDEX idx_ai_prompt_one_active
  ON public.ai_prompt_versions (template_key, locale)
  WHERE status = 'active';

CREATE TABLE public.ai_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  dream_id uuid REFERENCES public.dreams(id) ON DELETE SET NULL,
  analysis_type_id uuid NOT NULL REFERENCES public.ai_analysis_types(id) ON DELETE RESTRICT,
  provider_id uuid NOT NULL REFERENCES public.ai_providers(id) ON DELETE RESTRICT,
  model_id uuid NOT NULL REFERENCES public.ai_models(id) ON DELETE RESTRICT,
  prompt_version_id uuid NOT NULL REFERENCES public.ai_prompt_versions(id) ON DELETE RESTRICT,
  idempotency_key text NOT NULL UNIQUE,
  request_locale text NOT NULL DEFAULT 'tr' CHECK (request_locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'processing', 'succeeded', 'failed', 'cancelled', 'rate_limited')),
  attempt_count smallint NOT NULL DEFAULT 1 CHECK (attempt_count >= 1),
  max_attempts smallint NOT NULL DEFAULT 3 CHECK (max_attempts >= 1),
  input_tokens integer NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens integer NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  total_tokens integer GENERATED ALWAYS AS (input_tokens + output_tokens) STORED,
  estimated_cost_usd numeric(12, 6) NOT NULL DEFAULT 0 CHECK (estimated_cost_usd >= 0),
  latency_ms integer CHECK (latency_ms IS NULL OR latency_ms >= 0),
  credits_charged integer NOT NULL DEFAULT 0 CHECK (credits_charged >= 0),
  error_code text,
  error_message_safe text,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX idx_ai_requests_user ON public.ai_requests (user_id, created_at DESC);
CREATE INDEX idx_ai_requests_dream ON public.ai_requests (dream_id) WHERE dream_id IS NOT NULL;
CREATE INDEX idx_ai_requests_active ON public.ai_requests (status, created_at) WHERE status IN ('queued', 'processing');

-- RAG knowledge chunk store. Vector column is enabled automatically when pgvector is available.
CREATE TABLE public.knowledge_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  epistemic_category text NOT NULL CHECK (epistemic_category IN ('symbolic', 'educational', 'scientific')),
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  article_id uuid REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  symbol_id uuid REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  science_fact_id uuid REFERENCES public.scientific_facts(id) ON DELETE CASCADE,
  source_id uuid REFERENCES public.content_sources(id) ON DELETE SET NULL,
  chunk_index integer NOT NULL CHECK (chunk_index >= 0),
  content_text text NOT NULL,
  content_checksum text NOT NULL,
  token_count integer,
  embedding_model text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(article_id, symbol_id, science_fact_id) = 1)
);

CREATE INDEX idx_knowledge_chunks_filter
  ON public.knowledge_chunks (epistemic_category, locale, is_active);

CREATE INDEX idx_knowledge_chunks_metadata
  ON public.knowledge_chunks USING gin (metadata);

CREATE TRIGGER trg_knowledge_chunks_updated_at
  BEFORE UPDATE ON public.knowledge_chunks
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
    CREATE EXTENSION IF NOT EXISTS vector;
    ALTER TABLE public.knowledge_chunks ADD COLUMN IF NOT EXISTS embedding vector(1536);
  END IF;
END $$;

-- 1:N immutable dream analyses (multiple analyses per dream preserved over time)
CREATE TABLE public.dream_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dream_id uuid NOT NULL REFERENCES public.dreams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ai_request_id uuid UNIQUE REFERENCES public.ai_requests(id) ON DELETE SET NULL,
  analysis_type_id uuid NOT NULL REFERENCES public.ai_analysis_types(id) ON DELETE RESTRICT,
  parent_analysis_id uuid REFERENCES public.dream_analyses(id) ON DELETE SET NULL,
  version_number integer NOT NULL CHECK (version_number >= 1),
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  provider_code text NOT NULL,
  model_code text NOT NULL,
  prompt_version_id uuid NOT NULL REFERENCES public.ai_prompt_versions(id) ON DELETE RESTRICT,
  summary text NOT NULL,
  interpretation text NOT NULL,
  scientific_context_note text,
  reflection_questions text[] NOT NULL DEFAULT '{}',
  disclaimer text NOT NULL CHECK (char_length(btrim(disclaimer)) > 0),
  is_latest_for_type boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (dream_id, analysis_type_id, version_number)
);

CREATE INDEX idx_dream_analyses_dream ON public.dream_analyses (dream_id, created_at DESC);
CREATE INDEX idx_dream_analyses_user ON public.dream_analyses (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.tg_sync_analysis_owner()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_owner uuid;
BEGIN
  SELECT user_id INTO v_owner FROM public.dreams WHERE id = NEW.dream_id;
  IF v_owner IS NULL OR v_owner <> NEW.user_id THEN
    RAISE EXCEPTION 'dream_analyses.user_id must match parent dreams.user_id.'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_dream_analyses_owner
  BEFORE INSERT ON public.dream_analyses
  FOR EACH ROW EXECUTE FUNCTION public.tg_sync_analysis_owner();

CREATE TRIGGER trg_dream_analyses_no_update
  BEFORE UPDATE ON public.dream_analyses
  FOR EACH ROW EXECUTE FUNCTION public.tg_reject_mutation();

CREATE TABLE public.dream_analysis_symbols (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id uuid NOT NULL REFERENCES public.dream_analyses(id) ON DELETE CASCADE,
  symbol_id uuid REFERENCES public.dream_symbols(id) ON DELETE SET NULL,
  raw_name text NOT NULL,
  normalized_name text GENERATED ALWAYS AS (lower(btrim(raw_name))) STORED,
  explanation text NOT NULL,
  confidence numeric(4, 3) CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  salience_rank smallint NOT NULL DEFAULT 1
);

CREATE INDEX idx_dream_analysis_symbols_analysis ON public.dream_analysis_symbols (analysis_id, salience_rank);
CREATE INDEX idx_dream_analysis_symbols_norm ON public.dream_analysis_symbols (normalized_name);
CREATE INDEX idx_dream_analysis_symbols_dict ON public.dream_analysis_symbols (symbol_id) WHERE symbol_id IS NOT NULL;

CREATE TABLE public.dream_analysis_themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id uuid NOT NULL REFERENCES public.dream_analyses(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('emotion', 'theme')),
  label text NOT NULL,
  normalized_key text GENERATED ALWAYS AS (lower(btrim(label))) STORED,
  emotion_code text REFERENCES public.emotions(code) ON DELETE SET NULL,
  intensity_score numeric(4, 3) CHECK (intensity_score IS NULL OR intensity_score BETWEEN 0 AND 1)
);

CREATE INDEX idx_dream_analysis_themes_analysis ON public.dream_analysis_themes (analysis_id, kind);
CREATE INDEX idx_dream_analysis_themes_key ON public.dream_analysis_themes (kind, normalized_key);

CREATE TABLE public.dream_analysis_citations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id uuid NOT NULL REFERENCES public.dream_analyses(id) ON DELETE CASCADE,
  epistemic_category text NOT NULL CHECK (epistemic_category IN ('symbolic', 'educational', 'scientific')),
  symbol_id uuid REFERENCES public.dream_symbols(id) ON DELETE SET NULL,
  article_id uuid REFERENCES public.guide_articles(id) ON DELETE SET NULL,
  science_fact_id uuid REFERENCES public.scientific_facts(id) ON DELETE SET NULL,
  source_id uuid REFERENCES public.content_sources(id) ON DELETE SET NULL,
  chunk_id uuid REFERENCES public.knowledge_chunks(id) ON DELETE SET NULL,
  relevance_score numeric(5, 4),
  citation_note text,
  CHECK (num_nonnulls(symbol_id, article_id, science_fact_id, source_id) >= 1)
);

CREATE INDEX idx_dream_analysis_citations_analysis
  ON public.dream_analysis_citations (analysis_id, epistemic_category);

CREATE TABLE public.analysis_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id uuid NOT NULL REFERENCES public.dream_analyses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating smallint CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  is_helpful boolean,
  issue_category text CHECK (
    issue_category IS NULL OR issue_category IN ('inaccurate', 'too_generic', 'tone', 'safety_concern', 'language', 'other')
  ),
  comment text CHECK (comment IS NULL OR char_length(comment) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (analysis_id, user_id)
);

-- Personal analytics snapshots and generated insights
CREATE TABLE public.user_insight_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_type text NOT NULL CHECK (period_type IN ('week', 'month', 'quarter', 'year')),
  period_start date NOT NULL,
  period_end date NOT NULL CHECK (period_end >= period_start),
  dream_count integer NOT NULL DEFAULT 0 CHECK (dream_count >= 0),
  metrics jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, period_type, period_start)
);

CREATE TABLE public.user_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  insight_type text NOT NULL CHECK (
    insight_type IN ('recurring_symbol', 'mood_shift', 'theme_trend', 'journaling_streak', 'reflection_prompt')
  ),
  epistemic_category text NOT NULL CHECK (epistemic_category IN ('statistical', 'symbolic', 'educational')),
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  title text NOT NULL,
  body text NOT NULL,
  supporting_dream_ids uuid[] NOT NULL DEFAULT '{}',
  ai_request_id uuid REFERENCES public.ai_requests(id) ON DELETE SET NULL,
  is_dismissed boolean NOT NULL DEFAULT false,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_insights_user ON public.user_insights (user_id, is_dismissed, created_at DESC);

-- Row Level Security
ALTER TABLE public.ai_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_analysis_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prompt_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_analysis_symbols ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_analysis_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_analysis_citations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_insight_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY ai_providers_admin ON public.ai_providers FOR ALL TO authenticated USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));
CREATE POLICY ai_models_admin ON public.ai_models FOR ALL TO authenticated USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));
CREATE POLICY ai_analysis_types_read ON public.ai_analysis_types FOR SELECT TO authenticated USING (is_active = true OR public.has_role('admin'));
CREATE POLICY ai_analysis_types_admin ON public.ai_analysis_types FOR ALL TO authenticated USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));
CREATE POLICY ai_prompt_versions_admin_read ON public.ai_prompt_versions FOR SELECT TO authenticated USING (public.has_role('admin'));
CREATE POLICY ai_prompt_versions_admin_insert ON public.ai_prompt_versions FOR INSERT TO authenticated WITH CHECK (public.has_role('admin'));

-- ai_requests: users see their own telemetry; inserts/updates happen strictly via Edge Functions
CREATE POLICY ai_requests_select_own_or_admin ON public.ai_requests FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));

CREATE POLICY knowledge_chunks_staff ON public.knowledge_chunks FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

-- dream_analyses: strictly owner-only SELECT; writes strictly via service_role Edge Functions
CREATE POLICY dream_analyses_select_own ON public.dream_analyses FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY dream_analysis_symbols_select_own ON public.dream_analysis_symbols FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.dream_analyses a WHERE a.id = analysis_id AND a.user_id = (SELECT auth.uid())));

CREATE POLICY dream_analysis_themes_select_own ON public.dream_analysis_themes FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.dream_analyses a WHERE a.id = analysis_id AND a.user_id = (SELECT auth.uid())));

CREATE POLICY dream_analysis_citations_select_own ON public.dream_analysis_citations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.dream_analyses a WHERE a.id = analysis_id AND a.user_id = (SELECT auth.uid())));

CREATE POLICY analysis_feedback_all_own ON public.analysis_feedback FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (SELECT 1 FROM public.dream_analyses a WHERE a.id = analysis_id AND a.user_id = (SELECT auth.uid()))
  );

CREATE POLICY user_insight_snapshots_select_own ON public.user_insight_snapshots FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY user_insights_select_own ON public.user_insights FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY user_insights_dismiss_own ON public.user_insights FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
