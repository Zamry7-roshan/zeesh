import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TRUNK, type TrunkRig } from "./trunkRig";

gsap.registerPlugin(ScrollTrigger);
// Phones resize the viewport when the address bar shows/hides; don't
// recalculate (and jump) on that.
ScrollTrigger.config({ ignoreMobileResize: true });

/** Camera, float and light values the timeline animates; applied by the scene. Nothing moves unless you scroll. */
export type Motion = {
  camX: number; // camera offset from the stage centre
  camY: number;
  camZ: number;
  lookY: number;
  boxFloat: number;
  bagFloat: number;
  bottleFloat: number;
  /** Current position on the timeline. Floats and dust are driven by this, never by a clock. */
  scroll: number;
};

export const initialMotion = (): Motion => ({
  camX: 0,
  camY: 0.12,
  camZ: 4.1,
  lookY: 0,
  boxFloat: 1,
  bagFloat: 0,
  bottleFloat: 0,
  scroll: 0,
});

export const BOX_FLOOR = -0.48;
export const FINAL_FLOOR = -0.56;

type Lights = {
  spot: THREE.SpotLight;
  interior: THREE.PointLight;
  tints: THREE.PointLight[];
};

type Options = {
  section: HTMLElement;
  box: THREE.Object3D;
  bag: THREE.Object3D;
  trunk: TrunkRig;
  motion: Motion;
  lights: Lights;
  /** Material of the large wordmark behind the product (its opacity is animated). */
  mark: THREE.Material | null;
  onTime: (time: number, duration: number) => void;
};

/** Close-up and showcase poses, in trunk centimetres. */
const CLOSE_UP = { x: 0, y: 8.2, z: 22, scale: 1.7 };
const SHOWCASE = [
  { x: -7, y: 11.7, z: 14.2, face: 0.24 },
  { x: 0, y: 12.4, z: 15.2, face: 0 },
  { x: 7, y: 11.7, z: 14.2, face: -0.24 },
];
const SHOWCASE_SCALE = 1.35;
const TURN = Math.PI * 2;

/**
 * Builds the one scroll timeline for the whole story.
 * Call inside a gsap.context so ctx.revert() removes it and its ScrollTrigger.
 */
export function createScrollTimeline({
  section,
  box,
  bag,
  trunk,
  motion,
  lights,
  mark,
  onTime,
}: Options) {
  const { lid, front, bottles } = trunk;

  // ---------- starting pose ----------
  gsap.set(motion, initialMotion());
  gsap.set(box.position, { x: 0, y: BOX_FLOOR, z: 0 });
  gsap.set(box.rotation, { x: 0.06, y: -0.7, z: 0 });
  gsap.set(box.scale, { x: 1, y: 1, z: 1 });
  // The bag waits off-screen (and hidden) until its entrance.
  gsap.set(bag, { visible: false });
  gsap.set(bag.position, { x: 3.6, y: FINAL_FLOOR - 2.2, z: -0.1 });
  gsap.set(bag.rotation, { x: 0, y: -2.3, z: 0.15 });
  gsap.set(lid.rotation, { x: TRUNK.lidClosed });
  gsap.set(front.rotation, { x: TRUNK.frontClosed });
  bottles.forEach((b) => {
    gsap.set(b.pivot.position, { x: b.home.position.x, y: b.home.position.y, z: b.home.position.z });
    gsap.set(b.pivot.rotation, { x: b.home.rotation.x, y: b.home.rotation.y, z: b.home.rotation.z });
    gsap.set(b.pivot.scale, { x: 1, y: 1, z: 1 });
  });
  gsap.set(lights.spot, { intensity: 8 });
  gsap.set(lights.interior, { intensity: 0 });
  lights.tints.forEach((l) => gsap.set(l, { intensity: 0 }));
  if (mark) gsap.set(mark, { opacity: 1 });

  const tl = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: 1.2,
    },
    onUpdate: () => {
      motion.scroll = tl.time();
      onTime(tl.time(), tl.duration());
    },
  });

  // ============ 01 ENTRANCE: the closed box floats, camera approaches ============
  tl.to(motion, { camZ: 3.45, camY: 0.08, duration: 1.6 }, 0)
    .to(lights.spot, { intensity: 38, duration: 1.4 }, 0)
    .to(box.rotation, { y: -0.45, duration: 1.6 }, 0);
  if (mark) tl.to(mark, { opacity: 0, duration: 0.8 }, 0.6);

  // ============ 02 REVEAL: box turns to us and opens ============
  tl.to(motion, { camZ: 3.0, lookY: 0.05, boxFloat: 0.2, duration: 1.4 }, 1.6)
    .to(box.rotation, { x: 0.02, y: -0.12, duration: 1.2 }, 1.6)
    .to(front.rotation, { x: 0, duration: 1.1 }, 1.8)
    .to(lid.rotation, { x: 0, duration: 1.1 }, 1.95)
    .to(lights.interior, { intensity: 4, duration: 1.0 }, 2.4);

  // "Discover your expression": a breath before the first bottle
  tl.to(motion, { camZ: 3.15, duration: 0.7 }, 3.6);

  // ============ 03 THE THREE PERFUMES, one at a time ============
  const showcase = (index: number, start: number) => {
    const b = bottles[index];
    const h = b.home.position;
    const pose = SHOWCASE[index];

    // rise out of its slot, then slide out over the open front
    tl.to(b.pivot.position, { y: h.y + 0.6, duration: 0.35 }, start + 0.1)
      .to(b.pivot.position, { y: h.y + 1.2, z: h.z + 8, duration: 0.8 }, start + 0.45)
      // towards the camera for its close-up
      .to(b.pivot.position, { x: CLOSE_UP.x, y: CLOSE_UP.y, z: CLOSE_UP.z, duration: 1.0, ease: "power3.out" }, start + 1.25)
      .to(b.pivot.scale, { x: CLOSE_UP.scale, y: CLOSE_UP.scale, z: CLOSE_UP.scale, duration: 1.0, ease: "power3.out" }, start + 1.25)
      .to(b.pivot.rotation, { y: b.home.rotation.y + TURN, duration: 2.0, ease: "sine.inOut" }, start + 1.25)
      .to(motion, { camZ: 2.95, duration: 0.8 }, start + 1.1)
      // into its place in the showcase
      .to(b.pivot.position, { x: pose.x, y: pose.y, z: pose.z, duration: 0.8 }, start + 2.7)
      .to(b.pivot.scale, { x: SHOWCASE_SCALE, y: SHOWCASE_SCALE, z: SHOWCASE_SCALE, duration: 0.8 }, start + 2.7)
      .to(b.pivot.rotation, { y: b.home.rotation.y + TURN + pose.face, duration: 0.8 }, start + 2.7)
      .to(motion, { camZ: 3.15, duration: 0.8 }, start + 2.7);
  };

  showcase(0, 4.3); // white
  showcase(1, 7.8); // orange
  showcase(2, 11.3); // purple

  // ============ The collection, floating together ============
  tl.to(motion, { bottleFloat: 1, camZ: 3.25, camY: 0.12, duration: 0.8 }, 14.8);
  lights.tints.forEach((l, i) => {
    tl.to(l, { intensity: 2.2, duration: 0.8 }, 14.9 + i * 0.1);
  });

  // ============ 04 RETURN TO THE BOX ============
  tl.to(motion, { bottleFloat: 0, duration: 0.3 }, 16.6);
  lights.tints.forEach((l) => {
    tl.to(l, { intensity: 0, duration: 0.6 }, 16.6);
  });

  bottles.forEach((b, i) => {
    const h = b.home.position;
    const start = 16.9 + i * 0.7;
    tl.to(b.pivot.position, { x: h.x, y: h.y + 1.2, z: h.z + 8, duration: 0.7 }, start)
      .to(b.pivot.scale, { x: 1, y: 1, z: 1, duration: 0.7 }, start)
      // a full turn is the same orientation as home, so it never spins back
      .to(b.pivot.rotation, { x: b.home.rotation.x, y: b.home.rotation.y + TURN, z: b.home.rotation.z, duration: 0.7 }, start)
      .to(b.pivot.position, { y: h.y + 0.6, z: h.z, duration: 0.4 }, start + 0.7)
      .to(b.pivot.position, { y: h.y, duration: 0.25, ease: "power1.out" }, start + 1.1);
  });

  tl.to(lid.rotation, { x: TRUNK.lidClosed, duration: 0.9 }, 19.7)
    .to(front.rotation, { x: TRUNK.frontClosed, duration: 0.9 }, 19.85)
    .to(lights.interior, { intensity: 0, duration: 0.8 }, 19.7)
    .to(box.rotation, { x: 0.04, y: -0.3, duration: 0.7 }, 20.3);

  // ============ 05 THE PAPER BAG ============
  tl.to(motion, { camZ: 4.0, camY: 0.18, lookY: 0.02, duration: 1.4 }, 21)
    .to(box.position, { x: -0.5, y: FINAL_FLOOR, duration: 1.1 }, 21.1)
    .to(box.scale, { x: 0.88, y: 0.88, z: 0.88, duration: 1.1 }, 21.1)
    .to(box.rotation, { y: 0.28, duration: 1.1 }, 21.1)
    // enters from the right, rising, turning to show front and side
    .set(bag, { visible: true }, 21.39)
    .to(bag.position, { x: 0.55, y: FINAL_FLOOR, z: -0.05, duration: 1.4, ease: "power3.out" }, 21.4)
    .to(bag.rotation, { y: -0.45, z: 0, duration: 1.4, ease: "power3.out" }, 21.4)
    .to(bag.rotation, { x: 0.04, duration: 0.15, ease: "power1.out" }, 22.8)
    .to(bag.rotation, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" }, 22.95);

  // ============ 06 FINAL PRESENTATION ============
  // camera dips and looks slightly up: the pair sits high, the details sit below
  tl.to(motion, { camZ: 4.5, camY: 0.0, lookY: -0.22, boxFloat: 1, bagFloat: 1, duration: 1.0 }, 23.2);
  if (mark) tl.to(mark, { opacity: 1, duration: 0.8 }, 23.3);
  tl.to({}, { duration: 0.4 }, 24.2); // short hold at the end

  return tl;
}
