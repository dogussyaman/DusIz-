# Subscription & Entitlement System

## Kullanıcı Katmanları

- **Free:** Temel rüya günlüğü ve sınırlı sayıda analiz erişimi.
- **Premium:** Daha fazla rüya analizi, kapsamlı yorumlar ve gelişmiş rüya geçmişi özellikleri.

> Limitler ve fiyatlar henüz kesinleştirilmemiştir; bu aşamada ürün kimliği veya fiyat hardcode edilmemiştir.

## Mimari

- `SubscriptionServiceProtocol`: StoreKit 2 ürün çekme, satın alma ve geri yükleme (restore) sınırları.
- `EntitlementServiceProtocol` (`EntitlementService` actor): Uygulama genelinde merkezi erişim kontrolü.
- `EntitlementStatus`: `tier`, `isActive`, `expiresAt`, `verificationSource`, `lastVerifiedAt`.

## Güvenlik Prensibi (Sunucu Doğrulaması)

`EntitlementStatus.hasPremiumAccess` yalnızca şu koşulların tamamı sağlandığında `true` döner:
1. `tier == .premium`
2. `isActive == true`
3. `verificationSource == .serverVerified`

Yerel bir `Bool` değişkenine güvenilerek premium özellik açılmaz. Üretim fazında StoreKit 2 JWS (`Transaction.jwsRepresentation`) imzalı işlem bilgisi Supabase Edge Function üzerinden Apple App Store Server API ile doğrulanıp `subscriptions` tablosuna yazılacaktır.
