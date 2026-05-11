import { Router } from "express";
import { addressRouter } from "./routes/addresses";
import { authRouter } from "./routes/auth";
import { medicineRouter } from "./routes/medicine";
import { ocrRouter } from "./routes/ocr";
import { orderRouter } from "./routes/orders";
import { trackingRouter } from "./routes/tracking";

export const router = Router();

router.use("/auth", authRouter);
router.use("/addresses", addressRouter);
router.use("/ocr", ocrRouter);
router.use("/medicines", medicineRouter);
router.use("/orders", orderRouter);
router.use("/tracking", trackingRouter);

