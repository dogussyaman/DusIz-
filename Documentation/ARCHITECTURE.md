# Architecture

## Genel Yaklaşım

Proje **MVVM + Katmanlı (Clean-inspired) Mimari** kullanır. Bağımlılıklar `DependencyContainer` (composition root) üzerinden protokollerle enjekte edilir.

## Katmanlar

1. **App**
   - `DreamGuideApp`: Giriş noktası ve tema enjeksiyonu.
   - `RootView`: Tab bar, her sekme için ayrı `NavigationStack`, modal sheet/fullScreenCover yönetimi.
   - `AppCoordinator`: Merkezi navigasyon durumu.
   - `AppEnvironment`: `Info.plist` / `xcconfig` yapılandırmasını güvenle okur, `usesMockServices` modunu belirler.
   - `DependencyContainer`: Ortama göre `Mock` veya `Supabase` uygulamalarını bağlar.

2. **Core**
   - `DesignSystem`: Renk, tipografi, spacing, tema ve 16 yeniden kullanılabilir UI bileşeni.
   - `Navigation`: `AppTab`, `AppRoute`, `AppSheet`, `AppFullScreenCover`.
   - `ErrorHandling`: `AppError` (kullanıcıya güvenli mesajlar).
   - `Utilities`: `PrivacySafeLogger` (`OSLog`, rüya içeriği loglamaz).
   - `Constants`: `AppConstants` (marka, yasal uyarı, tablo adları, limitler).

3. **Domain** (Saf Swift)
   - SwiftUI ve Supabase SDK'sına bağımlılığı yoktur.
   - `Dream.mood` tip güvenli `DreamMood?` enum'udur.
   - `DreamAnalysis`: `summary`, `interpretation`, `symbols`, `emotionalThemes`, `reflectionQuestions`, `disclaimer`.
   - `EntitlementStatus`: doğrulama kaynağı (`verificationSource`) içeren merkezi abonelik durumu.

4. **Data**
   - `DTOs`: Supabase PostgreSQL snake_case şemasına birebir uyumlu DTO'lar.
   - `Mappers`: DTO ↔ Domain ve AI yanıtı ↔ Domain dönüşümleri.
   - `Repositories`: `Mock*Repository` (geliştirme/test) ve `Supabase*Repository` (iskelet).
   - `Persistence`: `SecureSessionStoreProtocol` (üretimde Keychain ile değiştirilecek).

5. **Services**
   - `Supabase/`: `SupabaseClientProvider`, `AuthenticationService`, `SupabaseStorageService`.
   - `AI/`: `DreamAnalysisService`, `DreamAnalysisProviderProtocol`, `DreamPromptBuilderProtocol`, `DreamAnalysisResponse`.
   - `Subscription/`: `SubscriptionServiceProtocol`, `EntitlementService`.
   - `Analytics/` ve `Notifications/`: Onay/entegrasyon öncesi NoOp uygulamaları.

6. **Features**
   - Her özellik kendi klasöründe View ve gerektiğinde ViewModel barındırır.
   - View'lar backend çağrısı yapmaz ve doğrudan hex renk içermez.

## Gelecek Gözlemlenebilirlik Planı (Sentry)

Sentry SDK bu aşamada eklenmemiştir. Üretim öncesi fazda:
- `LoggingProtocol` veya ayrı bir `CrashReportingServiceProtocol` arkasına bağlanacak.
- `beforeSend` hook'u ile rüya metni, e-posta ve token benzeri PII alanları tamamen temizlenecek.
- DSN bilgisi `Secrets.xcconfig` / CI üzerinden yönetilecek.
