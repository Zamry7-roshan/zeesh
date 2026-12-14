/*
 * Site colour theme. Change THEME_NAME to switch the whole site:
 *   "midnight" : deep midnight blue with white and soft silver (default)
 *   "mono"     : black and white
 * Page colours (text, buttons, borders) follow the matching block in
 * app/globals.css; the 3D scene reads the values below.
 */
export type ThemeName = "midnight" | "mono";
export const THEME_NAME: ThemeName = "midnight";

type SceneTheme = {
  /** Page background, also the browser bar colour on phones. */
  page: string;
  /** Studio backdrop behind the product: centre → edge. */
  backdrop: [string, string, string, string, string];
  /** Base smoke colour. */
  smoke: string;
  /** Smoke during each perfume's portrait (kept soft). */
  smokeWhite: string;
  smokeOrange: string;
  smokePurple: string;
  /** Fine particles in the air. */
  dust: string;
  /** Large wordmark behind the product: top and bottom of its gradient (rgba). */
  wordmarkTop: string;
  wordmarkBottom: string;
};

export const THEMES: Record<ThemeName, SceneTheme> = {
  midnight: {
    page: "#070b16",
    backdrop: ["#2a3a5e", "#1a2642", "#0f172b", "#090e1b", "#05080f"],
    smoke: "#a9b8d6",
    smokeWhite: "#d9dee8",
    smokeOrange: "#d99a6c",
    smokePurple: "#a690d8",
    dust: "#dfe7ff",
    wordmarkTop: "rgba(240,244,252,0.12)",
    wordmarkBottom: "rgba(170,186,220,0.03)",
  },
  mono: {
    page: "#080808",
    backdrop: ["#3a3a3a", "#242424", "#151515", "#0c0c0c", "#060606"],
    smoke: "#c4c4c4",
    smokeWhite: "#e2e2e2",
    smokeOrange: "#cfb8a4",
    smokePurple: "#bdb4cf",
    dust: "#f2f2f2",
    wordmarkTop: "rgba(255,255,255,0.11)",
    wordmarkBottom: "rgba(200,200,200,0.03)",
  },
};

export const THEME = THEMES[THEME_NAME];
