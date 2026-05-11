import { Router } from "express";
import { MedicineSearchSchema } from "@mediquick/shared";
import { prisma } from "../../db/prisma";

export const medicineRouter = Router();

/**
 * @openapi
 * /v1/medicines/search:
 *   get:
 *     summary: Search medicines (stub)
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: ok
 */
medicineRouter.get("/search", async (req, res) => {
  const parsed = MedicineSearchSchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: "VALIDATION_ERROR", issues: parsed.error.issues });
  }

  const { q, limit } = parsed.data;

  // Search by normalized medicine name first; fall back to partial matches.
  const normalized = q
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const medicines = await prisma.medicine.findMany({
    where: {
      OR: [
        { normalized: { contains: normalized } },
        { name: { contains: q, mode: "insensitive" } },
        { genericName: { contains: q, mode: "insensitive" } }
      ]
    },
    take: limit,
    orderBy: [{ name: "asc" }]
  });

  if (medicines.length === 0) {
    return res.json({ query: parsed.data, results: [] });
  }

  const medicineIds = medicines.map((m) => m.id);
  const inventory = await prisma.inventoryItem.findMany({
    where: {
      medicineId: { in: medicineIds },
      isActive: true,
      stockQty: { gt: 0 },
      distributor: { isApproved: true, isOpen: true }
    },
    include: {
      medicine: true,
      distributor: true
    },
    take: Math.min(500, limit * 10),
    orderBy: [{ price: "asc" }]
  });

  // Group by medicine and pick best offer (cheapest for now).
  const bestOfferByMedicine = new Map<string, typeof inventory[number]>();
  for (const item of inventory) {
    const prev = bestOfferByMedicine.get(item.medicineId);
    if (!prev || Number(item.price) < Number(prev.price)) bestOfferByMedicine.set(item.medicineId, item);
  }

  const results = medicines
    .map((m) => {
      const offer = bestOfferByMedicine.get(m.id);
      if (!offer) return null;
      return {
        medicineId: m.id,
        name: m.name,
        genericName: m.genericName,
        strength: m.strength,
        form: m.form,
        offer: {
          price: offer.price,
          currency: offer.currency,
          stockQty: offer.stockQty,
          distributor: {
            id: offer.distributorId,
            displayName: offer.distributor.displayName,
            city: offer.distributor.city,
            rating: offer.distributor.rating
          }
        }
      };
    })
    .filter(Boolean);

  return res.json({ query: parsed.data, results });
});

