"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import Navigation from "@/components/ui/Navigation";
import Footer from "@/components/sections/Footer";
import { cart, useCart } from "@/lib/cart";
import { STORE, canTakeOrders, formatPrice } from "@/lib/store";

type Details = { name: string; phone: string; email: string; address: string; city: string; note: string };

const empty: Details = { name: "", phone: "", email: "", address: "", city: "", note: "" };

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = true,
  autoComplete,
  textarea,
}: {
  label: string;
  name: keyof Details;
  value: string;
  onChange: (name: keyof Details, value: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  textarea?: boolean;
}) {
  const cls =
    "mt-2 w-full rounded-xl border border-rule bg-paper px-4 py-3 text-navy outline-none transition-colors placeholder:text-slate/60 focus:border-navy";
  return (
    <label className="block">
      <span className="meta text-slate">
        {label}
        {!required && " (optional)"}
      </span>
      {textarea ? (
        <textarea name={name} value={value} rows={3} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(name, e.target.value)} className={cls} />
      ) : (
        <input
          name={name}
          type={type}
          value={value}
          required={required}
          autoComplete={autoComplete}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(name, e.target.value)}
          className={cls}
        />
      )}
    </label>
  );
}

export default function CheckoutPage() {
  const { lines, count, subtotal } = useCart();
  const [details, setDetails] = useState<Details>(empty);
  const [placed, setPlaced] = useState(false);
  const total = subtotal + (count ? STORE.deliveryFee : 0);
  const open = canTakeOrders();

  const set = (name: keyof Details, value: string) => setDetails((d: Details) => ({ ...d, [name]: value }));

  const placeOrder = (e: FormEvent) => {
    e.preventDefault();
    const items = lines.map((l) => `• ${l.name} × ${l.qty}: ${formatPrice(l.total)}`).join("\n");
    const message = [
      "New ZEESH order",
      "",
      items,
      `Delivery: ${STORE.deliveryFee ? formatPrice(STORE.deliveryFee) : "Free"}`,
      `Total: ${formatPrice(total)}`,
      "",
      `Name: ${details.name}`,
      `Phone: ${details.phone}`,
      details.email && `Email: ${details.email}`,
      `Address: ${details.address}, ${details.city}`,
      details.note && `Note: ${details.note}`,
    ]
      .filter((x, i) => x || i === 1 || i === 5) // drop empty optional fields, keep the two spacer lines
      .join("\n");

    const url = STORE.whatsapp
      ? `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(message)}`
      : `mailto:${STORE.email}?subject=${encodeURIComponent("New ZEESH order")}&body=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener");
    cart.clear();
    setPlaced(true);
  };

  return (
    <main className="bg-paper text-navy">
      <Navigation tone="light" />

      <section className="mx-auto min-h-[70svh] max-w-[1440px] px-5 pb-24 pt-28 md:px-10 md:pt-36">
        <p className="meta text-slate">Checkout</p>

        {placed ? (
          <div className="mt-2">
            <h1 className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-[1.05]">Thank you.</h1>
            <p className="mt-6 max-w-[32rem] text-slate">
              Your order has been sent to ZEESH{STORE.whatsapp ? " on WhatsApp" : " by email"}. We will confirm it and
              arrange delivery with you shortly.
            </p>
            <Link href="/" className="btn btn-dark mt-8">
              Back to ZEESH
            </Link>
          </div>
        ) : !count ? (
          <div className="mt-2">
            <h1 className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-[1.05]">Nothing to check out yet</h1>
            <Link href="/shop" className="btn btn-dark mt-8">
              Browse the fragrances
            </Link>
          </div>
        ) : (
          <>
            <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,4rem)] leading-[1.05]">Delivery details</h1>
            <div className="mt-12 grid gap-12 md:grid-cols-12">
              <form onSubmit={placeOrder} className="grid gap-5 md:col-span-7 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Full name" name="name" value={details.name} onChange={set} autoComplete="name" />
                </div>
                <Field label="Phone" name="phone" type="tel" value={details.phone} onChange={set} autoComplete="tel" />
                <Field label="Email" name="email" type="email" value={details.email} onChange={set} required={false} autoComplete="email" />
                <div className="sm:col-span-2">
                  <Field label="Address" name="address" value={details.address} onChange={set} autoComplete="street-address" />
                </div>
                <Field label="City" name="city" value={details.city} onChange={set} autoComplete="address-level2" />
                <div className="sm:col-span-2">
                  <Field label="Note for delivery" name="note" value={details.note} onChange={set} required={false} textarea />
                </div>
                <div className="sm:col-span-2">
                  {open ? (
                    <>
                      <button type="submit" className="btn btn-dark w-full sm:w-auto">
                        Place order
                      </button>
                      <p className="meta mt-3 text-slate">
                        {STORE.whatsapp
                          ? "Your order opens in WhatsApp, ready to send to ZEESH. Payment is arranged on confirmation."
                          : "Your order opens in your email app, ready to send to ZEESH. Payment is arranged on confirmation."}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="btn w-full border border-rule text-slate sm:w-auto">Online ordering opens soon</p>
                      {process.env.NODE_ENV === "development" && (
                        <p className="meta mt-3 rounded-lg bg-paper-2 px-4 py-3 text-navy">
                          Only you see this while developing: to take orders, set your WhatsApp number
                          (<code>whatsapp: &quot;9715XXXXXXXX&quot;</code>) or an email in <code>lib/store.ts</code>.
                        </p>
                      )}
                    </>
                  )}
                </div>
              </form>

              <aside className="md:col-span-4 md:col-start-9">
                <div className="border border-rule bg-paper-2/60 p-7 md:p-8">
                  <p className="meta text-slate">Order summary</p>
                  <ul className="mt-4 space-y-3">
                    {lines.map((l) => (
                      <li key={l.id} className="flex justify-between gap-4">
                        <span>
                          {l.name} <span className="text-slate">× {l.qty}</span>
                        </span>
                        <span className="tabular-nums">{formatPrice(l.total)}</span>
                      </li>
                    ))}
                  </ul>
                  <dl className="mt-6 space-y-2 border-t border-rule pt-5">
                    <div className="flex justify-between">
                      <dt className="text-slate">Delivery</dt>
                      <dd>{STORE.deliveryFee ? formatPrice(STORE.deliveryFee) : "Free"}</dd>
                    </div>
                    <div className="flex justify-between text-[1.15rem]">
                      <dt>Total</dt>
                      <dd className="tabular-nums">{formatPrice(total)}</dd>
                    </div>
                  </dl>
                  <Link href="/cart" className="link meta mt-5 inline-block text-slate hover:text-navy">
                    Edit cart
                  </Link>
                </div>
              </aside>
            </div>
          </>
        )}
      </section>

      <Footer />
    </main>
  );
}
