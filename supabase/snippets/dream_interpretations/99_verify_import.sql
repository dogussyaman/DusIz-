-- =============================================================================
-- DreamGuide — public.dream_interpretations Aktarım Doğrulama Sorguları
-- Tüm parça dosyalarını (01_insert_part_01..15.sql) çalıştırdıktan sonra
-- Supabase SQL Editor üzerinde çalıştırın.
-- =============================================================================

-- 1. Toplam kayıt sayısı (Beklenen: 8761)
SELECT COUNT(*) AS toplam_kayit FROM public.dream_interpretations;

-- 2. Çapraz yönlendirme ("Bakınız;") ve genel alt not dağılımı
SELECT
  COUNT(*) AS toplam,
  COUNT(*) FILTER (WHERE is_cross_reference) AS capraz_yonlendirme,
  COUNT(*) FILTER (WHERE has_boilerplate_footer) AS genel_not_iceren,
  COUNT(*) FILTER (WHERE NOT is_cross_reference) AS dogrudan_tabir
FROM public.dream_interpretations;

-- 3. Boş veya tekrar eden kayıt kontrolü (ikisi de 0 olmalı)
SELECT COUNT(*) AS bos_kayit
FROM public.dream_interpretations
WHERE char_length(btrim(soru)) = 0 OR char_length(btrim(icerik)) = 0;

SELECT COUNT(*) AS tekrar_hash
FROM (
  SELECT content_hash
  FROM public.dream_interpretations
  GROUP BY content_hash
  HAVING COUNT(*) > 1
) t;

-- 4. Türkçe karakter ve tam metin arama (FTS) testi
SELECT source_row_id, soru, left(icerik, 120) AS onizleme
FROM public.dream_interpretations
WHERE search_tsv @@ to_tsquery('turkish', 'güreşmek | yağmur | köprü')
LIMIT 10;

-- 5. Trigram (benzerlik / otomatik tamamlama) arama testi
SELECT source_row_id, soru, similarity(soru, 'rüyada deniz') AS skor
FROM public.dream_interpretations
WHERE soru ILIKE '%deniz%'
ORDER BY skor DESC
LIMIT 10;

-- 6. RLS politikası kontrolü
SELECT schemaname, tablename, policyname, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'dream_interpretations';

SELECT relname, relrowsecurity
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relname = 'dream_interpretations';
