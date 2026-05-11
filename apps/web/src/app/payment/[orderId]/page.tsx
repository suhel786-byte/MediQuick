"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getAuthToken } from "../../lib/client-state";

type OrderDetails = {
  id: string;
  status: string;
  total: string;
  currency: string;
  payment?: { id: string; status: string; amount: string; currency: string } | null;
  items: Array<{ id: string; medicineName: string; quantity: number; lineTotal: string | null }>;
};

export default function PaymentPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8081";
  const router = useRouter();
  const params = useParams<{ orderId: string }>();
  const orderId = params.orderId;

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    async function loadOrder() {
      try {
        const res = await fetch(`${apiBase}/v1/orders/${orderId}`, {
          headers: { authorization: `Bearer ${token}` }
        });
        const json = (await res.json()) as OrderDetails & { error?: string };
        if (!res.ok) throw new Error(json?.error ?? "Unable to fetch order");
        setOrder(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to fetch order");
      }
    }
    void loadOrder();
  }, [apiBase, orderId, router]);

  return (
    <main className="med-bg mx-auto min-h-dvh w-full max-w-3xl px-4 py-10">
      <div className="med-card rounded-3xl p-6">
        <div className="med-pill inline-flex rounded-full px-3 py-1 text-xs font-semibold">Consultation complete</div>
        <h1 className="text-2xl font-semibold">Payment</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Payment gateway is not integrated yet. Order is created and ready for payment.
        </p>

        {error ? <div className="mt-4 text-sm text-red-600">{error}</div> : null}

        {order ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-teal-900/15 p-4">
              <div className="text-sm text-slate-500">Order ID</div>
              <div className="font-mono text-sm">{order.id}</div>
              <div className="mt-2 text-sm">Status: {order.status}</div>
              <div className="text-lg font-semibold">
                Payable: {order.currency} {order.total}
              </div>
              <div className="text-sm text-slate-600">Payment state: {order.payment?.status ?? "INITIATED"}</div>
            </div>
            <div className="rounded-2xl border border-teal-900/15 p-4">
              <div className="mb-2 font-medium">Items</div>
              <div className="space-y-2 text-sm">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between">
                    <span>
                      {item.medicineName} x {item.quantity}
                    </span>
                    <span>{item.lineTotal ?? "-"}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex gap-3">
          <Link href="/search" className="rounded-xl border border-teal-700/30 px-4 py-2 text-sm">
            Add more medicines
          </Link>
          <Link href="/" className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
