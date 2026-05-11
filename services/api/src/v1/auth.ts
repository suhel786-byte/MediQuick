import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "@prisma/client";

type AuthTokenPayload = {
  sub: string;
  role: UserRole;
  email?: string | null;
};

export type AuthUser = {
  id: string;
  role: UserRole;
  email?: string | null;
};

function getJwtSecret() {
  return process.env.JWT_ACCESS_SECRET ?? "dev_access_secret_change_me";
}

function getBearerToken(req: Request): string | null {
  const raw = req.headers.authorization;
  if (!raw) return null;
  const [scheme, token] = raw.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  if (!token) return res.status(401).json({ error: "UNAUTHORIZED" });

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
    res.locals.authUser = {
      id: decoded.sub,
      role: decoded.role,
      email: decoded.email ?? null
    } satisfies AuthUser;
    return next();
  } catch {
    return res.status(401).json({ error: "UNAUTHORIZED" });
  }
}

export function signAccessToken(user: { id: string; role: UserRole; email?: string | null }) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email ?? null
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}
