"use client";

import Link from "next/link";
import { useState } from "react";

type ExtractResponse = {
  ocr?: { confidence?: number; text?: string };
  medicines?: Array<Record<string, unknown>>;
  warnings?: string[];
  error?: string;
  message?: string;
};

export default function UploadPrescriptionPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8081";

  const [file, setFile] = useState<File | null>(null);
  const [rotateDeg, setRotateDeg] = useState("0");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExtractResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please select an image file first.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const form = new FormData();
      form.append("file", file);
      if (rotateDeg.trim()) form.append("rotateDeg", rotateDeg.trim());

      const res = await fetch(`${apiBase}/v1/ocr/extract`, {
        method: "POST",
        body: form
      });
      const json = (await res.json()) as ExtractResponse;
      if (!res.ok) throw new Error(json?.message ?? json?.error ?? "Upload failed");

      setResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="med-bg min-h-dvh text-slate-900 dark:text-slate-50">
      <header className="border-b border-teal-900/10 bg-white dark:border-white/10 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-semibold">
            MediQuick
          </Link>
          <div className="text-sm text-slate-600 dark:text-slate-300">Upload prescription</div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <form
          onSubmit={(e) => void onSubmit(e)}
          className="med-card rounded-3xl p-6"
        >
          <div className="med-pill inline-flex rounded-full px-3 py-1 text-xs font-semibold">Clinic upload desk</div>
          <div className="mt-3 text-lg font-semibold">Prescription OCR</div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Upload JPG, PNG, or WEBP prescription image to extract medicines.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">Prescription image</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full rounded-xl border border-teal-900/15 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-slate-950/40"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Rotate (optional, -45 to 45)</label>
              <input
                type="number"
                min={-45}
                max={45}
                value={rotateDeg}
                onChange={(e) => setRotateDeg(e.target.value)}
                className="h-10 w-full rounded-xl border border-teal-900/15 bg-white px-3 text-sm outline-none ring-teal-500/30 focus:ring-4 dark:border-white/10 dark:bg-slate-950/40"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="h-11 rounded-xl bg-teal-600 px-5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {loading ? "Extracting..." : "Upload & Extract"}
            </button>
            <Link href="/search" className="text-sm text-teal-700 hover:underline dark:text-teal-300">
              Or search medicines manually
            </Link>
          </div>

          {error ? <div className="mt-4 text-sm text-red-600">{error}</div> : null}
        </form>

        {result ? (
          <section className="med-card mt-6 rounded-3xl p-6">
            <div className="text-base font-semibold">Extraction result</div>
            <pre className="mt-3 overflow-auto rounded-2xl bg-slate-950 p-4 text-xs text-slate-100">
              {JSON.stringify(result, null, 2)}
            </pre>
          </section>
        ) : null}
      </main>
    </div>
  );
}
