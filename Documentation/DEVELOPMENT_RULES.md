# Development Rules

Bu proje uzun vadeli geliştirileceği için aşağıdaki kurallar zorunludur:

1. Her değişiklikten önce mevcut proje yapısını incele.
2. Mevcut çalışan kodu gereksiz yere değiştirme veya yeniden yazma.
3. Aynı işi yapan birden fazla servis veya bileşen oluşturma.
4. View dosyalarında backend, ağ veya veritabanı kodu yazma.
5. İş mantığını ViewModel, UseCase veya Domain katmanında tut.
6. Kod tekrarından kaçın; ortak UI için `Core/DesignSystem/Components` kullan.
7. Magic number ve doğrudan yazılmış renk değerleri (`Color(hex:)`) kullanma; token kullan.
8. Her yeni bileşeni yeniden kullanılabilir tasarla ve `#Preview` ekle.
9. Hata yönetimini `AppError` üzerinden merkezi yap; kullanıcıya özel veri gösterme.
10. Gereksiz SPM paketi ekleme; eklenen her paketin güncel sürümünü ve uyumluluğunu doğrula.
11. Projeyi her aşamada derlenebilir durumda tut.
12. Gerçek API anahtarı, `service_role` anahtarı veya kullanıcı verisi oluşturma/commit etme.
13. Loglarda (`PrivacySafeLogger`) rüya metni, e-posta veya token yazma; `print()` kullanma.
14. Marka adını kod içine dağıtma; merkezi `APP_DISPLAY_NAME` / `AppConstants.Brand` kullan.
15. Bir sonraki faza geçmeden önce mevcut fazın testlerini ve SwiftLint kontrolünü çalıştır.
