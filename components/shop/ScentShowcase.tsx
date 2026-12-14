"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SCENTS, type ProductId } from "@/lib/product";
import { cart } from "@/lib/cart";
import { formatPrice } from "@/lib/store";

const BottleCarousel = dynamic(() => import("./BottleCarousel"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center">
      <p className="meta text-slate">Preparing the bottles</p>
    </div>
  ),
});

function Quantity({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex h-12 items-center rounded-full border border-rule">
      <button type="button" aria-label="Decrease quantity" onClick={() => onChange(Math.max(1, value - 1))} className="h-full w-11 rounded-l-full text-lg hover:bg-paper-2">
        −
      </button>
      <span className="w-8 text-center tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label="Increase quantity" onClick={() => onChange(Math.min(99, value + 1))} className="h-full w-11 rounded-r-full text-lg hover:bg-paper-2">
        +
      </button>
    </div>
  );
}

export function AddButton({ id, qty, label = "Add to cart" }: { id: ProductId; qty: number; label?: string }) {
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );
  return (
    <button
      type="button"
      onClick={() => {
        cart.add(id, qty);
        setAdded(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setAdded(false), 2200);
      }}
      className="btn btn-dark min-w-0 sm:min-w-[11rem]"
    >
      {added ? "Added to cart" : label}
    </button>
  );
}

type Props = {
  /** Open on a particular bottle from ?p=blanc|ambre|violette */
  readFromUrl?: boolean;
};

/**
 * The three bottles in 3D, browsed left and right, with the details of the
 * bottle in front and Add to cart. Used on the home page and the shop page.
 */
/** Opens on the bottle named in ?p=… (shop page links like "Shop Ambre"). */
function useInitialIndex(readFromUrl: boolean) {
  const params = useSearchParams();
  const p = readFromUrl ? params.get("p") : null;
  return Math.max(0, SCENTS.findIndex((s) => s.id === p));
}

export default function ScentShowcase({ readFromUrl = false }: Props) {
  const initial = useInitialIndex(readFromUrl);
  const [active, setActive] = useState(initial);
  const [qty, setQty] = useState(1);
  const [inView, setInView] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);
  const scent = SCENTS[active];

  // Only start the 3D once the bottles are close to the screen.
  useEffect(() => {
    const el = regionRef.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setInView(true);
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView]);

  const go = useCallback((i: number) => {
    setActive((i + SCENTS.length) % SCENTS.length);
    setQty(1);
  }, []);

  const drag = useRef<{ x: number; id: number } | null>(null);
  const wheelLock = useRef(0);

  return (
    <div className="grid gap-7 md:grid-cols-12 md:gap-12">
      {/* 3D bottles: swipe, drag, arrows, dots, sideways trackpad, arrow keys when focused */}
      <div className="md:col-span-7">
        <div
          ref={regionRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Fragrances. Use the left and right arrow keys to browse."
          className="relative h-[46svh] min-h-[19rem] max-h-[34rem] touch-pan-y select-none rounded-[22px] bg-gradient-to-b from-paper-2 to-paper outline-offset-4 sm:h-[52svh] md:h-[66svh] md:max-h-none md:rounded-[28px]"
          onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              go(active + 1);
            }
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              go(active - 1);
            }
          }}
          onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
            drag.current = { x: e.clientX, id: e.pointerId };
          }}
          onPointerUp={(e: PointerEvent<HTMLDivElement>) => {
            const d = drag.current;
            drag.current = null;
            if (!d || d.id !== e.pointerId) return;
            const dx = e.clientX - d.x;
            if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
          }}
          onWheel={(e: WheelEvent<HTMLDivElement>) => {
            if (Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 20) return;
            const now = Date.now();
            if (now - wheelLock.current < 600) return;
            wheelLock.current = now;
            go(active + (e.deltaX > 0 ? 1 : -1));
          }}
        >
          {inView && <BottleCarousel active={active} onSelect={go} />}

          <button
            type="button"
            aria-label="Previous fragrance"
            onClick={() => go(active - 1)}
            className="absolute bottom-3 left-3 grid h-10 w-10 place-items-center rounded-full border border-rule bg-paper hover:bg-paper-2 md:bottom-auto md:left-5 md:top-1/2 md:h-12 md:w-12 md:-translate-y-1/2"
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Next fragrance"
            onClick={() => go(active + 1)}
            className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full border border-rule bg-paper hover:bg-paper-2 md:bottom-auto md:right-5 md:top-1/2 md:h-12 md:w-12 md:-translate-y-1/2"
          >
            →
          </button>

          <div className="absolute inset-x-0 bottom-[1.6rem] flex justify-center gap-2 md:bottom-5">
            {SCENTS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Show ${s.label}`}
                aria-current={i === active}
                onClick={() => go(i)}
                className={`h-1.5 rounded-full transition-all ${i === active ? "w-8 bg-navy" : "w-1.5 bg-navy/25"}`}
              />
            ))}
          </div>
        </div>
        <p className="meta mt-3 text-center text-slate md:mt-4">
          <span className="md:hidden">Swipe to see each bottle</span>
          <span className="hidden md:inline">Swipe, drag or use the arrows to see each bottle</span>
        </p>
      </div>

      {/* details for the bottle in front */}
      <div className="md:col-span-5 md:self-center">
        <p className="meta flex flex-wrap items-center gap-x-3 gap-y-1 text-slate">
          <span aria-hidden className="block h-[3px] w-8" style={{ backgroundColor: scent.glow }} />
          {scent.name}
          <span className="text-rule">|</span>
          Eau de parfum, {scent.size}
        </p>
        <h3 aria-live="polite" className="mt-3 font-display text-[clamp(2.4rem,9vw,4.25rem)] italic leading-none md:mt-4">{scent.label}</h3>
        <p className="mt-4 text-[1.05rem] md:mt-5 md:text-[1.1rem]">{scent.line}</p>
        <p className="mt-3 max-w-[30rem] text-slate">{scent.description}</p>

        <dl className="mt-6 grid max-w-[24rem] grid-cols-[4.5rem_1fr] gap-y-2 border-t border-rule pt-5 md:mt-8 md:pt-6">
          {scent.notes.map((note, n) => (
            <div key={note} className="contents">
              <dt className="meta text-slate">{["Top", "Heart", "Base"][n]}</dt>
              <dd>{note}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-6 font-display text-[1.75rem] md:mt-8 md:text-[1.9rem]">{formatPrice(scent.price)}</p>
        <div className="mt-4 flex items-center gap-3 md:mt-5">
          <Quantity value={qty} onChange={setQty} />
          <div className="flex-1 sm:flex-none [&>button]:w-full sm:[&>button]:w-auto">
            <AddButton id={scent.id} qty={qty} />
          </div>
        </div>
        <Link href="/cart" className="link meta mt-5 inline-block text-slate hover:text-navy">
          View cart
        </Link>
      </div>
    </div>
  );
}
