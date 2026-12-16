"use client";

import dynamic from "next/dynamic";
import Navigation from "@/components/ui/Navigation";
import Collection from "@/components/sections/Collection";
import TheSet from "@/components/sections/TheSet";
import Purchase from "@/components/sections/Purchase";
import Footer from "@/components/sections/Footer";
import { expectScene } from "@/lib/loading";

// This page opens on the 3D film: the site preloader waits for it.
if (typeof window !== "undefined" && window.location.pathname === "/") expectScene();

// The 3D film loads only in the browser; a quiet screen holds its place meanwhile.
const Experience = dynamic(() => import("@/components/three/Experience"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[100svh] flex-col items-center justify-center gap-4 bg-ink">
      <p className="font-display text-[1.6rem] tracking-[0.28em] text-vellum animate-[breathe_2.4s_ease-in-out_infinite]">ZEESH</p>
      <p className="meta text-smoke">Preparing the collection</p>
    </div>
  ),
});

export default function Home() {
  return (
    <main className="bg-ink text-vellum">
      <Navigation />
      <Experience />
      <Collection />
      <TheSet />
      <Purchase />
      <Footer />
    </main>
  );
}
