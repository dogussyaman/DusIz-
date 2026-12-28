# Backend Structure (Onaylanmış Supabase Mimarisi — Expo SDK 58)

> **Durum:** `supabase/` klasörü altında tüm sıralı SQL migration'ları, RLS politikaları, Storage bucket tanımları, lookup/AI/içerik seed dosyaları ve pgTAP güvenlik testleri hazırlanmıştır. Canlı Supabase projesine henüz bağlantı kurulmamıştır; uygulama `EXPO_PUBLIC_SUPABASE_*` değerleri eklenene kadar güvenli local/mock (`expo-sqlite` + yerel JSON) modunda çalışmaya devam eder.

## Mimari Karar Kaydı (ADR)
1. **Hedef Bölge:** `eu-central-1` (Frankfurt) — Türkiye'ye düşük gecikme ve KVKK uyumu.
2. **Aşamalı Kurulum:** Çekirdek tablolar (001–005), genişletilmiş rüya günlüğü (006), içerik & bilimsel bilgi bankası (007), sağlayıcıdan bağımsız AI & RAG (008), abonelik/kredi (009), bildirim & Storage (010).
3. **1:N Rüya Analizleri:** Eski taslaktaki `dream_id UNIQUE` kaldırıldı; bir rüyaya ait birden fazla değişmez analiz (`dream_analyses`) saklanır ve model/prompt/kaynak izlenebilirliği korunur.
4. **İçerik İlişkileri:** Güçlü foreign key bütünlüğü ve temiz PostgREST sorguları için ayrı junction tabloları kullanılır; bilimsel bilgiler (`scientific_facts`, `content_sources`) ile sembolik yorumlar (`dream_symbols`) kesin olarak ayrılır.
5. **Çevrimdışı Senkronizasyon:** Mevcut `expo-sqlite` korunur; uzak PostgreSQL tabloları `sync_version` (`sync_version_seq`) ve `deleted_at` (soft delete) alanlarıyla saat kaymasına dayanıklı delta senkronizasyona hazırdır.
6. **Hesap Silme Bekleme Süresi:** 30 gün (`account_deletion_requests.scheduled_purge_at`).
7. **Güvenlik (Sıfır Güven İstemci):**
   - `profiles` tablosunda `email` ve `subscription_tier` tutulmaz (e-posta: `auth.users`, yetki: `user_entitlements`).
   - Roller ayrı `user_roles` tablosunda tutulur.
   - Tüm tablolarda Row Level Security (RLS) zorunludur; admin/editör rolleri kullanıcıların özel rüyalarını **okuyamaz**.
   - `service_role` ve AI API anahtarları yalnızca Supabase Edge Function secret store'da bulunur.

## Migration Sırası (`supabase/migrations/`)
1. `20261229000001_extensions_and_helpers.sql` — `pgcrypto`, `pg_trgm`, `sync_version_seq`, trigger yardımcıları.
2. `20261229000002_identity_and_rbac.sql` — `profiles`, `user_roles`, `user_preferences`, `user_consents`, `user_devices`, `account_deletion_requests`, `data_export_requests`.
3. `20261229000003_dreams_and_favorites.sql` — `emotions`, `dreams`, `dream_favorites` (`is_favorite` kolonu tutulmaz, türetilir).
4. `20261229000004_audit_and_system_settings.sql` — `audit_logs` (immutable, rüya metni içermez), `system_settings`.
5. `20261229000005_rls_core_policies.sql` — Çekirdek RLS politikaları.
6. `20261229000006_dream_journal_extended.sql` — `dream_emotions`, `dream_notes`, `user_tags`, `dream_tags`, `user_dream_entities`, `dream_entity_links`, `dream_attachments` + RLS.
7. `20261229000007_content_and_science_kb.sql` — Kaynak/lisans, bilimsel bulgu, rehber, sembol, çeviri (`*_translations`), 10 junction, `content_revisions`, `content_favorites`, koleksiyonlar + RLS.
8. `20261229000008_ai_orchestration_and_rag.sql` — `ai_providers`, `ai_models`, `ai_analysis_types`, `ai_prompt_versions`, `ai_requests`, `knowledge_chunks` (pgvector hazır), `dream_analyses` (1:N immutable), sembol/tema/atıf, geri bildirim, içgörüler + RLS.
9. `20261229000009_monetization_and_credits.sql` — `plans`, `usage_limits`, `subscription_products`, `subscriptions`, `subscription_transactions`, `user_entitlements`, `credit_wallets`, `credit_ledger`, `promotions`, atomik `apply_credit_delta` RPC + RLS.
10. `20261229000010_notifications_and_storage.sql` — Bildirim şablon/tercih/geçmiş/log, `moderation_reports`, Storage bucket ve erişim politikaları + RLS.

## Storage Bucket Yapısı
- `content-media` (**public**): Makale/sembol kapak görselleri (editor/admin yükler).
- `avatars` (**private**): Kullanıcı klasör bazlı profil görselleri.
- `dream-audio` (**private**): Gelecek sesli rüya kayıtları.
- `dream-attachments` (**private**): Kullanıcı rüya ekleri.
- `data-exports` (**private**): KVKK dışa aktarım dosyaları (yalnızca `service_role` yazar).

## Seed & Güvenlik Testleri
- `supabase/seed/01_lookup_emotions_plans.sql` — Duygular, paketler, taslak kotalar, sistem ayarları ve bildirim şablonları.
- `supabase/seed/02_ai_providers_models_prompts.sql` — OpenAI/Gemini/Anthropic tanımları ve v1 Türkçe prompt (API anahtarı içermez).
- `supabase/seed/03_content_catalog_tr.sql` — `node scripts/generate-content-seed.mjs` ile JSON katalogdan otomatik üretilir.
- `supabase/tests/rls_security_tests.sql` — `supabase test db` ile çalıştırılan pgTAP güvenlik testleri.

## Kurulum Notu
Adım adım Türkçe kurulum talimatları için [supabase/README.md](file:///c:/Users/yaman/Desktop/DusIzı/supabase/README.md) dosyasına bakın.
