import { z } from "zod";

export const OrderStatusSchema = z.enum([
  "PLACED",
  "PHARMACY_ACCEPTED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED"
]);

export const OrderItemInputSchema = z.object({
  medicineName: z.string().trim().min(2).max(120),
  quantity: z.coerce.number().int().min(1).max(50)
});

export const PlaceOrderSchema = z.object({
  addressId: z.string().uuid(),
  items: z.array(OrderItemInputSchema).min(1).max(50),
  prescriptionId: z.string().uuid().optional()
});

export const CheckoutPreviewSchema = z.object({
  items: z.array(OrderItemInputSchema).min(1).max(50)
});

export const AddressInputSchema = z.object({
  label: z.string().trim().min(2).max(60).optional(),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(20),
  countryCode: z.string().trim().length(2).default("IN"),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  isDefault: z.coerce.boolean().optional()
});

