-- DreamGuide Migration 006: Extended dream journal tables (Phase B-7)
-- Adds multi-emotion tracking, notes, user tags, people/places, and attachments.

CREATE TABLE public.dream_emotions (
  dream_id uuid NOT NULL REFERENCES public.dreams(id) ON DELETE CASCADE,
  emotion_code text NOT NULL REFERENCES public.emotions(code) ON DELETE RESTRICT,
  intensity smallint NOT NULL DEFAULT 3 CHECK (intensity BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (dream_id, emotion_code)
);

CREATE INDEX idx_dream_emotions_code ON public.dream_emotions (emotion_code);

CREATE TABLE public.dream_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dream_id uuid NOT NULL REFERENCES public.dreams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 5000),
  sync_version bigint NOT NULL DEFAULT nextval('public.sync_version_seq'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX idx_dream_notes_dream
  ON public.dream_notes (dream_id, created_at ASC)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_dream_notes_user_sync
  ON public.dream_notes (user_id, sync_version);

CREATE TRIGGER trg_dream_notes_sync
  BEFORE INSERT OR UPDATE ON public.dream_notes
  FOR EACH ROW EXECUTE FUNCTION public.tg_bump_sync_version();

CREATE TABLE public.user_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 40),
  normalized_name text GENERATED ALWAYS AS (lower(btrim(name))) STORED,
  color_token text CHECK (
    color_token IS NULL OR color_token IN ('lavender', 'peach', 'mist', 'coral', 'gold')
  ),
  sync_version bigint NOT NULL DEFAULT nextval('public.sync_version_seq'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX idx_user_tags_unique_active
  ON public.user_tags (user_id, normalized_name)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_user_tags_user_sync ON public.user_tags (user_id, sync_version);

CREATE TRIGGER trg_user_tags_sync
  BEFORE INSERT OR UPDATE ON public.user_tags
  FOR EACH ROW EXECUTE FUNCTION public.tg_bump_sync_version();

CREATE TABLE public.dream_tags (
  dream_id uuid NOT NULL REFERENCES public.dreams(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.user_tags(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (dream_id, tag_id)
);

CREATE INDEX idx_dream_tags_tag_id ON public.dream_tags (tag_id);

-- Unified table for recurring people and places mentioned in dreams.
CREATE TABLE public.user_dream_entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entity_kind text NOT NULL CHECK (entity_kind IN ('person', 'place')),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  normalized_name text GENERATED ALWAYS AS (lower(btrim(name))) STORED,
  note text CHECK (note IS NULL OR char_length(note) <= 500),
  sync_version bigint NOT NULL DEFAULT nextval('public.sync_version_seq'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX idx_user_dream_entities_unique_active
  ON public.user_dream_entities (user_id, entity_kind, normalized_name)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_user_dream_entities_user_sync
  ON public.user_dream_entities (user_id, sync_version);

CREATE TRIGGER trg_user_dream_entities_sync
  BEFORE INSERT OR UPDATE ON public.user_dream_entities
  FOR EACH ROW EXECUTE FUNCTION public.tg_bump_sync_version();

CREATE TABLE public.dream_entity_links (
  dream_id uuid NOT NULL REFERENCES public.dreams(id) ON DELETE CASCADE,
  entity_id uuid NOT NULL REFERENCES public.user_dream_entities(id) ON DELETE CASCADE,
  role_note text CHECK (role_note IS NULL OR char_length(role_note) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (dream_id, entity_id)
);

CREATE INDEX idx_dream_entity_links_entity ON public.dream_entity_links (entity_id);

CREATE TABLE public.dream_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dream_id uuid NOT NULL REFERENCES public.dreams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  attachment_kind text NOT NULL CHECK (attachment_kind IN ('audio', 'image', 'transcript')),
  storage_bucket text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  duration_seconds numeric(8, 2) CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  transcription_status text NOT NULL DEFAULT 'none'
    CHECK (transcription_status IN ('none', 'queued', 'processing', 'completed', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX idx_dream_attachments_dream
  ON public.dream_attachments (dream_id)
  WHERE deleted_at IS NULL;

CREATE INDEX idx_dream_attachments_user ON public.dream_attachments (user_id);

-- Row Level Security
ALTER TABLE public.dream_emotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_dream_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_entity_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dream_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY dream_emotions_all_own ON public.dream_emotions
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid())
  ));

CREATE POLICY dream_notes_all_own ON public.dream_notes
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY user_tags_all_own ON public.user_tags
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY dream_tags_all_own ON public.dream_tags
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid()))
    AND EXISTS (SELECT 1 FROM public.user_tags t WHERE t.id = tag_id AND t.user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid()))
    AND EXISTS (SELECT 1 FROM public.user_tags t WHERE t.id = tag_id AND t.user_id = (SELECT auth.uid()))
  );

CREATE POLICY user_dream_entities_all_own ON public.user_dream_entities
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY dream_entity_links_all_own ON public.dream_entity_links
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid()))
    AND EXISTS (SELECT 1 FROM public.user_dream_entities e WHERE e.id = entity_id AND e.user_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid()))
    AND EXISTS (SELECT 1 FROM public.user_dream_entities e WHERE e.id = entity_id AND e.user_id = (SELECT auth.uid()))
  );

CREATE POLICY dream_attachments_all_own ON public.dream_attachments
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND EXISTS (
      SELECT 1 FROM public.dreams d WHERE d.id = dream_id AND d.user_id = (SELECT auth.uid())
    )
  );
