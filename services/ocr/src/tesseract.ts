import { createWorker } from "tesseract.js";

export async function extractText(imagePngBuffer: Buffer): Promise<{ text: string; confidence: number }> {
  const worker = await createWorker("eng");
  try {
    const result = await worker.recognize(imagePngBuffer);
    const confidence = Number(result.data.confidence ?? 0);
    const text = String(result.data.text ?? "").trim();
    return { text, confidence };
  } finally {
    await worker.terminate();
  }
}

