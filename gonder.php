<?php

declare(strict_types=1);

/**
 * Keşif talebi formu — sunucu tarafı işleyici.
 *
 * Node.js/Express + PostgreSQL backend'inin yerini alır. Sürekli çalışan
 * ayrı bir sunucu süreci gerektirmez — talepler MySQL'e (config.php'deki
 * bağlantı bilgileriyle) kaydedilir, MySQL'i de neredeyse her paylaşımlı
 * PHP hosting'i ücretsiz sağlar.
 *
 * ÖNEMLİ: İstemci tarafı (script.js) doğrulaması yalnızca kullanıcı deneyimi
 * içindir — tarayıcı konsolundan ya da doğrudan bu adrese istek atarak
 * atlanabilir. Bu yüzden burada TÜM kurallar sunucu tarafında bağımsız olarak
 * tekrar kontrol ediliyor; asıl güvenlik sınırı burasıdır.
 */

require __DIR__ . '/config.php';
require __DIR__ . '/guvenlik.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Yalnızca POST istekleri kabul edilir.']);
    exit;
}


$dataDir = __DIR__ . '/data';
guvenliDataKlasoru($dataDir);
$limitFile = $dataDir . '/form_limit.php';

/* ---------------------------------------------------------
   Basit IP bazlı hız sınırı: aynı IP'den 15 dakikada en fazla 10 gönderim.
   --------------------------------------------------------- */
$ip = $_SERVER['REMOTE_ADDR'] ?? 'bilinmiyor';
if (tooManyAttempts($limitFile, $ip, 10, 15 * 60)) {
    http_response_code(429);
    echo json_encode(['success' => false, 'message' => 'Çok fazla deneme yaptınız. Lütfen biraz sonra tekrar deneyin.']);
    exit;
}

/* ---------------------------------------------------------
   Girdi oku — script.js JSON gönderiyor, ama normal form
   gönderimini de (application/x-www-form-urlencoded) destekleyelim.
   --------------------------------------------------------- */
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'application/json') !== false) {
    $input = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($input)) {
        $input = [];
    }
} else {
    $input = $_POST;
}

function s(array $a, string $k): string
{
    return isset($a[$k]) && is_string($a[$k]) ? trim($a[$k]) : '';
}

$name         = s($input, 'name');
$phone        = s($input, 'phone');
$email        = s($input, 'email');
$systemType   = s($input, 'systemType');
$installPlace = s($input, 'installPlace');
$message      = s($input, 'message');
$cartSummary  = s($input, 'cartSummary');
$botcheck     = s($input, 'botcheck');

/* Görünmez bot tuzağı doluysa: kullanıcıya normal başarı mesajı göster
   ama hiçbir şey kaydetme — botlara sistemi tanıyıp tanımadıklarını belli etme. */
if ($botcheck !== '') {
    echo json_encode(['success' => true]);
    exit;
}

/* ---------------------------------------------------------
   Sunucu tarafı doğrulama — script.js'teki kurallarla birebir aynı
   --------------------------------------------------------- */
$errors = [];

if (mb_strlen($name) < 3 || mb_strlen($name) > 80
    || !preg_match('/^[A-Za-zÇĞİIÖŞÜçğıöşü\'\s-]+$/u', $name)) {
    $errors[] = 'Ad soyad geçersiz.';
}

function isValidTRPhone(string $raw): bool
{
    $digits = preg_replace('/\D/', '', $raw) ?? '';
    if (strlen($digits) !== 10) {
        return false;
    }
    if (preg_match('/^(\d)\1{9}$/', $digits)) {
        return false; // hepsi aynı rakam
    }
    if ($digits === '0123456789' || $digits === '9876543210') {
        return false; // ardışık
    }
    $first = $digits[0];
    $second = $digits[1];
    if ($first === '5') {
        return in_array($second, ['0', '1', '3', '4', '5', '6'], true);
    }
    return in_array($first, ['2', '3', '4'], true);
}

if (strlen($phone) > 20 || !isValidTRPhone($phone)) {
    $errors[] = 'Telefon numarası geçersiz. Geçerli bir sabit hat ya da cep telefonu numarası girin.';
}

if ($email !== '' && (strlen($email) > 120
    || !preg_match('/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/', $email))) {
    $errors[] = 'E-posta geçersiz.';
}

if ($systemType !== '' && !in_array($systemType, ['kablolu', 'wifi', 'hibrit'], true)) {
    $errors[] = 'Sistem türü geçersiz.';
}

if ($installPlace !== '' && !in_array($installPlace, ['konut', 'isyeri', 'tesis', 'site', 'diger'], true)) {
    $errors[] = 'Kurulum yeri geçersiz.';
}

if ($message !== '' && (mb_strlen($message) > 600 || preg_match('/[<>]/', $message))) {
    $errors[] = 'Mesaj geçersiz veya çok uzun.';
}

if ($cartSummary !== '' && (mb_strlen($cartSummary) > 1000 || preg_match('/[<>]/', $cartSummary))) {
    $errors[] = 'Sepet verisi geçersiz.';
}

/* KVKK onayı: script.js true gönderir, normal form gönderiminde işaretli
   kutu "on" olarak gelir. Onay yoksa kişisel veri kaydedilmez. */
if (!in_array($input['kvkk'] ?? null, [true, 'on'], true)) {
    $errors[] = 'Devam etmek için Aydınlatma Metni onayı gerekiyor.';
}

if ($errors) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => implode(' ', $errors)]);
    exit;
}

/* ---------------------------------------------------------
   Veritabanına ekle — hazırlanmış sorgu (prepared statement) kullanılır,
   yani $name/$phone/... değerleri SQL komutunun bir PARÇASI değil, ayrı
   birer PARAMETRE olarak gönderilir. Bu, SQL enjeksiyonuna karşı asıl
   korumadır: kullanıcı mesaj alanına "'; DROP TABLE talepler; --" gibi
   bir şey yazsa bile, bu metin sorgunun parçası olarak yorumlanmaz,
   sadece "mesaj" sütununa yazılacak düz bir metin olarak ele alınır.
   --------------------------------------------------------- */
try {
    $stmt = db()->prepare(
        'INSERT INTO talepler (ad_soyad, telefon, eposta, sistem_turu, kurulum_yeri, mesaj, sepet_urunleri)
         VALUES (:ad_soyad, :telefon, :eposta, :sistem_turu, :kurulum_yeri, :mesaj, :sepet_urunleri)'
    );
    $stmt->execute([
        ':ad_soyad'       => $name,
        ':telefon'        => $phone,
        ':eposta'         => $email !== '' ? $email : null,
        ':sistem_turu'    => $systemType !== '' ? $systemType : null,
        ':kurulum_yeri'   => $installPlace !== '' ? $installPlace : null,
        ':mesaj'          => $message !== '' ? $message : null,
        ':sepet_urunleri' => $cartSummary !== '' ? $cartSummary : null,
    ]);
} catch (PDOException $e) {
    error_log('talep kaydi hatasi: ' . $e->getMessage());
    http_response_code(500);
    // Veritabani hatasinin detayini istemciye asla gonderme — ic yapiyi ifsa eder.
    echo json_encode(['success' => false, 'message' => 'Sunucu tarafında bir hata oluştu. Lütfen tekrar deneyin.']);
    exit;
}

/* ---------------------------------------------------------
   E-posta bildirimi — "best effort": başarısız olsa bile talep
   zaten veritabanına kaydedildiği için kullanıcıya hata gösterilmez.
   Bazı ucuz hosting paketlerinde mail() kapalı/sınırlı olabilir;
   böyle bir durumda talepleri talepler.php panelinden görürsünüz.
   --------------------------------------------------------- */
if (BILDIRIM_EPOSTA !== 'BURAYA_KENDI_EPOSTANIZI_YAZIN@ornek.com') {
    $subject = '=?UTF-8?B?' . base64_encode('Yeni Keşif Talebi — ' . $name) . '?=';
    $body = "Yeni bir keşif talebi geldi:\n\n"
        . "Ad Soyad: {$name}\n"
        . "Telefon: {$phone}\n"
        . 'E-posta: ' . ($email !== '' ? $email : '(belirtilmedi)') . "\n"
        . 'Sistem Türü: ' . ($systemType !== '' ? $systemType : '(belirtilmedi)') . "\n"
        . 'Kurulum Yeri: ' . ($installPlace !== '' ? $installPlace : '(belirtilmedi)') . "\n"
        . 'Sepetteki Ürünler: ' . ($cartSummary !== '' ? $cartSummary : '(boş)') . "\n"
        . 'Mesaj: ' . ($message !== '' ? $message : '(belirtilmedi)') . "\n";
    /* $_SERVER['HTTP_HOST'], istemcinin gonderdigi Host basligindan gelir ve
       ziyaretci tarafindan degistirilebilir — e-posta basligina dogrudan
       konursa (teorik) baslik enjeksiyonu riski tasir. Sabit bir deger
       kullanmak bu riski tamamen ortadan kaldirir. */
    $headers = "Content-Type: text/plain; charset=UTF-8\r\n"
        . 'From: no-reply@ornek.com';
    @mail(BILDIRIM_EPOSTA, $subject, $body, $headers);
}

echo json_encode(['success' => true]);
