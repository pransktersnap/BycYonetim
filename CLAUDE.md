# BYC Yönetim — Teklif Hazırlama

Bu repo BYC Media'nın müşteri tekliflerini tek bir sabit şablondan üretir. Bir teklif istendiğinde aşağıdaki akışı izle; yeni tasarım ya da yeni dosya yapısı icat etme.

## Teklif hazırlama akışı

1. `teklif/teklifler/` altında `YYYY-AA-musteri-adi.json` adıyla yeni bir dosya aç. En yakın örneği kopyalayarak başla (`2026-12-cigli-aluminyum.json` aylık hizmet paketi örneğidir).
2. Alanları doldur (aşağıdaki "Teklif dosyası" bölümüne bak).
3. Üret: `node teklif/olustur.js teklif/teklifler/<dosya>.json`
4. Betik "İçerik sayfaya sığmıyor" uyarısı verirse metni kısalt; CSS'i o teklife özel değiştirme.
5. `teklif/cikti/<dosya>.pdf` dosyasını görsele çevirip her sayfayı gözle kontrol et, sonra kullanıcıya gönder.
6. JSON, HTML ve PDF'i birlikte commit et.

## Dosya yapısı

| Yol | İçerik | Ne zaman değişir |
| --- | --- | --- |
| `teklif/sabit/firma.json` | Adres, telefon, e-posta, KDV oranı, teklif geçerlilik süresi | Firma bilgisi değişince |
| `teklif/sabit/hizmetler.json` | Hizmet kataloğu: ad, özet, standart iş kalemleri | Yeni hizmet eklenince |
| `teklif/sabit/sartlar.json` | Şart setleri: `aylik` (aylık hizmet), `proje` (tek seferlik iş), `karma` (ikisi birlikte) | Ticari koşullar değişince |
| `teklif/sabit/referanslar.json` + `teklif/varliklar/referanslar/` | Referans logoları | Yeni referans eklenince |
| `teklif/sablon/teklif.css` | Tasarım (A4, marka mavisi `#007AFF`) | Yalnızca kullanıcı tasarım değişikliği isterse |
| `teklif/olustur.js` | HTML + PDF üretici | Yeni bölüm türü gerekirse |
| `teklif/teklifler/*.json` | Her müşteri için teklif verisi | Her teklifte |
| `teklif/cikti/` | Üretilen HTML ve PDF | Betik yazar, elle düzenleme |

## Teklif dosyası

- `no`, `tarih` (GG.AA.YYYY), `baslik`, `alt_baslik`, `musteri.ad`, `musteri.hitap`
- `giris`: 1-2 paragraf. `hedefler`: 3 adet `{baslik, metin}`. `aylik_ozet`: 4 adet `{deger, etiket, not}`.
- `hizmetler`: `{kod}` katalogdaki anahtardır. `kalemler`, `ozet`, `rozet` verilirse katalogdaki standart metni ezer; müşteriye özel adet/sıklık buraya yazılır. Kapsam sayfası 4 hizmet kartına göre tasarlandı.
- `plan`: 3 adım `{donem, baslik, maddeler}`. `raporlama`, `beklentiler`: isteğe bağlı.
- `fiyat`: `tur` (`aylik` | `proje`), `paket_adi`, `kalemler` (`tutar` yoksa "Pakete dahil" yazar), `toplam` (KDV hariç, sayı). KDV ve genel toplamı betik hesaplar.
- Tek seferlik iş ile aylık hizmet aynı teklifteyse `fiyat.tur: "karma"` kullan: `toplam` yerine `tek_seferlik` ve `aylik` yazılır; kalemlerde `birim` (ör. `" / ay"`) ve `dahil_metni` kullanılabilir. Şart seti olarak `karma` seçilir. Örnek: `2026-12-fonepartner.json`.
- Kısa teklif için `referans_sayfasi: false` ve `plan` alanını boş bırak (4 sayfa çıkar).
- `ozet_basligi`, `ozet_uyari` (rakamları kırmızı yapar), `ozet_kaynak`: özet kutularını "bugünkü durum" gibi müşteri verisi göstermek için kullanırken. Rakamlar yalnızca kullanıcının verdiği rapordan alınır ve kaynağı yazılır.
- `sartlar`: şart seti adı. `ek_sartlar`: bu teklife özel ek maddeler.
- `one_cikan_referanslar`: referans sayfasında çerçeveyle vurgulanacak firma adları. `referans_notu`: sayfa üstündeki cümle.

## Kurallar

- Dil Türkçe, hitap "siz". Fiyatlar her zaman "+ KDV" olarak verilir.
- Kullanıcının vermediği adet, süre, fiyat ya da taahhüdü uydurma. Makul bir varsayım yapman gerekiyorsa teklifi teslim ederken hangi alanları varsaydığını açıkça söyle.
- Sıralama, satış ya da takipçi garantisi yazma. Rakam, yüzde, "X yıllık deneyim" gibi doğrulanmamış iddialar ekleme.
- Reklam bütçesi aksi söylenmedikçe hizmet bedeline dahil değildir.
- `one_cikan_referanslar` içine müşterinin doğrudan rakibi olabilecek firmaları koymadan önce kullanıcıya sor.
- Firma iletişim bilgisi 2020 tarihli tekliflerden alınmıştır; kullanıcı yenisini verirse `firma.json` dosyasını güncelle.

## Kurulum

Node 18+ gerekir. PDF için Playwright: `npm install && npx playwright install chromium`. Claude Code bulut oturumlarında Playwright ve Chromium hazır gelir, kurulum gerekmez. Playwright yoksa betik yalnızca HTML üretir; HTML tarayıcıdan "PDF olarak yazdır" ile de alınabilir.
