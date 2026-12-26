-- Güvenlik Kamera Sistemleri — veritabanı kurulumu
--
-- phpMyAdmin'de: sol menüden "Yeni" ile "guvenlik_sistemleri" adında bir
-- veritabanı oluşturun, içine girin, üstteki "SQL" sekmesine tıklayıp bu
-- dosyanın tamamını yapıştırıp "Git"e basın. Tek seferlik bir işlem.

CREATE TABLE IF NOT EXISTS talepler (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tarih           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ad_soyad        VARCHAR(80) NOT NULL,
  telefon         VARCHAR(20) NOT NULL,
  eposta          VARCHAR(120) NULL,
  sistem_turu     VARCHAR(20) NULL,
  kurulum_yeri    VARCHAR(20) NULL,
  mesaj           TEXT NULL,
  sepet_urunleri  VARCHAR(1000) NULL,
  INDEX idx_tarih (tarih)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_turkish_ci;
