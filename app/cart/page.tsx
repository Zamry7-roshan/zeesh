"use client";

import Link from "next/link";
import Navigation from "@/components/ui/Navigation";
import Footer from "@/components/sections/Footer";
import { cart, useCart } from "@/lib/cart";
import { STORE, formatPrice } from "@/lib/store";

export default function CartPage() {
  const { lines, count, subtotal } = useCart();
  const total = subtotal + (count ? STORE.deliveryFee : 0);

  return (
    <main className="bg-paper text-navy">
      <Navigation tone="light" />

      <section className="mx-auto min-h-[70svh] max-w-[1440px] px-5 pb-24 pt-28 md:px-10 md:pt-36">
        <p className="meta text-slate">Cart</p>
        <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,4rem)] leading-[1.05]">
          {count ? `Your selection (${count})` : "Your cart is empty"}
        </h1>

        {!count ? (
          <div className="mt-10">
            <p className="max-w-[30rem] text-slate">Choose a fragrance or the full trunk set to begin.</p>
            <Link href="/shop" className="btn btn-dark mt-8">
              Browse the fragrances
            </Link>
          </div>
        ) : (
          <div className="mt-12 grid gap-12 md:grid-cols-12">
            <ul className="border-t border-rule md:col-span-7">
              {lines.map((l) => (
                <li key={l.id} className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-3 border-b border-rule py-6 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                  <div>
                    <p className="flex items-center gap-3">
                      <span aria-hidden className="block h-[3px] w-6" style={{ backgroundColor: l.glow }} />
                      <span className="font-display text-[1.5rem] leading-tight">{l.name}</span>
                    </p>
                    <p className="meta mt-1 text-slate">
                      {l.detail}
                      <span className="mx-2 text-rule">|</span>
                      {formatPrice(l.price)} each
                    </p>
                  </div>

                  <div className="col-start-1 inline-flex h-10 w-max items-center rounded-full border border-rule sm:col-start-2">
                    <button type="button" aria-label={`One less ${l.name}`} onClick={() => cart.setQty(l.id, l.qty - 1)} className="h-full w-10 rounded-l-full hover:bg-paper-2">
                      −
                    </button>
                    <span className="w-7 text-center tabular-nums">{l.qty}</span>
                    <button type="button" aria-label={`One more ${l.name}`} onClick={() => cart.setQty(l.id, l.qty + 1)} className="h-full w-10 rounded-r-full hover:bg-paper-2">
                      +
                    </button>
                  </div>

                  <div className="col-start-2 row-start-1 text-right sm:col-start-3">
                    <p className="tabular-nums">{formatPrice(l.total)}</p>
                    <button type="button" onClick={() => cart.remove(l.id)} className="link meta mt-1 text-slate hover:text-navy">
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="md:col-span-4 md:col-start-9">
              <div className="border border-rule bg-paper-2/60 p-7 md:p-8">
                <dl className="space-y-3">
                  <div className="flex justify-between">
                    <dt className="text-slate">Subtotal</dt>
                    <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate">Delivery</dt>
                    <dd className="tabular-nums">{STORE.deliveryFee ? formatPrice(STORE.deliveryFee) : "Free"}</dd>
                  </div>
                  <div className="flex justify-between border-t border-rule pt-4 text-[1.15rem]">
                    <dt>Total</dt>
                    <dd className="tabular-nums">{formatPrice(total)}</dd>
                  </div>
                </dl>
                <Link href="/checkout" className="btn btn-dark mt-7 w-full">
                  Checkout
                </Link>
                <Link href="/shop" className="link meta mt-5 inline-block text-slate hover:text-navy">
                  Continue shopping
                </Link>
              </div>
            </aside>
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
