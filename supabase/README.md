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

## OpenRouter Rüya Analizi

`transcribe-audio` Edge Function mevcut ses-metin akışını korur ve `action: "analyze_dream"` isteklerini de işler. Rüya analiz ekranı bu Function üzerinden `nvidia/nemotron-3.5-super-vl:free` modelini kullanır; kullanıcı rüyası ve analiz sonucu sunucu tarafında doğrulanıp kaydedilir.

1. Veritabanı değişikliklerini uygulayın: `npx supabase db push`.
2. Supabase Dashboard → **Edge Functions → Secrets** bölümüne yalnızca sunucu secret'ı olarak `OPENROUTER_API_KEY` ekleyin. API anahtarını uygulama `.env` dosyalarına eklemeyin.
3. Function, yönetici veritabanı işlemleri için Supabase'in sağladığı `SUPABASE_SECRET_KEYS.default` değerini kullanır; eski `SUPABASE_SERVICE_ROLE_KEY` yalnızca geriye dönük uyumluluk içindir.
4. Function'ı dağıtın:
   ```bash
   npx supabase functions deploy transcribe-audio --remote=<PROJECT_REF>
   ```

## Ses-Metin Sağlayıcısı

STT sağlayıcısı anahtar varlığına göre otomatik seçilmez. Supabase Dashboard → **Edge Functions → Secrets** bölümünde aşağıdakilerden birini seçin ve yalnızca seçtiğiniz sağlayıcının anahtarını tanımlayın:

- Gemini: `STT_PROVIDER=gemini` ve `GEMINI_API_KEY` (`gemini-3.5-flash-lite`)
- OpenAI: `STT_PROVIDER=openai` ve `OPENAI_API_KEY` (`gpt-transcribe`)

Seçilen sağlayıcı kullanılamıyorsa istek otomatik olarak diğer sağlayıcıya aktarılmaz veya yeniden denenmez. Secret'ları uygulama `.env` dosyasına ya da mobil uygulamaya eklemeyin. Gemini ücretsiz kullanım koşullarında gönderilen içerikler hizmet iyileştirmesinde kullanılabilir; hassas ses kayıtları için Google'ın güncel veri kullanım koşullarını inceleyin.

Değişiklikten sonra Function'ı dağıtın:

```bash
npx supabase functions deploy transcribe-audio --remote=<PROJECT_REF>
```

`transcribe-audio/index.ts` yerel `sttProviders.ts` modülünü import eder. Dashboard kod editöründen deploy ediyorsanız **Add File** ile `sttProviders.ts` dosyasını da ekleyin; CLI komutunu proje kökünden çalıştırmak yerel modülü otomatik olarak pakete dahil eder.

## Google ile Giriş

Uygulama Supabase Auth'un PKCE tabanlı OAuth akışını ve `dreamguide://auth/callback` dönüş adresini kullanır. Google Client Secret uygulamaya veya `.env.local` dosyasına eklenmez.

1. Google Cloud Console → Google Auth Platform'da OAuth consent screen'i yapılandırın ve **Web application** OAuth client oluşturun.
2. Google OAuth client'ın **Authorized redirect URI** alanına Supabase callback adresini ekleyin:
   - Hosted proje: `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
   - Local Supabase: `http://127.0.0.1:54321/auth/v1/callback`
3. Supabase Dashboard → **Authentication → Providers → Google** bölümünde provider'ı etkinleştirip Google Web Client ID ve Client Secret'ı girin.
4. Supabase Dashboard → **Authentication → URL Configuration → Redirect URLs** listesine `dreamguide://auth/callback` ekleyin. Expo Go kullanıyorsanız `Linking.createURL('auth/callback')` tarafından üretilen development redirect URL'sini de ekleyin.
5. Uygulama yapılandırmasında `scheme = "dreamguide"` bulunur. Scheme değişirse native uygulama yeniden build edilmelidir.

Local stack için `config.toml` içine şu bölümü ekleyin; Client Secret'ı dosyaya koymayın:

```toml
[auth.external.google]
enabled = true
client_id = "<Google Web OAuth Client ID>"
secret = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET)"
skip_nonce_check = false
```

PowerShell'de `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET` değerini yalnızca yerel oturum için ayarlayıp `supabase start` komutunu aynı terminalden çalıştırın. Local Google OAuth callback adresi `http://127.0.0.1:54321/auth/v1/callback`; uygulama dönüş URI'si `dreamguide://auth/callback`'tir. Üretim veya staging secret'larını repoya koymayın.
