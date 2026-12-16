"use client";

import { useEffect, useRef, useState } from "react";
import { getLoadingState } from "@/lib/loading";

/*
 * The opening screen: a flacon draws itself in, fills with scent as the
 * site loads, then the curtain parts on the collection.
 *
 * It is server-rendered, so it is the very first thing on screen (its
 * drawing animations run in CSS before any script arrives). Once hydrated it
 * follows real loading progress from the 3D scene, and leaves when the scene
 * is ready, or, on pages without one, once the page itself has loaded.
 */

const MIN_SHOW_MS = 2000; // let the opening play out, even on a fast connection
const MAX_WAIT_MS = 25000; // never hold the site hostage to a slow network
const NO_SCENE_GRACE_MS = 500;

const WORD = "ZEESH".split("");

export default function Preloader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"loading" | "leaving" | "gone">("loading");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const html = document.documentElement;
    html.classList.add("zl-lock");

    const start = performance.now();
    let shown = 0; // the progress on screen, eased toward the target
    let raf = 0;
    let done = false;
    let pageLoaded = document.readyState === "complete";
    let noSceneSince = 0;

    const onLoad = () => {
      pageLoaded = true;
    };
    window.addEventListener("load", onLoad);

    const finish = () => {
      if (done) return;
      done = true;
      setPhase("leaving");
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const s = getLoadingState();

      // An honest bar with a little help: real progress where we have it,
      // otherwise a slow creep that never claims to be finished.
      const creep = 88 * (1 - Math.exp(-elapsed / 4200));
      let ready = s.ready;
      if (!s.expected) {
        if (pageLoaded && !noSceneSince) noSceneSince = now;
        ready = !!noSceneSince && now - noSceneSince > NO_SCENE_GRACE_MS;
      }
      if (elapsed > MAX_WAIT_MS) ready = true;

      const target = ready ? 100 : Math.max(creep, s.progress * 0.96);
      shown += (target - shown) * (ready ? 0.12 : 0.06);
      if (target - shown < 0.25) shown = target;

      root.style.setProperty("--zl-p", (shown / 100).toFixed(4));
      if (countRef.current) countRef.current.textContent = String(Math.round(shown)).padStart(3, "0");

      if (ready && shown >= 100 && elapsed > MIN_SHOW_MS) {
        finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("load", onLoad);
      html.classList.remove("zl-lock");
    };
  }, []);

  useEffect(() => {
    if (phase !== "leaving") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => {
      document.documentElement.classList.remove("zl-lock");
      // Scroll-driven animations re-measure once the page can scroll again.
      window.dispatchEvent(new Event("resize"));
      setPhase("gone");
    }, reduced ? 300 : 1700);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === "gone") return null;

  return (
    <div
      ref={rootRef}
      className={`zl ${phase === "leaving" ? "zl-leaving" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={phase === "leaving" ? "ZEESH has loaded" : "Loading ZEESH"}
    >
      {/* The two halves of the curtain */}
      <div aria-hidden className="zl-half zl-half-top" />
      <div aria-hidden className="zl-half zl-half-bottom" />
      <div aria-hidden className="zl-seam" />

      <div aria-hidden className="zl-stage">
        <svg className="zl-bottle" viewBox="0 0 120 200" fill="none">
          <defs>
            <clipPath id="zl-body-clip">
              <path d="M33 60 Q33 50 43 50 L77 50 Q87 50 87 60 L87 177 Q87 189 75 189 L45 189 Q33 189 33 177 Z" />
            </clipPath>
            <linearGradient id="zl-liquid" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e4e9ff" />
              <stop offset="50%" stopColor="#ffb47a" />
              <stop offset="100%" stopColor="#b46cff" />
            </linearGradient>
            <linearGradient id="zl-glass" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.10" />
              <stop offset="30%" stopColor="#ffffff" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          {/* glass */}
          <path
            d="M30 60 Q30 46 42 46 L78 46 Q90 46 90 58 L90 178 Q90 192 76 192 L44 192 Q30 192 30 178 Z"
            fill="url(#zl-glass)"
          />

          {/* the scent, rising with the progress */}
          <g clipPath="url(#zl-body-clip)">
            <g className="zl-level">
              <path
                className="zl-wave zl-wave-back"
                d="M0 50 q10 -4 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V210 H0 Z"
                fill="url(#zl-liquid)"
                opacity="0.35"
              />
              <path
                className="zl-wave"
                d="M0 52 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V210 H0 Z"
                fill="url(#zl-liquid)"
                opacity="0.85"
              />
            </g>
            <circle className="zl-bubble" cx="48" cy="186" r="1.6" />
            <circle className="zl-bubble zl-b2" cx="66" cy="186" r="1.1" />
            <circle className="zl-bubble zl-b3" cx="74" cy="186" r="1.9" />
            <circle className="zl-bubble zl-b4" cx="56" cy="186" r="1" />
          </g>

          {/* outlines, drawn in */}
          <path
            className="zl-draw"
            pathLength={1}
            d="M30 60 Q30 46 42 46 L78 46 Q90 46 90 58 L90 178 Q90 192 76 192 L44 192 Q30 192 30 178 Z"
          />
          <path className="zl-draw zl-d2" pathLength={1} d="M52 46 V36 H68 V46" />
          <rect className="zl-draw zl-d3" pathLength={1} x="44" y="8" width="32" height="28" rx="3" />
          <path className="zl-draw zl-d4" pathLength={1} d="M38 66 V120" strokeLinecap="round" />
        </svg>

        <p className="zl-word">
          {WORD.map((ch, i) => (
            <span key={i} style={{ animationDelay: `${0.55 + i * 0.09}s` }}>
              {ch}
            </span>
          ))}
        </p>

        <div className="zl-meta">
          <span className="zl-line" />
          <span className="zl-count">
            <span ref={countRef}>000</span>
          </span>
          <span className="zl-line" />
        </div>
        <p className="zl-tag">The art of fragrance</p>
      </div>
    </div>
  );
}
