import { PrismaClient, ProductCategory, Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { randomBytes } from "node:crypto";

const prisma = new PrismaClient();

function seededSlots() {
  return Array.from({ length: 4 }, (_, index) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + index + 1);
    date.setUTCHours(index % 2 === 0 ? 9 : 13, 0, 0, 0);
    return date.toISOString();
  });
}

async function ensureUser(email: string, name: string, role: Role, passwordHash: string, city = "Portland") {
  return prisma.user.upsert({
    where: { email },
    update: { name, role, city },
    create: { email, name, role, city, passwordHash },
  });
}

async function main() {
  const production = process.env.NODE_ENV === "production";
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (production && (!adminPassword || adminPassword.length < 16)) {
    throw new Error("Set ADMIN_PASSWORD to a unique password of at least 16 characters before production seeding.");
  }
  const demoPasswordHash = await hash(
    production ? randomBytes(32).toString("hex") : "password123",
    12,
  );
  const adminPasswordHash = await hash(production ? adminPassword! : "password123", 12);
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@greennest.com";
  const [customer, vendor, admin] = await Promise.all([
    ensureUser("customer@greennest.com", "Avery Green", Role.CUSTOMER, demoPasswordHash),
    ensureUser("vendor@greennest.com", "Elena Rostova", Role.VENDOR, demoPasswordHash),
    ensureUser(adminEmail, "GreenNest Admin", Role.ADMIN, adminPasswordHash),
  ]);
  const nursery = await prisma.nursery.upsert({
    where: { ownerId: vendor.id },
    update: { verifiedStatus: "APPROVED" },
    create: { ownerId: vendor.id, name: "Fern & Folly Nursery", city: "Portland", licenseId: "OR-PL-2048", verifiedStatus: "APPROVED" },
  });

  const catalog = [
    { id: "product-monstera", name: "Monstera Deliciosa", category: ProductCategory.INDOOR, price: 38, stockQty: 18, imageUrl: "/images/greennest_marketplace/image_1.png", featured: true, description: "A sculptural, easygoing tropical favorite with beautifully split leaves.", careGuide: { light: "Bright, indirect light", water: "Water when the top 2 inches of soil are dry", difficulty: "Easy" } },
    { id: "product-fiddle", name: "Fiddle Leaf Fig", category: ProductCategory.INDOOR, price: 54, stockQty: 9, imageUrl: "/images/greennest_marketplace/image_2.png", featured: true, description: "A statement tree with glossy violin-shaped leaves.", careGuide: { light: "Bright filtered light", water: "Water when the top inch is dry", difficulty: "Intermediate" } },
    { id: "product-repotting-kit", name: "Terracotta Repotting Kit", category: ProductCategory.TOOLS, price: 28, stockQty: 24, imageUrl: "/images/greennest_marketplace/image_3.png", featured: true, description: "A thoughtful starter set for refreshing your favorite plants.", careGuide: { includes: "Terracotta pot, organic soil, and hand trowel", use: "Choose a pot one size larger than your plant's current home" } },
    { id: "product-snake-plant", name: "Moonshine Snake Plant", category: ProductCategory.INDOOR, price: 32, stockQty: 12, imageUrl: "/images/product_detail/image_1.png", featured: false, description: "A resilient architectural plant that thrives on a little neglect.", careGuide: { light: "Low to bright indirect light", water: "Allow soil to dry fully between waterings", difficulty: "Beginner" } },
    { id: "product-seed-set", name: "Pollinator Meadow Seeds", category: ProductCategory.SEEDS, price: 16, stockQty: 40, imageUrl: "/images/cart_checkout/image_2.png", featured: false, description: "A generous mix of easy-to-grow flowers for a lively garden.", careGuide: { light: "Full sun", sowing: "Scatter after the last frost", difficulty: "Easy" } },
    { id: "product-rubber-plant", name: "Burgundy Rubber Plant", category: ProductCategory.INDOOR, price: 42, stockQty: 14, imageUrl: "/images/catalog/sunlit-plant.webp", featured: true, description: "Glossy, deep-green foliage brings a calm, sculptural touch to bright rooms.", careGuide: { light: "Bright, indirect light", water: "Water when the top 2 inches of soil are dry", difficulty: "Easy" } },
    { id: "product-aloe-vera", name: "Aloe Vera", category: ProductCategory.INDOOR, price: 24, stockQty: 20, imageUrl: "/images/catalog/aloe-vera-plant.webp", featured: false, description: "A sun-loving succulent with architectural leaves and a tidy footprint.", careGuide: { light: "Bright light or gentle direct sun", water: "Let soil dry completely between waterings", difficulty: "Beginner" } },
    { id: "product-boston-fern", name: "Boston Fern", category: ProductCategory.INDOOR, price: 29, stockQty: 11, imageUrl: "/images/catalog/plant-leaves.webp", featured: false, description: "Lush, feathery fronds make a beautiful hanging or shelf plant.", careGuide: { light: "Medium, indirect light", water: "Keep soil lightly moist", difficulty: "Intermediate" } },
    { id: "product-flowering-cactus", name: "Ruby Bloom Cactus", category: ProductCategory.INDOOR, price: 22, stockQty: 16, imageUrl: "/images/catalog/flowering-cactus.webp", featured: false, description: "A compact, low-water cactus with a cheerful burst of color.", careGuide: { light: "Bright light", water: "Water sparingly after soil dries", difficulty: "Beginner" } },
    { id: "product-patio-rose", name: "Blush Patio Rose", category: ProductCategory.OUTDOOR, price: 36, stockQty: 10, imageUrl: "/images/catalog/rose-garden.webp", featured: true, description: "A compact flowering rose selected for sunny patios and garden borders.", careGuide: { light: "At least 6 hours of sun", water: "Water deeply at the base", difficulty: "Intermediate" } },
    { id: "product-lavender", name: "English Lavender", category: ProductCategory.OUTDOOR, price: 28, stockQty: 17, imageUrl: "/images/catalog/wildflower-meadow.webp", featured: false, description: "Fragrant purple blooms and silvery foliage for a sunny, pollinator-friendly garden.", careGuide: { light: "Full sun", water: "Allow soil to dry between watering", difficulty: "Easy" } },
    { id: "product-rosemary", name: "Trailing Rosemary", category: ProductCategory.OUTDOOR, price: 20, stockQty: 15, imageUrl: "/images/catalog/plant-leaves.webp", featured: false, description: "A fragrant evergreen herb for containers, sunny steps, and kitchen gardens.", careGuide: { light: "Full sun", water: "Water when the soil surface feels dry", difficulty: "Easy" } },
    { id: "product-hydrangea", name: "Blue Sky Hydrangea", category: ProductCategory.OUTDOOR, price: 48, stockQty: 8, imageUrl: "/images/catalog/raised-garden.webp", featured: false, description: "A garden favorite with abundant blooms for a bright border or large patio pot.", careGuide: { light: "Morning sun and afternoon shade", water: "Keep soil evenly moist", difficulty: "Intermediate" } },
    { id: "product-sunflower-seeds", name: "Sunshine Sunflower Seeds", category: ProductCategory.SEEDS, price: 9, stockQty: 50, imageUrl: "/images/catalog/wildflower-meadow.webp", featured: true, description: "Easy-to-grow annuals that bring bold color and pollinators to sunny spaces.", careGuide: { light: "Full sun", sowing: "Plant after the last frost", difficulty: "Beginner" } },
    { id: "product-herb-seeds", name: "Kitchen Herb Seed Collection", category: ProductCategory.SEEDS, price: 14, stockQty: 35, imageUrl: "/images/catalog/seedlings.webp", featured: false, description: "A kitchen-garden mix of basil, parsley, cilantro, and chives.", careGuide: { light: "Bright sun", sowing: "Start indoors or sow after frost", difficulty: "Easy" } },
    { id: "product-tomato-seeds", name: "Heirloom Tomato Seeds", category: ProductCategory.SEEDS, price: 11, stockQty: 42, imageUrl: "/images/catalog/raised-garden.webp", featured: false, description: "A productive heirloom variety for warm, sunny vegetable gardens.", careGuide: { light: "Full sun", sowing: "Start indoors 6-8 weeks before last frost", difficulty: "Intermediate" } },
    { id: "product-stoneware-pot", name: "Speckled Stoneware Planter", category: ProductCategory.POTS, price: 34, stockQty: 13, imageUrl: "/images/catalog/mini-potted-succulent.webp", featured: true, description: "A softly textured ceramic planter that gives favorite foliage a refined home.", careGuide: { includes: "Ceramic planter with drainage hole", size: "6 inch" } },
    { id: "product-terracotta-pot", name: "Ribbed Terracotta Pot", category: ProductCategory.POTS, price: 18, stockQty: 26, imageUrl: "/images/greennest_marketplace/image_3.png", featured: false, description: "A breathable terracotta pot with a classic profile for herbs and houseplants.", careGuide: { includes: "Terracotta pot with drainage hole", size: "5 inch" } },
    { id: "product-hanging-planter", name: "Natural Rope Hanging Planter", category: ProductCategory.POTS, price: 26, stockQty: 12, imageUrl: "/images/catalog/plant-leaves.webp", featured: false, description: "A simple woven hanger that lifts trailing greenery into the light.", careGuide: { includes: "Handwoven hanger and lightweight planter", size: "Fits pots up to 6 inches" } },
    { id: "product-garden-trowel", name: "Garden Trowel & Soil Scoop", category: ProductCategory.TOOLS, price: 19, stockQty: 22, imageUrl: "/images/catalog/potting-soil-scoop.webp", featured: true, description: "A sturdy hand trowel and scoop for potting, planting, and refreshing containers.", careGuide: { includes: "Steel hand trowel and potting scoop", care: "Rinse soil away and dry after use" } },
    { id: "product-pruning-shears", name: "Everyday Pruning Shears", category: ProductCategory.TOOLS, price: 24, stockQty: 18, imageUrl: "/images/catalog/gardener-planting.webp", featured: false, description: "Comfortable bypass shears for tidy stems, herbs, and light garden pruning.", careGuide: { includes: "Bypass pruning shears", care: "Wipe blades clean after each use" } },
    { id: "product-watering-can", name: "Sage Green Watering Can", category: ProductCategory.TOOLS, price: 32, stockQty: 9, imageUrl: "/images/catalog/mini-potted-succulent.webp", featured: false, description: "A balanced indoor watering can with a long spout for precise, gentle watering.", careGuide: { capacity: "1.5 liters", use: "Water soil directly and avoid leaving standing water in saucers" } },
  ];
  for (const product of catalog) {
    const { careGuide, ...fields } = product;
    await prisma.product.upsert({
      where: { id: product.id },
      update: { ...fields, careGuide: JSON.stringify(careGuide) },
      create: { ...fields, nurseryId: nursery.id, careGuide: JSON.stringify(careGuide) },
    });
  }

  const profiles = [
    { user: vendor, id: "gardener-elena", name: "Elena Rostova", bio: "Plant care specialist helping indoor jungles thrive, one thoughtful visit at a time.", specialties: ["Plant care & pruning", "Repotting", "Indoor plants"], hourlyRate: 45, rating: 4.9, reviewCount: 28, imageUrl: "/images/greennest_marketplace/image_4.png" },
    { user: await ensureUser("marcus@greennest.com", "Marcus Vance", Role.VENDOR, demoPasswordHash), id: "gardener-marcus", name: "Marcus Vance", bio: "Friendly neighborhood gardener focused on healthy lawns and sustainable outdoor spaces.", specialties: ["Lawn maintenance", "Garden design", "Native plants"], hourlyRate: 55, rating: 4.8, reviewCount: 19, imageUrl: "/images/greennest_marketplace/image_5.png" },
    { user: await ensureUser("priya@greennest.com", "Priya Nair", Role.VENDOR, demoPasswordHash, "Beaverton"), id: "gardener-priya", name: "Priya Nair", bio: "Horticulturist specializing in seasonal pruning and low-water gardens.", specialties: ["Pruning", "Garden design", "Plant care"], hourlyRate: 60, rating: 5, reviewCount: 12, imageUrl: "/images/gardener_profile_reviews/image_1.png" },
  ];
  const availableSlots = JSON.stringify(seededSlots());
  for (const profile of profiles) {
    await prisma.gardener.upsert({
      where: { userId: profile.user.id },
      update: {
        name: profile.name, bio: profile.bio, specialties: JSON.stringify(profile.specialties),
        hourlyRate: profile.hourlyRate, rating: profile.rating, reviewCount: profile.reviewCount,
        verifiedStatus: "APPROVED", imageUrl: profile.imageUrl,
        availableSlots,
      },
      create: {
        id: profile.id, userId: profile.user.id, name: profile.name, bio: profile.bio,
        specialties: JSON.stringify(profile.specialties), hourlyRate: profile.hourlyRate,
        rating: profile.rating, reviewCount: profile.reviewCount, verifiedStatus: "APPROVED",
        imageUrl: profile.imageUrl,
        availableSlots,
      },
    });
  }
  const gardeners = await prisma.gardener.findMany({ where: { id: { in: profiles.map((profile) => profile.id) } } });
  if ((await prisma.review.count()) === 0) {
    for (const [index, gardener] of gardeners.entries()) {
      await prisma.review.create({
        data: {
          gardenerId: gardener.id, userId: customer.id, rating: 5,
          comment: ["Elena was so kind and left my plants looking wonderful.", "Marcus gave us a clear plan for a healthier lawn.", "Thoughtful advice and lovely attention to detail."][index],
        },
      });
    }
  }
  console.log(`Seeded GreenNest demo data (customer ${customer.email}; vendor ${vendor.email}; admin ${admin.email}).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
