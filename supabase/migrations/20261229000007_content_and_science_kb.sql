-- DreamGuide Migration 007: Dream Dictionary, Guide, Scientific KB, Revisions, Content Favorites & Collections (Phase B-8)
-- Strictly separates scientific evidence from symbolic/cultural interpretations.
-- Supports multi-language content via *_translations tables (default locale: 'tr').

CREATE TABLE public.content_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  name text NOT NULL,
  organization text NOT NULL,
  author_or_group text NOT NULL,
  source_type text NOT NULL DEFAULT 'reference_web' CHECK (
    source_type IN (
      'peer_reviewed_study',
      'systematic_review',
      'clinical_guideline',
      'institutional_summary',
      'book',
      'reference_web'
    )
  ),
  published_at text CHECK (published_at IS NULL OR published_at ~ '^\d{4}(-\d{2}(-\d{2})?)?$'),
  doi text,
  url text NOT NULL CHECK (url ~ '^https://'),
  access_type text NOT NULL CHECK (access_type IN ('open_access', 'public_domain', 'copyrighted_reference')),
  license_code text,
  license_note text NOT NULL,
  commercial_use_allowed boolean NOT NULL DEFAULT false,
  redistribution_allowed boolean NOT NULL DEFAULT false,
  attribution_required boolean NOT NULL DEFAULT true,
  verification_status text NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('pending', 'verified', 'outdated', 'retracted')),
  last_verified_at date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_content_sources_doi
  ON public.content_sources (lower(doi))
  WHERE doi IS NOT NULL;

CREATE TRIGGER trg_content_sources_updated_at
  BEFORE UPDATE ON public.content_sources
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.scientific_facts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  slug text NOT NULL UNIQUE,
  evidence_level text NOT NULL CHECK (
    evidence_level IN (
      'clinical_guideline',
      'systematic_review',
      'peer_reviewed_study',
      'institutional_summary',
      'exploratory_hypothesis'
    )
  ),
  primary_source_id uuid NOT NULL REFERENCES public.content_sources(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
  last_verified_at date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_scientific_facts_updated_at
  BEFORE UPDATE ON public.scientific_facts
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.scientific_fact_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fact_id uuid NOT NULL REFERENCES public.scientific_facts(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  title text NOT NULL,
  description text NOT NULL,
  limitations_note text,
  search_tsv tsvector GENERATED ALWAYS AS (
    to_tsvector('turkish', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) STORED,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fact_id, locale)
);

CREATE INDEX idx_scientific_fact_tr_search
  ON public.scientific_fact_translations USING gin (search_tsv);

CREATE TRIGGER trg_scientific_fact_tr_updated_at
  BEFORE UPDATE ON public.scientific_fact_translations
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.guide_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  slug text NOT NULL UNIQUE,
  icon text NOT NULL,
  tone text NOT NULL CHECK (tone IN ('lavender', 'peach', 'mist')),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_guide_categories_updated_at
  BEFORE UPDATE ON public.guide_categories
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.guide_category_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.guide_categories(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  title text NOT NULL,
  description text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, locale)
);

CREATE TABLE public.guide_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  slug text NOT NULL UNIQUE,
  category_id uuid NOT NULL REFERENCES public.guide_categories(id) ON DELETE RESTRICT,
  content_kind text NOT NULL CHECK (content_kind IN ('science', 'guide', 'interpretive')),
  cover_image_path text,
  reading_time_minutes smallint NOT NULL CHECK (reading_time_minutes >= 1),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
  published_at timestamptz,
  last_reviewed_at date NOT NULL DEFAULT CURRENT_DATE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_guide_articles_cat_status
  ON public.guide_articles (category_id, status, published_at DESC);

CREATE INDEX idx_guide_articles_kind_status
  ON public.guide_articles (content_kind, status);

CREATE TRIGGER trg_guide_articles_updated_at
  BEFORE UPDATE ON public.guide_articles
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.guide_article_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  title text NOT NULL,
  summary text NOT NULL,
  sections jsonb NOT NULL CHECK (jsonb_typeof(sections) = 'array' AND jsonb_array_length(sections) >= 1),
  key_takeaways text[] NOT NULL DEFAULT '{}',
  evidence_summary text,
  disclaimer text,
  search_tsv tsvector GENERATED ALWAYS AS (
    to_tsvector('turkish', coalesce(title, '') || ' ' || coalesce(summary, ''))
  ) STORED,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (article_id, locale)
);

CREATE INDEX idx_guide_article_tr_search
  ON public.guide_article_translations USING gin (search_tsv);

CREATE OR REPLACE FUNCTION public.tg_validate_interpretive_disclaimer()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_kind text;
BEGIN
  SELECT content_kind INTO v_kind FROM public.guide_articles WHERE id = NEW.article_id;
  IF v_kind = 'interpretive' AND (NEW.disclaimer IS NULL OR char_length(btrim(NEW.disclaimer)) = 0) THEN
    RAISE EXCEPTION 'Interpretive guide articles must include a non-empty disclaimer.'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guide_article_tr_disclaimer
  BEFORE INSERT OR UPDATE ON public.guide_article_translations
  FOR EACH ROW EXECUTE FUNCTION public.tg_validate_interpretive_disclaimer();

CREATE TRIGGER trg_guide_article_tr_updated_at
  BEFORE UPDATE ON public.guide_article_translations
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.symbol_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  icon text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.symbol_category_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol_category_id uuid NOT NULL REFERENCES public.symbol_categories(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  title text NOT NULL,
  description text,
  UNIQUE (symbol_category_id, locale)
);

CREATE TABLE public.dream_symbols (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key text UNIQUE,
  slug text NOT NULL UNIQUE,
  cover_image_path text,
  reading_time_minutes smallint NOT NULL DEFAULT 2 CHECK (reading_time_minutes >= 1),
  status text NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
  last_reviewed_at date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_dream_symbols_updated_at
  BEFORE UPDATE ON public.dream_symbols
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.dream_symbol_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  term text NOT NULL,
  short_summary text NOT NULL,
  general_description text NOT NULL,
  symbolic_associations text[] NOT NULL DEFAULT '{}',
  reflection_questions text[] NOT NULL DEFAULT '{}',
  scientific_note text NOT NULL,
  disclaimer text NOT NULL CHECK (char_length(btrim(disclaimer)) > 0),
  search_tsv tsvector GENERATED ALWAYS AS (
    to_tsvector('turkish', coalesce(term, '') || ' ' || coalesce(short_summary, '') || ' ' || coalesce(general_description, ''))
  ) STORED,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (symbol_id, locale)
);

CREATE INDEX idx_dream_symbol_tr_search
  ON public.dream_symbol_translations USING gin (search_tsv);

CREATE TABLE public.dream_symbol_contexts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  context_label text NOT NULL,
  possible_meaning text NOT NULL,
  emotional_tone text REFERENCES public.emotions(code) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE INDEX idx_dream_symbol_contexts_lookup
  ON public.dream_symbol_contexts (symbol_id, locale, sort_order);

CREATE TABLE public.dream_symbol_cultural_perspectives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  region_or_tradition text NOT NULL,
  note text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE INDEX idx_dream_symbol_cultural_lookup
  ON public.dream_symbol_cultural_perspectives (symbol_id, locale, sort_order);

CREATE TABLE public.content_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.content_tag_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tag_id uuid NOT NULL REFERENCES public.content_tags(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  label text NOT NULL,
  UNIQUE (tag_id, locale)
);

-- Separate relational junction tables for strong FK integrity & clean PostgREST joins
CREATE TABLE public.dream_symbol_category_links (
  symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  symbol_category_id uuid NOT NULL REFERENCES public.symbol_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (symbol_id, symbol_category_id)
);

CREATE TABLE public.dream_symbol_relations (
  symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  related_symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  CHECK (symbol_id <> related_symbol_id),
  PRIMARY KEY (symbol_id, related_symbol_id)
);

CREATE TABLE public.guide_article_relations (
  article_id uuid NOT NULL REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  related_article_id uuid NOT NULL REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  CHECK (article_id <> related_article_id),
  PRIMARY KEY (article_id, related_article_id)
);

CREATE TABLE public.guide_article_symbols (
  article_id uuid NOT NULL REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, symbol_id)
);

CREATE TABLE public.guide_article_tags (
  article_id uuid NOT NULL REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.content_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, tag_id)
);

CREATE TABLE public.scientific_fact_tags (
  fact_id uuid NOT NULL REFERENCES public.scientific_facts(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.content_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (fact_id, tag_id)
);

CREATE TABLE public.guide_article_sources (
  article_id uuid NOT NULL REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.content_sources(id) ON DELETE RESTRICT,
  PRIMARY KEY (article_id, source_id)
);

CREATE TABLE public.guide_article_science_facts (
  article_id uuid NOT NULL REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  fact_id uuid NOT NULL REFERENCES public.scientific_facts(id) ON DELETE RESTRICT,
  PRIMARY KEY (article_id, fact_id)
);

CREATE TABLE public.dream_symbol_sources (
  symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.content_sources(id) ON DELETE RESTRICT,
  PRIMARY KEY (symbol_id, source_id)
);

CREATE TABLE public.dream_symbol_science_facts (
  symbol_id uuid NOT NULL REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  fact_id uuid NOT NULL REFERENCES public.scientific_facts(id) ON DELETE RESTRICT,
  PRIMARY KEY (symbol_id, fact_id)
);

-- Unified immutable revision history for editorial CMS
CREATE TABLE public.content_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (
    entity_type IN ('guide_article', 'dream_symbol', 'scientific_fact', 'content_source')
  ),
  entity_id uuid NOT NULL,
  locale text,
  version_number integer NOT NULL CHECK (version_number >= 1),
  change_summary text,
  snapshot jsonb NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_content_revisions_version
  ON public.content_revisions (entity_type, entity_id, COALESCE(locale, '_'), version_number);

CREATE INDEX idx_content_revisions_lookup
  ON public.content_revisions (entity_type, entity_id, created_at DESC);

CREATE TRIGGER trg_content_revisions_immutable
  BEFORE UPDATE OR DELETE ON public.content_revisions
  FOR EACH ROW EXECUTE FUNCTION public.tg_reject_mutation();

-- Favorites & user collections (exclusive-arc FK design)
CREATE TABLE public.content_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  symbol_id uuid REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  article_id uuid REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  science_fact_id uuid REFERENCES public.scientific_facts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(symbol_id, article_id, science_fact_id) = 1)
);

CREATE UNIQUE INDEX idx_content_fav_symbol ON public.content_favorites (user_id, symbol_id) WHERE symbol_id IS NOT NULL;
CREATE UNIQUE INDEX idx_content_fav_article ON public.content_favorites (user_id, article_id) WHERE article_id IS NOT NULL;
CREATE UNIQUE INDEX idx_content_fav_fact ON public.content_favorites (user_id, science_fact_id) WHERE science_fact_id IS NOT NULL;

CREATE TABLE public.user_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 80),
  description text CHECK (description IS NULL OR char_length(description) <= 300),
  cover_tone text NOT NULL DEFAULT 'lavender' CHECK (cover_tone IN ('lavender', 'peach', 'mist')),
  sync_version bigint NOT NULL DEFAULT nextval('public.sync_version_seq'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TRIGGER trg_user_collections_sync
  BEFORE INSERT OR UPDATE ON public.user_collections
  FOR EACH ROW EXECUTE FUNCTION public.tg_bump_sync_version();

CREATE TABLE public.collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.user_collections(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  dream_id uuid REFERENCES public.dreams(id) ON DELETE CASCADE,
  symbol_id uuid REFERENCES public.dream_symbols(id) ON DELETE CASCADE,
  article_id uuid REFERENCES public.guide_articles(id) ON DELETE CASCADE,
  science_fact_id uuid REFERENCES public.scientific_facts(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(dream_id, symbol_id, article_id, science_fact_id) = 1)
);

CREATE INDEX idx_collection_items_collection
  ON public.collection_items (collection_id, sort_order);

-- Row Level Security for Content & Collections
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'content_sources', 'scientific_facts', 'scientific_fact_translations',
    'guide_categories', 'guide_category_translations', 'guide_articles',
    'guide_article_translations', 'symbol_categories', 'symbol_category_translations',
    'dream_symbols', 'dream_symbol_translations', 'dream_symbol_contexts',
    'dream_symbol_cultural_perspectives', 'content_tags', 'content_tag_translations',
    'dream_symbol_category_links', 'dream_symbol_relations', 'guide_article_relations',
    'guide_article_symbols', 'guide_article_tags', 'scientific_fact_tags',
    'guide_article_sources', 'guide_article_science_facts', 'dream_symbol_sources',
    'dream_symbol_science_facts', 'content_revisions', 'content_favorites',
    'user_collections', 'collection_items'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- Public read / editor write helpers
CREATE POLICY content_sources_read ON public.content_sources FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY content_sources_write ON public.content_sources FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY scientific_facts_read ON public.scientific_facts FOR SELECT TO anon, authenticated USING (status = 'published' OR public.has_role('editor'));
CREATE POLICY scientific_facts_write ON public.scientific_facts FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY scientific_fact_tr_read ON public.scientific_fact_translations FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.scientific_facts f WHERE f.id = fact_id AND (f.status = 'published' OR public.has_role('editor'))));
CREATE POLICY scientific_fact_tr_write ON public.scientific_fact_translations FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY guide_categories_read ON public.guide_categories FOR SELECT TO anon, authenticated USING (is_active = true OR public.has_role('editor'));
CREATE POLICY guide_categories_write ON public.guide_categories FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY guide_category_tr_read ON public.guide_category_translations FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.guide_categories c WHERE c.id = category_id AND (c.is_active = true OR public.has_role('editor'))));
CREATE POLICY guide_category_tr_write ON public.guide_category_translations FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY guide_articles_read ON public.guide_articles FOR SELECT TO anon, authenticated USING (status = 'published' OR public.has_role('editor'));
CREATE POLICY guide_articles_write ON public.guide_articles FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY guide_article_tr_read ON public.guide_article_translations FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.guide_articles a WHERE a.id = article_id AND (a.status = 'published' OR public.has_role('editor'))));
CREATE POLICY guide_article_tr_write ON public.guide_article_translations FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY symbol_categories_read ON public.symbol_categories FOR SELECT TO anon, authenticated USING (is_active = true OR public.has_role('editor'));
CREATE POLICY symbol_categories_write ON public.symbol_categories FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY symbol_category_tr_read ON public.symbol_category_translations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY symbol_category_tr_write ON public.symbol_category_translations FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY dream_symbols_read ON public.dream_symbols FOR SELECT TO anon, authenticated USING (status = 'published' OR public.has_role('editor'));
CREATE POLICY dream_symbols_write ON public.dream_symbols FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY dream_symbol_tr_read ON public.dream_symbol_translations FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.dream_symbols s WHERE s.id = symbol_id AND (s.status = 'published' OR public.has_role('editor'))));
CREATE POLICY dream_symbol_tr_write ON public.dream_symbol_translations FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY dream_symbol_ctx_read ON public.dream_symbol_contexts FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.dream_symbols s WHERE s.id = symbol_id AND (s.status = 'published' OR public.has_role('editor'))));
CREATE POLICY dream_symbol_ctx_write ON public.dream_symbol_contexts FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY dream_symbol_cult_read ON public.dream_symbol_cultural_perspectives FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.dream_symbols s WHERE s.id = symbol_id AND (s.status = 'published' OR public.has_role('editor'))));
CREATE POLICY dream_symbol_cult_write ON public.dream_symbol_cultural_perspectives FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY content_tags_read ON public.content_tags FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY content_tags_write ON public.content_tags FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

CREATE POLICY content_tag_tr_read ON public.content_tag_translations FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY content_tag_tr_write ON public.content_tag_translations FOR ALL TO authenticated USING (public.has_role('editor')) WITH CHECK (public.has_role('editor'));

-- Junction table read/write policies
DO $$
DECLARE
  jtbl text;
BEGIN
  FOREACH jtbl IN ARRAY ARRAY[
    'dream_symbol_category_links', 'dream_symbol_relations', 'guide_article_relations',
    'guide_article_symbols', 'guide_article_tags', 'scientific_fact_tags',
    'guide_article_sources', 'guide_article_science_facts', 'dream_symbol_sources',
    'dream_symbol_science_facts'
  ] LOOP
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true);', jtbl || '_read', jtbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.has_role(''editor'')) WITH CHECK (public.has_role(''editor''));', jtbl || '_write', jtbl);
  END LOOP;
END $$;

CREATE POLICY content_revisions_read_editor ON public.content_revisions
  FOR SELECT TO authenticated USING (public.has_role('editor'));

CREATE POLICY content_favorites_all_own ON public.content_favorites
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY user_collections_all_own ON public.user_collections
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY collection_items_all_own ON public.collection_items
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.user_collections c WHERE c.id = collection_id AND c.user_id = (SELECT auth.uid())
    )
    AND (
      dream_id IS NULL OR EXISTS (
        SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid())
      )
    )
  );
