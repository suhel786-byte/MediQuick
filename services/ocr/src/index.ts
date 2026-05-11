import dotenv from "dotenv";
import express from "express";
import multer from "multer";
import { z } from "zod";
import { preprocessToPngBuffer } from "./preprocess";
import { extractText } from "./tesseract";
import { parseMedicines } from "./parser";

dotenv.config();

const port = Number(process.env.PORT ?? 8090);
const maxMb = Number(process.env.MAX_UPLOAD_MB ?? 15);

const app = express();
app.disable("x-powered-by");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxMb * 1024 * 1024 }
});

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/v1/extract", upload.single("file"), async (req, res) => {
  try {
    const mime = req.file?.mimetype ?? "";
    const input = req.file?.buffer;

    const accepted = ["image/jpeg", "image/png", "image/webp"];
    if (!input || !accepted.includes(mime)) {
      return res.status(400).json({ error: "INVALID_FILE", accepted });
    }

    const opts = z
      .object({
        rotateDeg: z.coerce.number().min(-45).max(45).optional()
      })
      .safeParse(req.body);

    const preprocessed = await preprocessToPngBuffer(input, {
      rotateDeg: opts.success ? opts.data.rotateDeg : undefined
    });

    const ocr = await extractText(preprocessed);
    const parsed = parseMedicines(ocr.text);

    return res.json({
      ocr: {
        confidence: ocr.confidence,
        text: ocr.text
      },
      medicines: parsed.medicines,
      warnings: parsed.warnings
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(422).json({
      error: "OCR_PROCESSING_FAILED",
      message: "Unable to process this image. Try a clearer JPG/PNG/WEBP."
    });
  }
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      error: "UPLOAD_ERROR",
      code: err.code,
      message: err.message
    });
  }
  return res.status(500).json({
    error: "INTERNAL_SERVER_ERROR"
  });
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`[ocr] listening on :${port}`);
});

