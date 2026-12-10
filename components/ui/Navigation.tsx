import Link from "next/link";
import { PRODUCT } from "@/lib/product";
import Monogram from "./Monogram";

export default function Navigation() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-ink/80 via-ink/30 to-transparent pt-[env(safe-area-inset-top)]">
      <nav className="grid grid-cols-[1fr_auto_1fr] items-center px-4 py-3.5 sm:px-6 md:px-[4.5vw] md:py-6">
        <Link href="/" aria-label="ZEESH home" className="pointer-events-auto justify-self-start p-1 text-brass">
          <Monogram className="h-7 w-7 md:h-9 md:w-9" />
        </Link>

        <Link
          href="/"
          className="gold-text pointer-events-auto font-display text-[1.2rem] leading-none tracking-[0.26em] sm:text-[1.4rem] md:text-[1.75rem] md:tracking-[0.34em]"
        >
          ZEESH
        </Link>

        <Link
          href={PRODUCT.buyUrl}
          className="btn-line pointer-events-auto justify-self-end whitespace-nowrap rounded-full px-3.5 py-2 text-[0.8125rem] sm:px-5 md:px-6 md:py-2.5 md:text-[0.875rem]"
        >
          Buy now
        </Link>
      </nav>
    </header>
  );
}
