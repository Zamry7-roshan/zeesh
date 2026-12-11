/*
 * Product details shown at the end of the scroll and on /product.
 * Replace the placeholders when you have the real information.
 */
export const PRODUCT = {
  name: "The ZEESH Collection",
  description:
    "White, orange and purple: three fragrances presented together in one leather trunk, carried home in the ZEESH bag.",
  price: "Price on request", // e.g. "AED 1,450"
  /** Where the Buy now button goes. */
  buyUrl: "/product",
  /** Set to your checkout or store link to enable purchasing on /product. Leave empty to show "coming soon". */
  checkoutUrl: "",
  /**
   * The three fragrances, in the order of the bottles in the trunk
   * (left to right: white, orange, purple).
   * `label`: script name printed on the bottle.
   * `glow`: the colour glowing at the bottom of the dark glass.
   * `notes`: PLACEHOLDER fragrance notes shown during each bottle's portrait.
   *          Replace with the real top, heart and base notes.
   */
  scents: [
    { name: "White", label: "Blanc", glow: "#b4afa6", notes: ["Bergamot", "White iris", "Soft musk"], line: "Pure elegance." },
    { name: "Orange", label: "Ambre", glow: "#f08a32", notes: ["Saffron", "Amber", "Oud"], line: "A bold impression." },
    { name: "Purple", label: "Violette", glow: "#a970e6", notes: ["Blackcurrant", "Violet", "Leather"], line: "An unforgettable presence." },
  ],


};
