import { Router } from "express";

export const trackingRouter = Router();

/**
 * @openapi
 * /v1/tracking/{orderId}:
 *   get:
 *     summary: Get tracking state for an order (stub)
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: ok
 */
trackingRouter.get("/:orderId", (req, res) => {
  res.json({
    orderId: req.params.orderId,
    status: "PLACED",
    timeline: [],
    message: "Tracking will be backed by DeliveryTracking + Socket.io next."
  });
});

