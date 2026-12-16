import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Hanken_Grotesk, Pinyon_Script } from "next/font/google";
import "./globals.css";
import { THEME, THEME_NAME } from "@/lib/theme";
import Preloader from "@/components/ui/Preloader";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-bodoni",
  style: ["normal", "italic"],
  display: "swap",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

// Script face for the fragrance names on the bottle labels.
const script = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ZEESH | The art of fragrance",
  description: "Three fragrances, one trunk. The ZEESH collection.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the page use the full screen on notched phones
  themeColor: THEME.page,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={THEME_NAME} className={`${bodoni.variable} ${hanken.variable} ${script.variable}`}>
      <body>
        <Preloader />
        {children}
      </body>
    </html>
  );
}
