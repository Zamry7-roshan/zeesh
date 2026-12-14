"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CART_OPEN_EVENT, cart, useCart } from "@/lib/cart";
import { STORE, formatPrice } from "@/lib/store";

/**
 * Slide-in cart. Opens whenever something is added (or the cart icon is used),
 * so adding to the cart always shows what changed.
 */
export default function CartDrawer() {
  const [open, setOpen] = useState(false);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const { lines, count, subtotal } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string } | undefined>).detail?.id ?? null;
      setJustAdded(id);
      setOpen(true);
    };
    window.addEventListener(CART_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CART_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <div aria-hidden={!open} className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`}>
      <div
        onClick={() => setOpen(false)}
        className={`absolute inset-0 bg-navy/45 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Cart"
        className={`absolute inset-y-0 right-0 flex w-full max-w-[26rem] flex-col bg-paper text-navy shadow-[0_0_60px_-10px_rgb(0_0_0/0.35)] transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-rule px-6 py-5">
          <p className="font-display text-[1.4rem]">{justAdded ? "Added to your cart" : "Your cart"}</p>
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Close cart" className="grid h-10 w-10 place-items-center rounded-full hover:bg-paper-2">
            ✕
          </button>
        </div>

        {count === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-6 px-6">
            <p className="text-slate">Your cart is empty.</p>
            <Link href="/shop" onClick={() => setOpen(false)} className="btn btn-dark">
              Browse the fragrances
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto px-6">
              {lines.map((l) => (
                <li key={l.id} className={`border-b border-rule py-5 ${l.id === justAdded ? "bg-paper-2/50 -mx-6 px-6" : ""}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="flex items-center gap-3">
                        <span aria-hidden className="block h-[3px] w-5" style={{ backgroundColor: l.glow }} />
                        <span className="font-display text-[1.3rem] leading-tight">{l.name}</span>
                      </p>
                      <p className="meta mt-1 text-slate">{l.detail}</p>
                    </div>
                    <p className="tabular-nums">{formatPrice(l.total)}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex h-9 items-center rounded-full border border-rule">
                      <button type="button" aria-label={`One less ${l.name}`} onClick={() => cart.setQty(l.id, l.qty - 1)} className="h-full w-9 rounded-l-full hover:bg-paper-2">
                        −
                      </button>
                      <span className="w-7 text-center text-[0.9rem] tabular-nums">{l.qty}</span>
                      <button type="button" aria-label={`One more ${l.name}`} onClick={() => cart.setQty(l.id, l.qty + 1)} className="h-full w-9 rounded-r-full hover:bg-paper-2">
                        +
                      </button>
                    </div>
                    <button type="button" onClick={() => cart.remove(l.id)} className="link meta text-slate hover:text-navy">
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-rule px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5">
              <div className="flex justify-between">
                <span className="text-slate">Subtotal</span>
                <span className="tabular-nums">{formatPrice(subtotal)}</span>
              </div>
              <p className="meta mt-1 text-slate">
                Delivery {STORE.deliveryFee ? formatPrice(STORE.deliveryFee) : "free"}
              </p>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-dark mt-5 w-full">
                Checkout
              </Link>
              <div className="mt-3 flex justify-between">
                <button type="button" onClick={() => setOpen(false)} className="link meta text-slate hover:text-navy">
                  Continue shopping
                </button>
                <Link href="/cart" onClick={() => setOpen(false)} className="link meta text-slate hover:text-navy">
                  View cart
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
