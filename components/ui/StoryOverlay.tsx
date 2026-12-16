"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import gsap from "gsap";
import { STORY } from "@/lib/story";
import ProductDetails from "./ProductDetails";

export type StoryOverlayHandle = {
  /** Show one scene's text. Only one is ever on screen. */
  show: (index: number) => void;
  /** 0–1 progress through the story. */
  setProgress: (progress: number) => void;
};

/*
 * Editorial captions over the film, on a fixed grid:
 *   bottom left   fragrance name, headline, notes
 *   top           a hairline progress bar under the navigation
 * On a scene change the headline wipes down out of view and the next one
 * wipes up into place (a masked line reveal). Only one is ever on screen.
 */
const StoryOverlay = forwardRef<StoryOverlayHandle>(function StoryOverlay(_, ref) {
  const blockRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const kickerRef = useRef<HTMLParagraphElement>(null);
  const notesRef = useRef<HTMLParagraphElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const hintTextRef = useRef<HTMLSpanElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const current = useRef(0);
  const transition = useRef<gsap.core.Timeline | null>(null);

  const fill = (index: number) => {
    const scene = STORY[index];
    if (titleRef.current) titleRef.current.textContent = scene.title;
    if (kickerRef.current) {
      kickerRef.current.textContent = scene.caption ?? "";
      kickerRef.current.hidden = !scene.caption;
    }
    if (notesRef.current) {
      notesRef.current.textContent = scene.notes ? `Notes: ${scene.notes.join(", ")}` : "";
      notesRef.current.hidden = !scene.notes;
    }
    if (hintRef.current) hintRef.current.hidden = !scene.hint;
    if (hintTextRef.current) hintTextRef.current.textContent = scene.hint ?? "";
    if (detailsRef.current) detailsRef.current.hidden = !scene.final;
  };

  useImperativeHandle(ref, () => ({
    setProgress(progress: number) {
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
      }
    },
    show(index: number) {
      if (index === current.current) return;
      current.current = index;
      const title = titleRef.current;
      const block = blockRef.current;
      if (!title || !block || !STORY[index]) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const rest = [kickerRef.current, notesRef.current, hintRef.current, detailsRef.current].filter(
        (el): el is HTMLParagraphElement | HTMLDivElement => !!el
      );

      transition.current?.kill();
      transition.current = gsap
        .timeline()
        .to(title, { yPercent: reduce ? 0 : 105, autoAlpha: reduce ? 0 : 1, duration: reduce ? 0.1 : 0.35, ease: "power2.in" }, 0)
        .to(rest, { autoAlpha: 0, duration: 0.2 }, 0)
        .call(() => fill(index))
        .fromTo(
          title,
          { yPercent: reduce ? 0 : -105, autoAlpha: reduce ? 0 : 1 },
          { yPercent: 0, autoAlpha: 1, duration: reduce ? 0.1 : 0.6, ease: "power3.out" }
        )
        .fromTo(rest, { autoAlpha: 0, y: reduce ? 0 : 6 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.06 }, "-=0.3");
    },
  }));

  const first = STORY[0];

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* progress hairline, under the navigation */}
      <span aria-hidden className="absolute inset-x-0 top-[calc(4rem+env(safe-area-inset-top))] h-px bg-line md:top-20">
        <span ref={progressRef} className="absolute inset-0 origin-left scale-x-0 bg-vellum/70" />
      </span>

      <div className="mx-auto flex h-full max-w-[1440px] items-end px-5 pb-[max(2.25rem,env(safe-area-inset-bottom))] md:px-10 md:pb-12">
        <div className="flex w-full items-end justify-between gap-8">
          {/* caption block */}
          <div ref={blockRef} aria-live="polite" className="w-full max-w-[34rem]">
            <p ref={kickerRef} hidden={!first.caption} className="meta mb-3 text-brass md:mb-4">
              {first.caption}
            </p>
            {/* the mask: the headline wipes in and out of this line */}
            <h2 className="overflow-hidden pb-1 font-display text-[clamp(1.75rem,6.6vw,2.4rem)] leading-[1.08] text-vellum md:text-[clamp(2.2rem,3.4vw,3.4rem)] [@media(max-height:520px)]:text-[1.6rem]">
              <span ref={titleRef} className="block">
                {first.title}
              </span>
            </h2>
            <p ref={notesRef} hidden className="meta mt-3 text-smoke md:mt-4" />
            <div ref={hintRef} className="meta mt-6 flex items-center gap-3 text-smoke [@media(max-height:520px)]:hidden">
              <span className="relative block h-8 w-px overflow-hidden bg-line">
                <span className="absolute inset-x-0 top-0 h-3 animate-[scrollhint_2.2s_ease-in-out_infinite] bg-vellum/80" />
              </span>
              <span ref={hintTextRef}>{first.hint}</span>
            </div>
            <div ref={detailsRef} hidden className="pointer-events-auto">
              <ProductDetails />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
});

export default StoryOverlay;
