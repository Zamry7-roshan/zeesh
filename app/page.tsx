"use client";

import dynamic from "next/dynamic";
import Navigation from "@/components/ui/Navigation";
import Monogram from "@/components/ui/Monogram";

// The 3D experience loads only in the browser; a black screen holds its place meanwhile.
const Experience = dynamic(() => import("@/components/three/Experience"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[100svh] flex-col items-center justify-center gap-5 bg-ink">
      <Monogram className="h-12 w-12 animate-[breathe_2.4s_ease-in-out_infinite] text-brass" />
      <p className="text-[0.8125rem] tracking-[0.06em] text-smoke">Preparing the collection</p>
    </div>
  ),
});

export default function Home() {
  return (
    <main className="bg-ink text-vellum">
      <Navigation />
      <Experience />
      <footer className="flex flex-col items-center gap-4 border-t border-brass/15 px-2 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-center text-[0.875rem] text-smoke">
        <Monogram className="h-9 w-9 text-brass" />
        <span className="gold-text font-display text-[1.3rem] tracking-[0.34em]">ZEESH</span>
        <span>© 2026 ZEESH. All rights reserved.</span>
      </footer>
    </main>
  );
}
