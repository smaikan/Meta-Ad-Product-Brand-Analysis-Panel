# AGENT.md

Bu dosya, Meta Ad Library API verileriyle çalışan **Türkçe ürün araştırma ve reklam analiz paneli** projesi için bağlam dosyasıdır. Ajan bu dosyayı proje kararlarının kaynağı olarak kullanmalıdır.

Amaç: Meta Ad Library'nin kötü, dağınık ve analiz etmesi zor arayüzünün yerine; ürün araştırması, kreatif analizi, kategori filtreleme, kayıt, puanlama, not alma ve Excel export için kullanışlı, mavi-beyaz Meta renk yoğunluğuna sahip profesyonel bir panel geliştirmek.

---

## 1. Proje Vizyonu

Uygulama bir reklam arama sitesi değil, **ürün fikri ve reklam kreatifi analiz paneli** olacaktır.

Kullanıcı şunları yapabilmelidir:

- Avrupa, Amerika ve Türkiye reklamlarını analiz etmek
- Ürün fikri bulmak
- Ürün reklamlarını analiz etmek
- Çoklu ürün kategorisi seçmek
- Birden fazla ülke seçmek
- Platforma göre filtrelemek
- Aktif/pasif reklamları ayırmak
- Reklamların aktiflik süresini hesaplamak
- Reklamları 6'lı sabit kart grid içinde incelemek
- Reklamları kaydetmek
- Reklamlara 10 üzerinden puan vermek
- Not ve etiket eklemek
- Kaydedilen reklamları Excel olarak dışa aktarmak
- Marka/sayfa takibi yapmak
- Meta Ad Library'de olmayan gelişmiş filtreleme ve analiz özelliklerini kullanmak

Uygulama şimdilik kişisel kullanım için geliştirilecek, ancak SaaS kalitesinde temiz ve ölçeklenebilir tasarlanmalıdır.

---

## 2. Teknik Stack

Ayrı C# API, Express API veya REST API projesi kurulmayacak.

Kullanılacak yapı:

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- SQLite
- Prisma ORM
- Server Components
- Server Actions
- Route Handler sadece gerekli özel işler için
- Excel export için `exceljs` veya `xlsx`
- Türkçe arayüz

Doğru mimari:

```text
Next.js UI
  ↓
Server Component / Server Action
  ↓
Meta Ad Library API
  ↓
SQLite + Prisma
  ↓
Excel Export
```

Yanlış mimari:

```text
Client React → Meta API
```

Meta access token / API key kesinlikle client tarafına basılmamalıdır.

---

## 3. Kullanılan Codex Skill'leri

Projede mevcut skill klasörleri:

- `code-review`
- `frontend-design`
- `frontend-design-principles`
- `grill-me`
- `tailwind-4-docs`

Ek olarak daha önce hazırlanan `app-admin-ui-patterns.md` içeriği bu projenin UI/UX ana standardıdır. Eğer bu skill proje içine eklenirse ajan özellikle admin panel, reklam kartı, grid düzeni, mavi-beyaz Meta renkleri ve analiz paneli tasarımında onu dikkate almalıdır.

UI geliştirirken özellikle şunlar dikkate alınmalıdır:

- `frontend-design`
- `frontend-design-principles`
- `tailwind-4-docs`
- varsa `app-admin-ui-patterns`
- kod kalitesi için `code-review`

---

## 4. Dil ve Arayüz

Arayüz Türkçe olacaktır.

Örnek Türkçe UI metinleri:

- Dashboard
- Reklam Ara
- Kaydedilen Reklamlar
- Kategoriler
- Marka Takibi
- Kayıtlı Aramalar
- Excel'e Aktar
- API Ayarları
- Reklama Git
- Önizle
- Kaydet
- Puan Ver
- Not Ekle
- Etiketler
- Aktiflik Süresi
- Platformlar
- Sonuç bulunamadı
- Daha fazla yükle

Kod içinde model ve değişken adları İngilizce olabilir. UI metinleri Türkçe olmalıdır.

---

## 5. Görsel Tasarım

Meta hissi veren mavi-beyaz arayüz kullanılmalıdır. Meta Ad Library arayüzü kopyalanmamalıdır; ondan daha düzenli, daha analiz edilebilir ve daha profesyonel olmalıdır.

Ana renkler:

```css
--color-primary: #1877F2;
--color-primary-dark: #0E5FD8;
--color-primary-soft: #E7F0FF;
--color-bg: #F6F8FB;
--color-surface: #FFFFFF;
--color-border: #DDE3EE;
--color-text: #111827;
--color-text-muted: #6B7280;
--color-success: #16A34A;
--color-warning: #F59E0B;
--color-danger: #DC2626;
--color-info: #2563EB;
```

Genel stil:

- Temiz admin panel görünümü
- Beyaz kartlar
- Açık gri arka plan
- Mavi primary action butonları
- Hafif border
- Sade hover efektleri
- Profesyonel SaaS görünümü
- Gereksiz animasyon yok
- Ağır gradient yok
- Karmaşık dashboard kalabalığı yok

---

## 6. Ana Navigasyon

Sol sidebar kullanılmalıdır.

Ana menüler:

- Dashboard
- Reklam Ara
- Kaydedilen Reklamlar
- Kategoriler
- Marka Takibi
- Kayıtlı Aramalar
- Excel Export
- API Ayarları

Topbar içinde:

- Sayfa başlığı
- Global arama alanı
- API bağlantı durumu
- Aktif filtre özeti
- Ayarlar/profil alanı

---

## 7. Meta Ad Library API Gerçekleri

Meta Ad Library API sınırlıdır. Uygulama gerçek dışı vaatlerde bulunmamalıdır.

Önemli sınırlar:

- API globalde özellikle sosyal mesele, seçim veya siyaset reklamlarında güçlüdür.
- Tüm reklam türleri için kapsam özellikle UK/EU tarafında daha anlamlıdır.
- Türkiye ve ABD gibi pazarlarda normal ürün reklamlarında bazı veriler gelmeyebilir.
- Ürün reklamlarında genellikle net görüntülenme, tıklama, CTR, CPC, CPM, dönüşüm, ROAS, net harcama verisi gelmez.
- API genellikle `ad_snapshot_url` verir; direkt `video_url` veya `image_url` beklenmemelidir.
- Performans verisi yoksa UI'da "Veri yok" yazılmalıdır.
- Gelmeyen veri varmış gibi gösterilmemelidir.

Temel endpoint:

```text
GET https://graph.facebook.com/v25.0/ads_archive
```

Meta API'ye JSON body gönderilmez. Parametreler query string olarak gönderilir.

---

## 8. Meta API Parametreleri

Arayüzde desteklenecek başlıca parametreler:

- `search_terms`
- `search_type`
- `ad_reached_countries`
- `ad_type`
- `ad_active_status`
- `ad_delivery_date_min`
- `ad_delivery_date_max`
- `media_type`
- `publisher_platforms`
- `languages`
- `search_page_ids`
- `limit`
- `after`

Politik/sosyal reklam kapsamı için opsiyonel:

- `bylines`
- `delivery_by_region`
- `estimated_audience_size_min`
- `estimated_audience_size_max`

Temel fields:

```text
id,
page_id,
page_name,
ad_creative_bodies,
ad_creative_link_titles,
ad_creative_link_descriptions,
ad_creative_link_captions,
ad_snapshot_url,
ad_creation_time,
ad_delivery_start_time,
ad_delivery_stop_time,
publisher_platforms,
languages
```

Opsiyonel/kapsam bağımlı fields:

```text
spend,
impressions,
currency,
bylines,
estimated_audience_size,
demographic_distribution,
delivery_by_region,
eu_total_reach,
br_total_reach,
total_reach_by_location,
target_ages,
target_gender,
target_locations,
beneficiary_payers,
age_country_gender_reach_breakdown
```

Bu alanlar her reklam için gelmez. UI buna hazır olmalıdır.

---

## 9. API Key / Access Token Ayarları

Uygulamada API KEY / Meta Access Token yazma ve güncellemek için bir ekran olmalıdır.

Sayfa adı:

```text
API Ayarları
```

Bu sayfada:

- Meta Access Token girme alanı
- Token güncelleme
- Token gizleme/gösterme
- Token test etme butonu
- Son test sonucu
- Son başarılı bağlantı tarihi
- Token süresi/not alanı
- API durum göstergesi

Token güvenliği:

- Token client component içinde açıkça kullanılmamalıdır.
- Token `.env` içinde veya SQLite içinde tutulabilir.
- Kişisel kullanımda basit SQLite settings tablosu yeterli olabilir.
- UI token'ı varsayılan olarak maskeli göstermelidir.
- Export dosyasına token asla yazılmamalıdır.
- Loglara token basılmamalıdır.
- Meta response içindeki `ad_snapshot_url` token içerebilir. Raw JSON kaydedilmeden önce sanitize edilmelidir.

Önerilen Settings modeli:

```prisma
model AppSetting {
  id        String   @id @default(cuid())
  key       String   @unique
  value     String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

Token key:

```text
META_ACCESS_TOKEN
```

`.env` içindeki token varsa DB'deki token yerine o kullanılabilir.

---

## 10. Ürün Kategorisi Sistemi

Meta API ürün kategorisi sunmaz. `ad_type` ürün kategorisi değildir.

Meta `ad_type` değerleri:

- `ALL`
- `POLITICAL_AND_ISSUE_ADS`
- `EMPLOYMENT_ADS`
- `FINANCIAL_PRODUCTS_AND_SERVICES_ADS`
- `HOUSING_ADS`

Bunlar "Ayakkabı", "Halı", "Ev Aletleri" gibi ürün kategorileri değildir.

Ürün kategorileri uygulama içinde yönetilecektir.

Kategori alanları:

- Kategori adı
- Üst kategori
- Include keywords
- Exclude keywords
- Aktif/pasif
- Dil notu

Örnek kategori:

```json
{
  "name": "Ayakkabı",
  "parentCategory": "Moda",
  "includeKeywords": ["ayakkabı", "sneaker", "spor ayakkabı", "shoe", "shoes", "boots"],
  "excludeKeywords": ["elbise", "giyim", "çanta"]
}
```

Çoklu kategori seçimi şarttır.

Çalışma mantığı:

1. Seçilen kategorilerin include keywordleri alınır.
2. Her keyword ve ülke kombinasyonu için Meta API sorgusu yapılır.
3. Sonuçlar birleştirilir.
4. `libraryAdId` ile tekilleştirilir.
5. Exclude filtreleri uygulanır.
6. Reklamlara eşleşen kategori badge'i eklenir.

---

## 11. Başlangıç Kategorileri

İlk sürümde şu kategoriler tanımlanmalıdır:

- Ayakkabı
- Çanta
- Takı
- Saat
- Gözlük
- Kozmetik
- Parfüm
- Cilt Bakım
- Saç Bakım
- Halı
- Perde
- Ev Dekorasyon
- Mutfak Ürünleri
- Ev Aletleri
- Telefon Aksesuarı
- Elektronik Aksesuar
- Araç Aksesuarı
- Spor Ekipmanı
- Fitness Ürünleri
- Anne-Bebek
- Oyuncak
- Pet Ürünleri
- Kamp/Outdoor
- Ofis Ürünleri
- Bahçe Ürünleri
- Temizlik Ürünleri

Kategori keywordleri Türkçe + İngilizce başlamalıdır. Sonradan Almanca ve Fransızca eklenebilir.

---

## 12. Reklam Arama Ekranı

Reklam arama ekranı en önemli ekrandır.

Filtreler:

- Çoklu kategori
- Çoklu ülke
- Platform
- Medya tipi
- Aktiflik durumu
- Tarih aralığı
- Include keyword
- Exclude keyword
- Başlıkta hariç tut
- Reklam metninde hariç tut
- Sayfa adında hariç tut
- Açıklamada hariç tut
- Exact phrase modu
- Limit
- Daha fazla yükle

Ülke hedefleri:

- Türkiye
- Amerika
- İngiltere
- Almanya
- Fransa
- İtalya
- İspanya
- Hollanda
- Diğer API destekli ülkeler

Platformlar:

- Facebook
- Instagram
- Messenger
- Audience Network
- Threads
- WhatsApp

Sonuçlar 6 kartlık grid düzeninde gösterilmelidir.

Desktop:

```text
3 sütun x 2 satır = 6 reklam
```

Tablet:

```text
2 sütun x 3 satır
```

Mobil:

```text
1 sütun
```

---

## 13. Reklam Kartı

Reklam kartı sabit yükseklik ve genişlikte olmalıdır.

Kartta:

- Kreatif/snapshot önizleme alanı
- Sayfa adı
- Reklam metni
- Reklam başlığı
- Reklam açıklaması
- Platform badge'leri
- Kategori badge'leri
- Ülke badge'i
- Başlangıç tarihi
- Bitiş tarihi
- Aktiflik süresi
- Aktif/pasif durumu
- Medya tipi
- Kaydet
- 10 üzerinden puan
- Not ekle
- Önizle
- Reklama Git

Kartlar eşit boyda olmalıdır. Uzun metinler kartı büyütmemelidir.

Önerilen kart ölçüleri:

```text
Kart yüksekliği: yaklaşık 560px
Kreatif alanı: yaklaşık 260px
Metin alanı: 3 satır clamp
Aksiyon alanı: kartın altında sabit
```

---

## 14. Kreatif Önizleme

API çoğu durumda direkt video/görsel URL'si vermez.

Bu nedenle:

- `ad_snapshot_url` temel kreatif bağlantısıdır.
- Kartta temiz bir preview alanı olmalıdır.
- "Önizle" butonu modal açmalıdır.
- Modalda mümkünse snapshot içeriği gösterilmelidir.
- Eğer iframe/preview çalışmazsa "Meta üzerinde aç" butonu gösterilmelidir.
- "Reklama Git" butonu `ad_snapshot_url` adresini yeni sekmede açmalıdır.

İlk MVP'de video/görsel dosyasını zorla indirme veya scrape etme yapılmamalıdır.

---

## 15. Aktiflik Süresi

Aktiflik süresi hesaplanmalıdır.

Eğer `ad_delivery_stop_time` varsa:

```text
activeDurationDays = stopDate - startDate
```

Eğer `ad_delivery_stop_time` yoksa:

```text
activeDurationDays = today - startDate
```

Sinyal etiketleri:

- 0-3 gün: Yeni test
- 4-14 gün: Orta süreli
- 15-30 gün: Güçlü sinyal
- 30+ gün: Çok güçlü sinyal

Bu satış başarısı garantisi değildir. Sadece araştırma sinyalidir.

---

## 16. Kaydetme, Puanlama ve Not

Kullanıcı reklamı kaydedebilmelidir.

Kaydedilen her reklam için:

- 10 üzerinden puan
- Not
- Etiket
- Kaydedilme tarihi
- Eşleşen kategoriler
- Ham JSON
- Snapshot URL

Puanlama:

- 1 = çok zayıf
- 5 = orta
- 8 = güçlü
- 10 = çok güçlü / mutlaka incelenecek

İlk MVP'de tek manuel puan yeterlidir.

İkinci sürümde alt puanlar eklenebilir:

- Ürün potansiyeli
- Kreatif kalitesi
- Teklif gücü
- Pazar doygunluğu
- Kopyalanabilirlik

---

## 17. Marka Takibi

"Rakip" kelimesi yerine "Marka Takibi" kavramı kullanılmalıdır.

Marka takibinde:

- Marka adı
- Facebook Page ID listesi
- Ülkeler
- Kategoriler
- Not
- Son kontrol tarihi
- Bulunan reklam sayısı
- Aktif reklam sayısı
- Kaydedilen reklam sayısı
- Ortalama puan

---

## 18. Excel Export

Kaydedilen reklamlar Excel olarak dışa aktarılmalıdır.

Excel kolonları:

- Library Ad ID
- Page ID
- Page Name
- Country
- Matched Categories
- Search Keyword
- Creative Body
- Creative Title
- Creative Description
- Creative Caption
- Platforms
- Ad Creation Time
- Delivery Start Time
- Delivery Stop Time
- Active Duration Days
- Is Active
- User Rating
- Note
- Tags
- Snapshot URL
- Saved At
- Raw JSON

Excel sheetleri:

- Saved Ads
- Category Summary
- Brand Summary
- Platform Summary

Export token içermemelidir.

---

## 19. Prisma Veri Modeli

Prisma + SQLite kullanılmalıdır.

```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

model SavedAd {
  id                     String   @id @default(cuid())
  libraryAdId            String   @unique
  pageId                 String?
  pageName               String?
  creativeBody           String?
  creativeTitle          String?
  creativeDescription    String?
  creativeCaption        String?
  snapshotUrl            String?
  publisherPlatformsJson String?
  matchedCategoriesJson  String?
  country                String?
  searchKeyword          String?
  deliveryStartTime      DateTime?
  deliveryStopTime       DateTime?
  activeDurationDays     Int?
  isActive               Boolean  @default(false)
  rating                 Int?
  note                   String?
  tagsJson               String?
  rawJson                String?
  savedAt                DateTime @default(now())
  updatedAt              DateTime @updatedAt
}

model AdCategory {
  id                  String   @id @default(cuid())
  name                String
  parentCategory      String?
  includeKeywordsJson String
  excludeKeywordsJson String?
  isActive            Boolean  @default(true)
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt
}

model BrandWatchItem {
  id             String   @id @default(cuid())
  brandName      String
  pageIdsJson    String
  countriesJson  String?
  categoriesJson String?
  notes          String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
}

model SavedSearch {
  id                     String   @id @default(cuid())
  name                   String
  selectedCategoriesJson String?
  countriesJson          String?
  platformsJson          String?
  includeWordsJson       String?
  excludeWordsJson       String?
  adType                 String   @default("ALL")
  mediaType              String   @default("ALL")
  activeStatus           String   @default("ACTIVE")
  dateMin                DateTime?
  dateMax                DateTime?
  createdAt              DateTime @default(now())
  updatedAt              DateTime @updatedAt
}

model AppSetting {
  id        String   @id @default(cuid())
  key       String   @unique
  value     String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

---

## 20. Önerilen Dosya Yapısı ama buna bağımlı kalma daha iyi bir fikrin varsa onu uygula

```text
app/
  dashboard/
    page.tsx
  search/
    page.tsx
  saved-ads/
    page.tsx
  categories/
    page.tsx
  brand-watch/
    page.tsx
  saved-searches/
    page.tsx
  settings/
    api/
      page.tsx
  export/
    route.ts

components/
  ads/
    AdCard.tsx
    AdGrid.tsx
    AdPreviewModal.tsx
    AdFilters.tsx
    RatingInput.tsx
    SaveAdButton.tsx
  layout/
    Sidebar.tsx
    Topbar.tsx
  categories/
    CategoryMultiSelect.tsx
  ui/
    Button.tsx
    Badge.tsx
    Card.tsx
    Modal.tsx
    Input.tsx
    Select.tsx
    Textarea.tsx

lib/
  db.ts
  meta.ts
  categoryMatcher.ts
  filters.ts
  activeDuration.ts
  excel.ts
  scoring.ts
  settings.ts

actions/
  searchAds.ts
  saveAd.ts
  updateRating.ts
  updateNote.ts
  updateTags.ts
  updateApiSettings.ts
  saveCategory.ts
  saveBrandWatch.ts

prisma/
  schema.prisma
```

---

## 21. Server Actions

Kullanılacak temel Server Actions:

- `searchAds`
- `saveAd`
- `updateRating`
- `updateNote`
- `updateTags`
- `updateApiSettings`
- `saveCategory`
- `deleteCategory`
- `saveBrandWatch`
- `deleteBrandWatch`

Meta API çağrısı server tarafında olmalıdır.

---

## 22. Route Handler Kullanımı

Route Handler mümkün olduğunca az kullanılmalıdır.

Kullanılacağı yerler:

- Excel export
- Gerekirse preview proxy/download
- Gerekirse token test endpoint

Ana CRUD işlemlerinde Server Actions tercih edilmelidir.

---

## 23. Filtreleme ve Analiz

Meta sitesinden farklı olarak şu filtreler olmalıdır:

- Birden fazla kategori
- Birden fazla exclude keyword
- Başlıkta hariç tut
- Metinde hariç tut
- Sayfa adında hariç tut
- Açıklamada hariç tut
- Platforma göre listeleme
- Aktiflik süresine göre sıralama
- Puan filtresi
- Kaydedildi/kaydedilmedi filtresi
- Etiket filtresi

Sıralamalar:

- En yeni başlayan
- En uzun aktif kalan
- En yüksek puanlı
- En son kaydedilen
- En çok platformda yayınlanan
- Sayfa adına göre
- Kategoriye göre

---

## 24. Dashboard

İlk MVP'de basit olmalıdır.

Gösterilecek özetler:

- Toplam kaydedilen reklam
- Ortalama puan
- En çok kaydedilen kategori
- En çok kaydedilen marka/sayfa
- Platform dağılımı
- Ortalama aktiflik süresi
- Son 7 gün kaydedilen reklam sayısı

İleride:

- Kategori trendleri
- Marka reklam yoğunluğu
- Aktiflik süresi dağılımı
- Sistem skoru
- En güçlü reklamlar

---

## 25. Hata ve Boş Durumlar

Boş sonuç mesajı:

```text
Sonuç bulunamadı. Filtreleri azaltmayı, farklı ülke seçmeyi veya daha genel keyword kullanmayı dene.
```

API hataları kullanıcıya anlaşılır gösterilmelidir:

- Token geçersiz
- Token süresi doldu
- Permission eksik
- Rate limit
- Parametre hatası
- API kapsamı nedeniyle veri yok
- Meta'dan beklenmeyen yanıt

Teknik JSON kullanıcıya ham olarak gösterilmemelidir.

---

## 26. Güvenlik

- Meta token client tarafına basılmamalı.
- Token export edilmemeli.
- Token loglanmamalı.
- `ad_snapshot_url` içinde token varsa sanitize edilmeli.
- Raw JSON içinde token varsa temizlenmeden kaydedilmemeli.
- Kullanıcıya gösterilen URL gerekirse güvenli biçimde maskelenmeli.

---

## 27. MVP Öncelikleri

### MVP 1

- Next.js proje kurulumu
- Tailwind v4
- SQLite + Prisma
- API Ayarları sayfası
- Meta access token kaydetme/güncelleme/test etme
- Reklam arama ekranı
- Çoklu kategori seçimi
- Çoklu ülke seçimi
- Platform filtresi
- Medya filtresi
- Include/exclude keyword filtreleri
- 6'lı reklam grid
- Reklam kartı
- Aktiflik süresi
- Reklama Git
- Kaydet
- 10 üzerinden puan
- Not
- Kaydedilenler sayfası
- Excel export

### MVP 2

- Kategori yönetimi
- Kayıtlı aramalar
- Marka takibi
- Etiket sistemi
- Dashboard özetleri
- Deduplication
- Sistem skoru

### MVP 3

- Gelişmiş kreatif önizleme
- Landing page analizi
- AI kategori/teklif/CTA çıkarımı
- Benzer kreatif gruplama
- Otomatik günlük kontrol
- Bildirim sistemi
- SaaS'e uygun kullanıcı hesabı altyapısı

---

## 28. Ajan İçin Çalışma Kuralları

- Önce basit ve çalışan MVP üret.
- Gereksiz mimari karmaşıklık ekleme.
- Ayrı backend/API projesi oluşturma.
- Next.js server tarafını kullan.
- UI Türkçe olsun.
- Kart düzenini bozma.++
- Token güvenliğine dikkat et.
- Meta API'nin vermediği veriyi varmış gibi gösterme.
- Kapsamı dürüstçe UI'da belirt.
- Önce kayıt/puan/not/export akışını bitir.
- Sonra dashboard ve gelişmiş analizlere geç.
- Kullanıcının ürün araştırma amacını merkeze al.
- Meta Ad Library arayüzünü taklit etme; daha iyi bir araştırma paneli yap.

---

## 29. Başarı Kriteri

İlk başarılı sürüm şu işleri yapabilmelidir:

1. Kullanıcı Meta access token'ı API Ayarları ekranında girer.
2. Kullanıcı birden fazla kategori ve ülke seçer.
3. Uygulama Meta API'den reklamları çeker.
4. Sonuçlar 6'lı sabit kart grid içinde gösterilir.
5. Kullanıcı platform, kelime, tarih ve aktiflik süresiyle filtreler.
6. Kullanıcı reklamı kaydeder.
7. Kullanıcı 10 üzerinden puan verir.
8. Kullanıcı not ve etiket ekler.
9. Kullanıcı kaydedilen reklamları listeler.
10. Kullanıcı tüm kayıtları Excel olarak indirir.

Bu hedef tamamlanmadan AI, scraping, gelişmiş preview veya otomatik takip özelliklerine geçilmemelidir.
