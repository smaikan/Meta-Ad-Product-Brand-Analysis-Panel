// başlangıç ürün kategorilerini SQLite veritabanına tekrar çalıştırılabilir şekilde ekiyorum.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type SeedCategory = {
  name: string;
  parentCategory: string;
  includeKeywords: string[];
  excludeKeywords?: string[];
};

const commonNonProductExcludeKeywords = [
  "tv show",
  "television show",
  "series premiere",
  "new episode",
  "full episode",
  "episode",
  "season",
  "trailer",
  "movie",
  "cinema",
  "streaming",
  "netflix",
  "disney+",
  "hbo",
  "prime video",
  "watch now",
  "podcast",
  "music video",
  "album",
  "dizi",
  "bölüm",
  "sezon",
  "fragman",
  "sinema",
  "yayında",
  "canlı yayın",
  "oyuncu kadrosu",
  "programı",
];

const categories: SeedCategory[] = [
  {
    name: "Ayakkabı",
    parentCategory: "Moda",
    includeKeywords: ["ayakkabı", "sneaker", "spor ayakkabı", "shoe", "shoes", "boots"],
    excludeKeywords: ["çanta", "elbise"],
  },
  {
    name: "Çanta",
    parentCategory: "Moda",
    includeKeywords: ["çanta", "bag", "handbag", "backpack", "tote bag"],
    excludeKeywords: ["ayakkabı"],
  },
  {
    name: "Takı",
    parentCategory: "Aksesuar",
    includeKeywords: ["takı", "kolye", "bileklik", "yüzük", "jewelry", "necklace", "bracelet", "ring"],
  },
  {
    name: "Saat",
    parentCategory: "Aksesuar",
    includeKeywords: ["saat", "kol saati", "wrist watch", "men watch", "women watch", "smartwatch"],
  },
  {
    name: "Gözlük",
    parentCategory: "Aksesuar",
    includeKeywords: ["gözlük", "güneş gözlüğü", "eyewear", "sunglasses", "glasses"],
  },
  {
    name: "Kozmetik",
    parentCategory: "Güzellik",
    includeKeywords: ["kozmetik", "makyaj", "makeup", "cosmetics", "beauty product"],
  },
  {
    name: "Parfüm",
    parentCategory: "Güzellik",
    includeKeywords: ["parfüm", "koku", "perfume", "fragrance", "eau de parfum"],
  },
  {
    name: "Cilt Bakım",
    parentCategory: "Güzellik",
    includeKeywords: ["cilt bakım", "serum", "nemlendirici", "skincare", "face serum", "moisturizer"],
  },
  {
    name: "Saç Bakım",
    parentCategory: "Güzellik",
    includeKeywords: ["saç bakım", "şampuan", "hair care", "shampoo", "hair serum"],
  },
  {
    name: "Halı",
    parentCategory: "Ev",
    includeKeywords: ["halı", "kilim", "rug", "carpet"],
  },
  {
    name: "Perde",
    parentCategory: "Ev",
    includeKeywords: ["perde", "tül perde", "curtain", "drapes"],
  },
  {
    name: "Ev Dekorasyon",
    parentCategory: "Ev",
    includeKeywords: ["ev dekorasyon", "dekorasyon", "home decor", "decoration"],
  },
  {
    name: "Mutfak Ürünleri",
    parentCategory: "Ev",
    includeKeywords: ["mutfak ürünü", "mutfak gereci", "kitchen", "kitchenware", "cookware"],
  },
  {
    name: "Ev Aletleri",
    parentCategory: "Ev",
    includeKeywords: ["ev aleti", "küçük ev aleti", "home appliance", "appliance", "vacuum cleaner"],
  },
  {
    name: "Telefon Aksesuarı",
    parentCategory: "Elektronik",
    includeKeywords: ["telefon aksesuarı", "telefon kılıfı", "phone case", "phone accessory", "charger"],
  },
  {
    name: "Elektronik Aksesuar",
    parentCategory: "Elektronik",
    includeKeywords: ["elektronik aksesuar", "kulaklık", "headphone", "earbuds", "tech accessory"],
  },
  {
    name: "Araç Aksesuarı",
    parentCategory: "Otomotiv",
    includeKeywords: ["araç aksesuarı", "oto aksesuar", "car accessory", "auto accessory"],
  },
  {
    name: "Spor Ekipmanı",
    parentCategory: "Spor",
    includeKeywords: ["spor ekipmanı", "spor malzemesi", "sports equipment", "training gear"],
  },
  {
    name: "Fitness Ürünleri",
    parentCategory: "Spor",
    includeKeywords: ["fitness ürünü", "fitness ekipmanı", "pilates mat", "gym equipment", "fitness accessory", "resistance band"],
  },
  {
    name: "Anne-Bebek",
    parentCategory: "Aile",
    includeKeywords: ["anne bebek", "bebek ürünü", "baby product", "mother baby", "stroller"],
  },
  {
    name: "Oyuncak",
    parentCategory: "Aile",
    includeKeywords: ["oyuncak", "çocuk oyuncağı", "toy", "kids toy", "educational toy"],
  },
  {
    name: "Pet Ürünleri",
    parentCategory: "Pet",
    includeKeywords: ["pet ürünü", "kedi ürünü", "köpek ürünü", "pet product", "cat product", "dog product", "pet accessory"],
  },
  {
    name: "Kamp/Outdoor",
    parentCategory: "Outdoor",
    includeKeywords: ["kamp ürünü", "outdoor gear", "camping gear", "hiking gear", "çadır", "tent"],
  },
  {
    name: "Ofis Ürünleri",
    parentCategory: "Ofis",
    includeKeywords: ["ofis ürünü", "kırtasiye", "office product", "stationery", "desk organizer"],
  },
  {
    name: "Bahçe Ürünleri",
    parentCategory: "Bahçe",
    includeKeywords: ["bahçe ürünü", "garden product", "gardening tool", "garden tool", "outdoor garden product"],
  },
  {
    name: "Temizlik Ürünleri",
    parentCategory: "Ev",
    includeKeywords: ["temizlik ürünü", "temizlik", "cleaning product", "cleaner", "detergent"],
  },
];

// Seed çalıştırıldığında başlangıç kategorilerini sırayla upsert ederek veritabanını tekrar kurulabilir hale getirir.
async function main() {
  await prisma.$executeRawUnsafe('ALTER TABLE "SavedSearch" ADD COLUMN "languagesJson" TEXT').catch(() => undefined);

  for (const category of categories) {
    const excludeKeywords = Array.from(
      new Set([...(category.excludeKeywords ?? []), ...commonNonProductExcludeKeywords]),
    );

    await prisma.adCategory.upsert({
      where: { name: category.name },
      update: {
        parentCategory: category.parentCategory,
        includeKeywordsJson: JSON.stringify(category.includeKeywords),
        excludeKeywordsJson: JSON.stringify(excludeKeywords),
        isActive: true,
      },
      create: {
        name: category.name,
        parentCategory: category.parentCategory,
        includeKeywordsJson: JSON.stringify(category.includeKeywords),
        excludeKeywordsJson: JSON.stringify(excludeKeywords),
      },
    });
  }
}

main()
  .catch((error) => {
    console.error("Kategori seed işlemi başarısız oldu.", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
