"use client";

import Navigation from "@/components/ui/Navigation";
import Footer from "@/components/sections/Footer";
import { Suspense } from "react";
import ScentShowcase, { AddButton } from "@/components/shop/ScentShowcase";
import { COLLECTION } from "@/lib/product";
import { formatPrice } from "@/lib/store";

export default function ShopPage() {
  return (
    <main className="bg-paper text-navy">
      <Navigation tone="light" />

      <section className="mx-auto max-w-[1440px] px-5 pb-20 pt-28 md:px-10 md:pt-36">
        <p className="meta text-slate">Shop</p>
        <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,4rem)] leading-[1.05]">The fragrances</h1>
        <div className="mt-10 md:mt-14">
          <Suspense fallback={<div className="h-[56svh] min-h-[22rem] rounded-[28px] bg-paper-2 md:h-[66svh]" />}>
            <ScentShowcase readFromUrl />
          </Suspense>
        </div>
      </section>

      {/* the full set */}
      <section className="border-t border-rule bg-paper-2">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-20 md:grid-cols-12 md:px-10 md:py-28">
          <div className="md:col-span-6">
            <p className="meta text-slate">The set</p>
            <h2 className="mt-3 font-display text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[1.05]">{COLLECTION.name}</h2>
            <p className="mt-6 max-w-[30rem] text-slate">{COLLECTION.description}</p>
          </div>
          <div className="md:col-span-5 md:col-start-8">
            <ul className="border-t border-rule">
              {COLLECTION.contents.map((c) => (
                <li key={c.item} className="flex items-baseline justify-between gap-6 border-b border-rule py-4">
                  <span>{c.item}</span>
                  <span className="meta text-right text-slate">{c.detail}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <p className="font-display text-[1.9rem]">{formatPrice(COLLECTION.price)}</p>
              <AddButton id={COLLECTION.id} qty={1} label="Add the set to cart" />
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
