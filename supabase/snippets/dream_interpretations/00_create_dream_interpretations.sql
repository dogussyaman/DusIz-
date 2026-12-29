-- =============================================================================
-- DreamGuide — public.dream_interpretations Tablo Şeması ve RLS Politikaları
-- Kaynak: Hugging Face (tolgadev/ruyatabirleri) / ruya.csv
--   SHA-256: 536CC52366E5AB37C1A0B09475C0625F760A377C483082FB5ED48ACB9FF4DCF7
--   Boyut:   12.740.700 bayt (UTF-8)
--
-- Lisans Notu:
--   Hugging Face deposunda "apache-2.0" etiketi bulunmaktadır.
--   ANCAK ham verinin 8779. satırında "http://www.ruyada.com.tr" gizlilik
--   politikası, 8781. satırında "www.kuranikerim.gen.tr" ve çeşitli satırlarda
--   web navigasyon ifadeleri ("tıklayınız.") yer almaktadır. Bu nedenle ticari
--   yayından (App Store) önce asıl içerik hak sahibinden izin alınması veya
--   özgün içerik kullanılması önerilir.
--
-- Güvenlik:
--   - Mevcut Supabase tablolarına MÜDAHALE ETMEZ.
--   - Yalnızca public.dream_interpretations tablosunu oluşturur.
--   - Supabase SQL Editor üzerinden doğrudan ve tekrar çalıştırılabilir (idempotent).
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS public.dream_interpretations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_row_id integer UNIQUE,
  soru text NOT NULL CHECK (char_length(btrim(soru)) > 0),
  icerik text NOT NULL CHECK (char_length(btrim(icerik)) > 0),
  slug text NOT NULL,
  content_hash text NOT NULL UNIQUE,
  is_cross_reference boolean NOT NULL DEFAULT false,
  has_boilerplate_footer boolean NOT NULL DEFAULT false,
  locale text NOT NULL DEFAULT 'tr' CHECK (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  source_name text NOT NULL DEFAULT 'tolgadev/ruyatabirleri',
  source_url text NOT NULL DEFAULT 'https://huggingface.co/datasets/tolgadev/ruyatabirleri',
  source_license text NOT NULL DEFAULT 'apache-2.0 (HF tag; underlying text includes scraped ruyada.com.tr pages - verify before commercial use)',
  search_tsv tsvector GENERATED ALWAYS AS (
    to_tsvector('turkish', coalesce(soru, '') || ' ' || coalesce(icerik, ''))
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.dream_interpretations IS
  'Turkish dream interpretations imported from tolgadev/ruyatabirleri (ruya.csv). Original text preserved verbatim without AI rewriting.';
COMMENT ON COLUMN public.dream_interpretations.source_row_id IS
  'Original integer row index from the unnamed first column of ruya.csv.';
COMMENT ON COLUMN public.dream_interpretations.soru IS
  'Original dream question column from ruya.csv (e.g., "rüyada güreşmek görmek ne anlama gelir").';
COMMENT ON COLUMN public.dream_interpretations.icerik IS
  'Original dream interpretation text column from ruya.csv, preserved verbatim.';
COMMENT ON COLUMN public.dream_interpretations.is_cross_reference IS
  'True for short redirect-only entries starting with "Bakınız;" (< 80 chars).';
COMMENT ON COLUMN public.dream_interpretations.has_boilerplate_footer IS
  'True when the original text includes the recurring generic disclaimer paragraph.';

-- Arama ve filtreleme indeksleri
CREATE INDEX IF NOT EXISTS idx_dream_interpretations_search_tsv
  ON public.dream_interpretations USING gin (search_tsv);

CREATE INDEX IF NOT EXISTS idx_dream_interpretations_soru_trgm
  ON public.dream_interpretations USING gin (soru gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_dream_interpretations_slug
  ON public.dream_interpretations (slug);

CREATE INDEX IF NOT EXISTS idx_dream_interpretations_locale_flags
  ON public.dream_interpretations (locale, is_cross_reference);

CREATE INDEX IF NOT EXISTS idx_dream_interpretations_source_name
  ON public.dream_interpretations (source_name);

-- Row Level Security (RLS): Yalnızca okuma (SELECT) açık, yazma istemcilere kapalı
ALTER TABLE public.dream_interpretations ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.dream_interpretations FROM anon, authenticated;
GRANT SELECT ON public.dream_interpretations TO anon, authenticated;

DROP POLICY IF EXISTS dream_interpretations_select_public ON public.dream_interpretations;
CREATE POLICY dream_interpretations_select_public
  ON public.dream_interpretations
  FOR SELECT
  TO anon, authenticated
  USING (true);
