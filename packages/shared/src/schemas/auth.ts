import { z } from "zod";

export const PhoneE164Schema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{7,14}$/i, "Invalid E.164 phone number");

export const JwtRoleSchema = z.enum(["CUSTOMER", "DISTRIBUTOR", "DELIVERY_PARTNER", "ADMIN"]);

export const LoginPasswordSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128)
});

export const RegisterPasswordSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(2).max(120).optional()
});

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email().nullable(),
  role: JwtRoleSchema,
  name: z.string().nullable().optional()
});

export const AuthTokenResponseSchema = z.object({
  token: z.string().min(1),
  user: AuthUserSchema
});

