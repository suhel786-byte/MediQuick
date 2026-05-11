import { Router } from "express";
import bcrypt from "bcryptjs";
import { LoginPasswordSchema, RegisterPasswordSchema } from "@mediquick/shared";
import { prisma } from "../../db/prisma";
import { requireAuth, signAccessToken, type AuthUser } from "../auth";

export const authRouter = Router();

/**
 * @openapi
 * /v1/auth/register:
 *   post:
 *     summary: Register with email and password
 *     responses:
 *       200:
 *         description: ok
 */
authRouter.post("/register", async (req, res) => {
  const parsed = RegisterPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "VALIDATION_ERROR", issues: parsed.error.issues });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: "EMAIL_ALREADY_EXISTS" });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: parsed.data.name?.trim() || undefined,
      role: "CUSTOMER"
    }
  });

  const token = signAccessToken({ id: user.id, role: user.role, email: user.email });
  return res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    }
  });
});

/**
 * @openapi
 * /v1/auth/login:
 *   post:
 *     summary: Login with email and password
 *     responses:
 *       200:
 *         description: ok
 */
authRouter.post("/login", async (req, res) => {
  const parsed = LoginPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "VALIDATION_ERROR", issues: parsed.error.issues });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.passwordHash) {
    return res.status(401).json({ error: "INVALID_CREDENTIALS" });
  }

  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "INVALID_CREDENTIALS" });
  }

  const token = signAccessToken({ id: user.id, role: user.role, email: user.email });
  return res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    }
  });
});

/**
 * @openapi
 * /v1/auth/me:
 *   get:
 *     summary: Get current user
 *     responses:
 *       200:
 *         description: ok
 */
authRouter.get("/me", requireAuth, async (_req, res) => {
  const authUser = res.locals.authUser as AuthUser | undefined;
  if (!authUser) return res.status(401).json({ error: "UNAUTHORIZED" });

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { id: true, email: true, role: true, name: true, isActive: true }
  });
  if (!user || !user.isActive) return res.status(401).json({ error: "UNAUTHORIZED" });

  res.json({
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    }
  });
});

