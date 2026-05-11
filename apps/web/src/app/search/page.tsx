"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getCartItems, setCartItems } from "../lib/client-state";

type SearchResult = {
  medicineId: string;
  name: string;
  genericName?: string | null;
  strength?: string | null;
  form?: string | null;
  offer: {
    price: string;
    currency: string;
    stockQty: number;
    distributor: { id: string; displayName: string; city?: string | null; rating: number };
  };
};

export default function SearchPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8081";

  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cartCount, setCartCount] = useState(() => getCartItems().reduce((sum, i) => sum + i.quantity, 0));

  const canSearch = q.trim().length >= 2;

  const hint = useMemo(() => {
    if (!q.trim()) return "Try: Paracetamol, Azithromycin, Cetirizine…";
    if (!canSearch) return "Type at least 2 characters.";
    return "";
  }, [q, canSearch]);

  async function onSearch() {
    if (!canSearch) return;
    setLoading(true);
    setError(null);
    try {
      const url = new URL("/v1/medicines/search", apiBase);
      url.searchParams.set("q", q.trim());
      url.searchParams.set("limit", "20");
      const res = await fetch(url.toString(), { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Search failed");
      setResults((json?.results ?? []) as SearchResult[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function addToCart(result: SearchResult) {
    const current = getCartItems();
    const existing = current.find((item) => item.medicineId === result.medicineId);
    const next = existing
      ? current.map((item) => (item.medicineId === result.medicineId ? { ...item, quantity: item.quantity + 1 } : item))
      : [
          ...current,
          {
            medicineId: result.medicineId,
            medicineName: result.name,
            unitPrice: String(result.offer.price),
            currency: result.offer.currency,
            quantity: 1
          }
        ];
    setCartItems(next);
    setCartCount(next.reduce((sum, i) => sum + i.quantity, 0));
  }

  return (
    <div className="med-bg min-h-dvh text-slate-900 dark:text-slate-50">
      <header className="border-b border-teal-900/10 bg-white dark:border-white/10 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-semibold">
            MediQuick
          </Link>
          <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-300">
            <span>Search medicines</span>
            <Link href="/checkout" className="font-medium text-teal-700 hover:underline dark:text-teal-300">
              Cart ({cartCount})
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="med-card rounded-3xl p-6">
          <div className="mb-3 med-pill inline-flex rounded-full px-3 py-1 text-xs font-semibold">Doctor-curated search</div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void onSearch();
              }}
              className="h-11 flex-1 rounded-xl border border-teal-900/15 bg-white px-4 text-sm outline-none ring-teal-500/30 focus:ring-4 dark:border-white/10 dark:bg-slate-950/40"
              placeholder="Search medicine name…"
            />
            <button
              onClick={() => void onSearch()}
              disabled={!canSearch || loading}
              className="h-11 rounded-xl bg-teal-600 px-5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {loading ? "Searching…" : "Search"}
            </button>
          </div>

          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">{error ?? hint}</div>
        </div>

        <div className="mt-6 grid gap-3">
          {results.map((r) => (
            <div
              key={r.medicineId}
              className="med-card flex flex-col justify-between gap-2 rounded-3xl p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="text-base font-semibold">{r.name}</div>
                <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {[r.genericName ? `Generic: ${r.genericName}` : null, r.form, r.strength].filter(Boolean).join(" • ")}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {r.offer.distributor.displayName}
                  {r.offer.distributor.city ? ` • ${r.offer.distributor.city}` : ""} • Rating {r.offer.distributor.rating.toFixed(1)}
                  {" • "}
                  Stock {r.offer.stockQty}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <div className="text-right">
                  <div className="text-lg font-semibold">
                    {r.offer.currency} {r.offer.price}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Best offer</div>
                </div>
                <button
                  onClick={() => addToCart(r)}
                  className="h-10 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white dark:bg-white dark:text-slate-900"
                >
                  Add
                </button>
              </div>
            </div>
          ))}

          {!loading && q.trim().length > 0 && results.length === 0 && !error ? (
            <div className="med-card rounded-3xl p-6 text-sm text-slate-600 dark:text-slate-300">
              No matches found in current inventory.
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}

