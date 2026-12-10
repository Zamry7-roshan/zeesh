/*
 * The story, in order. `at` is the position on the scroll timeline where the
 * text takes over (same units as ScrollController). Only one scene's text is
 * ever on screen.
 */
export type StoryScene = {
  id: string;
  at: number;
  title: string;
  caption?: string;
  hint?: string;
  final?: boolean;
};

export const STORY: StoryScene[] = [
  { id: "entrance", at: 0, title: "A fragrance beyond the ordinary.", hint: "Scroll" },
  { id: "reveal", at: 1.6, title: "Three expressions. One signature." },
  { id: "discover", at: 3.6, title: "Discover your expression." },
  { id: "white", at: 4.3, title: "Pure elegance.", caption: "White" },
  { id: "orange", at: 7.8, title: "A bold impression.", caption: "Orange" },
  { id: "purple", at: 11.3, title: "An unforgettable presence.", caption: "Purple" },
  { id: "collection", at: 14.8, title: "Three fragrances. One extraordinary collection." },
  { id: "return", at: 16.6, title: "Every fragrance has its place." },
  { id: "bag", at: 21, title: "Luxury in every detail." },
  { id: "final", at: 23.2, title: "Make it yours.", final: true },
];

export function sceneIndexAt(time: number) {
  let index = 0;
  for (let i = 0; i < STORY.length; i++) {
    if (time >= STORY[i].at - 0.001) index = i;
  }
  return index;
}
