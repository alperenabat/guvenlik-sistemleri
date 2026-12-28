<?php

declare(strict_types=1);

/**
 * Veritabanı bağlantı ayarları — ÖRNEK DOSYA.
 *
 * Bu dosyayı "config.php" olarak kopyalayıp gerçek bilgilerinizi girin.
 * config.php, .gitignore içinde listelidir — yani asıl şifreniz git
 * geçmişine hiç girmez, sadece bu şifresiz örnek dosya commit edilir.
 *
 * BİLEREK 'root' KULLANMIYORUZ: root, sunucudaki TÜM veritabanlarına tam
 * yetkiye sahip. Bunun yerine sadece 'guvenlik_sistemleri.talepler'
 * tablosunda SELECT/INSERT yapabilen, kısıtlı bir kullanıcı oluşturun —
 * en kötü ihtimalle bu bilgiler sızsa bile saldırgan yalnızca talep
 * kayıtlarını okuyup sahte kayıt ekleyebilir, veritabanını silemez.
 *
 * Gerçek hosting'e yüklerken, hosting panelinizden (cPanel → MySQL
 * Databases) aynı mantıkla kısıtlı bir kullanıcı oluşturup bu dört satırı
 * onunla güncelleyin — kodun başka hiçbir yerine dokunmanız gerekmez.
 */
define('DB_HOST', 'localhost');
define('DB_NAME', 'guvenlik_sistemleri');
define('DB_USER', 'guvenlik_app');
define('DB_PASS', 'buraya_kendi_sifreni_yaz');
define('DB_CHARSET', 'utf8mb4');

/**
 * Tek bir paylaşılan PDO bağlantısı döndürür (aynı istek içinde tekrar tekrar
 * bağlanmasın diye). Bağlantı kurulamazsa PDOException fırlatır — bunu
 * çağıran taraf (gonder.php / talepler.php) kendi try/catch'inde yakalar.
 */
function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=' . DB_CHARSET;
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false, // gerçek hazırlanmış sorgular — SQL enjeksiyonuna karşı asıl koruma
        ]);
    }
    return $pdo;
}

/**
 * Talep panelinin (talepler.php) giriş şifresinin hash'i — şifrenin kendisi
 * DEĞİL. Hash üretmek için komut satırında:
 *   php -r "echo password_hash('sifreniz', PASSWORD_DEFAULT);"
 * Çıkan metni tek tırnak içinde aşağıya yapıştırın.
 */
define('PANEL_SIFRE_HASH', 'BURAYA_SIFRENIN_HASHINI_YAZIN');

/** Yeni taleplerin bildirileceği e-posta adresi. */
define('BILDIRIM_EPOSTA', 'BURAYA_KENDI_EPOSTANIZI_YAZIN@ornek.com');
