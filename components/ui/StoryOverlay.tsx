"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import gsap from "gsap";
import { STORY } from "@/lib/story";
import ProductDetails from "./ProductDetails";

export type StoryOverlayHandle = {
  /** Show one scene's text. Only one is ever on screen. */
  show: (index: number) => void;
  /** 0–1 progress through the story. */
  setProgress: (progress: number) => void;
};

/** Thin gold line with a diamond in the middle, as on the bottle labels. */
function Ornament() {
  return (
    <span className="mx-auto flex w-32 items-center gap-3 text-brass/80 md:w-40">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-current" />
      <span className="block h-1.5 w-1.5 rotate-45 border border-current" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-current" />
    </span>
  );
}

/** Splits a line into letters (kept inside whole words) so it can form out of smoke. */
function setLetters(el: HTMLElement, text: string) {
  el.setAttribute("aria-label", text);
  el.textContent = "";
  text.split(" ").forEach((word, w, words) => {
    const wordEl = document.createElement("span");
    wordEl.className = "inline-block whitespace-nowrap";
    wordEl.setAttribute("aria-hidden", "true");
    for (const ch of word) {
      const c = document.createElement("span");
      c.className = "ch inline-block will-change-[filter,opacity,transform]";
      c.textContent = ch;
      wordEl.appendChild(c);
    }
    el.appendChild(wordEl);
    if (w < words.length - 1) el.appendChild(document.createTextNode(" "));
  });
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Fragrance notes separated by small gold diamonds. */
function setNotes(el: HTMLElement, notes: string[] | undefined) {
  el.textContent = "";
  el.hidden = !notes?.length;
  notes?.forEach((note, i) => {
    if (i > 0) {
      const sep = document.createElement("span");
      sep.className = "mx-3 inline-block h-1 w-1 translate-y-[-3px] rotate-45 bg-brass/80";
      sep.setAttribute("aria-hidden", "true");
      el.appendChild(sep);
    }
    const n = document.createElement("span");
    n.textContent = note;
    el.appendChild(n);
  });
}

/*
 * One shared overlay. On a scene change the current line dissolves upward
 * letter by letter like incense, then the new line forms out of a blur.
 * Nothing is ever stacked; scrolling back calls show() with the earlier index.
 */
const StoryOverlay = forwardRef<StoryOverlayHandle>(function StoryOverlay(_, ref) {
  const ornamentRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef<HTMLParagraphElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const indexNumRef = useRef<HTMLSpanElement>(null);
  const indexNameRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const current = useRef(0);
  const transition = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (titleRef.current) setLetters(titleRef.current, STORY[0].title);
  }, []);

  useImperativeHandle(ref, () => ({
    setProgress(progress: number) {
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
      }
    },
    show(index: number) {
      if (index === current.current) return;
      current.current = index;
      const scene = STORY[index];
      const title = titleRef.current;
      if (!scene || !title) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const candidates: (HTMLElement | null)[] = [
        ornamentRef.current,
        captionRef.current,
        notesRef.current,
        hintRef.current,
        detailsRef.current,
      ];
      const extras = candidates.filter((el): el is HTMLElement => !!el);

      transition.current?.kill();
      gsap.killTweensOf(title.querySelectorAll(".ch"));
      gsap.killTweensOf(extras);

      transition.current = gsap
        .timeline()
        // dissolve upward, like incense
        .to(title.querySelectorAll(".ch"), {
          opacity: 0,
          y: reduce ? 0 : -14,
          filter: reduce ? "none" : "blur(10px)",
          duration: reduce ? 0.1 : 0.4,
          ease: "power1.in",
          stagger: reduce ? 0 : { each: 0.012, from: "random" },
        }, 0)
        .to(extras, { autoAlpha: 0, duration: 0.25 }, 0)
        .call(() => {
          setLetters(title, scene.title);
          if (captionRef.current) {
            captionRef.current.textContent = scene.caption ?? "";
            captionRef.current.hidden = !scene.caption;
          }
          if (notesRef.current) setNotes(notesRef.current, scene.notes);
          if (hintRef.current) hintRef.current.hidden = !scene.hint;
          if (detailsRef.current) detailsRef.current.hidden = !scene.final;
          if (indexNumRef.current) indexNumRef.current.textContent = pad(index + 1);
          if (indexNameRef.current) indexNameRef.current.textContent = scene.name;

          // form out of smoke
          gsap.fromTo(
            title.querySelectorAll(".ch"),
            { opacity: 0, y: reduce ? 0 : 12, filter: reduce ? "none" : "blur(14px)" },
            {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              duration: reduce ? 0.1 : 0.85,
              ease: "power2.out",
              stagger: reduce ? 0 : 0.028,
            }
          );
          gsap.fromTo(extras, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, delay: reduce ? 0 : 0.25 });
        });
    },
  }));

  const first = STORY[0];

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Bottom-centred, like the captions of a film: the product owns the frame above. */}
      <div
        aria-live="polite"
        className="absolute inset-x-5 bottom-[max(6svh,env(safe-area-inset-bottom))] mx-auto max-w-[46rem] text-center sm:inset-x-8 md:bottom-[9svh] [@media(max-height:520px)]:bottom-[4svh]"
      >
        <div ref={ornamentRef} aria-hidden className="mb-5 md:mb-6 [@media(max-height:520px)]:hidden">
          <Ornament />
        </div>
        <p ref={captionRef} hidden className="gold-text mb-2 font-display text-[1.05rem] italic md:mb-3 md:text-[1.15rem]" />
        <h2
          ref={titleRef}
          className="text-balance font-display text-[clamp(1.6rem,6.4vw,2.2rem)] leading-[1.12] tracking-[0.005em] text-vellum [text-shadow:0_2px_30px_rgb(0_0_0/0.6)] md:text-[clamp(2rem,3.5vw,3.3rem)] md:leading-[1.1] [@media(max-height:520px)]:text-[1.6rem]"
        >
          {first.title}
        </h2>
        <p
          ref={notesRef}
          hidden
          className="mt-4 text-[0.9rem] tracking-[0.04em] text-vellum/70 md:mt-5 md:text-[0.95rem]"
        />
        <div
          ref={hintRef}
          className="mt-7 flex flex-col items-center gap-3 text-[0.8125rem] tracking-[0.06em] text-smoke md:mt-9 [@media(max-height:520px)]:hidden"
        >
          Scroll to open
          <span className="relative block h-10 w-px overflow-hidden bg-vellum/15">
            <span className="absolute inset-x-0 top-0 h-3 animate-[scrollhint_2.2s_ease-in-out_infinite] bg-brass" />
          </span>
        </div>
        <div ref={detailsRef} hidden className="pointer-events-auto mt-4 md:mt-6">
          <ProductDetails />
        </div>
      </div>

      {/* Chapter index: where you are in the ritual */}
      <div aria-hidden className="absolute bottom-[9svh] left-[4.5vw] hidden w-40 md:block">
        <p className="flex items-baseline gap-2">
          <span ref={indexNumRef} className="gold-text font-display text-[2.4rem] leading-none">
            01
          </span>
          <span className="text-[0.8125rem] text-smoke">/ {pad(STORY.length)}</span>
        </p>
        <span ref={indexNameRef} className="mt-2 block font-display text-[1.05rem] italic text-vellum/80">
          {first.name}
        </span>
        <span className="relative mt-4 block h-px w-full bg-vellum/12">
          <span
            ref={progressRef}
            className="absolute inset-0 origin-left scale-x-0 bg-gradient-to-r from-brass to-gold-light"
          />
        </span>
      </div>
    </div>
  );
});

export default StoryOverlay;
