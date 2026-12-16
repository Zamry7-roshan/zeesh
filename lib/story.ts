import { PRODUCT } from "./product";

/*
 * The Descent: the story, in order. `at` is the position on the scroll timeline
 * where the text takes over (same units as ScrollController). Only one
 * scene's text is ever on screen.
 */
export type StoryScene = {
  id: string;
  /** Short chapter name shown in the index. */
  name: string;
  at: number;
  title: string;
  caption?: string;
  notes?: string[];
  hint?: string;
  final?: boolean;
};

const [white, orange, purple] = PRODUCT.scents;

export const STORY: StoryScene[] = [
  // The closed trunk, a seam of light along the lid
  { id: "threshold", name: "Threshold", at: 0, caption: "The ZEESH trunk", title: "Light escapes. The scent waits.", hint: "Scroll to unlock" },
  // The lid lifts, the front panel folds down
  { id: "open", name: "The opening", at: 1.3, caption: "Unlocked", title: "Lift the lid. Let it breathe." },
  // The camera dives through the smoke, into the trunk
  { id: "descent", name: "The descent", at: 3.6, caption: "Inside", title: "Lean in. Breathe slowly." },
  // Three portraits: each bottle rises and turns
  { id: "white", name: white.label, at: 5.2, title: white.line, caption: white.label, notes: white.notes },
  { id: "orange", name: orange.label, at: 8.0, title: orange.line, caption: orange.label, notes: orange.notes },
  { id: "purple", name: purple.label, at: 10.8, title: purple.line, caption: purple.label, notes: purple.notes },
  // All three, seen from above
  { id: "above", name: "From above", at: 13.6, caption: "Blanc · Ambre · Violette", title: "Morning. Evening. Midnight." },
  // The lid comes back down
  { id: "close", name: "The close", at: 16.0, caption: "Sealed", title: "Closed with a click. Kept for you." },
  // The black-and-gold bag arrives
  { id: "bag", name: "The bag", at: 18.6, caption: "The ZEESH bag", title: "Carried home in black and gold." },
  // Trunk and bag together, with the buy panel
  { id: "final", name: "Together", at: 21.6, caption: "The collection", title: "Three scents. One trunk. Yours.", final: true },
];

export function sceneIndexAt(time: number) {
  let index = 0;
  for (let i = 0; i < STORY.length; i++) {
    if (time >= STORY[i].at - 0.001) index = i;
  }
  return index;
}
