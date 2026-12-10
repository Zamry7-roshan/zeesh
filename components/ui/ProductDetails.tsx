import Link from "next/link";
import { PRODUCT } from "@/lib/product";

export default function ProductDetails() {
  return (
    <div className="mx-auto max-w-[34rem]">
      {/* The description is left for the product page on phones and short screens */}
      <p className="hidden text-[0.98rem] leading-[1.7] text-smoke sm:block [@media(max-height:620px)]:hidden">
        {PRODUCT.description}
      </p>
      <div className="mt-3 flex flex-col items-center gap-4 sm:mt-7 sm:flex-row sm:justify-center sm:gap-9">
        <p className="text-center sm:text-left">
          <span className="block font-display text-[1.05rem] text-vellum sm:text-[1.15rem]">{PRODUCT.name}</span>
          <span className="gold-text block font-display text-[1.25rem] sm:text-[1.35rem]">{PRODUCT.price}</span>
        </p>
        <Link
          href={PRODUCT.buyUrl}
          className="btn-gold w-full max-w-[18rem] rounded-full px-10 py-4 text-center text-[0.95rem] font-semibold tracking-[0.04em] sm:w-auto"
        >
          Buy now
        </Link>
      </div>
    </div>
  );
}
