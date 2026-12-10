import type { Metadata } from "next";
import Link from "next/link";
import Navigation from "@/components/ui/Navigation";
import Monogram from "@/components/ui/Monogram";
import { PRODUCT } from "@/lib/product";

export const metadata: Metadata = {
  title: `${PRODUCT.name} | ZEESH`,
  description: PRODUCT.description,
};

export default function ProductPage() {
  const canBuy = PRODUCT.checkoutUrl.length > 0;

  return (
    <main className="relative min-h-[100svh] overflow-hidden bg-ink text-vellum">
      {/* Warm amber light, as behind the bottles */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_50%_at_70%_35%,#5a3a1a_0%,#1d130b_45%,#070504_80%)]"
      />
      <Navigation />

      <section className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-[max(4rem,env(safe-area-inset-bottom))] pt-28 sm:px-8 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-[6vw] md:px-[6vw] md:pb-24 md:pt-44">
        <div>
          <Monogram className="mb-6 h-10 w-10 text-brass md:mb-8 md:h-12 md:w-12" />
          <h1 className="gold-text font-display text-[clamp(2.25rem,9vw,5.25rem)] leading-[1.06]">
            {PRODUCT.name}
          </h1>
          <p className="mt-6 max-w-[34rem] text-smoke md:mt-8">{PRODUCT.description}</p>

          <ul className="mt-10 border-t border-brass/20 md:mt-14">
            {PRODUCT.scents.map((scent) => (
              <li
                key={scent.name}
                className="flex items-baseline justify-between gap-6 border-b border-brass/20 py-5 md:py-6"
              >
                <span className="flex items-baseline gap-4">
                  <span
                    aria-hidden
                    className="block h-2.5 w-2.5 translate-y-[-2px] rotate-45"
                    style={{ backgroundColor: scent.glow }}
                  />
                  <span className="font-display text-[1.45rem] italic text-vellum md:text-[1.7rem]">{scent.label}</span>
                  <span className="text-[0.9rem] text-smoke">{scent.name}</span>
                </span>
                <span className="hidden text-smoke sm:inline">{scent.line}</span>
              </li>
            ))}
          </ul>
        </div>

        <aside className="self-end rounded-[24px] border border-brass/20 bg-charcoal/60 p-6 backdrop-blur-sm sm:p-8 md:rounded-[28px] md:p-10">
          <p className="text-smoke">One trunk, three fragrances, one bag.</p>
          <p className="gold-text mt-3 font-display text-[1.9rem] leading-tight md:text-[2.2rem]">{PRODUCT.price}</p>
          {canBuy ? (
            <a
              href={PRODUCT.checkoutUrl}
              className="btn-gold mt-8 block rounded-full px-10 py-4 text-center font-semibold tracking-[0.04em]"
            >
              Buy now
            </a>
          ) : (
            <p className="mt-8 rounded-full border border-brass/30 px-8 py-4 text-center text-gold-light/80">
              Online ordering opens soon
            </p>
          )}
          <Link
            href="/"
            className="mt-6 block text-center text-[0.9375rem] text-smoke underline-offset-4 hover:text-vellum hover:underline"
          >
            Back to the collection
          </Link>
        </aside>
      </section>
    </main>
  );
}
