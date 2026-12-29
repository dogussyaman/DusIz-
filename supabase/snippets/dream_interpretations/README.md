# DreamGuide — `dream_interpretations` Supabase Aktarım Rehberi

Bu klasör, Hugging Face üzerindeki **`tolgadev/ruyatabirleri`** (`ruya.csv`) Türkçe rüya tabirleri veri setinin `public.dream_interpretations` tablosuna aktarılması için hazırlanmış, **tekrar çalıştırılabilir (idempotent)** SQL dosyalarını içerir.

- Mevcut hiçbir Supabase tablosuna müdahale edilmez.
- Orijinal rüya tabiri metinleri (`soru`, `icerik`) **değiştirilmeden / yeniden yazılmadan** aktarılmıştır.
- Tüm dosyalar **UTF-8** kodlamasındadır ve Türkçe karakterler (`ç, ğ, ı, İ, ö, ş, ü`) birebir doğrulanmıştır.

## Çalıştırma Sırası (Supabase SQL Editor)

1. `00_create_dream_interpretations.sql` — Tabloyu, indeksleri ve RLS politikalarını oluşturur.
2. `01_insert_part_01.sql` → `01_insert_part_15.sql` — **8.761** temiz kaydı parça parça (her biri ~317–897 KB) aktarır.
3. `99_verify_import.sql` — Kayıt sayısı, boş/tekrar kontrolü, Türkçe tam metin arama (FTS), trigram ve RLS kontrollerini yapar.

## Önemli Lisans Uyarısı

Hugging Face veri seti `apache-2.0` etiketiyle yayımlanmış olsa da, ham `ruya.csv` dosyasının `8779.` satırında `http://www.ruyada.com.tr` gizlilik politikası metni ve çeşitli satırlarda web navigasyon ifadeleri (`tıklayınız.`) bulunmaktadır.

- **Geliştirme / prototip:** Teknik olarak sorunsuz çalışır.
- **Ticari App Store yayını:** Üçüncü taraf kaynak site içeriğinden dolayı telif riski vardır. Yayına çıkmadan önce hak sahibinden izin alınması veya özgün/lisanslı içerik kullanılması önerilir.
