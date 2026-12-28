# DreamGuide — Supabase Kurulum ve Kullanım Rehberi

Bu klasör, DreamGuide (Rüya Rehberi) için hazırlanmış **tam ve güvenli** veritabanı altyapısını içerir.

## Seçilen Varsayılan Kararlar (ADR)
- **Bölge:** `eu-central-1` (Frankfurt) — Türkiye'ye düşük gecikme ve KVKK uyumu için.
- **Hesap Silme Bekleme Süresi:** 30 gün (`account_deletion_requests.scheduled_purge_at`).
- **İçerik İlişkileri:** Ayrı junction tabloları (güçlü yabancı anahtar bütünlüğü ve temiz API sorguları).
- **Rüya Analizi:** 1:N değişmez analiz geçmişi (eski analizler silinmez; model, prompt ve kaynaklar izlenir).
- **Çevrimdışı Senkronizasyon:** `sync_version` dizisi ve `deleted_at` (soft delete) ile saat kaymasına dayanıklı senkronizasyon.
- **AI Sağlayıcıları:** Sağlayıcıdan bağımsız (`google_gemini`, `openai`, `anthropic` hazır); API anahtarları asla mobil uygulamada bulunmaz.

## Dosya Yapısı
- `config.toml` — Supabase CLI yerel ayarları.
- `migrations/20261229000001..010_*.sql` — Sıralı ve tekrar üretilebilir veritabanı şeması.
- `seed/01_lookup_emotions_plans.sql` — Duygular, Free/Premium paketleri ve sistem ayarları.
- `seed/02_ai_providers_models_prompts.sql` — AI sağlayıcıları, modelleri ve v1 Türkçe prompt şablonu (API anahtarı içermez).
- `seed/03_content_catalog_tr.sql` — Mevcut Türkçe JSON katalogdan otomatik üretilmiş içerik (5 kategori, 35 makale, 15 sembol, 19 bilimsel bulgu, 23 kaynak).
- `tests/rls_security_tests.sql` — pgTAP güvenlik/RLS testleri.

## İçerik Seed Dosyasını Yeniden Üretmek
`src/data/content/json/` dosyalarını güncellediğinizde:
```bash
node scripts/generate-content-seed.mjs
```

## Supabase Projesine Uygulamak (Hazır Olduğunuzda)
1. [supabase.com](https://supabase.com) üzerinden **Frankfurt (`eu-central-1`)** bölgesinde yeni bir proje açın (`dreamguide-dev`, sonra `staging` ve `prod`).
2. Bilgisayarınıza Supabase CLI kurup bağlayın:
   ```bash
   npx supabase login
   npx supabase link --project-ref <PROJE_REF_KODU>
   ```
3. Şemayı gönderin:
   ```bash
   npx supabase db push
   ```
4. Yerelde Docker varsa testleri çalıştırın:
   ```bash
   npx supabase start
   npx supabase db reset
   npx supabase test db
   ```
5. Mobil uygulamada `.env.local` içine yalnızca **public** değerleri yazın:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - **`service_role` ve AI API anahtarlarını ASLA mobil uygulamaya koymayın.**
