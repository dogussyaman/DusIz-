# DreamGuide Mobile — Expo (Geçici Görünen Ad: Rüya Rehberi)

Windows üzerinden **iPhone (Expo Go)** ve ileride **Android** için geliştirilen kişisel rüya günlüğü ve yapay zekâ destekli sembolik yorumlama uygulamasının **temel mimari ve altyapı iskeleti**.

> **Durum:** Temel mimari, tasarım sistemi, navigasyon ve ekran iskeletleri hazır. Gerçek AI yorumu, abonelik/ödeme işlemi ve üretim veritabanı bağlantısı henüz aktif değildir.
> Önceki native Swift/SwiftUI iskeleti `archive/swiftui/` altında saklanmaktadır.

## iPhone'da Expo Go ile Çalıştırma (Windows, Mac Gerektirmez)

1. iPhone'a App Store'dan **Expo Go** uygulamasını yükleyin.
2. Bilgisayar ve iPhone'un **aynı Wi-Fi ağında** olduğundan emin olun.
3. Proje klasöründe terminal açıp başlatın:
   ```bash
   npm start
   ```
   *(Farklı ağdaysanız veya bağlantı sorunu olursa: `npm run start:tunnel`)*
4. Terminalde çıkan **QR kodu** iPhone Kamerası ile okutup **Expo Go**'da açın.

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm start` | Expo geliştirme sunucusunu başlatır (QR kod üretir) |
| `npm run start:tunnel` | Tunnel modunda başlatır (farklı Wi-Fi / kısıtlı ağlar için) |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) kontrolü |
| `npm run lint` | ESLint kontrolü |
| `npm test` | Jest birim testleri |

## Ortam Değişkenleri (Supabase)

- Gerçek anahtarlar `.env.local` dosyasına yazılır (`.gitignore` korumalı). Şablon: `.env.example`.
- `.env.local` yoksa uygulama çökmez; otomatik olarak **mock / geliştirme modunda** çalışır.
- **`service_role` anahtarı ve AI sağlayıcı API anahtarları kesinlikle mobil uygulamaya eklenmemelidir.**

## Marka Adını Değiştirme (Rebranding)

Nihai marka belirlendiğinde görünen adı güncellemek için:
1. `.env.local` → `EXPO_PUBLIC_APP_DISPLAY_NAME`
2. `app.config.ts` → `displayName` varsayılanı
3. `src/core/constants/appConstants.ts` → `AppConstants.brand.defaultDisplayName`

## Klasör Organizasyonu

```text
app/                # Expo Router rotaları (4 sekme + push + modal/onboarding)
src/
├── di/             # DependencyProvider (composition root)
├── core/           # designSystem, config, constants, errorHandling, localization (tr/en), utilities
├── domain/         # Saf TypeScript modelleri, protokoller, use case'ler
├── data/           # DTO'lar, mapper'lar, Mock & Supabase repository'leri, persistence
├── services/       # supabase, ai, subscription/entitlement, analytics, notifications
└── features/       # 11 ekran iskeleti (Home, Entry, Analysis, History, Dictionary, Favorites, Profile, Settings, Subscription, Auth, Onboarding)
__tests__/          # Jest birim testleri
Documentation/      # Teknik mimari ve yol haritası dokümanları
archive/swiftui/    # Önceki native SwiftUI proje yedeği
```

## Önemli Not: Abonelikler (StoreKit 2 / Google Play)

Expo Go tüm arayüz, navigasyon, çoklu dil ve Supabase JS özelliklerini destekler. İleride gerçek mağaza abonelikleri eklendiğinde **EAS Development Build** (bulut derleme, Mac gerekmez) kullanılacaktır.
