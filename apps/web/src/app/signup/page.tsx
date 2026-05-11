"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setAuthSession } from "../lib/client-state";

type AuthResponse = {
  token: string;
  user: { id: string; email: string | null; role: string; name?: string | null };
  error?: string;
};

export default function SignupPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8081";
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/v1/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      const json = (await res.json()) as AuthResponse;
      if (!res.ok) throw new Error(json?.error ?? "Signup failed");
      setAuthSession(json.token, json.user);
      router.push("/checkout");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="med-bg mx-auto min-h-dvh w-full max-w-xl px-4 py-10">
      <div className="med-card rounded-3xl p-6">
        <div className="med-pill inline-flex rounded-full px-3 py-1 text-xs font-semibold">Create patient profile</div>
        <h1 className="text-2xl font-semibold">Create account</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Start checkout and continue to payment.</p>
        <form className="mt-6 space-y-4" onSubmit={(e) => void onSubmit(e)}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="h-11 w-full rounded-xl border border-teal-900/15 bg-white px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-11 w-full rounded-xl border border-teal-900/15 bg-white px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
          />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 8 chars)"
            className="h-11 w-full rounded-xl border border-teal-900/15 bg-white px-3 text-sm dark:border-white/10 dark:bg-slate-950/40"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-xl bg-teal-600 px-5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {loading ? "Creating..." : "Create account"}
          </button>
          {error ? <div className="text-sm text-red-600">{error}</div> : null}
        </form>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          Already have account?{" "}
          <Link className="font-medium text-teal-700 dark:text-teal-300" href="/login">
            Login
          </Link>
        </p>
      </div>
    </main>
  );
}
