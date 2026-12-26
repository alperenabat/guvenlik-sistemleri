<?php

declare(strict_types=1);

/**
 * Paylaşılan güvenlik yardımcıları — hem gonder.php (form gönderimi) hem
 * talepler.php (panel girişi) tarafından kullanılır.
 */

/**
 * Dosyanın en başına yazılan bu satır, dosya tarayıcıdan DOĞRUDAN istenirse
 * (ör. birileri /data/form_limit.php adresini bilerek dener) PHP'nin hemen
 * çalışıp durmasını sağlar — hiçbir içerik (ziyaretçi IP'leri dahil) dışarı
 * sızmaz. Bu koruma yalnızca dosya adının sonunun ".php" olmasına bağlıdır;
 * Apache/Nginx/başka hiçbir web sunucusu ayrımı yapmadan, PHP çalıştıran
 * HER sunucuda otomatik işler — .htaccess'e ihtiyaç duymaz.
 * Dosya adları da bu yüzden .json değil .php ile bitmeli (bkz. gonder.php,
 * talepler.php).
 */
const GUARD_LINE = "<?php exit; ?>\n";

/**
 * Basit, dosya tabanlı IP hız sınırlayıcı. Aynı IP'den belirli bir zaman
 * penceresinde izin verilenden fazla deneme yapılırsa true döner.
 *
 * $limitFile  — deneme kayıtlarının tutulduğu dosya (.php ile bitmeli —
 *               yukarıdaki GUARD_LINE açıklamasına bakın). Her kullanım
 *               amacı için ayrı bir dosya kullanın, örn. form ve giriş
 *               denemeleri birbirini etkilemesin diye.
 * $ip         — istekte bulunan IP adresi
 * $max        — pencere içinde izin verilen en fazla deneme sayısı
 * $windowSecs — pencere uzunluğu (saniye)
 */
function tooManyAttempts(string $limitFile, string $ip, int $max, int $windowSecs): bool
{
    $now = time();

    $fp = fopen($limitFile, 'c+');
    if (!$fp) {
        return false; // kilit dosyası açılamazsa isteği engelleme
    }
    flock($fp, LOCK_EX);

    $raw = stream_get_contents($fp);
    $guardLen = strlen(GUARD_LINE);
    if (substr($raw, 0, $guardLen) === GUARD_LINE) {
        $raw = substr($raw, $guardLen); // koruma satırını atla, gerçek veri sonrasında
    }
    $data = $raw !== '' ? json_decode($raw, true) : [];
    if (!is_array($data)) {
        $data = [];
    }

    $prune = static function (array $times) use ($now, $windowSecs): array {
        return array_values(array_filter($times, static fn ($t) => ($now - $t) < $windowSecs));
    };

    $entries = $prune($data[$ip] ?? []);
    $blocked = count($entries) >= $max;

    if (!$blocked) {
        $entries[] = $now;
        $data[$ip] = $entries;

        // eski IP kayıtlarını da temizle, dosya sonsuza kadar büyümesin
        foreach ($data as $key => $times) {
            $data[$key] = $prune($times);
            if (empty($data[$key])) {
                unset($data[$key]);
            }
        }

        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, GUARD_LINE . json_encode($data));
    }

    flock($fp, LOCK_UN);
    fclose($fp);
    return $blocked;
}

/**
 * data/ klasörünü oluşturur (yoksa) ve tarayıcıdan doğrudan erişimi
 * engelleyen .htaccess'i içine yazar. Hem gonder.php hem talepler.php
 * aynı klasörü (farklı dosyalarla) kullandığı için ortak fonksiyon.
 */
function guvenliDataKlasoru(string $dataDir): void
{
    if (!is_dir($dataDir)) {
        mkdir($dataDir, 0755, true);
    }
    $htaccessFile = $dataDir . '/.htaccess';
    if (!file_exists($htaccessFile)) {
        file_put_contents(
            $htaccessFile,
            "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n"
            . "<IfModule !mod_authz_core.c>\n    Deny from all\n</IfModule>\n"
        );
    }
}
