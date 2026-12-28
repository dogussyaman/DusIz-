# Design System

## Görsel Konsept

Modern, mistik, sakin, gece ve rüya atmosferinde; yüksek okunabilirlik ve dengeli boşluk kullanımına odaklanan Dark-first tasarım dili.

## Renk Tokenları (`ColorTokens`)

| Token | Hex | Kullanım |
| --- | --- | --- |
| `primaryBackground` | `#101225` | Ana arka plan |
| `secondaryBackground` | `#191C35` | İkincil arka plan / tab bar |
| `cardBackground` | `#202441` | Standart kart yüzeyi |
| `elevatedSurface` | `#272C4F` | Yükseltilmiş yüzeyler |
| `subtleBorder` | `#343A64` | İnce kenarlık ve ayraçlar |
| `primaryAccent` | `#A78BFA` | Birincil vurgu ve CTA |
| `secondaryAccent` | `#C4A7FF` | İkincil vurgu / gradient |
| `goldAccent` | `#D8BC83` | Premium rozeti ve önemli uyarı |
| `primaryText` | `#F7F5FF` | Ana metin |
| `secondaryText` | `#AAAAC2` | İkincil metin |
| `mutedText` | `#777993` | Yardımcı / dipnot metin |
| `success` | `#76C9A5` | Başarı durumu |
| `error` | `#E98291` | Hata durumu |

View dosyaları doğrudan `Color(hex:)` kullanmamalıdır (SwiftLint custom rule ile denetlenir).

## Typography (`TypographyTokens`)

Apple SF Pro sistem fontları ve Dynamic Type uyumlu text style'lar kullanılır: `display`, `title1`, `title2`, `title3`, `headline`, `body`, `bodyEmphasis`, `callout`, `subheadline`, `footnote`, `caption`, `badge`.

## Spacing & Metrics (`SpacingTokens`, `RadiusTokens`, `ComponentMetrics`)

- **Spacing:** `4, 8, 12, 16, 20, 24, 32, 40`
- **Radius:** `10 (sm), 14 (md), 18 (lg), 24 (xl), 999 (pill)`
- **Standart Yükseklikler:** PrimaryButton `52`, SecondaryButton `48`, IconButton `44`, TextField `50`, TextEditor `140`, TabBar `68`

## Bileşen Envanteri (16 Bileşen)

`PrimaryButton`, `SecondaryButton`, `IconButton`, `CustomCard`, `GlassCard` *(ölçülü kullanım)*, `SectionHeader`, `CustomTextField`, `CustomTextEditor`, `LoadingView`, `EmptyStateView`, `ErrorStateView`, `PremiumBadge`, `AvatarView`, `CustomTabBar`, `CustomNavigationHeader`, `DividerView`.

## Tema Genişletilebilirliği

`AppTheme` SwiftUI Environment üzerinden enjekte edilir. İleride Light Mode eklemek için `ColorTokens.light` tanımlanması yeterlidir.
