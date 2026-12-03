# BYC Yönetim

BYC Media teklif hazırlama sistemi. Her teklif bir JSON dosyasıdır; tasarım, firma bilgisi, hizmet kataloğu, şartlar ve referanslar sabit dosyalardan gelir.

```bash
node teklif/olustur.js teklif/teklifler/2026-12-cigli-aluminyum.json
```

Çıktı `teklif/cikti/` altına HTML ve PDF olarak yazılır.

Claude ile kullanmak için bu repoyu oturuma bağlayıp örneğin şunu yazmak yeterlidir:
"X firmasına web sitesi ve SEO için aylık 15.000 TL teklif hazırla."
Akış ve kurallar `CLAUDE.md` dosyasındadır.
