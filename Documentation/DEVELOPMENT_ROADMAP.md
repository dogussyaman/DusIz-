# Development Roadmap

## Faz 0 — Temel Mimari ve Altyapı *(Mevcut Faz)*
- Klasör organizasyonu, `project.yml`, `DreamGuide.xcodeproj`, GitHub Actions CI.
- Design System tokenları ve 16 ortak bileşen.
- Ana navigasyon ve ekran iskeletleri.
- Domain modelleri, DTO'lar, mapper'lar, Mock/Supabase repository katmanı.
- AI ve StoreKit 2 servis soyutlamaları.
- Birim/UI test iskeletleri ve dokümantasyon.

## Faz 1 — Doğrulama & Marka Kararı
- macOS / GitHub Actions üzerinde ilk derleme, SwiftLint ve test doğrulaması.
- Özgün, tescile uygun marka adının belirlenmesi (`APP_DISPLAY_NAME` güncellemesi).
- App icon ve launch atmosferinin tasarlanması.

## Faz 2 — Backend & Kimlik Doğrulama
- Supabase projesi kurulumu ve veritabanı migration'ları.
- RLS politikalarının uygulanması ve doğrulanması.
- Supabase Auth (Sign in with Apple + E-posta) ve Keychain oturum saklama.

## Faz 3 — Çekirdek Ürün Özellikleri
- Rüya yazma, düzenleme, silme ve ruh hali seçimi.
- Rüya geçmişi, arama, filtreleme ve favoriler.
- Rüya sözlüğü veri kaynağı ve arama ekranı.

## Faz 4 — Yapay Zekâ Rüya Analizi
- Supabase Edge Function üzerinden AI sağlayıcı entegrasyonu.
- Rate limit, hata yönetimi, maliyet izleme ve içerik güvenliği testleri.
- Analiz sonuç ekranının detaylı UX tasarımı.

## Faz 5 — Abonelik & Yayın Hazırlığı
- StoreKit 2 ürün yapılandırması ve sunucu tarafı JWS doğrulama.
- Paywall tasarımı ve geri yükleme akışı.
- Sentry (PII temizlemeli) entegrasyonu, gizlilik politikası, App Store inceleme hazırlığı.
