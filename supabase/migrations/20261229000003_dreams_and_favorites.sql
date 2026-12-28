-- DreamGuide Migration 003: Core dreams, canonical emotions, and favorites
-- Preserves project rule: dreams table intentionally has NO is_favorite column.
-- Favorite state is always derived from dream_favorites to prevent drift.

CREATE TABLE public.emotions (
  code text PRIMARY KEY CHECK (code ~ '^[a-z0-9_]{2,32}$'),
  polarity text NOT NULL CHECK (polarity IN ('positive', 'neutral', 'negative')),
  labels jsonb NOT NULL,
  is_core_mood boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE public.dreams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 20000),
  dream_date date NOT NULL DEFAULT CURRENT_DATE,
  primary_mood text REFERENCES public.emotions(code) ON DELETE SET NULL,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  lucidity_level smallint CHECK (lucidity_level IS NULL OR lucidity_level BETWEEN 0 AND 3),
  sleep_quality smallint CHECK (sleep_quality IS NULL OR sleep_quality BETWEEN 1 AND 5),
  visibility text NOT NULL DEFAULT 'private'
    CHECK (visibility IN ('private', 'anonymous_community', 'friends')),
  is_archived boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  client_updated_at timestamptz,
  sync_version bigint NOT NULL DEFAULT nextval('public.sync_version_seq'),
  search_tsv tsvector GENERATED ALWAYS AS (
    to_tsvector('turkish', coalesce(title, '') || ' ' || coalesce(content, ''))
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX idx_dreams_user_date
  ON public.dreams (user_id, dream_date DESC, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_dreams_user_archived
  ON public.dreams (user_id, is_archived, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_dreams_user_sync
  ON public.dreams (user_id, sync_version);

CREATE INDEX idx_dreams_search_tsv
  ON public.dreams USING gin (search_tsv);

CREATE TRIGGER trg_dreams_sync
  BEFORE INSERT OR UPDATE ON public.dreams
  FOR EACH ROW EXECUTE FUNCTION public.tg_bump_sync_version();

CREATE TABLE public.dream_favorites (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  dream_id uuid NOT NULL REFERENCES public.dreams(id) ON DELETE CASCADE,
  sync_version bigint NOT NULL DEFAULT nextval('public.sync_version_seq'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  PRIMARY KEY (user_id, dream_id)
);

CREATE INDEX idx_dream_favorites_user_sync
  ON public.dream_favorites (user_id, sync_version);

CREATE INDEX idx_dream_favorites_dream_id
  ON public.dream_favorites (dream_id);

CREATE TRIGGER trg_dream_favorites_sync
  BEFORE INSERT OR UPDATE ON public.dream_favorites
  FOR EACH ROW EXECUTE FUNCTION public.tg_bump_sync_version();
