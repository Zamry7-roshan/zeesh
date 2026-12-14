"use client";

import { useSyncExternalStore } from "react";
import { productInfo, type ProductId } from "./product";

/*
 * The cart: a tiny store kept in localStorage, so it survives reloads and
 * is shared by every page and the cart badge. No React state per frame.
 */

export type CartLine = { id: ProductId; qty: number };

const KEY = "zeesh-cart";
const EMPTY: CartLine[] = [];
let lines: CartLine[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    lines = parsed.filter((l) => productInfo(l.id) && l.qty > 0);
  } catch {
    lines = [];
  }
}

function save(next: CartLine[]) {
  lines = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage can be unavailable (private mode); the cart still works for this visit
  }
  listeners.forEach((l) => l());
}

/** Event that opens the cart panel (fired after adding something). */
export const CART_OPEN_EVENT = "zeesh:cart-open";

export const cart = {
  add(id: ProductId, qty = 1) {
    load();
    const existing = lines.find((l) => l.id === id);
    save(
      existing
        ? lines.map((l) => (l.id === id ? { ...l, qty: Math.min(99, l.qty + qty) } : l))
        : [...lines, { id, qty }]
    );
    window.dispatchEvent(new CustomEvent(CART_OPEN_EVENT, { detail: { id } }));
  },
  open() {
    window.dispatchEvent(new CustomEvent(CART_OPEN_EVENT));
  },
  setQty(id: ProductId, qty: number) {
    load();
    save(qty <= 0 ? lines.filter((l) => l.id !== id) : lines.map((l) => (l.id === id ? { ...l, qty: Math.min(99, qty) } : l)));
  },
  remove(id: ProductId) {
    load();
    save(lines.filter((l) => l.id !== id));
  },
  clear() {
    save([]);
  },
};

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  // keep tabs in sync
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    loaded = false;
    load();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart() {
  const current = useSyncExternalStore(
    subscribe,
    () => {
      load();
      return lines;
    },
    () => EMPTY
  );
  const detailed = current
    .map((l) => {
      const info = productInfo(l.id);
      return info ? { ...info, qty: l.qty, total: info.price * l.qty } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  const count = detailed.reduce((n, l) => n + l.qty, 0);
  const subtotal = detailed.reduce((n, l) => n + l.total, 0);
  return { lines: detailed, count, subtotal };
}
