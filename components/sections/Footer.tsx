import Link from "next/link";

const explore = [
  { href: "/#collection", label: "Collection" },
  { href: "/#the-set", label: "The set" },
  { href: "/shop", label: "Shop" },
  { href: "/cart", label: "Cart" },
];

export default function Footer() {
  return (
    <footer className="border-t border-line bg-ink text-vellum">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-14 md:grid-cols-12 md:px-10 md:py-16">
        <div className="md:col-span-6">
          <p className="font-display text-[1.6rem] tracking-[0.28em]">ZEESH</p>
          <p className="meta mt-3 text-smoke">The art of fragrance</p>
        </div>
        <nav aria-label="Footer" className="md:col-span-3 md:col-start-10">
          <p className="meta mb-4 text-smoke">Explore</p>
          <ul className="space-y-2">
            {explore.map((l) => (
              <li key={l.label}>
                <Link href={l.href} className="link">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 border-t border-line px-5 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-smoke sm:flex-row sm:justify-between md:px-10">
        <p className="meta">© 2026 ZEESH. All rights reserved.</p>
        <a href="#" className="link meta self-start">
          Back to top
        </a>
      </div>
    </footer>
  );
}
