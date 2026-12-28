/* =========================================================
   ÖRNEK GÜVENLİK SİSTEMLERİ — arayüz davranışları
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };

  /* Sabitlenen (sticky) sahnenin yüksekliği görüntü alanına birebir eşitlenir.
     Mobil tarayıcı çubuğunun açılıp kapanması sıçramaya yol açmasın diye
     yalnızca belirgin değişimlerde güncellenir. */
  var vhLocked = 0;
  function syncViewportUnit() {
    var h = window.innerHeight;
    if (Math.abs(h - vhLocked) < 60) return false;
    vhLocked = h;
    document.documentElement.style.setProperty('--vh', h + 'px');
    return true;
  }
  syncViewportUnit();

  /* ---------------------------------------------------------
     ÜRÜN VERİSİ + SEPET (istek listesi) — localStorage tabanlı
     Not: 1-7 numaralı bölümlerden önce tanımlanıyor çünkü hem
     "6) İletişim formu" hem "urun.html" sayfası bu veriyi kullanıyor.
     Burada gerçek bir satın alma/ödeme yok — kullanıcı ilgilendiği
     ürünleri işaretliyor, biz bunları keşif talebi formuna ekliyoruz.
     --------------------------------------------------------- */
  var PRODUCTS = [
    { id: 'sv-b420', category: 'kablolu', tag: 'PoE',
      name: 'SV-B420 Bullet', sub: 'Dış mekân · 4 MP · 30 m gece görüşü',
      desc: 'Uzun menzilli bahçe, otopark ve cephe izlemesi için klasik bullet gövde. Tek kabloyla hem enerji hem veri.',
      specs: ['4 MP / 2560×1440', 'PoE 802.3af', 'IP67 gövde', 'H.265+ kayıt'],
      img: 'https://images.unsplash.com/photo-1496368077930-c1e31b4e5b44?auto=format&fit=crop&w=1400&q=80',
      alt: 'Duvara monte edilmiş iki adet beyaz bullet tipi güvenlik kamerası' },
    { id: 'sv-d510', category: 'kablolu', tag: 'PoE',
      name: 'SV-D510 Dome', sub: 'İç mekân / tavan · 5 MP · vandal korumalı',
      desc: 'Mağaza, okul ve koridorlarda dikkat çekmeden geniş alan tarar. Metal kubbe darbeye karşı IK10 sınıfında.',
      specs: ['5 MP / 2880×1620', 'IK10 darbe direnci', '106° geniş açı', 'Dahili mikrofon'],
      img: 'https://images.unsplash.com/photo-1643123182527-3bd30840e7ed?auto=format&fit=crop&w=1400&q=80',
      alt: 'Bina tavanına monte edilmiş kubbe tipi güvenlik kamerası' },
    { id: 'sv-t340', category: 'kablolu', tag: 'PoE',
      name: 'SV-T340 Turret ColorVu', sub: 'Dış mekân · 4 MP · 24 saat renkli',
      desc: 'Kızılötesi yerine beyaz ışık kullanır; gece de siyah-beyaz değil renkli görüntü kaydeder. Kıyafet ve araç rengi seçilebilir.',
      specs: ['f/1.0 diyafram', 'Gece renkli görüntü', 'Sesli uyarı hoparlörü', 'IP67'],
      img: 'https://images.unsplash.com/photo-1549109926-58f039549485?auto=format&fit=crop&w=1400&q=80',
      alt: 'Duvara asılı beyaz gözetleme kamerası' },
    { id: 'sv-p900', category: 'kablolu', tag: 'PoE+',
      name: 'SV-P900 PTZ', sub: 'Geniş saha · 25× optik zoom · otomatik takip',
      desc: 'Fabrika sahası, liman ve site girişleri için. Hareket algıladığında hedefi kendi kendine izler, plaka okunacak kadar yakınlaşır.',
      specs: ['25× optik zoom', '360° sonsuz dönüş', 'Otomatik hedef takibi', '150 m IR'],
      img: 'https://images.unsplash.com/photo-1618482914248-29272d021005?auto=format&fit=crop&w=1400&q=80',
      alt: 'Siyah gri gövdeli hareketli gözetleme kamerası' },
    { id: 'sv-a700', category: 'kablolu', tag: 'ANPR',
      name: 'SV-A700 Plaka Tanıma', sub: 'Giriş kontrol · 4 MP · yerleşik AI',
      desc: 'Bariyer ve otopark girişlerinde plakayı 60 km/s hıza kadar okur, tanımlı listedeki araca kapıyı kendisi açtırır.',
      specs: ['%98 okuma başarımı', 'Beyaz/kara liste', 'Röle çıkışı', 'Gece plaka modu'],
      img: 'https://images.unsplash.com/photo-1585206031650-9e9a7c87dcfe?auto=format&fit=crop&w=1400&q=80',
      alt: 'Kablolu bağlantılı beyaz ve siyah gözetleme cihazı' },
    { id: 'sv-nvr16', category: 'kablolu', tag: 'NVR',
      name: 'SV-NVR16 Kayıt Ünitesi', sub: '16 kanal · 2× 8 TB disk · RAID 1',
      desc: 'Tüm kablolu kameraların beyni. Aynı anda 16 akışı kaydeder, iki diske eşzamanlı yazarak tek disk arızasında kayıp yaşatmaz.',
      specs: ['16 PoE portu', '90 güne kadar arşiv', 'RAID 1 yedekleme', 'Uzaktan erişim'],
      img: 'https://images.unsplash.com/photo-1605810230434-7631ac76ec81?auto=format&fit=crop&w=1400&q=80',
      alt: 'Çok sayıda güvenlik ekranının bulunduğu izleme merkezi duvarı' },
    { id: 'aircam-mini', category: 'wifi', tag: 'Wi-Fi 6',
      name: 'AirCam Mini 2K', sub: 'İç mekân · 2K · beş dakikada kurulum',
      desc: 'Prize tak, uygulamadan QR okut, bitti. Bebek odası, salon ve küçük ofisler için en hızlı başlangıç.',
      specs: ['2304×1296', 'Çift yönlü ses', 'microSD 256 GB', 'Wi-Fi 6 / 2.4–5 GHz'],
      img: 'https://images.unsplash.com/photo-1589935447067-5531094415d1?auto=format&fit=crop&w=1400&q=80',
      alt: 'Sehpa üzerinde duran beyaz ve siyah kablosuz iç mekân kamerası' },
    { id: 'aircam-pan', category: 'wifi', tag: 'Pan-Tilt',
      name: 'AirCam Pan 360°', sub: 'İç mekân · 3 MP · motorlu tarama',
      desc: 'Tek kamerayla tüm odayı döner. Hareket gördüğünde kendisi çevirip hedefi kadraja alır, siz uygulamadan yön veremeseniz bile.',
      specs: ['355° yatay / 90° dikey', 'Otomatik hedef takibi', 'Gizlilik modu', 'Sesli sirenli uyarı'],
      img: 'https://images.unsplash.com/photo-1528312635006-8ea0bc49ec63?auto=format&fit=crop&w=1400&q=80',
      alt: 'Direk üzerine monte edilmiş beyaz güvenlik kamerası' },
    { id: 'aircam-solar', category: 'wifi', tag: '4G + Solar',
      name: 'AirCam Solar 4G', sub: 'Dış mekân · bataryalı · elektriksiz nokta',
      desc: 'Bağ, şantiye ve tarla gibi ne elektrik ne internet olan yerler için. Güneş paneliyle şarj olur, SIM kartla yayın yapar.',
      specs: ['10.000 mAh batarya', 'Güneş paneli dahil', '4G LTE / SIM', 'PIR uyandırma'],
      img: 'https://images.unsplash.com/photo-1712095314547-31ab72fdc1b9?auto=format&fit=crop&w=1400&q=80',
      alt: 'Bir binanın dış cephesine takılmış kablosuz güvenlik kamerası' },
    { id: 'aircam-duo', category: 'wifi', tag: 'Çift Lens',
      name: 'AirCam Duo', sub: 'Dış mekân · 2×2K · 180° birleşik görüntü',
      desc: 'İki lensin görüntüsünü tek panoramik kareye diker. Bir kamera parasıyla köşe dönen iki cepheyi birden görürsünüz.',
      specs: ['180° panorama', 'İnsan / araç ayrımı', 'Spot ışık', 'IP66'],
      img: 'https://images.unsplash.com/photo-1563920443079-783e5c786b83?auto=format&fit=crop&w=1400&q=80',
      alt: 'Yan yana duran iki gri gözetleme kamerası' },
    { id: 'aircam-doorbell', category: 'wifi', tag: 'Kapı Zili',
      name: 'AirCam Doorbell', sub: 'Kapı önü · 2K · dikey kadraj',
      desc: 'Kapının önünü tepeden tırnağa gösteren dikey görüş alanı. Zile basılmadan önce yaklaşan kişiyi de kaydeder.',
      specs: ['1:1 dikey görüş', 'Bataryalı veya kablolu', 'Anlık bildirim', 'Hazır sesli yanıt'],
      img: 'https://images.unsplash.com/photo-1716380703770-c3dd70781e82?auto=format&fit=crop&w=1400&q=80',
      alt: 'Duvara monte edilmiş ışıklı kablosuz cihazın yakın çekimi' },
    { id: 'aircam-homekit', category: 'wifi', tag: "4'lü Set",
      name: 'AirCam Home Kit', sub: 'Ev paketi · 4 kamera + baz istasyonu',
      desc: 'Müstakil ev ve dubleksler için hazır set. Baz istasyonu kayıtları yerelde tutar, aylık bulut ücreti ödemezsiniz.',
      specs: ['4× 2K kamera', '1 TB yerel kayıt', 'Bulut aboneliği isteğe bağlı', 'Tek uygulama'],
      img: 'https://images.unsplash.com/photo-1722488359737-7a9b8a8436c7?auto=format&fit=crop&w=1400&q=80',
      alt: 'Masa üzerinde bir arada duran kablosuz güvenlik cihazları seti' }
  ];

  function findProduct(id) {
    for (var i = 0; i < PRODUCTS.length; i++) { if (PRODUCTS[i].id === id) return PRODUCTS[i]; }
    return null;
  }

  /* Sepet, ürün id'sini adede eşleyen bir obje olarak tutulur: { "sv-b420": 2, ... }
     Böylece aynı üründen birden fazla eklenebilir — "Sepete Ekle" her tıklamada
     adedi bir artırır, tek başına bir kapatma/açma (toggle) düğmesi değildir. */
  var CART_KEY = 'guvenlik_sepet';
  var CART_MAX_QTY = 20; /* tek üründen makul bir üst sınır — kazara/otomatik tıklama sonsuz büyümesin */

  function getCart() {
    try {
      var raw = window.localStorage.getItem(CART_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);

      /* eski sürümde sepet yalnızca id listesiydi (["sv-b420","aircam-mini"]) —
         bulursak adet-1 olarak yeni formata çeviririz, veri kaybı olmasın */
      if (Array.isArray(parsed)) {
        var migrated = {};
        parsed.forEach(function (id) {
          if (typeof id === 'string') migrated[id] = (migrated[id] || 0) + 1;
        });
        saveCart(migrated);
        return migrated;
      }

      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function saveCart(cart) {
    try { window.localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
    catch (err) { /* localStorage kapalı/dolu olabilir — sessizce geç */ }
  }

  function cartTotalQty(cart) {
    var n = 0;
    Object.keys(cart).forEach(function (id) { n += cart[id]; });
    return n;
  }

  function addToCart(id) {
    if (!findProduct(id)) return; /* bilinmeyen bir ürün id'siyle sepete yazılmasın */
    var cart = getCart();
    var current = cart[id] || 0;
    if (current >= CART_MAX_QTY) { renderCartUI(); return; }
    cart[id] = current + 1;
    saveCart(cart);
    renderCartUI();
  }

  function decrementCart(id) {
    var cart = getCart();
    if (!cart[id]) return;
    cart[id] -= 1;
    if (cart[id] <= 0) delete cart[id];
    saveCart(cart);
    renderCartUI();
  }

  function removeFromCart(id) {
    var cart = getCart();
    delete cart[id];
    saveCart(cart);
    renderCartUI();
  }

  function clearCart() { saveCart({}); renderCartUI(); }

  function renderCartUI() {
    var cart = getCart();
    var totalQty = cartTotalQty(cart);

    var cartLink = document.getElementById('cartLink');
    var countEl = document.getElementById('cartCount');
    if (countEl) countEl.textContent = totalQty;
    if (cartLink) cartLink.classList.toggle('has-items', totalQty > 0);

    var list = document.getElementById('cartList');
    var empty = document.getElementById('cartEmpty');
    if (list) {
      list.innerHTML = '';
      Object.keys(cart).forEach(function (id) {
        var p = findProduct(id);
        if (!p) return;
        var qty = cart[id];

        var li = document.createElement('li');
        li.className = 'cart-item';

        var name = document.createElement('span');
        name.className = 'cart-item__name';
        name.textContent = p.name;

        var stepper = document.createElement('div');
        stepper.className = 'cart-item__qty';

        var minus = document.createElement('button');
        minus.type = 'button';
        minus.className = 'cart-item__step';
        minus.setAttribute('aria-label', p.name + ' adedini bir azalt');
        minus.textContent = '−';
        minus.addEventListener('click', function () { decrementCart(id); });

        var qtyEl = document.createElement('span');
        qtyEl.className = 'cart-item__count';
        qtyEl.textContent = qty;
        qtyEl.setAttribute('aria-live', 'polite');

        var plus = document.createElement('button');
        plus.type = 'button';
        plus.className = 'cart-item__step';
        plus.setAttribute('aria-label', p.name + ' adedini bir artır');
        plus.textContent = '+';
        plus.addEventListener('click', function () { addToCart(id); });

        stepper.appendChild(minus);
        stepper.appendChild(qtyEl);
        stepper.appendChild(plus);

        var remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'cart-item__remove';
        remove.setAttribute('aria-label', p.name + ' ürününü sepetten tamamen çıkar');
        remove.textContent = '×';
        remove.addEventListener('click', function () { removeFromCart(id); });

        li.appendChild(name);
        li.appendChild(stepper);
        li.appendChild(remove);
        list.appendChild(li);
      });
      if (empty) empty.hidden = Object.keys(cart).length > 0;
      list.hidden = Object.keys(cart).length === 0;
    }

    Array.prototype.forEach.call(document.querySelectorAll('.add-to-cart'), function (btn) {
      var id = btn.getAttribute('data-product-id');
      var qty = id ? (cart[id] || 0) : 0;
      btn.classList.toggle('is-added', qty > 0);
      var countEl2 = btn.querySelector('.add-to-cart__count');
      if (countEl2) {
        countEl2.textContent = qty;
        countEl2.hidden = qty === 0;
      }
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.add-to-cart') : null;
    if (!btn) return;
    var id = btn.getAttribute('data-product-id');
    if (!id) return;
    /* her tıklama bir adet daha ekler — "eklendi" durumu artık tekrar tıklamayı engellemez */
    addToCart(id);
  });

  /* ---------------------------------------------------------
     1) Üst bar durumu + mobil menü
     --------------------------------------------------------- */
  var topbar = document.getElementById('topbar');
  var menuToggle = document.getElementById('menuToggle');
  var mobileMenu = document.getElementById('mobileMenu');

  function closeMenu() {
    if (!mobileMenu || mobileMenu.hidden) return;
    mobileMenu.hidden = true;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Menüyü aç');
    topbar.classList.remove('is-open');
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      var open = menuToggle.getAttribute('aria-expanded') === 'true';
      if (open) { closeMenu(); return; }
      mobileMenu.hidden = false;
      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', 'Menüyü kapat');
      topbar.classList.add('is-open');
    });
    mobileMenu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ---------------------------------------------------------
     2) Kaydırma ilerlemesi + etkin bölüm işaretleme
     --------------------------------------------------------- */
  var bar = document.getElementById('scrollBar');
  var railnav = document.getElementById('railnav');
  var railLinks = Array.prototype.slice.call(document.querySelectorAll('[data-rail]'));
  var topLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
  var sectionIds = ['hero', 'hakkimizda', 'teknoloji', 'urunler', 'iletisim', 'bize-ulasin'];
  var sections = sectionIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var steelSection = document.getElementById('teknoloji');

  function setActive(id) {
    railLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-rail') === id);
    });
    topLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('data-nav') === id);
    });
  }

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';

    if (topbar) topbar.classList.toggle('is-stuck', y > 24);

    var line = y + window.innerHeight * 0.35;
    var current = sections[0];
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= line) current = sections[i];
    }
    if (current) setActive(current.id);

    if (railnav && steelSection) {
      var r = steelSection.getBoundingClientRect();
      railnav.classList.toggle('on-steel', r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5);
    }
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------------------------------------------------------
     3) Görünüme girince beliren bloklar
     --------------------------------------------------------- */
  var revealables = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var siblings = Array.prototype.slice.call(el.parentNode.children).filter(function (n) {
          return n.classList && n.classList.contains('reveal');
        });
        var idx = siblings.indexOf(el);
        el.style.transitionDelay = (idx > 0 ? Math.min(idx, 5) * 60 : 0) + 'ms';
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    Array.prototype.forEach.call(revealables, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(revealables, function (el) { el.classList.add('is-in'); });
  }

  /* ---------------------------------------------------------
     4) Sayaçlar
     --------------------------------------------------------- */
  var counters = document.querySelectorAll('.count');
  function runCount(el) {
    var target = parseInt(el.getAttribute('data-to'), 10) || 0;
    if (reduceMotion) { el.textContent = target.toLocaleString('tr-TR'); return; }
    var start = performance.now(), dur = 1400;
    function frame(now) {
      var p = clamp((now - start) / dur, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('tr-TR');
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    Array.prototype.forEach.call(counters, function (el) { cio.observe(el); });
  } else {
    Array.prototype.forEach.call(counters, function (el) { runCount(el); });
  }

  /* ---------------------------------------------------------
     5) Ürün sekmeleri (kablolu / Wi-Fi)
     --------------------------------------------------------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var tabsNote = document.getElementById('tabsNote');
  var notes = {
    kablolu: 'Kablolu sistemler kesintisiz güç ve sabit bant genişliği ister; karşılığında 7/24 kesintisiz kayıt verir.',
    wifi: 'Wi-Fi sistemler aynı gün kurulur ve taşınabilir; kayıt kalitesi ağ sinyalinin gücüne bağlıdır.'
  };

  function selectTab(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById('panel-' + t.getAttribute('data-panel'));
      if (panel) panel.hidden = !on;
      if (on && panel) {
        Array.prototype.forEach.call(panel.querySelectorAll('.reveal'), function (el, i) {
          el.style.transitionDelay = Math.min(i, 5) * 55 + 'ms';
          el.classList.add('is-in');
        });
      }
    });
    if (tabsNote) tabsNote.textContent = notes[tab.getAttribute('data-panel')] || '';
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      var dir = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
      if (!dir) return;
      e.preventDefault();
      var next = tabs[(i + dir + tabs.length) % tabs.length];
      next.focus(); selectTab(next);
    });
  });

  /* ---------------------------------------------------------
     6) İletişim formu — doğrulama
     --------------------------------------------------------- */
  var form = document.getElementById('contactForm');
  if (form) {
    var summary = document.getElementById('formError');
    var success = document.getElementById('formSuccess');
    var submitBtn = document.getElementById('submitBtn');

    /* < ve > karakterleri, tarayıcıda bir metni HTML etiketine çeviren karakterlerdir
       (<script>, <img onerror=...> vb.). Hiçbir form alanında meşru bir kullanım
       alanları yok — bu yüzden hepsinde en baştan reddediyoruz. Bu, "veriyi
       gösterirken temizle" yaklaşımına ek bir katman: veri asla enjeksiyona
       uygun karakterle sistemimize ya da e-postaya gitmiyor. */
    var HTML_CHARS_RE = /[<>]/;
    var NAME_RE = /^[A-Za-zÇĞİIÖŞÜçğıöşü' -]+$/;

    /* Turkiye sabit hat / cep telefonu numaralarini dogrular.
       Kural: 0 ya da +90 olmadan, tam 10 hane; ilk hane 2/3/4 (sabit hat alan kodu)
       ya da 5 (cep telefonu, gecerli GSM operator on ekleriyle) olmali. Ayrica
       "0000000000", "1234567890" gibi rastgele/uydurma numaralari da reddeder —
       bu kontrol sunucu tarafinda (server/index.js) da aynen tekrarlanir, cunku
       tarayici dogrulamasi kullanici tarafindan atlanabilir. */
    var VALID_MOBILE_PREFIXES = ['0', '1', '3', '4', '5', '6']; // 50x,51x,53x,54x,55x,56x
    function isValidTRPhone(raw) {
      var digits = String(raw).replace(/\D/g, '');
      if (digits.length !== 10) return false;
      if (/^(\d)\1{9}$/.test(digits)) return false; // hepsi ayni rakam
      if (digits === '0123456789' || digits === '9876543210') return false; // ardisik
      var first = digits.charAt(0), second = digits.charAt(1);
      if (first === '5') return VALID_MOBILE_PREFIXES.indexOf(second) !== -1;
      return first === '2' || first === '3' || first === '4';
    }

    /* Kullanici yazarken rakam disi karakterleri temizler, basta 0/+90 varsa
       atar ve "533 212 46 50" seklinde boslukla gruplar. */
    function formatTRPhoneInput(raw) {
      var digits = String(raw).replace(/\D/g, '');
      if (digits.indexOf('90') === 0 && digits.length > 10) digits = digits.slice(2);
      if (digits.charAt(0) === '0') digits = digits.slice(1);
      digits = digits.slice(0, 10);
      var parts = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 8), digits.slice(8, 10)]
        .filter(function (p) { return p.length > 0; });
      return parts.join(' ');
    }

    var phoneInput = document.getElementById('f-phone');
    if (phoneInput) {
      phoneInput.addEventListener('input', function () {
        phoneInput.value = formatTRPhoneInput(phoneInput.value);
      });
    }

    var rules = {
      'f-name': function (v) {
        var t = v.trim();
        if (!t) return 'Ad soyad alanı boş bırakılamaz.';
        if (t.length < 3) return 'Lütfen adınızı ve soyadınızı tam yazın.';
        if (t.length > 80) return 'Ad soyad en fazla 80 karakter olabilir.';
        if (!NAME_RE.test(t)) return 'Ad soyad yalnızca harf, boşluk, kesme işareti (\') ve tire (-) içerebilir.';
        return '';
      },
      'f-phone': function (v) {
        var t = v.trim();
        if (!t) return 'Sizi arayabilmemiz için telefon numarası gerekli.';
        if (HTML_CHARS_RE.test(t)) return 'Telefon alanında < veya > karakterleri kullanılamaz.';
        if (!isValidTRPhone(t)) return 'Geçerli bir telefon numarası girin. Örn. 533 212 46 50 (başında 0 olmadan).';
        return '';
      },
      'f-mail': function (v) {
        var t = v.trim();
        if (!t) return '';
        if (HTML_CHARS_RE.test(t)) return 'E-posta alanında < veya > karakterleri kullanılamaz.';
        if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(t)) return 'E-posta adresi geçerli görünmüyor. Örn. ad@ornek.com';
        return '';
      },
      'f-msg': function (v) {
        var t = v.trim();
        if (!t) return '';
        if (HTML_CHARS_RE.test(t)) return 'Mesaj alanında < veya > karakterleri kullanılamaz.';
        if (t.length > 600) return 'Mesaj en fazla 600 karakter olabilir.';
        return '';
      },
      'f-kvkk': function (_v, el) {
        return el.checked ? '' : 'Devam edebilmek için onay kutusunu işaretlemeniz gerekiyor.';
      }
    };

    var fieldNames = {
      'f-name': 'Ad Soyad',
      'f-phone': 'Telefon',
      'f-mail': 'E-posta',
      'f-msg': 'Mesaj',
      'f-kvkk': 'Bilgi işleme onayı'
    };

    function showError(id, msg) {
      var el = document.getElementById(id);
      var box = form.querySelector('[data-err="' + id + '"]');
      if (!el || !box) return;
      box.id = 'err-' + id;
      var described = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/).filter(function (t) { return t && t !== box.id; });
      if (msg) {
        box.textContent = msg;
        box.hidden = false;
        el.setAttribute('aria-invalid', 'true');
        described.push(box.id);
      } else {
        box.hidden = true;
        box.textContent = '';
        el.removeAttribute('aria-invalid');
      }
      if (described.length) el.setAttribute('aria-describedby', described.join(' '));
      else el.removeAttribute('aria-describedby');
    }

    Object.keys(rules).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('blur', function () { showError(id, rules[id](el.value || '', el)); });
      el.addEventListener('input', function () {
        if (el.getAttribute('aria-invalid') === 'true') showError(id, rules[id](el.value || '', el));
      });
      el.addEventListener('change', function () {
        if (el.type === 'checkbox') showError(id, rules[id](el.value || '', el));
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      success.hidden = true;

      var errors = [];
      Object.keys(rules).forEach(function (id) {
        var el = document.getElementById(id);
        var msg = rules[id](el.value || '', el);
        showError(id, msg);
        if (msg) errors.push({ id: id, msg: msg, label: fieldNames[id] || id });
      });

      if (errors.length) {
        var html = '<strong>Form gönderilemedi. ' + errors.length + ' alanı düzeltmeniz gerekiyor:</strong><ul>';
        errors.forEach(function (er) {
          html += '<li><a href="#' + er.id + '">' + er.label + '</a> — ' + er.msg + '</li>';
        });
        summary.innerHTML = html + '</ul>';
        summary.hidden = false;
        summary.focus();
        return;
      }

      /* görünmez tuzak alanı doluysa bot demektir — kullanıcıya belli etmeden yut */
      var honeypot = form.querySelector('[name="botcheck"]');
      if (honeypot && honeypot.value) {
        form.reset();
        return;
      }

      summary.hidden = true;
      submitBtn.classList.add('is-loading');
      submitBtn.disabled = true;
      submitBtn.querySelector('.btn__label').textContent = 'Gönderiliyor…';

      var firstName = document.getElementById('f-name').value.trim().split(' ')[0];

      var currentCart = getCart();
      var cartNames = Object.keys(currentCart).map(function (id) {
        var p = findProduct(id);
        var name = p ? p.name : id;
        var qty = currentCart[id];
        return qty > 1 ? name + ' ×' + qty : name;
      });

      /* Alan adlari gonder.php'nin bekledigi sekilde; sunucu (gonder.php)
         bu degerleri kendi tarafinda tekrar dogrular — istemci dogrulamasina guvenilmez. */
      var payload = {
        name: document.getElementById('f-name').value.trim(),
        phone: document.getElementById('f-phone').value.trim(),
        email: document.getElementById('f-mail').value.trim(),
        systemType: document.getElementById('f-type').value,
        installPlace: document.getElementById('f-place').value,
        message: document.getElementById('f-msg').value.trim(),
        cartSummary: cartNames.length ? cartNames.join(', ') : '',
        kvkk: document.getElementById('f-kvkk').checked,
        botcheck: honeypot ? honeypot.value : ''
      };

      function resetButton() {
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
        submitBtn.querySelector('.btn__label').textContent = 'Keşif Talebi Gönder';
      }

      /* dış servisten (Web3Forms) gelen metni HTML'e basmadan önce kaçışlıyoruz —
         yanıt bir şekilde manipüle edilirse (ör. ele geçirilmiş/sahte servis)
         saldırganın <img onerror=...> gibi bir betiği tarayıcıda çalıştırmasını engeller */
      function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
          return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
      }

      function showSubmitError(msg) {
        resetButton();
        summary.innerHTML = '<strong>Gönderilemedi.</strong> ' + escapeHtml(msg);
        summary.hidden = false;
        summary.focus();
      }

      fetch('gonder.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (data) {
          resetButton();
          if (data && data.success) {
            success.innerHTML = '<strong>Teşekkürler ' + escapeHtml(firstName) +
              '.</strong> Talebiniz bize ulaştı, ekibimiz 1 iş günü içinde sizi arayacak.';
            success.hidden = false;
            form.reset();
            clearCart();
          } else {
            showSubmitError((data && data.message) ? data.message :
              'Bilinmeyen bir hata oluştu. Lütfen tekrar deneyin ya da bizi doğrudan arayın.');
          }
        })
        .catch(function () {
          showSubmitError('İnternet bağlantınızı kontrol edip tekrar deneyin, ya da bizi doğrudan arayın.');
        });
    });
  }

  /* ---------------------------------------------------------
     7) TEKNOLOJİ — kaydırmayla parçalarına ayrılan kamera
     --------------------------------------------------------- */
  var FRAMES = 240;
  var SRC_W = 720, SRC_H = 1280;
  var CROP_Y = 225, CROP_H = 885;   // kareler içindeki boş alanı kırp

  var scroller = document.getElementById('anatomyScroll');
  var canvas = document.getElementById('anatomyCanvas');
  var loading = document.getElementById('anatomyLoading');
  var pctEl = document.getElementById('anatomyPct');
  var texts = Array.prototype.slice.call(document.querySelectorAll('.atext'));
  var stepEls = Array.prototype.slice.call(document.querySelectorAll('#anatomySteps li'));
  var hint = document.getElementById('anatomyHint');

  if (canvas && scroller) {
    var ctx = canvas.getContext('2d', { alpha: true });
    var images = new Array(FRAMES);
    var loaded = 0;
    var currentFrame = -1;
    var lastStep = -1;

    function frameSrc(i) {
      return 'assets/camera/ezgif-frame-' + String(i + 1).padStart(3, '0') + '.jpg';
    }

    /* --- kaynak karenin stüdyo zeminini örnekle --- */
    var sticky = document.querySelector('.anatomy__sticky');
    /* file:// üzerinde piksel okuma engellendiğinde kullanılacak,
       karelerden önceden ölçülmüş yedek zemin renkleri */
    var bgTop = [182, 186, 187];
    var bgBot = [197, 201, 202];

    function sampleBackdrop(img) {
      try {
        var c = document.createElement('canvas');
        c.width = SRC_W; c.height = SRC_H;
        var cx = c.getContext('2d', { willReadFrequently: true });
        cx.drawImage(img, 0, 0);
        var read = function (x, y) { var d = cx.getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2]]; };
        var avg = function (a, b) { return [(a[0] + b[0]) >> 1, (a[1] + b[1]) >> 1, (a[2] + b[2]) >> 1]; };
        bgTop = avg(read(4, CROP_Y + 4), read(SRC_W - 5, CROP_Y + 4));
        bgBot = avg(read(4, CROP_Y + CROP_H - 5), read(SRC_W - 5, CROP_Y + CROP_H - 5));
      } catch (err) {
        /* file:// üzerinde piksel okuma engellenir — varsayılan renkler kullanılır */
      }
    }

    /* çizilen görselin dikey konumuna göre bölüm zeminini aynı gradyana ayarla */
    function syncBackdrop(dyCss, dhCss) {
      if (!sticky || dhCss <= 0) return;
      var sRect = sticky.getBoundingClientRect();
      var cRect = canvas.getBoundingClientRect();
      var y0 = (cRect.top - sRect.top) + dyCss;      // görselin sticky içindeki üst kenarı
      var y1 = y0 + dhCss;                            // alt kenarı
      var H = sRect.height || 1;
      var rgb = function (c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; };
      sticky.style.setProperty('--a-top', rgb(bgTop));
      sticky.style.setProperty('--a-bot', rgb(bgBot));
      sticky.style.setProperty('--a-p0', clamp((y0 / H) * 100, 0, 100).toFixed(2) + '%');
      sticky.style.setProperty('--a-p1', clamp((y1 / H) * 100, 0, 100).toFixed(2) + '%');
    }

    function sizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      var scale = Math.min(r.width / SRC_W, r.height / CROP_H);
      var dh = CROP_H * scale;
      syncBackdrop((r.height - dh) / 2, dh);
      currentFrame = -1;
    }

    function draw(i) {
      var img = images[i];
      /* yüklenememiş kare varsa bir öncekini koru — boş ekran gösterme */
      if (!img || !img.complete || !img.naturalWidth || !canvas.width) return;
      var cw = canvas.width, ch = canvas.height;
      var scale = Math.min(cw / SRC_W, ch / CROP_H);
      var dw = SRC_W * scale, dh = CROP_H * scale;
      var dx = (cw - dw) / 2, dy = (ch - dh) / 2;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, CROP_Y, SRC_W, CROP_H, dx, dy, dw, dh);
      currentFrame = i;
    }

    /* metin adımları — kaydırma ilerlemesine göre */
    var STEP_BOUNDS = [0.20, 0.41, 0.60, 0.80, 1.01];
    function setStep(p) {
      var s = 0;
      while (s < STEP_BOUNDS.length - 1 && p >= STEP_BOUNDS[s]) s++;
      if (s === lastStep) return;
      lastStep = s;
      texts.forEach(function (t, i) { t.classList.toggle('is-active', i === s); });
      stepEls.forEach(function (t, i) { t.classList.toggle('is-active', i === s); });
    }

    function update() {
      var r = scroller.getBoundingClientRect();
      var total = scroller.offsetHeight - window.innerHeight;
      if (total <= 0) return;
      var p = clamp(-r.top / total, 0, 1);
      var f = Math.round(p * (FRAMES - 1));
      if (f !== currentFrame) draw(f);
      setStep(p);
      if (hint) hint.classList.toggle('is-hidden', p > 0.04);
    }

    var rafPending = false;
    function requestUpdate() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(function () { update(); rafPending = false; });
    }

    /* Etkinleştirme, TÜM karelerin değil yalnızca İLK karenin yüklenmesini bekler.
       Böylece kullanıcı kaydırmaya başladığı an animasyon tepki verir; henüz
       inmemiş kareler draw()'daki koruma sayesinde son çizilen kareyi korur ve
       kendi sırası geldiğinde yerine oturur — sayfa "hazırlanıyor" yazısıyla
       kilitli kalmaz. */
    var activated = false;
    function activate() {
      if (activated || reduceMotion) return;
      activated = true;
      if (loading) loading.hidden = true;
      update();
      window.addEventListener('scroll', requestUpdate, { passive: true });
    }

    function finalizeReducedMotion() {
      if (loading) loading.hidden = true;
      sizeCanvas();
      draw(FRAMES - 1);
      canvas.classList.add('is-ready');
      texts.forEach(function (t) { t.classList.add('is-active'); });
      stepEls.forEach(function (t) { t.classList.add('is-active'); });
    }

    window.addEventListener('resize', function () {
      syncViewportUnit();
      sizeCanvas();
      if (reduceMotion) {
        var last = images[FRAMES - 1];
        if (last && last.complete && last.naturalWidth) draw(FRAMES - 1);
      } else if (activated) {
        update();
      }
    });

    /* kareleri sırayla, sınırlı eşzamanlılıkla yükle */
    function preload() {
      var next = 0, active = 0, MAX = 8, firstArrived = false;

      function pump() {
        while (active < MAX && next < FRAMES) {
          (function (i) {
            active++;
            var img = new Image();
            img.decoding = 'async';
            img.onload = img.onerror = function () {
              images[i] = img;
              loaded++; active--;
              if (pctEl) pctEl.textContent = Math.round((loaded / FRAMES) * 100);

              /* hangi kare önce inerse insin — hemen o kareyle etkinleştir */
              if (!firstArrived && !reduceMotion && img.naturalWidth) {
                firstArrived = true;
                sampleBackdrop(img);
                sizeCanvas();
                draw(i);
                canvas.classList.add('is-ready');
                activate();
              }

              if (loaded >= FRAMES) {
                if (reduceMotion) { sampleBackdrop(images[0] || img); finalizeReducedMotion(); }
                return;
              }
              pump();
            };
            img.src = frameSrc(i);
            images[i] = img;
            next++;
          })(next);
        }
      }
      pump();
    }

    if ('IntersectionObserver' in window) {
      var pio = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { pio.disconnect(); preload(); }
      }, { rootMargin: '900px 0px' });
      pio.observe(scroller);
    } else {
      preload();
    }
  }

  /* ---------------------------------------------------------
     8) ÜRÜN DETAY SAYFASI (urun.html) — ?id= parametresine göre doldurur
     --------------------------------------------------------- */
  var pdp = document.getElementById('productDetail');
  var pdpEmpty = document.getElementById('productNotFound');
  if (pdp) {
    var params = new URLSearchParams(window.location.search);
    var product = findProduct(params.get('id') || '');

    if (product) {
      document.title = product.name + ' — Örnek Güvenlik Sistemleri';

      var imgEl = pdp.querySelector('[data-pdp="img"]');
      imgEl.src = product.img;
      imgEl.alt = product.alt;

      var tagEl = pdp.querySelector('[data-pdp="tag"]');
      tagEl.textContent = product.tag;
      tagEl.className = 'tag ' + (product.category === 'kablolu' ? 'tag--wire' : 'tag--wifi');

      pdp.querySelector('[data-pdp="category"]').textContent =
        product.category === 'kablolu' ? 'Kablolu (PoE) Sistem' : 'Wi-Fi Sistem';
      pdp.querySelector('[data-pdp="name"]').textContent = product.name;
      pdp.querySelector('[data-pdp="sub"]').textContent = product.sub;
      pdp.querySelector('[data-pdp="desc"]').textContent = product.desc;

      var specsEl = pdp.querySelector('[data-pdp="specs"]');
      specsEl.innerHTML = '';
      product.specs.forEach(function (s) {
        var li = document.createElement('li');
        li.textContent = s;
        specsEl.appendChild(li);
      });

      pdp.querySelector('[data-pdp="addbtn"]').setAttribute('data-product-id', product.id);
      pdp.hidden = false;
      if (pdpEmpty) pdpEmpty.hidden = true;
    } else {
      pdp.hidden = true;
      if (pdpEmpty) pdpEmpty.hidden = false;
    }
  }

  renderCartUI();
})();
