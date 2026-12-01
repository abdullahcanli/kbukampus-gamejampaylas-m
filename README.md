# Kampüs Game Jam 2026 — Web Uygulaması ve Entegrasyon Rehberi

**Kampüs Game Jam 2026** etkinliği için geliştirilmiş resmi tanıtım, geri sayım ve başvuru web uygulamasıdır. Hem bağımsız bir web sitesi olarak yayınlanabilir hem de mevcut bir web sitesine yönlendirme veya gömme (embed) yoluyla kolayca entegre edilebilir.

---

## 1. Özellikler ve Teknoloji Yığını

* **Frontend:** React, Vite, Tailwind CSS, Framer Motion
* **Veritabanı & API:** Supabase (PostgreSQL Data API)
* **Bot Koruması:** Cloudflare Turnstile
* **Temel İşlevler:**
  * Canlı etkinlik geri sayım sayacı (**10 Aralık 2026 — 23:59** son başvuru tarihi)
  * Bireysel ve takım (4 kişiye kadar) başvuru formu
  * KVKK ve GSB veri paylaşım onay akışları
  * Etkinlik bilgileri, sponsorlar, fotoğraf galerisi ve Sıkça Sorulan Sorular (SSS) bölümleri

---

## 2. Başka Bir Web Sitesine Entegrasyon Seçenekleri

Bu uygulamayı mevcut bir web sitesine bağlamak için iki farklı yöntem kullanılabilir:

### Yöntem A: Doğrudan Bağlantı / Buton Yönlendirmesi (Önerilen)
Ana sitedeki *"Başvur"* veya *"Kampüs Game Jam 2026"* butonlarını doğrudan uygulamanın canlı yayın adresine yönlendirin:

```html
<a
  href="https://kbukampus-gamejam.vercel.app"
  target="_blank"
  rel="noopener noreferrer"
>
  Kampüs Game Jam 2026 Başvuru
</a>
```
* **Avantajı:** Cloudflare Turnstile doğrulaması, mobil uyumluluk ve tarayıcı güvenlik politikaları tam ekran ve sorunsuz çalışır.

### Yöntem B: `<iframe>` ile Sayfa İçine Gömme
Uygulamayı mevcut bir sayfanın içerisinde göstermek isterseniz aşağıdaki kodu kullanabilirsiniz:

```html
<iframe
  src="https://kbukampus-gamejam.vercel.app"
  title="Kampüs Game Jam 2026"
  style="width: 100%; min-height: 950px; border: 0;"
  loading="lazy"
  allow="clipboard-write"
></iframe>
```
> **Not:** Bazı tarayıcı veya sunucu güvenlik başlıklarında (`X-Frame-Options` / üçüncü taraf çerez kısıtlamaları) Turnstile doğrulaması etkilenirse **Yöntem A** tercih edilmelidir.

---

## 3. Kendi Sunucunuzda Çalıştırma ve Kurulum (Self-Host)

Projeyi kendi GitHub / Vercel / Cloudflare Pages ortamınızda sıfırdan ayağa kaldırmak için aşağıdaki adımları izleyin:

### Adım 1: Bağımlılıkları Yükleyin
Proje dizininde terminali açın ve paketleri kurun:
```bash
npm install
```

### Adım 2: Ortam Değişkenlerini Tanımlayın
Kök dizindeki `.env.example` dosyasını kopyalayarak **`.env`** adında yeni bir dosya oluşturun ve kendi proje anahtarlarınızı girin:

```env
VITE_SUPABASE_URL=https://PROJE-ID.supabase.co
VITE_SUPABASE_ANON_KEY=SUPABASE-ANON-PUBLIC-KEY
VITE_TURNSTILE_SITE_KEY=CLOUDFLARE-TURNSTILE-SITE-KEY
```

### Adım 3: Geliştirme ve Derleme Komutları
* **Yerel geliştirme sunucusunu başlatmak için:**
  ```bash
  npm run dev
  ```
* **Canlı yayın (Production) çıktısı almak için:**
  ```bash
  npm run build
  ```
  Derlenen dosyalar `dist/` klasöründe oluşturulur.

---

## 4. Veritabanı ve Güvenlik Yapısı (Supabase)

Uygulama veritabanı tarafında aşağıdaki güvenlik kurallarıyla çalışacak şekilde tasarlanmıştır:

* **Tablo Adı:** `basvurular`
* **Row Level Security (RLS):** Aktif olmalıdır. Ziyaretçilerin yalnızca yeni kayıt oluşturabilmesi için **yalnızca `INSERT`** politikası tanımlanmalı; `SELECT`, `UPDATE` ve `DELETE` işlemleri dış istemcilere kapalı tutulmalıdır.
* **Çift Katmanlı Doğrulama:** Form alanları hem ön yüzde (zorunlu alanlar, karakter sınırları, onay kutuları ve Turnstile) hem de veritabanı kısıtlarıyla doğrulanır. Hatalar kullanıcıya anlaşılır Türkçe mesajlar olarak gösterilir.

---

## 5. Proje Dizin Yapısı

```text
├── public/               # Statik dosyalar ve görsel varlıklar
├── src/
│   ├── App.jsx           # Ana uygulama, geri sayım, içerik yapılandırması ve başvuru formu
│   ├── supabaseClient.js # Ortam değişkenleriyle çalışan Supabase istemcisi
│   └── main.jsx          # Uygulama giriş noktası
├── .env.example          # Ortam değişkenleri şablonu
├── index.html            # Sayfa başlığı ve temel HTML şablonu
├── package.json          # Proje bağımlılıkları ve komutlar
└── vite.config.js        # Vite derleme yapılandırması
```
