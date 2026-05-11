import { Router } from "express";
import { CheckoutPreviewSchema, PlaceOrderSchema } from "@mediquick/shared";
import { prisma } from "../../db/prisma";
import { requireAuth, type AuthUser } from "../auth";

export const orderRouter = Router();

const DELIVERY_FEE = 30;

function normalizeMedicineName(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function deliveryFeeForSubtotal(subtotal: number) {
  return subtotal >= 500 ? 0 : DELIVERY_FEE;
}

async function resolveItems(items: Array<{ medicineName: string; quantity: number }>) {
  const resolved = await Promise.all(
    items.map(async (item) => {
      const normalized = normalizeMedicineName(item.medicineName);
      const medicine = await prisma.medicine.findFirst({
        where: {
          OR: [{ normalized: { contains: normalized } }, { name: { contains: item.medicineName, mode: "insensitive" } }]
        }
      });
      if (!medicine) {
        return {
          ...item,
          medicineId: null,
          unitPrice: 0,
          lineTotal: 0,
          distributorId: null
        };
      }

      const bestOffer = await prisma.inventoryItem.findFirst({
        where: {
          medicineId: medicine.id,
          isActive: true,
          stockQty: { gte: item.quantity },
          distributor: { isApproved: true, isOpen: true }
        },
        orderBy: [{ price: "asc" }]
      });

      const unitPrice = Number(bestOffer?.price ?? 0);
      return {
        ...item,
        medicineId: medicine.id,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
        distributorId: bestOffer?.distributorId ?? null
      };
    })
  );

  return resolved;
}

function pickDistributorId(items: Array<{ distributorId: string | null }>): string | null {
  const counter = new Map<string, number>();
  for (const item of items) {
    if (!item.distributorId) continue;
    counter.set(item.distributorId, (counter.get(item.distributorId) ?? 0) + 1);
  }
  let best: { id: string; count: number } | null = null;
  for (const [id, count] of counter.entries()) {
    if (!best || count > best.count) best = { id, count };
  }
  return best?.id ?? null;
}

/**
 * @openapi
 * /v1/orders/checkout-preview:
 *   post:
 *     summary: Preview checkout totals
 *     responses:
 *       200:
 *         description: ok
 */
orderRouter.post("/checkout-preview", requireAuth, async (req, res) => {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser || authUser.role !== "CUSTOMER") return res.status(403).json({ error: "FORBIDDEN" });

  const parsed = CheckoutPreviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "VALIDATION_ERROR", issues: parsed.error.issues });
  }

  const resolvedItems = await resolveItems(parsed.data.items);
  const subtotal = resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const deliveryFee = deliveryFeeForSubtotal(subtotal);

  return res.json({
    items: resolvedItems.map((item) => ({
      medicineName: item.medicineName,
      quantity: item.quantity,
      unitPrice: item.unitPrice.toFixed(2),
      lineTotal: item.lineTotal.toFixed(2),
      inStock: item.unitPrice > 0
    })),
    subtotal: subtotal.toFixed(2),
    deliveryFee: deliveryFee.toFixed(2),
    total: (subtotal + deliveryFee).toFixed(2),
    currency: "INR"
  });
});

/**
 * @openapi
 * /v1/orders:
 *   post:
 *     summary: Place order and create payment intent placeholder
 *     responses:
 *       200:
 *         description: ok
 */
orderRouter.post("/", requireAuth, async (req, res) => {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser || authUser.role !== "CUSTOMER") return res.status(403).json({ error: "FORBIDDEN" });

  const parsed = PlaceOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "VALIDATION_ERROR", issues: parsed.error.issues });
  }

  const address = await prisma.address.findFirst({
    where: {
      id: parsed.data.addressId,
      userId: authUser.id
    }
  });
  if (!address) return res.status(400).json({ error: "INVALID_ADDRESS" });

  const resolvedItems = await resolveItems(parsed.data.items);
  if (resolvedItems.some((item) => item.unitPrice <= 0)) {
    return res.status(400).json({ error: "ITEM_UNAVAILABLE" });
  }

  const subtotal = resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const deliveryFee = deliveryFeeForSubtotal(subtotal);
  const total = subtotal + deliveryFee;

  const created = await prisma.order.create({
    data: {
      customerId: authUser.id,
      addressId: address.id,
      prescriptionId: parsed.data.prescriptionId,
      distributorId: pickDistributorId(resolvedItems),
      status: "PLACED",
      subtotal,
      deliveryFee,
      total,
      items: {
        create: resolvedItems.map((item) => ({
          medicineName: item.medicineName,
          medicineId: item.medicineId ?? undefined,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal
        }))
      },
      payment: {
        create: {
          status: "INITIATED",
          amount: total,
          currency: "INR"
        }
      }
    },
    include: {
      items: true,
      payment: true,
      address: true
    }
  });

  return res.status(201).json({
    orderId: created.id,
    status: created.status,
    subtotal: created.subtotal.toString(),
    deliveryFee: created.deliveryFee.toString(),
    total: created.total.toString(),
    currency: created.currency,
    payment: created.payment
      ? {
          id: created.payment.id,
          status: created.payment.status,
          amount: created.payment.amount.toString(),
          currency: created.payment.currency
        }
      : null
  });
});

orderRouter.get("/:orderId", requireAuth, async (req, res) => {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser || authUser.role !== "CUSTOMER") return res.status(403).json({ error: "FORBIDDEN" });
  if (typeof req.params.orderId !== "string") return res.status(400).json({ error: "INVALID_ORDER_ID" });
  const orderId = req.params.orderId;

  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId: authUser.id },
    include: { items: true, payment: true, address: true }
  });
  if (!order) return res.status(404).json({ error: "ORDER_NOT_FOUND" });

  return res.json({
    id: order.id,
    status: order.status,
    subtotal: order.subtotal.toString(),
    deliveryFee: order.deliveryFee.toString(),
    total: order.total.toString(),
    currency: order.currency,
    items: order.items.map((item) => ({
      id: item.id,
      medicineName: item.medicineName,
      quantity: item.quantity,
      unitPrice: item.unitPrice?.toString() ?? null,
      lineTotal: item.lineTotal?.toString() ?? null
    })),
    address: {
      id: order.address.id,
      line1: order.address.line1,
      line2: order.address.line2,
      city: order.address.city,
      state: order.address.state,
      postalCode: order.address.postalCode,
      countryCode: order.address.countryCode
    },
    payment: order.payment
      ? {
          id: order.payment.id,
          status: order.payment.status,
          amount: order.payment.amount.toString(),
          currency: order.payment.currency
        }
      : null
  });
});

