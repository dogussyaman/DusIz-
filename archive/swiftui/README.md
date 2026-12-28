# DreamGuide (Geçici Görünen Ad: Rüya Rehberi)

Native iOS (SwiftUI) kişisel rüya günlüğü ve yapay zekâ destekli sembolik yorumlama uygulaması için **proje başlangıç ve mimari iskeleti**.

> **Durum:** Faz 0 — Temel Mimari ve Altyapı. Gerçek AI çağrısı, ödeme/abonelik işlemi ve üretim veritabanı bağlantısı henüz aktif değildir.

## Amaç

Kullanıcıların rüyalarını yazılı olarak kaydedebilecekleri, sembolik yorumlar alabilecekleri ve geçmiş rüyalarını takip edebilecekleri uzun vadeli bir kişisel keşif platformunun sağlam, test edilebilir ve yeniden markalanabilir iOS temelini oluşturmak.

## Teknoloji Yığını

- **iOS:** Swift 5.10, SwiftUI, Swift Concurrency (`async/await`), MVVM, `NavigationStack`, iOS 17+
- **Paket Yöneticisi:** Swift Package Manager (SPM)
  - `supabase-swift` (`>= 2.55.9`, kararlı v2 serisi)
  - `SwiftLint` (`>= 0.65.1`, Build Tool Plugin / CLI)
- **Planlanan Backend:** Supabase (PostgreSQL, Auth, Edge Functions, Storage, RLS)
- **Planlanan Abonelik:** StoreKit 2 + sunucu tarafında doğrulanan `EntitlementService`
- **Test & Kalite:** XCTest, XCUITest, SwiftLint, GitHub Actions macOS CI

## Gereksinimler (macOS)

- macOS 15+ (önerilir)
- Xcode 16+
- SwiftLint (`brew install swiftlint` — opsiyonel, CLI kullanımı için)
- XcodeGen (`brew install xcodegen` — opsiyonel, `project.yml`'den `.xcodeproj` yeniden üretmek için)

## Xcode ile Açma ve Çalıştırma

1. Depoyu klonlayın.
2. İsteğe bağlı olarak yerel ortam dosyasını oluşturun:
   ```bash
   cp DreamGuide/SupportingFiles/Configuration/Secrets.xcconfig.example \
      DreamGuide/SupportingFiles/Configuration/Secrets.xcconfig
   ```
   *(Bu adım atlanırsa uygulama çökmez; otomatik olarak geliştirme/mock modunda çalışır.)*
3. `DreamGuide.xcodeproj` dosyasını Xcode ile açın.
4. SPM paketlerinin çözülmesini bekleyin (`File > Packages > Resolve Package Versions`).
5. Bir iPhone iOS 17+ Simulator seçin ve `Run` (`Cmd + R`) yapın.

> `project.yml` üzerinde değişiklik yaparsanız `xcodegen generate` komutuyla `.xcodeproj` dosyasını güncelleyebilirsiniz.

## Marka Adını Değiştirme (Rebranding)

Kod adı, target ve klasör adı şimdilik `DreamGuide` olarak tutulmaktadır. Nihai marka belirlendiğinde görünen adı tüm uygulamada güncellemek için:
1. `DreamGuide/SupportingFiles/Configuration/Debug.xcconfig` → `APP_DISPLAY_NAME`
2. `DreamGuide/SupportingFiles/Configuration/Release.xcconfig` → `APP_DISPLAY_NAME`
3. `DreamGuide/Core/Constants/AppConstants.swift` → `AppConstants.Brand.defaultDisplayName`

## Supabase Yapılandırması

- `Secrets.xcconfig` `.gitignore` içerisindedir ve **asla** Git deposuna eklenmez.
- `.xcconfig` içinde `//` yorum olarak algılandığından URL'deki `//` ifadesi `$()/` şeklinde yazılmalıdır.
- **`service_role` anahtarı ve AI sağlayıcı API anahtarları kesinlikle mobil uygulamaya eklenmemelidir.**

## Klasör Organizasyonu

```text
DreamGuide/
├── App/              # Giriş noktası, RootView, AppCoordinator, AppEnvironment, DI
├── Core/             # DesignSystem, Navigation, Constants, ErrorHandling, Utilities, Extensions
├── Domain/           # Saf Swift modelleri, entity'ler, repository protokolleri ve use case'ler
├── Data/             # DTO'lar, mapper'lar, repository uygulamaları (Mock & Supabase iskelet)
├── Services/         # Supabase, AI, Subscription, Analytics, Notifications
├── Features/         # Onboarding, Auth, Home, DreamEntry, Analysis, History, Dictionary, Favorites, Profile, Subscription
├── Resources/        # Assets.xcassets, Fonts, Localizations (Localizable.xcstrings), PreviewContent
└── SupportingFiles/  # Info.plist, Configuration (*.xcconfig)
```

## Dokümantasyon

- [PROJECT_OVERVIEW.md](Documentation/PROJECT_OVERVIEW.md)
- [ARCHITECTURE.md](Documentation/ARCHITECTURE.md)
- [DESIGN_SYSTEM.md](Documentation/DESIGN_SYSTEM.md)
- [BACKEND_STRUCTURE.md](Documentation/BACKEND_STRUCTURE.md)
- [AI_INTEGRATION.md](Documentation/AI_INTEGRATION.md)
- [SUBSCRIPTION_SYSTEM.md](Documentation/SUBSCRIPTION_SYSTEM.md)
- [DEVELOPMENT_ROADMAP.md](Documentation/DEVELOPMENT_ROADMAP.md)
- [DEVELOPMENT_RULES.md](Documentation/DEVELOPMENT_RULES.md)

## Doğrulama Notu

Bu proje iskeleti Windows ortamında oluşturulmuştur; `xcodebuild`, iOS Simulator çalıştırma, SwiftUI Preview ve `SwiftLint` kontrolleri macOS üzerinde veya `.github/workflows/ios-ci.yml` GitHub Actions hattında çalıştırılarak doğrulanmalıdır.
