import { Router } from "express";

export const ocrRouter = Router();

/**
 * @openapi
 * /v1/ocr/extract:
 *   post:
 *     summary: Extract medicines from a prescription (stub)
 *     responses:
 *       200:
 *         description: ok
 */
ocrRouter.post("/extract", async (req, res) => {
  const serviceBase = (process.env.OCR_SERVICE_URL ?? "http://localhost:8090").replace(/\/+$/, "");
  const target = `${serviceBase}/v1/extract`;

  try {
    const upstream = await fetch(target, {
      method: "POST",
      headers: {
        "content-type": req.headers["content-type"] ?? "application/octet-stream"
      },
      body: req as unknown as BodyInit,
      // required by Node fetch when streaming request body
      duplex: "half",
      signal: AbortSignal.timeout(30_000)
    } as RequestInit);

    const text = await upstream.text();
    const contentType = upstream.headers.get("content-type");
    if (contentType) res.setHeader("content-type", contentType);

    return res.status(upstream.status).send(text);
  } catch (err) {
    req.log?.error?.({ err }, "ocr proxy failed");
    return res.status(502).json({
      error: "OCR_SERVICE_UNAVAILABLE",
      message: "Unable to reach OCR service"
    });
  }
});

