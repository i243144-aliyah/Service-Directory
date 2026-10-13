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

  // Service-scoped: one value per service, shown regardless of branches.
  const helpline = await prisma.attributeDefinition.upsert({
    where: { key: "helpline_number" },
    update: {},
    create: {
      key: "helpline_number",
      label: "Helpline Number",
      dataType: "phone",
      scope: "service",
      isRequired: true,
      displayOrder: 1,
    },
  });
  const website = await prisma.attributeDefinition.upsert({
    where: { key: "website" },
    update: {},
    create: {
      key: "website",
      label: "Website",
      dataType: "url",
      scope: "service",
      isRequired: false,
      displayOrder: 2,
    },
  });

  // Branch-scoped: a different value per physical location.
  const branchPhone = await prisma.attributeDefinition.upsert({
    where: { key: "branch_phone" },
    update: {},
    create: {
      key: "branch_phone",
      label: "Branch Phone",
      dataType: "phone",
      scope: "branch",
      isRequired: false,
      displayOrder: 1,
    },
  });
  const branchHours = await prisma.attributeDefinition.upsert({
    where: { key: "branch_hours" },
    update: {},
    create: {
      key: "branch_hours",
      label: "Working Hours",
      dataType: "text",
      scope: "branch",
      isRequired: false,
      displayOrder: 2,
    },
  });

  const jazz = await prisma.service.upsert({
    where: { id: "seed-jazz" },
    update: {},
    create: { id: "seed-jazz", name: "Jazz", categoryId: telecom.id, isActive: true },
  });
  const easypaisa = await prisma.service.upsert({
    where: { id: "seed-easypaisa" },
    update: {},
    create: { id: "seed-easypaisa", name: "Easypaisa", categoryId: wallets.id, isActive: true },
  });

  async function setServiceValue(serviceId, attributeId, value) {
    await prisma.serviceAttributeValue.upsert({
      where: { serviceId_attributeId: { serviceId, attributeId } },
      update: { value },
      create: { serviceId, attributeId, value },
    });
  }
  async function setBranchValue(branchId, attributeId, value) {
    await prisma.serviceAttributeValue.upsert({
      where: { branchId_attributeId: { branchId, attributeId } },
      update: { value },
      create: { branchId, attributeId, value },
    });
  }

  await setServiceValue(jazz.id, helpline.id, "111");
  await setServiceValue(jazz.id, website.id, "https://www.jazz.com.pk");
  await setServiceValue(easypaisa.id, helpline.id, "3737");

  // Jazz has branches -> public search will show a map for it.
  const karachi = await prisma.branch.upsert({
    where: { id: "seed-jazz-karachi" },
    update: {},
    create: {
      id: "seed-jazz-karachi", serviceId: jazz.id, name: "Clifton Branch",
      city: "Karachi", address: "Block 5, Clifton, Karachi",
      latitude: 24.8138, longitude: 67.0301, isActive: true,
    },
  });
  const lahore = await prisma.branch.upsert({
    where: { id: "seed-jazz-lahore" },
    update: {},
    create: {
      id: "seed-jazz-lahore", serviceId: jazz.id, name: "Gulberg Branch",
      city: "Lahore", address: "Main Boulevard, Gulberg, Lahore",
      latitude: 31.5204, longitude: 74.3587, isActive: true,
    },
  });
  const islamabad = await prisma.branch.upsert({
    where: { id: "seed-jazz-islamabad" },
    update: {},
    create: {
      id: "seed-jazz-islamabad", serviceId: jazz.id, name: "Blue Area Branch",
      city: "Islamabad", address: "Jinnah Avenue, Blue Area, Islamabad",
      latitude: 33.7176, longitude: 73.0644, isActive: true,
    },
  });

  await setBranchValue(karachi.id, branchPhone.id, "021-111-111-222");
  await setBranchValue(karachi.id, branchHours.id, "Mon-Sat 9am-6pm");
  await setBranchValue(lahore.id, branchPhone.id, "042-111-111-333");
  await setBranchValue(lahore.id, branchHours.id, "Mon-Sat 9am-6pm");
  await setBranchValue(islamabad.id, branchPhone.id, "051-111-111-444");
  await setBranchValue(islamabad.id, branchHours.id, "Mon-Fri 9am-5pm");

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
