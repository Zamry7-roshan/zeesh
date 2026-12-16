"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor, useProgress } from "@react-three/drei";
import * as THREE from "three";
import PerfumeScene from "./PerfumeScene";
import StoryOverlay, { type StoryOverlayHandle } from "@/components/ui/StoryOverlay";
import { sceneIndexAt } from "@/lib/story";
import { markSceneReady, reportProgress } from "@/lib/loading";

/**
 * Passes real asset-loading progress (models, lighting) to the site preloader.
 * Subscribes to drei's loading store directly instead of through the hook:
 * loaders report while a component is rendering, and the hook would turn
 * that into a React update in the middle of someone else's render.
 */
function useReportProgress() {
  useEffect(() => {
    reportProgress(useProgress.getState().progress);
    return useProgress.subscribe((s) => reportProgress(s.progress));
  }, []);
}

export default function Experience() {
  const sectionRef = useRef<HTMLElement>(null);
  const overlayRef = useRef<StoryOverlayHandle>(null);
  const [ready, setReady] = useState(false);

  // Called by the timeline on every update; only touches the overlay
  // when the scene actually changes (no React re-render).
  const handleTime = useCallback((time: number, duration: number) => {
    overlayRef.current?.show(sceneIndexAt(time));
    overlayRef.current?.setProgress(duration ? time / duration : 0);
  }, []);
  useReportProgress();
  const handleReady = useCallback(() => {
    setReady(true);
    // Let the GPU upload and draw the first frames before the curtain parts.
    requestAnimationFrame(() => requestAnimationFrame(() => markSceneReady()));
  }, []);

  const mobile = typeof window !== "undefined" && window.innerWidth < 768;
  // Resolution adapts to the device: starts sharp, steps down if frames drop.
  const maxDpr = mobile ? 1.25 : 1.5;
  const [dpr, setDpr] = useState(maxDpr);

  return (
    <section
      ref={sectionRef}
      id="experience"
      aria-label="The ZEESH collection: a descent into the trunk, as you scroll"
      className="relative h-[1100vh] bg-ink"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* Shown while loading; the 3D backdrop takes over once the scene is ready */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_50%_at_50%_42%,var(--z-glow)_0%,var(--z-surface)_58%,var(--z-bg)_100%)] max-md:bg-[radial-gradient(80%_42%_at_50%_40%,var(--z-glow)_0%,var(--z-surface)_58%,var(--z-bg)_100%)]" />

        {/* The scene fades up from black once the models are ready */}
        <div
          className={`absolute inset-0 transition-opacity duration-[1600ms] ease-out ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        >
          <Canvas
            camera={{ position: [0, 0.16, 0.8], fov: 36, near: 0.05, far: 30 }}
            dpr={dpr}
            frameloop="demand" // draw only when something moves: scrolling, the mouse
            gl={{
              antialias: true, // keeps thin gold trims from shimmering
              alpha: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
          >
            <PerformanceMonitor
              onDecline={() => setDpr(1)}
              onIncline={() => setDpr(maxDpr)}
              flipflops={3}
              onFallback={() => setDpr(1)}
            />
            <Suspense fallback={null}>
              <PerfumeScene
                sectionRef={sectionRef}
                onTime={handleTime}
                onReady={handleReady}
              />
            </Suspense>
          </Canvas>
        </div>

        {/* Soft edge darkening */}
        <div aria-hidden className="vignette pointer-events-none absolute inset-0" />

        <StoryOverlay ref={overlayRef} />

        {!ready && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-4">
            <p className="font-display text-[1.6rem] tracking-[0.28em] text-vellum animate-[breathe_2.4s_ease-in-out_infinite]">ZEESH</p>
            <p className="meta text-smoke">Preparing the collection</p>
          </div>
        )}
      </div>
    </section>
  );
}
