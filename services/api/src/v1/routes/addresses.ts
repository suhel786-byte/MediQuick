import { Router } from "express";
import { AddressInputSchema } from "@mediquick/shared";
import { prisma } from "../../db/prisma";
import { requireAuth, type AuthUser } from "../auth";

export const addressRouter = Router();

addressRouter.use(requireAuth);

addressRouter.get("/", async (_req, res) => {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser || authUser.role !== "CUSTOMER") return res.status(403).json({ error: "FORBIDDEN" });

  const addresses = await prisma.address.findMany({
    where: { userId: authUser.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }]
  });

  return res.json({
    addresses: addresses.map((a) => ({
      id: a.id,
      label: a.label,
      line1: a.line1,
      line2: a.line2,
      city: a.city,
      state: a.state,
      postalCode: a.postalCode,
      countryCode: a.countryCode,
      lat: a.lat?.toString() ?? null,
      lng: a.lng?.toString() ?? null,
      isDefault: a.isDefault
    }))
  });
});

addressRouter.post("/", async (req, res) => {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser || authUser.role !== "CUSTOMER") return res.status(403).json({ error: "FORBIDDEN" });

  const parsed = AddressInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "VALIDATION_ERROR", issues: parsed.error.issues });
  }

  const input = parsed.data;
  if (input.isDefault) {
    await prisma.address.updateMany({
      where: { userId: authUser.id, isDefault: true },
      data: { isDefault: false }
    });
  }

  const created = await prisma.address.create({
    data: {
      userId: authUser.id,
      label: input.label,
      line1: input.line1,
      line2: input.line2,
      city: input.city,
      state: input.state,
      postalCode: input.postalCode,
      countryCode: input.countryCode,
      lat: input.lat,
      lng: input.lng,
      isDefault: input.isDefault ?? false
    }
  });

  return res.status(201).json({
    address: {
      id: created.id,
      label: created.label,
      line1: created.line1,
      line2: created.line2,
      city: created.city,
      state: created.state,
      postalCode: created.postalCode,
      countryCode: created.countryCode,
      lat: created.lat?.toString() ?? null,
      lng: created.lng?.toString() ?? null,
      isDefault: created.isDefault
    }
  });
});

addressRouter.patch("/:id/default", async (req, res) => {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser || authUser.role !== "CUSTOMER") return res.status(403).json({ error: "FORBIDDEN" });

  const existing = await prisma.address.findFirst({
    where: { id: req.params.id, userId: authUser.id }
  });
  if (!existing) return res.status(404).json({ error: "ADDRESS_NOT_FOUND" });

  await prisma.$transaction([
    prisma.address.updateMany({
      where: { userId: authUser.id, isDefault: true },
      data: { isDefault: false }
    }),
    prisma.address.update({
      where: { id: existing.id },
      data: { isDefault: true }
    })
  ]);

  return res.json({ ok: true });
});
