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
