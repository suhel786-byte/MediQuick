import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.upsert({
    where: { email: "admin@mediquick.local" },
    update: {},
    create: { email: "admin@mediquick.local", role: "ADMIN", name: "MediQuick Admin" }
  });

  const distributorUser = await prisma.user.upsert({
    where: { email: "pharmacy@mediquick.local" },
    update: {},
    create: { email: "pharmacy@mediquick.local", role: "DISTRIBUTOR", name: "Demo Pharmacy" }
  });

  const distributor = await prisma.distributor.upsert({
    where: { userId: distributorUser.id },
    update: {},
    create: {
      userId: distributorUser.id,
      displayName: "Demo Pharmacy",
      city: "Mumbai",
      state: "MH",
      postalCode: "400001",
      lat: 19.076,
      lng: 72.8777,
      isApproved: true
    }
  });

  const customer = await prisma.user.upsert({
    where: { email: "customer@mediquick.local" },
    update: {},
    create: { email: "customer@mediquick.local", role: "CUSTOMER", name: "Demo Customer" }
  });

  const address = await prisma.address.create({
    data: {
      userId: customer.id,
      label: "Home",
      line1: "Demo Street 1",
      city: "Mumbai",
      state: "MH",
      postalCode: "400001",
      countryCode: "IN",
      lat: 19.078,
      lng: 72.88,
      isDefault: true
    }
  });

  const meds = [
    { name: "Paracetamol 500mg", normalized: "paracetamol 500mg", genericName: "Paracetamol", form: "tablet", strength: "500mg" },
    { name: "Azithromycin 500mg", normalized: "azithromycin 500mg", genericName: "Azithromycin", form: "tablet", strength: "500mg" },
    { name: "Cetirizine 10mg", normalized: "cetirizine 10mg", genericName: "Cetirizine", form: "tablet", strength: "10mg" }
  ];

  for (const m of meds) {
    const med = await prisma.medicine.upsert({
      where: { normalized: m.normalized },
      update: {},
      create: {
        name: m.name,
        normalized: m.normalized,
        genericName: m.genericName,
        form: m.form,
        strength: m.strength
      }
    });

    await prisma.inventoryItem.upsert({
      where: { distributorId_medicineId: { distributorId: distributor.id, medicineId: med.id } },
      update: { stockQty: 50, price: 25 },
      create: {
        distributorId: distributor.id,
        medicineId: med.id,
        stockQty: 50,
        price: 25
      }
    });
  }

  // silence unused for now
  void admin;
  void address;
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });

