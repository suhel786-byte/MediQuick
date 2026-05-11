const COMMON_NON_MED_TERMS = [
  "tablet",
  "tab",
  "capsule",
  "cap",
  "syrup",
  "injection",
  "mg",
  "ml",
  "od",
  "bd",
  "tid",
  "hs",
  "sos"
];

function normalizeLine(s: string) {
  return s
    .replace(/[|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Minimal parser for now: returns candidate medicine-like tokens.
// Next step: dosage extraction, confidence scoring, brand/generic normalization, duplicate detection.
export function parseMedicines(text: string): { medicines: Array<{ name: string; raw: string }>; warnings: string[] } {
  const warnings: string[] = [];
  const lines = text
    .split(/\r?\n/g)
    .map(normalizeLine)
    .filter(Boolean);

  if (lines.length === 0) {
    warnings.push("No text detected.");
  }

  const medicines: Array<{ name: string; raw: string }> = [];
  for (const rawLine of lines) {
    const cleaned = rawLine
      .replace(/[^a-zA-Z0-9\s.+-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) continue;

    const lowered = cleaned.toLowerCase();
    const looksLikeNonMed = COMMON_NON_MED_TERMS.some((t) => lowered === t);
    if (looksLikeNonMed) continue;

    // naive: take first 1-3 tokens as a medicine candidate
    const tokens = cleaned.split(" ").filter(Boolean);
    const name = tokens.slice(0, Math.min(tokens.length, 3)).join(" ");
    if (name.length >= 2) medicines.push({ name, raw: rawLine });
  }

  // de-dupe by normalized name
  const seen = new Set<string>();
  const unique = medicines.filter((m) => {
    const key = m.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return { medicines: unique, warnings };
}

