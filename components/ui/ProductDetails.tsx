import Link from "next/link";
import { PRODUCT } from "@/lib/product";

/** Shown with the last scene of the film: name, price and the two next steps. */
export default function ProductDetails() {
  return (
    <div className="mt-5 flex flex-col gap-5 md:mt-6">
      <p className="meta text-smoke">
        {PRODUCT.name}
        <span className="mx-3 text-line">|</span>
        <span className="text-vellum">{PRODUCT.price}</span>
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href={PRODUCT.buyUrl} className="btn btn-light">
          Shop the collection
        </Link>
        <Link href="#collection" className="btn btn-ghost">
          Discover the scents
        </Link>
      </div>
    </div>
  );
}
