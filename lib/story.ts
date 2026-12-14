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
  { id: "threshold", name: "Threshold", at: 0, title: "Some things are kept closed.", hint: "Scroll" },
  { id: "open", name: "The opening", at: 1.3, title: "A fragrance beyond the ordinary." },
  { id: "descent", name: "The descent", at: 3.6, title: "Come closer." },
  { id: "white", name: white.label, at: 5.2, title: white.line, caption: white.label, notes: white.notes },
  { id: "orange", name: orange.label, at: 8.0, title: orange.line, caption: orange.label, notes: orange.notes },
  { id: "purple", name: purple.label, at: 10.8, title: purple.line, caption: purple.label, notes: purple.notes },
  { id: "above", name: "From above", at: 13.6, title: "Three expressions. One signature." },
  { id: "close", name: "The close", at: 16.0, title: "Every fragrance has its place." },
  { id: "bag", name: "The bag", at: 18.6, title: "Luxury in every detail." },
  { id: "final", name: "Together", at: 21.6, title: "Presented with intention.", final: true },
];

export function sceneIndexAt(time: number) {
  let index = 0;
  for (let i = 0; i < STORY.length; i++) {
    if (time >= STORY[i].at - 0.001) index = i;
  }
  return index;
}
