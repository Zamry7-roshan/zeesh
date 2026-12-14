import Link from "next/link";
import { PRODUCT } from "@/lib/product";

/** Closing call to action, back on the dark ground. */
export default function Purchase() {
  return (
    <section className="bg-ink text-vellum">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-24 md:grid-cols-12 md:items-end md:px-10 md:py-32">
        <h2 className="font-display text-[clamp(2.75rem,7vw,6.5rem)] leading-[0.98] md:col-span-7">Make it yours.</h2>
        <div className="md:col-span-4 md:col-start-9">
          <p className="meta text-smoke">{PRODUCT.name}</p>
          <p className="mt-1 font-display text-[1.75rem]">{PRODUCT.price}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={PRODUCT.buyUrl} className="btn btn-light">
              Shop the collection
            </Link>
            <Link href="/cart" className="btn btn-ghost">
              View cart
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
