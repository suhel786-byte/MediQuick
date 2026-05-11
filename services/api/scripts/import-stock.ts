import "dotenv/config";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import XLSX from "xlsx";

const prisma = new PrismaClient();

function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function asNumber(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const cleaned = v.replace(/[,\s]/g, "");
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function pickFirstString(row: Record<string, unknown>, keys: string[]): string | undefined {
  for (const k of keys) {
    const v = row[k];
    if (typeof v === "string" && v.trim().length > 1) return v.trim();
  }
  // fallback: first string cell
  for (const v of Object.values(row)) {
    if (typeof v === "string" && v.trim().length > 1) return v.trim();
  }
  return undefined;
}

async function main() {
  const file = process.env.STOCK_FILE
    ? path.resolve(process.env.STOCK_FILE)
    : path.resolve(process.cwd(), "..", "..", "stock_81.xls");

  const distributorEmail = process.env.DISTRIBUTOR_EMAIL ?? "pharmacy@mediquick.local";

  const wb = XLSX.readFile(file, { cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error("No sheets found in workbook.");

  const sheet = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null });
  if (rows.length === 0) throw new Error("Sheet is empty.");

  const distributorUser = await prisma.user.upsert({
    where: { email: distributorEmail },
    update: { role: "DISTRIBUTOR" },
    create: { email: distributorEmail, role: "DISTRIBUTOR", name: "Imported Distributor" }
  });

  const distributor = await prisma.distributor.upsert({
    where: { userId: distributorUser.id },
    update: { isApproved: true },
    create: {
      userId: distributorUser.id,
      displayName: "Imported Pharmacy",
      isApproved: true,
      isOpen: true
    }
  });

  let createdMeds = 0;
  let upsertedInventory = 0;
  let skipped = 0;

  for (const row of rows) {
    const name = pickFirstString(row, [
      "medicine",
      "medicine_name",
      "Medicine",
      "Medicine Name",
      "Item",
      "ItemName",
      "Item Name",
      "Product",
      "ProductName",
      "Product Name",
      "Name"
    ]);

    if (!name) {
      skipped++;
      continue;
    }

    const normalized = norm(name);
    if (!normalized) {
      skipped++;
      continue;
    }

    const price =
      asNumber(row["price"]) ??
      asNumber(row["Price"]) ??
      asNumber(row["mrp"]) ??
      asNumber(row["MRP"]) ??
      asNumber(row["rate"]) ??
      asNumber(row["Rate"]) ??
      0;

    const stock =
      Math.trunc(
        asNumber(row["stock"]) ??
          asNumber(row["Stock"]) ??
          asNumber(row["qty"]) ??
          asNumber(row["Qty"]) ??
          asNumber(row["quantity"]) ??
          asNumber(row["Quantity"]) ??
          0
      ) || 0;

    const med = await prisma.medicine.upsert({
      where: { normalized },
      update: { name },
      create: { name, normalized }
    });

    // heuristic: count new medicines by checking createdAt ~ now would be expensive; keep simple
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    createdMeds += 0;

    await prisma.inventoryItem.upsert({
      where: { distributorId_medicineId: { distributorId: distributor.id, medicineId: med.id } },
      update: { price: price > 0 ? price : 1, stockQty: stock, isActive: true },
      create: { distributorId: distributor.id, medicineId: med.id, price: price > 0 ? price : 1, stockQty: stock }
    });
    upsertedInventory++;
  }

  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify(
      {
        file,
        sheetName,
        totalRows: rows.length,
        upsertedInventory,
        skipped,
        distributorId: distributor.id,
        distributorEmail
      },
      null,
      2
    )
  );
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });

