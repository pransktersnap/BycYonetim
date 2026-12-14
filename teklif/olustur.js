#!/usr/bin/env node
/*
 * BYC Media teklif üretici
 *
 * Kullanım:
 *   node teklif/olustur.js teklif/teklifler/<dosya>.json
 *
 * Sabit içerik (firma bilgisi, hizmet kataloğu, şartlar, referanslar) teklif/sabit/
 * altından, tasarım teklif/sablon/teklif.css dosyasından okunur. Çıktı olarak
 * teklif/cikti/ altına aynı adla bir .html ve (Playwright kuruluysa) bir .pdf yazılır.
 */
const fs = require('fs');
const path = require('path');

const KOK = __dirname;
const oku = (p) => JSON.parse(fs.readFileSync(path.join(KOK, p), 'utf8'));

const girdi = process.argv[2];
if (!girdi) {
  console.error('Kullanım: node teklif/olustur.js teklif/teklifler/<dosya>.json');
  process.exit(1);
}

const firma = oku('sabit/firma.json');
const katalog = oku('sabit/hizmetler.json');
const sartSetleri = oku('sabit/sartlar.json');
const referanslar = oku('sabit/referanslar.json');
const t = JSON.parse(fs.readFileSync(path.resolve(girdi), 'utf8'));

const e = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const para = (n) => new Intl.NumberFormat('tr-TR').format(n) + ' ' + firma.para_birimi;
const liste = (dizi) => `<ul>${dizi.map((m) => `<li>${e(m)}</li>`).join('')}</ul>`;

const IKONLAR = {
  sosyal:
    '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor"/>',
  reklam: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/><path d="M8 12.5l2-2 2 1.5 2.5-3"/>',
  ai: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z"/>',
  lead: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  seo: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  blog: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h7"/>',
  web: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 9h18M9 22h6M12 18v4"/>',
  eticaret:
    '<path d="M3 4h2.5l2.2 10.5h10.6L20.5 7H6.4"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  rapor: '<path d="M4 4v16h16"/><path d="M8 15l3.5-4 3 2.5L19 8"/>',
};
const ikon = (ad) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IKONLAR[ad] || IKONLAR.rapor}</svg>`;

// Teklifteki hizmetleri katalogla birleştir (teklif dosyasındaki alanlar katalogu ezer)
const hizmetler = (t.hizmetler || []).map((h) => {
  const taban = katalog[h.kod];
  if (!taban) throw new Error(`Hizmet kataloğunda bulunamadı: ${h.kod} (teklif/sabit/hizmetler.json)`);
  return { ...taban, ...h };
});

const sartSeti = sartSetleri[t.sartlar || 'aylik'];
if (!sartSeti) throw new Error(`Şart seti bulunamadı: ${t.sartlar} (teklif/sabit/sartlar.json)`);
const gecerlilik = t.gecerlilik || firma.teklif_gecerlilik;
const aylik = t.fiyat.tur === 'aylik';
const karma = t.fiyat.tur === 'karma'; // tek seferlik iş + aylık hizmet birlikte
const birim = aylik ? ' / ay' : '';
const kdvli = (n) => n + Math.round((n * firma.kdv_orani) / 100);
const bedelMetni = karma
  ? `${para(t.fiyat.tek_seferlik)} + KDV <small>tek seferlik</small> &nbsp;·&nbsp; ${para(t.fiyat.aylik)} + KDV <small>/ ay</small>`
  : `${para(t.fiyat.toplam)} + KDV${birim}`;

// ---------- Sayfalar ----------
const sayfalar = [];
const sayfa = (baslik, icerik, sinif = '') =>
  sayfalar.push({ baslik, icerik, sinif });

// Yaklaşım
sayfa(
  'Teklif Özeti',
  `
  <p class="hitap">${e(t.musteri.hitap)}</p>
  ${(t.giris || []).map((p) => `<p class="giris">${e(p)}</p>`).join('')}
  ${
    t.hedefler?.length
      ? `<h3>Hedeflerimiz</h3>
  <div class="hedefler">${t.hedefler
    .map(
      (h, i) =>
        `<div class="hedef"><span class="sira">${String(i + 1).padStart(2, '0')}</span><strong>${e(h.baslik)}</strong><p>${e(h.metin)}</p></div>`
    )
    .join('')}</div>`
      : ''
  }
  ${
    t.aylik_ozet?.length
      ? `<h3>${e(t.ozet_basligi || (aylik ? 'Her Ay Neler Teslim Ediyoruz?' : 'Teslim Edilecekler'))}</h3>
  <div class="ozet${t.ozet_uyari ? ' uyari' : ''}">${t.aylik_ozet
    .map(
      (o) =>
        `<div class="ozet-kutu"><div class="deger">${e(o.deger)}</div><div class="etiket">${e(o.etiket)}</div>${o.not ? `<div class="not">${e(o.not)}</div>` : ''}</div>`
    )
    .join('')}</div>${t.ozet_kaynak ? `<p class="kaynak">${e(t.ozet_kaynak)}</p>` : ''}`
      : ''
  }
  <div class="bant">
    <div><span>${karma ? 'Bedel' : 'Paket bedeli'}</span><strong>${bedelMetni}</strong></div>
    <p>${[t.fiyat.paket_adi, ...hizmetler.map((h) => h.ad)].filter(Boolean).map(e).join(' · ')}</p>
  </div>`
);

// Kapsam
sayfa(
  'Hizmet Kapsamı',
  `<p class="giris">Paket kapsamındaki her hizmet için yapılacak çalışmalar aşağıda ayrıntılı olarak yer almaktadır.</p>
  <div class="kartlar">${hizmetler
    .map(
      (h) => `<div class="kart">
      <div class="kart-ust"><span class="ikon">${ikon(h.ikon)}</span><h4>${e(h.ad)}</h4>${h.rozet ? `<span class="rozet">${e(h.rozet)}</span>` : ''}</div>
      <p>${e(h.ozet)}</p>
      ${liste(h.kalemler)}
    </div>`
    )
    .join('')}</div>`
);

// Plan
if (t.plan?.length) {
  sayfa(
    'Çalışma Planı',
    `<p class="giris">Çalışmayı ölçülebilir adımlarla yürütüyoruz. İlk haftalarda altyapıyı kurar, sonrasında veriye göre sürekli iyileştiririz.</p>
    <div class="plan">${t.plan
      .map(
        (a) => `<div class="adim"><div class="donem">${e(a.donem)}</div><div class="adim-govde"><h4>${e(a.baslik)}</h4>${liste(a.maddeler)}</div></div>`
      )
      .join('')}</div>
    <div class="iki-sutun">
      ${t.raporlama?.length ? `<div><h3>Raporlama ve İletişim</h3>${t.raporlama.map((p) => `<p>${e(p)}</p>`).join('')}</div>` : ''}
      ${t.beklentiler?.length ? `<div><h3>Sizden Beklediklerimiz</h3>${liste(t.beklentiler)}</div>` : ''}
    </div>`
  );
}

// Referanslar
const oneCikan = new Set(t.one_cikan_referanslar || []);
if (t.referans_sayfasi !== false) sayfa(
  'Bizi Tercih Edenler',
  `${t.referans_notu ? `<p class="giris">${e(t.referans_notu)}</p>` : ''}
  <div class="referanslar">${referanslar
    .map(
      (r) =>
        `<div class="ref${oneCikan.has(r.ad) ? ' one-cikan' : ''}"><img src="../varliklar/referanslar/${e(r.dosya)}" alt="${e(r.ad)}"></div>`
    )
    .join('')}</div>`
);

// Fiyat ve onay
const kdv = karma ? 0 : Math.round((t.fiyat.toplam * firma.kdv_orani) / 100);
const altToplam = karma
  ? `<tr class="ara"><td>Tek seferlik bedel</td><td class="sag" colspan="2">${para(t.fiyat.tek_seferlik)} + KDV</td></tr>
      <tr class="ara"><td>Aylık bedel</td><td class="sag" colspan="2">${para(t.fiyat.aylik)} + KDV / ay</td></tr>
      <tr class="genel"><td>KDV dahil (%${firma.kdv_orani})</td><td class="sag" colspan="2">${para(kdvli(t.fiyat.tek_seferlik))} <small>tek seferlik</small> + ${para(kdvli(t.fiyat.aylik))} <small>/ ay</small></td></tr>`
  : `<tr class="ara"><td colspan="2">${e(t.fiyat.paket_adi || 'Toplam')}</td><td class="sag">${para(t.fiyat.toplam)}${birim}</td></tr>
      <tr class="ara"><td colspan="2">KDV (%${firma.kdv_orani})</td><td class="sag">${para(kdv)}</td></tr>
      <tr class="genel"><td colspan="2">Genel Toplam (KDV dahil)</td><td class="sag">${para(t.fiyat.toplam + kdv)}${birim}</td></tr>`;
const tumSartlar = [...sartSeti.maddeler, ...(t.ek_sartlar || [])];
sayfa(
  'Yatırım ve Onay',
  `<table class="fiyat">
    <thead><tr><th>Hizmet</th><th>Kapsam</th><th class="sag">Tutar</th></tr></thead>
    <tbody>${t.fiyat.kalemler
      .map(
        (k) =>
          `<tr><td><strong>${e(k.ad)}</strong></td><td>${e(k.aciklama || '')}</td><td class="sag">${k.tutar != null ? para(k.tutar) + e(k.birim || '') : `<span class="dahil">${e(k.dahil_metni || 'Pakete dahil')}</span>`}</td></tr>`
      )
      .join('')}</tbody>
    <tfoot>
      ${altToplam}
    </tfoot>
  </table>
  <h3>Ödeme ve Çalışma Koşulları</h3>
  <ul class="sartlar"><li>${e(sartSeti.odeme)}</li>${tumSartlar.map((m) => `<li>${e(m)}</li>`).join('')}<li>Teklifimiz, teklif tarihinden itibaren ${e(gecerlilik)} için geçerlidir.</li></ul>
  <div class="imzalar">
    <div class="imza"><strong>${e(firma.ad)}</strong><span>Kaşe + İmza</span></div>
    <div class="imza"><strong>${e(t.musteri.ad)}</strong><span>Müşteri Onayı · Kaşe + İmza</span></div>
  </div>
  <p class="onay-notu">Teklifin onaylanması halinde kaşe ve imzalı nüshanın ${e(firma.eposta)} adresine iletilmesini rica ederiz.</p>`,
  'fiyat-sayfasi'
);

const toplamSayfa = sayfalar.length + 1;
const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>${e(t.musteri.ad)} · ${e(t.baslik)} · ${e(firma.ad)}</title>
<link rel="stylesheet" href="../sablon/teklif.css">
</head>
<body>
<section class="sayfa kapak">
  <img class="kapak-logo" src="../varliklar/logo.png" alt="${e(firma.ad)}">
  <div class="kapak-govde">
    <div class="kapak-etiket">Teklif</div>
    <h1>${e(t.baslik)}</h1>
    <p class="kapak-alt">${e(t.alt_baslik || '')}</p>
    <div class="kapak-musteri"><span>Hazırlanan firma</span><strong>${e(t.musteri.ad)}</strong></div>
    <dl class="kapak-bilgi">
      <div><dt>Teklif No</dt><dd>${e(t.no)}</dd></div>
      <div><dt>Tarih</dt><dd>${e(t.tarih)}</dd></div>
      <div><dt>Geçerlilik</dt><dd>${e(gecerlilik)}</dd></div>
    </dl>
  </div>
  <div class="kapak-alt-bant"><span>${e(firma.web)}</span><span>${e(firma.telefon)}</span><span>${e(firma.eposta)}</span></div>
</section>
${sayfalar
  .map(
    (s, i) => `<section class="sayfa ic ${s.sinif}">
  <header><div><span class="no">${String(i + 1).padStart(2, '0')}</span><h2>${e(s.baslik)}</h2></div><img src="../varliklar/logo.png" alt="${e(firma.ad)}"></header>
  <main>${s.icerik}</main>
  <footer><span>${e(firma.adres)}</span><span>Tel: ${e(firma.telefon)} · ${e(firma.eposta)}</span><span class="sayfa-no">${i + 2} / ${toplamSayfa}</span></footer>
</section>`
  )
  .join('\n')}
</body>
</html>
`;

const cikti = path.join(KOK, 'cikti');
fs.mkdirSync(cikti, { recursive: true });
const ad = path.basename(girdi, '.json');
const htmlYolu = path.join(cikti, ad + '.html');
fs.writeFileSync(htmlYolu, html);
console.log('HTML:', path.relative(process.cwd(), htmlYolu));

(async () => {
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    console.log('Playwright bulunamadı: PDF için "npm install" çalıştırın ya da HTML dosyasını tarayıcıdan PDF olarak yazdırın.');
    return;
  }
  const tarayici = await chromium.launch();
  const s = await tarayici.newPage();
  await s.goto('file://' + htmlYolu);
  await s.evaluate(() => document.fonts.ready);
  // Sabit boyutlu sayfalardan taşan içerik var mı?
  const tasan = await s.evaluate(() =>
    [...document.querySelectorAll('.sayfa.ic')]
      .filter((el) => {
        const m = el.querySelector('main');
        return m.scrollHeight > m.clientHeight + 1;
      })
      .map((el) => el.querySelector('h2').textContent)
  );
  const pdfYolu = path.join(cikti, ad + '.pdf');
  await s.pdf({ path: pdfYolu, format: 'A4', printBackground: true, preferCSSPageSize: true });
  await tarayici.close();
  console.log('PDF: ', path.relative(process.cwd(), pdfYolu));
  if (tasan.length) {
    console.error('UYARI: İçerik sayfaya sığmıyor, metni kısaltın:', tasan.join(', '));
    process.exitCode = 2;
  }
})();
