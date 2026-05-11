import Link from "next/link";

export default function Home() {
  return (
    <div className="med-bg min-h-dvh text-slate-900 dark:text-slate-50">
      <header className="sticky top-0 z-10 border-b border-teal-900/10 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-teal-600 font-bold text-white">
              +
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold">MediQuick</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Your digital doctor desk</div>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm md:flex">
            <Link className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" href="/upload">
              Upload Prescription
            </Link>
            <Link className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" href="/search">
              Search
            </Link>
            <Link className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" href="#">
              Track Order
            </Link>
            <Link className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white" href="/checkout">
              Checkout
            </Link>
            <Link
              className="rounded-xl bg-teal-600 px-4 py-2 font-medium text-white hover:bg-teal-700"
              href="/login"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <section className="med-card rounded-3xl p-6 md:p-10">
          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div className="space-y-4">
              <div className="med-pill inline-flex rounded-full px-3 py-1 text-xs font-semibold">Doctor Theme Experience</div>
              <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
                Trusted medicine care with prescription-first ordering.
              </h1>
              <p className="text-slate-600 dark:text-slate-300">
                Upload prescriptions, verify medicine availability, and complete checkout in a calm clinic-style interface.
              </p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/upload"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-teal-600 px-5 font-medium text-white hover:bg-teal-700"
                >
                  Upload Prescription
                </Link>
                <Link
                  href="/search"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-teal-800/20 bg-white px-5 font-medium text-slate-900 hover:bg-teal-50 dark:border-white/15 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
                >
                  Search Medicines
                </Link>
              </div>

              <div className="mt-4 rounded-2xl border border-teal-800/15 bg-teal-50/40 p-3 dark:border-white/10 dark:bg-slate-950/40">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    className="h-11 flex-1 rounded-xl border border-teal-900/15 bg-white px-4 text-sm outline-none ring-teal-500/30 focus:ring-4 dark:border-white/10 dark:bg-slate-900"
                    placeholder="Search Paracetamol, Azithromycin, Cetirizine..."
                    disabled
                  />
                  <button
                    className="h-11 rounded-xl bg-slate-900 px-5 text-sm font-medium text-white dark:bg-white dark:text-slate-900"
                    disabled
                  >
                    Search
                  </button>
                </div>
                <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Use the real search page:{" "}
                  <Link href="/search" className="font-medium text-teal-700 dark:text-teal-300">
                    /search
                  </Link>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-teal-500 to-sky-500 p-[1px]">
              <div className="h-full rounded-3xl bg-slate-950/90 p-6 text-white">
                <div className="text-sm font-semibold">Clinical workflow</div>
                <ol className="mt-4 space-y-3 text-sm text-white/80">
                  <li className="rounded-2xl bg-white/5 p-3">1) Upload prescription or search clinically.</li>
                  <li className="rounded-2xl bg-white/5 p-3">2) Verify availability from approved pharmacies.</li>
                  <li className="rounded-2xl bg-white/5 p-3">3) Confirm secure checkout and address.</li>
                  <li className="rounded-2xl bg-white/5 p-3">4) Reach payment-ready order stage.</li>
                </ol>
                <div className="mt-6 text-xs text-white/70">
                  Designed to feel calm, trustworthy, and doctor-guided.
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { title: "Upload Prescription", desc: "OCR + AI parsing to extract medicine names.", cta: "Try Upload" },
            { title: "Smart Suggestions", desc: "Auto-complete + alternatives + interaction warnings.", cta: "Explore" },
            { title: "Live Tracking", desc: "Blinkit-style updates from packed → delivered.", cta: "Track" }
          ].map((card) => (
            <div key={card.title} className="med-card rounded-3xl p-6">
              <div className="text-base font-semibold">{card.title}</div>
              <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">{card.desc}</div>
              <button
                className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-medium text-white dark:bg-white dark:text-slate-900"
                disabled
              >
                {card.cta}
              </button>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
