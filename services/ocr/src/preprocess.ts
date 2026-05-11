import sharp from "sharp";

export async function preprocessToPngBuffer(
  input: Buffer,
  opts?: { rotateDeg?: number }
): Promise<Buffer> {
  // Production note: if we later add true OpenCV, keep this interface stable.
  let img = sharp(input, { failOn: "none" });

  const meta = await img.metadata();
  if (meta.orientation) {
    img = img.rotate(); // auto based on EXIF
  }
  if (typeof opts?.rotateDeg === "number" && opts.rotateDeg !== 0) {
    img = img.rotate(opts.rotateDeg);
  }

  // Basic denoise + contrast; fast and helps low-quality images.
  return await img
    .grayscale()
    .median(3)
    .linear(1.2, -10)
    .png({ compressionLevel: 9 })
    .toBuffer();
}

