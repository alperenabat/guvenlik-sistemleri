<?php

declare(strict_types=1);

/* Oturum çerezi varsayılan ayarlarla HttpOnly/Secure/SameSite bayrakları
   taşımaz — bu, ileride bir XSS çıkarsa JavaScript'in oturum kimliğini
   (session id) doğrudan okuyup çalabileceği, ya da başka bir siteden
   otomatik istekle oturumun kötüye kullanılabileceği anlamına gelir.
   session_start()'tan ÖNCE çağrılmalı, sonra etkisi olmaz. */
session_set_cookie_params([
    'lifetime' => 0,
    'path'     => '/',
    'httponly' => true,       // JavaScript document.cookie ile okuyamaz
    'samesite' => 'Strict',   // baska bir siteden gelen isteklerde cerez gonderilmez
    'secure'   => !empty($_SERVER['HTTPS']), // HTTPS'de calisirken cerez yalnizca https'de gonderilir
]);
session_start();

/**
 * Gelen keşif taleplerini gösteren, şifre korumalı basit panel.
 * Panel şifresi config.php içindedir; o dosya git'e eklenmez.
 */

require __DIR__ . '/config.php';
require __DIR__ . '/guvenlik.php';

$dataDir = __DIR__ . '/data';
guvenliDataKlasoru($dataDir);
$loginLimitFile = $dataDir . '/login_limit.php';
$ip = $_SERVER['REMOTE_ADDR'] ?? 'bilinmiyor';

$hataliGiris = false;
$cokFazlaDeneme = false;

if (isset($_GET['cikis'])) {
    $_SESSION = [];
    session_destroy();
    header('Location: talepler.php');
    exit;
}

/* Şifre denemesi başına bir "hak" harcanır — aynı IP'den 15 dakikada en
   fazla 8 yanlış/doğru deneme. Otomatik şifre deneme (brute-force)
   saldırılarına karşı asıl koruma budur. */
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['sifre'])) {
    if (tooManyAttempts($loginLimitFile, $ip, 8, 15 * 60)) {
        $cokFazlaDeneme = true;
    } elseif (hash_equals(PANEL_SIFRE, (string) $_POST['sifre'])) {
        session_regenerate_id(true);
        $_SESSION['panel_giris'] = true;
    } else {
        $hataliGiris = true;
    }
}

$girisYapildi = !empty($_SESSION['panel_giris']);

function h(string $v): string
{
    return htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
}
?>
<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Keşif Talepleri</title>
<style>
  :root{ --bg:#0B1420; --card:#16283C; --border:#253347; --text:#EAF1F8; --muted:#93A6BD; --brand:#0E6FE8; }
  *{ box-sizing:border-box; }
  body{ font-family:system-ui,-apple-system,"Segoe UI",sans-serif; background:var(--bg); color:var(--text); margin:0; padding:32px 20px; }
  .wrap{ max-width:1200px; margin:0 auto; }
  h1{ font-size:1.35rem; margin:0; }
  .login{ max-width:320px; margin:100px auto; background:var(--card); padding:28px; border-radius:14px; border:1px solid var(--border); }
  .login input{ width:100%; padding:12px 14px; margin:12px 0; border-radius:8px; border:1px solid var(--border); background:var(--bg); color:var(--text); font-size:1rem; }
  .login button{ width:100%; padding:12px; border-radius:8px; border:0; background:var(--brand); color:#fff; font-weight:700; font-size:1rem; cursor:pointer; }
  .err{ color:#FCA5A5; font-size:.88rem; margin:0; }
  .top{ display:flex; justify-content:space-between; align-items:center; margin-bottom:22px; flex-wrap:wrap; gap:10px; }
  .top a{ color:var(--muted); text-decoration:none; font-size:.9rem; }
  .top a:hover{ color:#fff; }
  .table-scroll{ overflow-x:auto; border-radius:12px; border:1px solid var(--border); }
  table{ width:100%; border-collapse:collapse; font-size:.85rem; min-width:900px; }
  th,td{ padding:10px 12px; text-align:left; border-bottom:1px solid var(--border); vertical-align:top; }
  th{ background:#0E1A28; font-family:ui-monospace,monospace; text-transform:uppercase; font-size:.7rem; letter-spacing:.05em; color:var(--muted); position:sticky; top:0; }
  tbody tr:hover{ background:rgba(255,255,255,.03); }
  tr:last-child td{ border-bottom:0; }
  .empty{ color:var(--muted); padding:60px 20px; text-align:center; background:var(--card); border-radius:12px; border:1px solid var(--border); }
  .count{ color:var(--muted); font-size:.85rem; }
</style>
</head>
<body>

<?php if (!$girisYapildi): ?>

  <form class="login" method="post">
    <h1>Panele Giriş</h1>
    <?php if ($cokFazlaDeneme): ?>
      <p class="err">Çok fazla deneme yaptınız. Lütfen biraz sonra tekrar deneyin.</p>
    <?php elseif ($hataliGiris): ?>
      <p class="err">Şifre yanlış, tekrar deneyin.</p>
    <?php endif; ?>
    <input type="password" name="sifre" placeholder="Şifre" required autofocus autocomplete="current-password">
    <button type="submit">Giriş Yap</button>
  </form>

<?php else: ?>

  <div class="wrap">
    <div class="top">
      <h1>Gelen Keşif Talepleri</h1>
      <a href="?cikis=1">Çıkış yap</a>
    </div>

    <?php
      $rows = [];
      $dbError = null;
      try {
          $stmt = db()->query(
              'SELECT tarih, ad_soyad, telefon, eposta, sistem_turu, kurulum_yeri, mesaj, sepet_urunleri
               FROM talepler ORDER BY tarih DESC'
          );
          $rows = $stmt->fetchAll();
      } catch (PDOException $e) {
          $dbError = $e->getMessage();
      }
      $kolonBasliklari = [
          'tarih' => 'Tarih', 'ad_soyad' => 'Ad Soyad', 'telefon' => 'Telefon',
          'eposta' => 'E-posta', 'sistem_turu' => 'Sistem Türü', 'kurulum_yeri' => 'Kurulum Yeri',
          'mesaj' => 'Mesaj', 'sepet_urunleri' => 'Sepetteki Ürünler',
      ];
    ?>

    <?php if ($dbError !== null): ?>
      <p class="empty">
        Veritabanına bağlanılamadı.<br>
        <code style="color:#FCA5A5"><?= h($dbError) ?></code><br><br>
        <code>config.php</code> içindeki bağlantı bilgilerini ve
        <code>schema.sql</code>'i phpMyAdmin'de çalıştırdığınızı kontrol edin.
      </p>
    <?php elseif (!$rows): ?>
      <p class="empty">Henüz gelen bir talep yok.</p>
    <?php else: ?>
      <p class="count"><?= count($rows) ?> talep</p>
      <div class="table-scroll">
        <table>
          <thead>
            <tr><?php foreach ($kolonBasliklari as $baslik): ?><th><?= h($baslik) ?></th><?php endforeach; ?></tr>
          </thead>
          <tbody>
            <?php foreach ($rows as $row): ?>
              <tr>
                <?php foreach (array_keys($kolonBasliklari) as $kolon): ?>
                  <td><?= nl2br(h((string) ($row[$kolon] ?? ''))) ?></td>
                <?php endforeach; ?>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    <?php endif; ?>
  </div>

<?php endif; ?>

</body>
</html>
