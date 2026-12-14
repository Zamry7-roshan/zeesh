import { Suspense } from "react";
import ScentShowcase from "@/components/shop/ScentShowcase";

/** The three scents in 3D, browsed left and right, on the light ground. */
export default function Collection() {
  return (
    <section id="collection" className="bg-paper text-navy" data-nav-tone="light">
      <div className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-36">
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className="meta mb-5 text-slate">The collection</p>
            <h2 className="font-display text-[clamp(2.25rem,5vw,4.5rem)] leading-[1.04]">
              Three expressions.
              <br />
              One signature.
            </h2>
          </div>
          <p className="max-w-[28rem] text-slate md:col-span-4 md:col-start-9">
            Each fragrance has its own place in the trunk and its own character. Together they make the ZEESH
            collection.
          </p>
        </div>

        <div className="mt-14 md:mt-20">
          <Suspense fallback={<div className="h-[56svh] min-h-[22rem] rounded-[28px] bg-paper-2 md:h-[66svh]" />}>
            <ScentShowcase />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
