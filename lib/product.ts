import { formatPrice } from "./store";

/*
 * Everything the site knows about the products.
 * PLACEHOLDERS to replace with real details: prices, notes, descriptions, contents.
 */

export type Scent = {
  id: "blanc" | "ambre" | "violette";
  /** Colour family, as it appears in the trunk. */
  name: string;
  /** Script name printed on the bottle. */
  label: string;
  /** Bottle node in elegant_essence_trunk.glb */
  node: string;
  /** Colour glowing at the bottom of the dark glass. */
  glow: string;
  notes: string[]; // top, heart, base
  line: string;
  description: string;
  size: string;
  price: number;
};

export const SCENTS: Scent[] = [
  {
    id: "blanc",
    name: "White",
    label: "Blanc",
    node: "group3",
    glow: "#b4afa6",
    notes: ["Bergamot", "White iris", "Soft musk"],
    line: "Clean as morning linen.",
    description: "A clean, luminous fragrance: bright citrus over soft iris, settling into a quiet musk.",
    size: "100 ml",
    price: 450,
  },
  {
    id: "ambre",
    name: "Orange",
    label: "Ambre",
    node: "group8",
    glow: "#f08a32",
    notes: ["Saffron", "Amber", "Oud"],
    line: "Warm as a desert dusk.",
    description: "Warm and confident: saffron and amber over a deep, smoky oud.",
    size: "100 ml",
    price: 480,
  },
  {
    id: "violette",
    name: "Purple",
    label: "Violette",
    node: "group9",
    glow: "#a970e6",
    notes: ["Blackcurrant", "Violet", "Leather"],
    line: "Velvet, after midnight.",
    description: "Dark fruit and violet petals, drying down to soft, polished leather.",
    size: "100 ml",
    price: 480,
  },
];

/** The full set: three bottles in the trunk, with the bag. */
export const COLLECTION = {
  id: "collection" as const,
  name: "The ZEESH Collection",
  description:
    "White, orange and purple: three fragrances presented together in one leather trunk, carried home in the ZEESH bag.",
  price: 1250,
  contents: [
    { item: "Three eaux de parfum", detail: "Blanc, Ambre and Violette, 100 ml each" },
    { item: "The leather trunk", detail: "Red leather, gold corners, velvet-lined tray" },
    { item: "The ZEESH bag", detail: "Black card with gold lettering" },
  ],
};

export type ProductId = Scent["id"] | typeof COLLECTION.id;

/** Name and price for anything that can go in the cart. */
export function productInfo(id: ProductId) {
  if (id === COLLECTION.id) {
    return { id, name: COLLECTION.name, detail: "Trunk set: 3 × 100 ml", price: COLLECTION.price, glow: "#c6d0e2" };
  }
  const s = SCENTS.find((x) => x.id === id);
  if (!s) return null;
  return { id, name: s.label, detail: `Eau de parfum, ${s.size}`, price: s.price, glow: s.glow };
}

/*
 * Shape used by the 3D film and the home page sections.
 */
export const PRODUCT = {
  name: COLLECTION.name,
  description: COLLECTION.description,
  price: formatPrice(COLLECTION.price),
  buyUrl: "/shop",
  contents: COLLECTION.contents,
  scents: SCENTS,
};
