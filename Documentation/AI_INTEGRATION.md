# AI Integration Architecture

## Mimari Akış

```text
iOS Application
      │  (DreamAnalysisRequestPayload — kullanıcı JWT ile)
      ▼
Supabase Edge Function (Backend API)
      │  (Yetki + rate limit + entitlement kontrolü + prompt orchestration)
      ▼
AI Provider (Değiştirilebilir: OpenAI / Gemini / Claude vb.)
      │  (Yapılandırılmış JSON şeması)
      ▼
Supabase Edge Function
      │  (Şema doğrulama + disclaimer ekleme + veritabanına kayıt)
      ▼
iOS Application (DreamAnalysisResponse → DreamAnalysis)
```

## Kesin Kurallar

1. Mobil uygulama hiçbir AI sağlayıcısını **doğrudan çağırmaz**.
2. AI sağlayıcı API anahtarları **asla** iOS kaynak koduna, `Info.plist`'e veya Git'e eklenmez.
3. Uygulama içi katman:
   - `DreamAnalysisService`
   - `DreamAnalysisProviderProtocol`
   - `DreamPromptBuilderProtocol`
   - `DreamAnalysisResponse`
   - `DreamAnalysisRepositoryProtocol`

## Yapılandırılmış Yanıt Formatı

```json
{
  "summary": "Rüyanın genel özeti",
  "symbols": [
    { "name": "Sembol", "explanation": "Sembolik açıklama" }
  ],
  "emotional_themes": ["Tema 1", "Tema 2"],
  "interpretation": "Genel sembolik yorum",
  "reflection_questions": ["Kişisel düşünmeye yardımcı soru"],
  "disclaimer": "Bu yorum sembolik ve öznel bir bakış açısı sunar; kesin gerçek, kehanet, tıbbi veya psikolojik teşhis niteliği taşımaz."
}
```

## Sorumlu Kullanım & Yasal Sınırlar

- Rüya yorumları kesin gerçek, kehanet, tıbbi teşhis veya psikolojik teşhis olarak **sunulmaz**.
- Hem backend yanıtında hem UI tarafında `AppConstants.Legal.interpretationDisclaimer` gösterilir.
- Kullanıcı rüya metinleri loglara yazılmaz (`PrivacySafeLogger`).
