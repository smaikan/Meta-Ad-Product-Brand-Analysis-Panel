# Meta Panel

Meta Panel, Meta Ad Library verileriyle ürün araştırması ve reklam kreatif analizi yapmak için geliştirilmiş Türkçe bir Next.js panelidir. Amaç, Meta Ad Library arayüzünden daha düzenli bir araştırma alanı sunmak; reklamları aramak, filtrelemek, kaydetmek, puanlamak, not almak, marka takibi yapmak ve Excel olarak dışa aktarmaktır.

## Özellikler

- Meta Ad Library reklam arama ekranı
- Çoklu kategori, ülke, dil, platform ve tarih filtreleri
- Include / exclude keyword mantığı
- Reklam kartlarında snapshot thumbnail önizlemesi
- Reklam detay modalı ve Meta üzerinde açma akışı
- Kaydedilen reklamlar, puan, not ve etiket yönetimi
- Marka takibi ve kayıtlı aramalar
- Excel export
- SQLite + Prisma veri katmanı
- Server Action tabanlı CRUD işlemleri
- Meta token için server-side güvenlik ve sanitize edilmiş kayıt akışı

## Teknolojiler

- Next.js App Router
- React
- TypeScript
- Tailwind CSS v4
- Prisma ORM
- SQLite
- Playwright
- ExcelJS
- Lucide React

## Kurulum

Projeyi klonladıktan sonra bağımlılıkları yükle:

```bash
pnpm install
```

`.env` dosyası oluştur:

```env
DATABASE_URL="file:./dev.db"
```

> Meta access token `.env` veya veritabanında tutulmaz. Token uygulama içindeki **API Ayarları** ekranından girilir ve yalnızca tarayıcı `localStorage` alanında saklanır.

Veritabanını hazırla ve başlangıç verilerini ekle:

```bash
pnpm db:setup
```

Playwright Chromium tarayıcısını kur:

```bash
pnpm exec playwright install chromium
```

Geliştirme sunucusunu başlat:

```bash
pnpm dev
```

Tarayıcıda aç:

```text
http://localhost:3000
```

Ana sayfa doğrudan reklam arama ekranına yönlenir.

## Scriptler

```bash
pnpm dev          # Geliştirme sunucusunu başlatır
pnpm build        # Production build alır
pnpm start        # Production sunucusunu başlatır
pnpm lint         # ESLint kontrolü yapar
pnpm db:generate  # Prisma Client üretir
pnpm db:push      # SQLite şemasını prisma/init.sql ile uygular
pnpm db:seed      # Başlangıç kategorilerini ekler
pnpm db:setup     # Generate + schema + seed akışını birlikte çalıştırır
```

## Proje Yapısı

```text
app/
  api/preview/          # Server-side reklam önizleme route'ları
  search/               # Ana reklam arama sayfası
  saved-ads/            # Kaydedilen reklamlar
  categories/           # Kategori yönetimi
  brand-watch/          # Marka takibi
  saved-searches/       # Kayıtlı aramalar
  settings/api/         # Meta token ayarları

actions/                # Server Actions
components/             # UI ve özellik bileşenleri
lib/                    # Meta API, filtreleme, güvenlik, preview ve yardımcılar
prisma/                 # Prisma schema, SQL init ve seed
types/                  # TypeScript tipleri
```

## Güvenlik Notları

- Meta access token `.env` dosyasına yazılmaz.
- Token veritabanına kaydedilmez.
- Token uygulamada API Ayarları ekranından girilir ve tarayıcı localStorage alanında tutulur.
- Snapshot URL içindeki token benzeri parametreler sanitize edilir.
- Export dosyalarına token yazılmaz.
- Arama sonuçları otomatik olarak veritabanına kaydedilmez; kullanıcı kaydettiğinde kayıt oluşur.
- Reklam thumbnail görselleri proje dizinine yazılmaz; server-side üretilip response / bellek cache üzerinden döndürülür.

## GitHub'a Gönderirken

`.gitignore` şu dosyaları dışarıda bırakır:

- `.env*`
- `node_modules`
- `.next`
- `prisma/dev.db`
- lokal ilerleme / geliştirici notları
- üretilmiş preview dosyaları

Bu yüzden repoya gizli token, lokal SQLite veritabanı ve build çıktıları eklenmez.

## Kullanım Akışı

1. Uygulamayı çalıştır.
2. `API Ayarları` ekranından Meta access token gir.
3. `Reklam Ara` ekranında kategori, ülke, dil, platform ve keyword filtrelerini seç.
4. Reklamları listele ve önizle.
5. İncelemeye değer reklamları kaydet.
6. Kaydedilen reklamlara puan, not ve etiket ekle.
7. Gerekirse marka takibi veya Excel export kullan.

## Durum

Proje kişisel kullanım ve ürün araştırması için geliştirilmiş aktif bir MVP panelidir. Ayrı backend projesi yoktur; Next.js server tarafı, Server Actions, Prisma ve SQLite birlikte kullanılır.
