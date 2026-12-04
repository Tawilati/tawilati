// src/prisma/seed.ts
// Demo data so everyone tests against the same café.
// Recreates restaurant fixtures while preserving linked platform records.

import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import bcrypt from "bcryptjs";
import { Prisma } from "../app/generated/prisma/client";
import { prisma } from "../lib/db";
import { makeSlug } from "../utils/slug";

const BUSINESS_NAME = "Café Beirut";
const EXCHANGE_RATE = new Prisma.Decimal("89500");
const OWNER_EMAIL = "rami@cafe-beirut.com";
const OWNER_PASSWORD = "Secret123";

const demoToken = (label: string) =>
  createHash("sha256").update(`cafe-beirut-${label}`).digest("hex");

const menu: Record<string, [name: string, priceUSD: string, soldOut?: boolean][]> = {
  "Hot drinks": [
    ["Espresso", "2.50"],
    ["Cappuccino", "3.50"],
    ["Turkish coffee", "2.00"],
  ],
  "Cold drinks": [
    ["Fresh lemonade", "3.00"],
    ["Iced latte", "4.00", true],
  ],
  Food: [
    ["Halloumi sandwich", "6.50"],
    ["Za'atar man'oushe", "2.75"],
    ["Fattoush", "5.25"],
  ],
};

export async function seedDemo(tx: Prisma.TransactionClient) {
  // ─────────────────────────────────────────────────────────────
  // 1. Clear restaurant fixtures for the previous demo business.
  //    Order matters: deepest dependents first.
  // ─────────────────────────────────────────────────────────────
  const previous = await tx.business.findMany({
    where: { name: BUSINESS_NAME },
    select: { id: true },
  });

  if (previous.length > 0) {
    const ids = previous.map((b) => b.id);

    // Payments → reference TableSession
    await tx.payment.deleteMany({
      where: { session: { businessId: { in: ids } } },
    });

    // GuestSessions → reference TableSession
    await tx.guestSession.deleteMany({
      where: { session: { businessId: { in: ids } } },
    });

    // OrderLines → reference DiningOrder
    await tx.orderLine.deleteMany({
      where: { order: { businessId: { in: ids } } },
    });

    // Submissions → reference Business + DiningOrder
    await tx.submission.deleteMany({
      where: { businessId: { in: ids } },
    });

    // Now DiningOrders have no lines, no submissions → safe to delete
    await tx.diningOrder.deleteMany({
      where: { businessId: { in: ids } },
    });

    // Now TableSessions have no payments, no guests, no orders → safe to delete
    await tx.tableSession.deleteMany({
      where: { businessId: { in: ids } },
    });

    // DiningTables have no sessions, no orders → safe to delete
    await tx.diningTable.deleteMany({
      where: { businessId: { in: ids } },
    });

    // MenuItems have no order lines → safe to delete
    await tx.menuItem.deleteMany({
      where: { businessId: { in: ids } },
    });

    // MenuCategories have no items → safe to delete
    await tx.menuCategory.deleteMany({
      where: { businessId: { in: ids } },
    });

    // Users → reference Business
    await tx.user.deleteMany({
      where: { businessId: { in: ids } },
    });
    // Restrictive foreign keys protect businesses with platform records.
    await tx.business.deleteMany({
      where: {
        id: { in: ids },
        subscription: null,
        subscriptionPrices: { none: {} },
        platformAuditEvents: { none: {} },
      },
    });
  }

  // ─────────────────────────────────────────────────────────────
  // 2. Create the demo business + tables + menu + owner
  // ─────────────────────────────────────────────────────────────
  const restaurantData = {
    slug: makeSlug(BUSINESS_NAME, "cafe"),
    exchangeRate: EXCHANGE_RATE,
    timezone: "Asia/Beirut",
    tables: {
      create: ["T1", "T2", "T3"].map((label) => ({
        label,
        slug: makeSlug(label, "table"),
        qrToken: demoToken(label),
      })),
    },
  };
  const business = await tx.business.upsert({
    where: { name: BUSINESS_NAME },
    create: {
      name: BUSINESS_NAME,
      registrationSource: "PUBLIC",
      registrationOption: "MONTHLY",
      ...restaurantData,
    },
    update: restaurantData,
    include: { tables: true },
  });

  for (const [categoryName, items] of Object.entries(menu)) {
    const category = await tx.menuCategory.create({
      data: { businessId: business.id, name: categoryName },
    });
    for (const [name, priceUSD, soldOut = false] of items) {
      await tx.menuItem.create({
        data: {
          businessId: business.id,
          categoryId: category.id,
          name,
          priceUSD,
          priceLBP: new Prisma.Decimal(priceUSD)
            .times(EXCHANGE_RATE)
            .toDecimalPlaces(0),
          soldOut,
        },
      });
    }
  }

  // One account per role, all with the same password, so each staff screen can be tried.
  const passwordHash = await bcrypt.hash(OWNER_PASSWORD, 10);
  const accounts = [
    { name: "Rami Khoury", email: OWNER_EMAIL, role: "OWNER" },
    { name: "Sara Haddad", email: "sara@cafe-beirut.com", role: "WAITER" },
    { name: "Ali Fares", email: "ali@cafe-beirut.com", role: "KITCHEN" },
  ] as const;
  await tx.user.createMany({
    data: accounts.map((account) => ({ ...account, businessId: business.id, passwordHash })),
  });

  return { business, accounts };
}

async function main() {
  const { business, accounts } = await prisma.$transaction(seedDemo);

  console.log(`Seeded "${business.name}".`);
  for (const account of accounts) {
    console.log(`  ${account.role.padEnd(7)} ${account.name.padEnd(12)} ${account.email} / ${OWNER_PASSWORD}`);
  }
  for (const table of business.tables) {
    console.log(`  ${table.label} customer link: /menu/${business.slug}/${table.slug}?t=${table.qrToken}`);
    console.log(`  ${table.label} API:           /api/menu?b=${business.slug}&t=${table.qrToken}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
