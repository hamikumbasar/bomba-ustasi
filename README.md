# Bomba Ustası

*Türkçe | [English](README.en.md)*

Sakar bir madencinin yer altından kaçışını anlatan, çizgi film tarzında bir dinamit labirent oyunu. Tek başına 50 bölüm ve 5 patron boyunca ilerleyebilir ya da aynı ekranda 4 kişiye kadar kapışabilirsin. Telefonlar kumanda olarak kullanılabilir.

**▶ Oyna:** https://hamikumbasar.github.io/bomba-ustasi/

Bu, türün klasiklerinden esinlenen ama adı, karakterleri, çizimleri, sesleri ve bölümleri tamamen kendine ait bağımsız bir oyundur. Başka bir oyunun kodu, görseli ya da müziği kullanılmamıştır.

## Oyun

- **Hikâye:** Sakar madenci göçükte mahsur kaldı. Gevşek toprağı dinamitle patlat, yaratıkları temizle, toprağın altına saklanmış merdiveni bul ve bir kat yukarı çık. 50 kat sonra güneş!
- **Tek oyuncu: 50 bölüm, 5 dünya.** Her dünyanın 10. bölümü bir patron dövüşüdür; patronu yenince +1 can. Ulaştığın en yüksek bölümden **Devam** ile sürdürebilirsin. Ölünce dinamit ve menzil kalır, hız ve baret gider.
- **Bölümler:** Ana menüdeki **Bölümler** ekranında 50 bölümün hepsinin başlangıç görünümüne bakabilirsin (← → bir bölüm, ↑ ↓ bir dünya). Enter ile o bölümü hemen oyna; buradan oynanan bölümler kayıtlı ilerlemeni değiştirmez.
- **Kapışma:** 2–4 oyuncu, haritası istediğin dünyadan ya da karışık. Boş yuvaları bilgisayar oyuncuları doldurabilir. 3 tur alan kazanır. 90 saniye sonra alan kenarlardan daralmaya başlar.

| Dünya | Ortam | Yaratıklar | Patron |
|---|---|---|---|
| 1. Göçük | toprak, kaya, ahşap maden direkleri | balçık, yuvarlanan taş, köstebek | Koca Köstebek (ani hücum) |
| 2. Yer Altı Gölü | ıslak taş, sarkıt, su birikintileri | mağara yengeci, hayalet, yuvarlanan taş | Yengeç Ana (yavrularını çağırır) |
| 3. Kristal Mağara | mor kaya, kristaller | yarasa, köstebek, balçık | Dev Solucan (toprağı delip kovalar) |
| 4. Mantar Ormanı | yosun, dev mantarlar, parlayan mantarlar | mantar adam, ateş böceği, yuvarlanan taş | Zıp Zıp Mantar (yere vurur) |
| 5. Kök Katmanı | açık toprak, ağaç kökleri, çimen | hayalet, mantar adam, ateş böceği | Taş Bekçi (hepsi birden) |

Hayaletler ve köstebekler toprağın içinden geçebilir. Patronlara yalnız dinamit patlaması işler. Zıp Zıp Mantar ve Taş Bekçi yere vurmadan önce zemin kırmızı yanıp söner: oradan çekil.

**Görüntü:** Çizimler vektördür ve ekranın gerçek çözünürlüğünde çizilir; telefonda da Full HD / 4K ekranda da keskin görünür. Yatay ekranda bilgiler arenanın iki yanında, dikey ekranda üstte durur. **Tam ekran** düğmesiyle tüm ekranı kaplar.

**Ödüller:** +1 dinamit · +1 menzil · hız · baret (bir kez korur).

## Kontroller

| | Klavye | Telefon / dokunmatik |
|---|---|---|
| Yürü | Oklar (2. oyuncu WASD) | Yön haçı |
| Dinamit / seç | Boşluk veya Enter (2. oyuncu F) | DİNAMİT |
| Duraklat | P veya Esc | Duraklat |
| Ses | M | Ses düğmesi |
| Telefonu kumanda yap | K | Telefonla oyna |

## Telefonu kumanda olarak kullan

1. Oyunda **Telefonla oyna**'ya bas (K).
2. Telefonun kamerasıyla QR kodu okut. Kamera yoksa telefonda `hamikumbasar.github.io/bomba-ustasi/kumanda.html` adresini açıp 6 karakterlik kodu yaz.
3. Kapışma odasındayken her telefon bir oyuncu yuvasına oturur; başka telefonlar da aynı kodu okutabilir.

Bağlantı WebRTC ile doğrudan kurulur; eşleştirmeyi [PeerJS](https://peerjs.com/)'in ücretsiz sunucusu yapar, bu yüzden cihazların internete bağlı olması gerekir. Bağlantısı kopan telefonun oyuncusunu bilgisayar devralır; telefon geri gelince yerini alır.

## Geliştirme

- `src/levels.js` — 50 bölümün haritaları; `tools/bolumler.py` ile üretilir (desenler ve ayarlar betikte): `python3 tools/bolumler.py`
- `src/core.js` — oyun kuralları (çizimden bağımsız): harita, hareket, dinamit ve alev, düşmanlar, patronlar, bilgisayar oyuncusu, bölüm ve tur akışı
- `src/sprites.js` — çizgi film tarzı vektör çizimler (kodla çizilir, ekran boyunda önbelleğe alınır)
- `src/main.js` — ekranlar, giriş, ses (Web Audio ile sentez), yerleşim (yatay/dikey) ve çizim
- `src/remote.js`, `kumanda.html` — telefon kumandaları
- `src/vendor/` — PeerJS ve QR kod kütüphaneleri (MIT)
- `tests/core.test.js`, `tests/levels.test.js` — kural, harita ve patron testleri: `node tests/core.test.js && node tests/levels.test.js`

Yerelde denemek için depo kökünde `python3 -m http.server` çalıştırıp `http://localhost:8000` adresini aç. Ücretsiz sunucu yerine kendi PeerJS sunucunla denemek için adrese `?peer=127.0.0.1:9000` ekle (`npx peerjs --port 9000`).

## Lisans

Kod MIT lisansıyla sunulmuştur (bkz. [LICENSE](LICENSE)). Kütüphaneler kendi lisanslarıyla gelir.
