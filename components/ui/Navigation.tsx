"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cart, useCart } from "@/lib/cart";
import CartDrawer from "./CartDrawer";

type Props = {
  /**
   * "dark" over the 3D film, "light" on porcelain pages. Left out, it switches
   * by itself: light while a section marked data-nav-tone="light" is under it.
   */
  tone?: "dark" | "light";
};

const links = [
  { href: "/#collection", label: "Collection" },
  { href: "/#the-set", label: "The set" },
  { href: "/shop", label: "Shop" },
];

export default function Navigation({ tone }: Props) {
  const [auto, setAuto] = useState<"dark" | "light">("dark");

  useEffect(() => {
    if (tone) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-tone="light"]'));
    if (!sections.length) return;
    const under = new Set<Element>();
    // watch a thin band at the top of the screen, where the bar sits
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? under.add(e.target) : under.delete(e.target)));
        setAuto(under.size ? "light" : "dark");
      },
      { rootMargin: "0px 0px -92% 0px" }
    );
    sections.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [tone]);

  const dark = (tone ?? auto) === "dark";
  const { count } = useCart();
  return (
    <>
    <header
      className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-colors duration-300 ${
        dark ? "bg-gradient-to-b from-ink/85 to-transparent text-vellum" : "border-b border-rule bg-paper text-navy"
      }`}
    >
      {/* Phones: logo left, actions right. Desktop: links | centred logo | actions. */}
      <nav className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:grid md:h-20 md:grid-cols-[1fr_auto_1fr] md:px-10">
        <div className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`link meta ${dark ? "text-vellum/75 hover:text-vellum" : "text-slate hover:text-navy"}`}>
              {l.label}
            </Link>
          ))}
        </div>

        <Link href="/" className="font-display text-[1.35rem] leading-none tracking-[0.28em] md:text-[1.6rem]">
          ZEESH
        </Link>

        <div className="flex items-center justify-end gap-2">
          <Link
            href="/shop"
            className={`btn hidden h-10 px-5 text-[0.85rem] sm:inline-flex ${dark ? "btn-ghost" : "border border-navy/30 hover:border-navy"}`}
          >
            Shop
          </Link>
          <button
            type="button"
            onClick={() => cart.open()}
            aria-label={count ? `Open cart, ${count} item${count === 1 ? "" : "s"}` : "Open cart"}
            className={`relative grid h-10 w-10 place-items-center rounded-full ${dark ? "hover:bg-vellum/10" : "hover:bg-navy/5"}`}
          >
            <svg viewBox="0 0 24 24" className="h-[1.3rem] w-[1.3rem]" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
              <path d="M5 8h14l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3L5 8Z" />
              <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
            </svg>
            {count > 0 && (
              <span
                className={`absolute -right-0.5 -top-0.5 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full px-1 text-[0.68rem] font-semibold tabular-nums ${
                  dark ? "bg-vellum text-ink" : "bg-navy text-paper"
                }`}
              >
                {count}
              </span>
            )}
          </button>
        </div>
      </nav>
    </header>
    {/* outside the header: its blur would otherwise trap the full-screen panel */}
    <CartDrawer />
    </>
  );
}
