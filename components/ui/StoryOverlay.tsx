"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import gsap from "gsap";
import { STORY } from "@/lib/story";
import ProductDetails from "./ProductDetails";

export type StoryOverlayHandle = {
  /** Show one scene's text. Only one is ever on screen. */
  show: (index: number) => void;
  /** 0–1 progress through the story, for the gold progress line. */
  setProgress: (progress: number) => void;
};

/** Thin gold line with a diamond in the middle, as on the bottle labels. */
function Ornament() {
  return (
    <div aria-hidden className="mx-auto mb-5 flex w-32 items-center gap-3 text-brass/80 md:mb-6 md:w-40 [@media(max-height:520px)]:hidden">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-current" />
      <span className="block h-1.5 w-1.5 rotate-45 border border-current" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-current" />
    </div>
  );
}

/*
 * One shared overlay. Changing scene fades the current text out completely,
 * swaps the words, then fades the new text in. Nothing is stacked, and
 * scrolling back simply calls show() with the earlier index.
 */
const StoryOverlay = forwardRef<StoryOverlayHandle>(function StoryOverlay(_, ref) {
  const boxRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const current = useRef(0);
  const transition = useRef<gsap.core.Timeline | null>(null);

  useImperativeHandle(ref, () => ({
    setProgress(progress: number) {
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleY(${Math.min(1, Math.max(0, progress))})`;
      }
    },
    show(index: number) {
      if (index === current.current) return;
      current.current = index;
      const scene = STORY[index];
      const box = boxRef.current;
      if (!box || !scene) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      transition.current?.kill();
      transition.current = gsap
        .timeline()
        .to(box, { autoAlpha: 0, y: reduce ? 0 : -12, filter: "blur(4px)", duration: reduce ? 0.1 : 0.3, ease: "power2.in" })
        .call(() => {
          if (titleRef.current) titleRef.current.textContent = scene.title;
          if (captionRef.current) {
            captionRef.current.textContent = scene.caption ?? "";
            captionRef.current.hidden = !scene.caption;
          }
          if (hintRef.current) hintRef.current.hidden = !scene.hint;
          if (detailsRef.current) detailsRef.current.hidden = !scene.final;
        })
        .fromTo(
          box,
          { autoAlpha: 0, y: reduce ? 0 : 14, filter: "blur(6px)" },
          { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: reduce ? 0.1 : 0.7, ease: "power2.out" }
        );
    },
  }));

  const first = STORY[0];

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Bottom-centred, like the captions of a film: the product owns the frame above. */}
      <div
        ref={boxRef}
        aria-live="polite"
        className="absolute inset-x-5 bottom-[max(6svh,env(safe-area-inset-bottom))] mx-auto max-w-[46rem] text-center sm:inset-x-8 md:bottom-[9svh] [@media(max-height:520px)]:bottom-[4svh]"
      >
        <Ornament />
        <p ref={captionRef} hidden className="gold-text mb-2 font-display text-[1.05rem] italic md:mb-3 md:text-[1.15rem]" />
        <h2
          ref={titleRef}
          className="text-balance font-display text-[clamp(1.6rem,6.4vw,2.2rem)] leading-[1.12] tracking-[0.005em] text-vellum [text-shadow:0_2px_30px_rgb(0_0_0/0.6)] md:text-[clamp(2rem,3.5vw,3.3rem)] md:leading-[1.1] [@media(max-height:520px)]:text-[1.6rem]"
        >
          {first.title}
        </h2>
        <div ref={hintRef} className="mt-7 flex flex-col items-center gap-3 text-[0.8125rem] tracking-[0.06em] text-smoke md:mt-9 [@media(max-height:520px)]:hidden">
          Scroll to discover
          <span className="relative block h-10 w-px overflow-hidden bg-vellum/15">
            <span className="absolute inset-x-0 top-0 h-3 animate-[scrollhint_2.2s_ease-in-out_infinite] bg-brass" />
          </span>
        </div>
        <div ref={detailsRef} hidden className="pointer-events-auto mt-4 md:mt-6">
          <ProductDetails />
        </div>
      </div>

      {/* Gold progress line through the story */}
      <div aria-hidden className="absolute right-5 top-1/2 hidden h-[36vh] w-px -translate-y-1/2 bg-vellum/10 md:block md:right-[4.5vw]">
        <span
          ref={progressRef}
          className="absolute inset-0 origin-top scale-y-0 bg-gradient-to-b from-gold-light to-brass"
        />
      </div>
    </div>
  );
});

export default StoryOverlay;
