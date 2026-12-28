# Güvenlik Kamera Sistemleri Web Sitesi

Güvenlik kamerası satan bir firma için hazırlanan tanıtım sitesi. Ziyaretçi ürünleri inceler, ilgilendiklerini listesine ekler ve keşif talebi gönderir. Talepler MySQL'e kaydedilir, şifre korumalı panelde listelenir.

> Bu depodaki firma adı, adres, telefon ve e-posta örnektir.

**Kullanılanlar:** PHP, MySQL, PDO, JavaScript, HTML5, CSS3. Framework ve derleme adımı yok.

## Neler var

- Ürün kartları ve tek şablondan üretilen ürün detay sayfası (`urun.html?id=...`)
- Seçilen ürünleri tarayıcıda (`localStorage`) tutan istek listesi
- Kaydırdıkça ilerleyen kamera animasyonu
- Keşif talebi formu ve talep paneli
- KVKK aydınlatma metni

## Nasıl çalışıyor

### Form gönderilince

1. `script.js` alanları tarayıcıda kontrol eder ve isteği gönderir.
2. `gonder.php` aynı IP'den 15 dakikada 10'dan fazla gönderimi reddeder.
3. Görünmez bot tuzağı doluysa talep kaydedilmez.
4. Bütün alanlar ve KVKK onayı sunucuda yeniden doğrulanır. Tarayıcıdaki kontrol atlanabildiği için asıl kontrol budur.
5. Talep, hazırlanmış sorguyla MySQL'e yazılır.
6. E-posta adresi ayarlandıysa bildirim gönderilir.

### Kamera animasyonu

Kamera görüntüsü ve videosu yapay zekâ aracı Flow ile üretildi. Saniyede 30 karelik video 240 ayrı fotoğrafa bölündü. JavaScript, bölümün ne kadar kaydırıldığını 0 ile 1 arasında hesaplar ve karşılık gelen kareyi gösterir: yarısına gelindiyse yaklaşık 120. kare. İşletim sisteminde hareket azaltma açıksa animasyon çalışmaz.

## Güvenlik

| Risk | Önlem |
|---|---|
| SQL enjeksiyonu | PDO ile hazırlanmış sorgular |
| Panelde zararlı kod çalıştırma (XSS) | Çıktıda `htmlspecialchars` |
| Şifre deneme saldırısı | IP başına 15 dakikada en fazla 8 deneme |
| Oturum çalma | `HttpOnly` ve `SameSite=Strict` çerez, girişte yenilenen oturum kimliği |
| Bot gönderimi | Görünmez bot tuzağı ve gönderim sınırı |
| Şifrelerin sızması | Panel şifresinin yalnızca hash'i saklanır (`password_hash`). `config.php` Git'e eklenmez |
| Onaysız kişisel veri kaydı | KVKK onayı yoksa sunucu talebi reddeder |
| Panelin başka sitede çerçeveye alınması | `Content-Security-Policy` ve `X-Frame-Options` başlıkları |
| Dosyaların listelenmesi | `.htaccess` ile klasör listesi ve iç dosyalar kapalı |

## Kurulum (XAMPP)

1. Dosyaları `C:\xampp\htdocs\guvenlik-sistemleri` klasörüne kopyalayın.
2. phpMyAdmin'de `guvenlik_sistemleri` adlı veritabanını açıp `schema.sql` dosyasını çalıştırın.
3. `config.example.php` dosyasını `config.php` adıyla kopyalayıp veritabanı bilgilerini girin. Panel şifresinin hash'ini şu komutla üretip `PANEL_SIFRE_HASH` değerine yapıştırın:

   ```
   C:\xampp\php\php.exe -r "echo password_hash('sifreniz', PASSWORD_DEFAULT);"
   ```

4. `http://localhost/guvenlik-sistemleri/` adresini açın. Panel `talepler.php` adresindedir.

## Dosyalar

| Dosya | Görevi |
|---|---|
| `website.html`, `urun.html`, `kvkk.html` | Sayfalar |
| `styles.css` | Tasarım |
| `script.js` | Ürünler, istek listesi, form kontrolü, animasyon |
| `gonder.php` | Formu doğrular ve kaydeder |
| `talepler.php` | Talep paneli |
| `guvenlik.php` | Deneme sınırlayıcı |
| `config.example.php` | Şifresiz örnek ayar dosyası |
| `schema.sql` | Veritabanı tablosu |

## Geliştirme

Bu projeyi yapay zekâ destekli geliştirdim.
