/*
 * Store settings. Fill these in to take orders.
 *
 * Orders are sent to you when a customer places them at checkout:
 *   - on WhatsApp, if `whatsapp` is set (international format, digits only, e.g. "971501234567")
 *   - otherwise by email, if `email` is set
 * If neither is set, checkout shows "Online ordering opens soon".
 * Card payments can be added later with a payment provider (Stripe, Tap, Telr…).
 */
export const STORE = {
  currency: "AED",
  whatsapp: "971522583846", // 052 258 3846 (UAE), in international format
  email: "roshan.zamry7@gmail.com", // used only if whatsapp is empty
  /** Flat delivery fee added at checkout (0 = free delivery). */
  deliveryFee: 0,
};

export const canTakeOrders = () => Boolean(STORE.whatsapp || STORE.email);

export function formatPrice(amount: number) {
  return `${STORE.currency} ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}
