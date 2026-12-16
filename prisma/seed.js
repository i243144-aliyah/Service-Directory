const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@example.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.admin.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, passwordHash },
  });
  console.log(`Admin ready: ${adminEmail}`);

  const telecom = await prisma.category.upsert({
    where: { name: "Telecom" },
    update: {},
    create: { name: "Telecom", displayOrder: 1 },
  });
  const wallets = await prisma.category.upsert({
    where: { name: "Mobile Wallets" },
    update: {},
    create: { name: "Mobile Wallets", displayOrder: 2 },
  });

  const jazz = await prisma.service.upsert({
    where: { id: "seed-jazz" },
    update: { cell: "000-000-0001", ptcl: "000-000-0101", whatsapp: "000-000-0001" },
    create: {
      id: "seed-jazz", name: "Jazz", categoryId: telecom.id, isActive: true,
      cell: "000-000-0001", ptcl: "000-000-0101", whatsapp: "000-000-0001",
    },
  });
  const easypaisa = await prisma.service.upsert({
    where: { id: "seed-easypaisa" },
    update: { cell: "000-000-0002", ptcl: "000-000-0202", whatsapp: "000-000-0002" },
    create: {
      id: "seed-easypaisa", name: "Easypaisa", categoryId: wallets.id, isActive: true,
      cell: "000-000-0002", ptcl: "000-000-0202", whatsapp: "000-000-0002",
    },
  });

  // Jazz has branches -> public search will show a map for it.
  const karachi = await prisma.branch.upsert({
    where: { id: "seed-jazz-karachi" },
    update: { cell: "000-000-0101", ptcl: "000-000-1101", whatsapp: "000-000-0101" },
    create: {
      id: "seed-jazz-karachi", serviceId: jazz.id, name: "Clifton Branch",
      city: "Karachi", address: "Block 5, Clifton, Karachi",
      latitude: 24.8138, longitude: 67.0301, isActive: true,
      cell: "000-000-0101", ptcl: "000-000-1101", whatsapp: "000-000-0101",
    },
  });
  const lahore = await prisma.branch.upsert({
    where: { id: "seed-jazz-lahore" },
    update: { cell: "000-000-0102", ptcl: "000-000-1102", whatsapp: "000-000-0102" },
    create: {
      id: "seed-jazz-lahore", serviceId: jazz.id, name: "Gulberg Branch",
      city: "Lahore", address: "Main Boulevard, Gulberg, Lahore",
      latitude: 31.5204, longitude: 74.3587, isActive: true,
      cell: "000-000-0102", ptcl: "000-000-1102", whatsapp: "000-000-0102",
    },
  });
  const islamabad = await prisma.branch.upsert({
    where: { id: "seed-jazz-islamabad" },
    update: { cell: "000-000-0103", ptcl: "000-000-1103", whatsapp: "000-000-0103" },
    create: {
      id: "seed-jazz-islamabad", serviceId: jazz.id, name: "Blue Area Branch",
      city: "Islamabad", address: "Jinnah Avenue, Blue Area, Islamabad",
      latitude: 33.7176, longitude: 73.0644, isActive: true,
      cell: "000-000-0103", ptcl: "000-000-1103", whatsapp: "000-000-0103",
    },
  });

  console.log("Seed data created (Jazz has 3 branches, Easypaisa has none).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
