"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getAuthToken, getCartItems, setCartItems, type CartItem } from "../lib/client-state";

type Address = {
  id: string;
  label?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  isDefault: boolean;
};

type CheckoutPreview = {
  items: Array<{ medicineName: string; quantity: number; unitPrice: string; lineTotal: string; inStock: boolean }>;
  subtotal: string;
  deliveryFee: string;
  total: string;
  currency: string;
};

export default function CheckoutPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8081";
  const router = useRouter();

  const [token] = useState<string | null>(() => getAuthToken());
  const [cart, setCart] = useState<CartItem[]>(() => getCartItems());
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState("");
  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newAddress, setNewAddress] = useState({
    label: "Home",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    countryCode: "IN"
  });

  const hasItems = useMemo(() => cart.length > 0, [cart]);

  useEffect(() => {
    if (!token) {
      router.replace("/login");
    }
  }, [router, token]);

  useEffect(() => {
    if (!token) return;
    async function loadAddresses() {
      const res = await fetch(`${apiBase}/v1/addresses`, {
        headers: { authorization: `Bearer ${token}` }
      });
      const json = (await res.json()) as { addresses?: Address[] };
      const list = json.addresses ?? [];
      setAddresses(list);
      const preferred = list.find((a) => a.isDefault)?.id ?? list[0]?.id ?? "";
      setAddressId(preferred);
    }
    void loadAddresses();
  }, [apiBase, token]);

  useEffect(() => {
    if (!token || cart.length === 0) return;
    async function loadPreview() {
      const res = await fetch(`${apiBase}/v1/orders/checkout-preview`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          items: cart.map((item) => ({ medicineName: item.medicineName, quantity: item.quantity }))
        })
      });
      const json = (await res.json()) as CheckoutPreview;
      if (res.ok) setPreview(json);
    }
    void loadPreview();
  }, [apiBase, cart, token]);

  function updateQty(medicineId: string, quantity: number) {
    const next = cart
      .map((item) => (item.medicineId === medicineId ? { ...item, quantity: Math.max(1, quantity) } : item))
      .filter((item) => item.quantity > 0);
    setCart(next);
    setCartItems(next);
  }

  function removeItem(medicineId: string) {
    const next = cart.filter((item) => item.medicineId !== medicineId);
    setCart(next);
    setCartItems(next);
  }

  async function createAddress() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/v1/addresses`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newAddress)
      });
      const json = (await res.json()) as { address?: Address; error?: string };
      if (!res.ok || !json.address) throw new Error(json.error ?? "Unable to add address");
      setAddresses((prev) => [json.address!, ...prev]);
      setAddressId(json.address.id);
      setNewAddress({
        label: "Home",
        line1: "",
        line2: "",
        city: "",
        state: "",
        postalCode: "",
        countryCode: "IN"
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add address");
    } finally {
      setLoading(false);
    }
  }

  async function placeOrder() {
    if (!token || !addressId || cart.length === 0) return;
    setPlacing(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/v1/orders`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          addressId,
          items: cart.map((item) => ({
            medicineName: item.medicineName,
            quantity: item.quantity
          }))
        })
      });
      const json = (await res.json()) as { orderId?: string; error?: string };
      if (!res.ok || !json.orderId) throw new Error(json.error ?? "Unable to place order");
      setCartItems([]);
      setCart([]);
      router.push(`/payment/${json.orderId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to place order");
    } finally {
      setPlacing(false);
    }
  }

  if (!token) return null;

  return (
    <div className="med-bg min-h-dvh text-slate-900 dark:text-slate-50">
      <header className="border-b border-teal-900/10 bg-white dark:border-white/10 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="font-semibold">
            MediQuick
          </Link>
          <div className="text-sm text-slate-600 dark:text-slate-300">Checkout</div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[2fr_1fr]">
        <section className="space-y-6">
          <div className="med-card rounded-3xl p-6">
            <h2 className="text-lg font-semibold">Cart</h2>
            {!hasItems ? (
              <div className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                Cart is empty. <Link href="/search" className="text-teal-700 dark:text-teal-300">Search medicines</Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {cart.map((item) => (
                  <div key={item.medicineId} className="rounded-2xl border border-teal-900/15 p-4 dark:border-white/10">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-medium">{item.medicineName}</div>
                        <div className="text-sm text-slate-500">
                          {item.currency} {item.unitPrice}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="h-8 w-8 rounded-lg border" onClick={() => updateQty(item.medicineId, item.quantity - 1)}>
                          -
                        </button>
                        <div className="w-8 text-center">{item.quantity}</div>
                        <button className="h-8 w-8 rounded-lg border" onClick={() => updateQty(item.medicineId, item.quantity + 1)}>
                          +
                        </button>
                        <button className="ml-3 text-sm text-red-600" onClick={() => removeItem(item.medicineId)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="med-card rounded-3xl p-6">
            <h2 className="text-lg font-semibold">Delivery address</h2>
            <div className="mt-3 space-y-2">
              {addresses.map((address) => (
                <label key={address.id} className="flex cursor-pointer items-start gap-2 rounded-xl border border-teal-900/15 p-3">
                  <input
                    type="radio"
                    name="address"
                    value={address.id}
                    checked={addressId === address.id}
                    onChange={(e) => setAddressId(e.target.value)}
                  />
                  <div className="text-sm">
                    <div className="font-medium">{address.label ?? "Address"}</div>
                    <div>
                      {address.line1}, {address.city}, {address.state} {address.postalCode}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            <div className="mt-5 grid gap-2 md:grid-cols-2">
              <input
                placeholder="Label"
                value={newAddress.label}
                onChange={(e) => setNewAddress((s) => ({ ...s, label: e.target.value }))}
                className="h-10 rounded-xl border border-teal-900/15 px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
              />
              <input
                placeholder="Line 1"
                value={newAddress.line1}
                onChange={(e) => setNewAddress((s) => ({ ...s, line1: e.target.value }))}
                className="h-10 rounded-xl border border-teal-900/15 px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
              />
              <input
                placeholder="Line 2"
                value={newAddress.line2}
                onChange={(e) => setNewAddress((s) => ({ ...s, line2: e.target.value }))}
                className="h-10 rounded-xl border border-teal-900/15 px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
              />
              <input
                placeholder="City"
                value={newAddress.city}
                onChange={(e) => setNewAddress((s) => ({ ...s, city: e.target.value }))}
                className="h-10 rounded-xl border border-teal-900/15 px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
              />
              <input
                placeholder="State"
                value={newAddress.state}
                onChange={(e) => setNewAddress((s) => ({ ...s, state: e.target.value }))}
                className="h-10 rounded-xl border border-teal-900/15 px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
              />
              <input
                placeholder="Postal code"
                value={newAddress.postalCode}
                onChange={(e) => setNewAddress((s) => ({ ...s, postalCode: e.target.value }))}
                className="h-10 rounded-xl border border-teal-900/15 px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
              />
            </div>
            <button
              disabled={loading}
              onClick={() => void createAddress()}
              className="mt-3 h-10 rounded-xl border border-teal-600 px-4 text-sm font-medium text-teal-700 disabled:opacity-60 dark:text-teal-300"
            >
              {loading ? "Adding..." : "Add address"}
            </button>
          </div>
        </section>

        <aside className="med-card h-fit rounded-3xl p-6">
          <div className="med-pill mb-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold">Payment-ready summary</div>
          <h2 className="text-lg font-semibold">Order summary</h2>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{preview?.currency ?? "INR"} {preview?.subtotal ?? "0.00"}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery fee</span>
              <span>{preview?.currency ?? "INR"} {preview?.deliveryFee ?? "0.00"}</span>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <span>Total</span>
              <span>{preview?.currency ?? "INR"} {preview?.total ?? "0.00"}</span>
            </div>
          </div>
          <button
            onClick={() => void placeOrder()}
            disabled={placing || !addressId || !hasItems}
            className="mt-4 h-11 w-full rounded-xl bg-teal-600 px-5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {placing ? "Placing order..." : "Continue to payment"}
          </button>
          {error ? <div className="mt-3 text-sm text-red-600">{error}</div> : null}
        </aside>
      </main>
    </div>
  );
}
