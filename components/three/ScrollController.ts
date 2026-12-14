import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TRUNK, type TrunkRig } from "./trunkRig";
import type { SmokeControls } from "./Smoke";
import { THEME } from "@/lib/theme";

gsap.registerPlugin(ScrollTrigger);
// Phones resize the viewport when the address bar shows/hides; don't
// recalculate (and jump) on that.
ScrollTrigger.config({ ignoreMobileResize: true });

/*
 * THE DESCENT
 * The camera makes the journey: from a seam of light on the closed trunk,
 * down into it among the bottles, up above them, and out to the bag.
 *
 * Camera model: an orbit around a target point.
 *   position = target + dist * (sin(yaw)cos(pitch), sin(pitch), cos(yaw)cos(pitch))
 * Everything is in stage units; the scene applies screen fitting per frame.
 */
export type Motion = {
  tx: number;
  ty: number;
  tz: number;
  dist: number;
  yaw: number;
  pitch: number;
  boxFloat: number;
  bagFloat: number;
  bottleFloat: number;
  /** Current position on the timeline. Floats, smoke and dust follow this, never a clock. */
  scroll: number;
};

export const initialMotion = (): Motion => ({
  tx: 0,
  ty: 0.16,
  tz: 0.22,
  dist: 0.55,
  yaw: 0,
  pitch: 0.03,
  boxFloat: 0,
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
  smoke: SmokeControls;
  onTime: (time: number, duration: number) => void;
};

/** Smoke colours through the story: the theme colour, a soft hint of each perfume, then back. */
const SMOKE = {
  amber: THEME.smoke,
  white: THEME.smokeWhite,
  orange: THEME.smokeOrange,
  purple: THEME.smokePurple,
  gold: THEME.smoke,
};
const rgb = (hex: string) => {
  const c = new THREE.Color(hex);
  return { r: c.r, g: c.g, b: c.b };
};

const LIFT = 1.6; // cm a bottle rises out of its slot for its portrait
const SWAY = 0.32; // radians a bottle turns left and right: label always facing us

type Shot = { tx: number; ty: number; tz: number; dist: number; yaw: number; pitch: number };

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
  smoke,
  onTime,
}: Options) {
  const { lid, front, bottles, seam } = trunk;

  // ---------- measure the real positions we fly to ----------
  // Box at its resting pose, then read where the bottles and the seam are.
  box.position.set(0, BOX_FLOOR, 0);
  box.rotation.set(0, 0, 0);
  box.scale.set(1, 1, 1);
  const stage = box.parent ?? box;
  stage.updateMatrixWorld(true);

  const toStage = (o: THREE.Object3D, local?: THREE.Vector3) => {
    const v = local ? o.localToWorld(local.clone()) : o.getWorldPosition(new THREE.Vector3());
    return stage.worldToLocal(v);
  };
  const B = bottles.map((b) => toStage(b.pivot));
  const row = B.reduce((acc, v) => acc.add(v), new THREE.Vector3()).divideScalar(B.length || 1);
  const root = trunk.root;
  // Opening shot: square on to the centre of the closed trunk, where the
  // gold ZEESH emblem sits below the lock, with the seam of light above.
  const frontCentre = toStage(root, new THREE.Vector3(0, 6.4, 4.3));
  // How far one trunk centimetre is in stage units (for the label close-up offset).
  const cm = toStage(root, new THREE.Vector3(0, 1, 0)).distanceTo(toStage(root, new THREE.Vector3()));

  // Coloured light above each bottle, lit during its portrait.
  lights.tints.forEach((light, i) => {
    const b = B[i];
    if (!b) return;
    const local = box.worldToLocal(stage.localToWorld(b.clone()));
    light.position.set(local.x, local.y + 0.22, local.z + 0.3);
  });

  // ---------- starting pose ----------
  const start = initialMotion();
  Object.assign(start, { tx: frontCentre.x, ty: frontCentre.y, tz: frontCentre.z, dist: 1.0, pitch: 0.02 });
  gsap.set(motion, start);
  gsap.set(box.position, { x: 0, y: BOX_FLOOR, z: 0 });
  gsap.set(box.rotation, { x: 0, y: 0, z: 0 });
  gsap.set(box.scale, { x: 1, y: 1, z: 1 });
  gsap.set(bag, { visible: false });
  gsap.set(bag.position, { x: 3.6, y: FINAL_FLOOR - 2.2, z: -0.1 });
  gsap.set(bag.rotation, { x: 0, y: -2.3, z: 0.15 });
  const lidOpenAt = TRUNK.lidHinge;
  const lidShutAt = TRUNK.lidHinge.clone().add(TRUNK.lidClosedOffset);
  gsap.set(lid.rotation, { x: TRUNK.lidClosed });
  gsap.set(lid.position, { x: lidShutAt.x, y: lidShutAt.y, z: lidShutAt.z });
  gsap.set(front.rotation, { x: TRUNK.frontClosed });
  bottles.forEach((b) => {
    gsap.set(b.pivot.position, { x: b.home.position.x, y: b.home.position.y, z: b.home.position.z });
    gsap.set(b.pivot.rotation, { x: b.home.rotation.x, y: b.home.rotation.y, z: b.home.rotation.z });
    gsap.set(b.pivot.scale, { x: 1, y: 1, z: 1 });
  });
  gsap.set(seam, { opacity: 1 });
  gsap.set(lights.spot, { intensity: 8 });
  gsap.set(lights.interior, { intensity: 0 });
  lights.tints.forEach((l) => gsap.set(l, { intensity: 0 }));
  if (mark) gsap.set(mark, { opacity: 0 });
  gsap.set(smoke.tint, rgb(SMOKE.amber));
  gsap.set(smoke.curtain, { value: 0 });
  gsap.set(smoke.burst, { value: 0.12 }); // a little smoke seeping out of the closed trunk

  const tl = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: 1, // eases toward the scroll position: smooth without feeling late
    },
    onUpdate: () => {
      motion.scroll = tl.time();
      onTime(tl.time(), tl.duration());
    },
  });

  const shot = (at: number, duration: number, s: Partial<Shot>, ease = "power2.inOut") => {
    tl.to(motion, { ...s, duration, ease }, at);
  };
  // A veil of smoke sweeps across the lens, like a cut in a film.
  const cut = (at: number, strength = 0.62) => {
    tl.to(smoke.curtain, { value: strength, duration: 0.3, ease: "power1.in" }, at - 0.3)
      .to(smoke.curtain, { value: 0, duration: 0.45, ease: "power1.out" }, at);
  };

  // ============ 0 THRESHOLD → 1 THE OPENING ============
  // From the seam of light, the camera draws back and around as the trunk opens.
  shot(1.0, 2.2, { tx: 0, ty: -0.05, tz: 0, dist: 3.3, yaw: -0.42, pitch: 0.14 });
  tl.to(lights.spot, { intensity: 38, duration: 1.2 }, 1.0)
    .to(seam, { opacity: 0, duration: 0.4 }, 1.75)
    // the lid lifts and opens first, then the front panel folds down
    .to(lid.position, { x: lidOpenAt.x, y: lidOpenAt.y, z: lidOpenAt.z, duration: 0.35, ease: "power1.out" }, 1.7)
    .to(lid.rotation, { x: 0, duration: 1.1 }, 1.7)
    .to(front.rotation, { x: 0, duration: 1.0 }, 2.5)
    .to(lights.interior, { intensity: 4, duration: 1.0 }, 2.1)
    .to(smoke.burst, { value: 0.8, duration: 0.9, ease: "power2.out" }, 1.9)
    .to(smoke.burst, { value: 0.35, duration: 1.0 }, 3.0);
  if (mark) {
    tl.to(mark, { opacity: 0.9, duration: 0.8 }, 1.2).to(mark, { opacity: 0, duration: 0.6 }, 3.5);
  }

  // ============ 2 THE DESCENT: into the trunk, to the bottles ============
  shot(3.6, 1.4, { tx: row.x, ty: row.y, tz: row.z, dist: 0.95, yaw: 0, pitch: 0.06 }, "power3.inOut");
  cut(4.3, 0.4); // passing through the smoke

  // ============ 3–5 THREE PORTRAITS ============
  const yaws = [0.2, 0, -0.2];
  const tints = [SMOKE.white, SMOKE.orange, SMOKE.purple];
  bottles.forEach((b, i) => {
    const p = B[i];
    if (!p) return;
    const s = 5.2 + 2.8 * i;
    const home = b.home.position;
    // Framed so the whole bottle stays in view, raised, above the captions.
    const raised = p.y + LIFT * cm;
    shot(s, 0.8, { tx: p.x, ty: raised - 0.02, tz: p.z, dist: 0.95, yaw: yaws[i], pitch: 0.05 });
    tl.to(smoke.tint, { ...rgb(tints[i]), duration: 0.7 }, s)
      .to(lights.tints[i] ?? {}, { intensity: 0.6, duration: 0.6 }, s + 0.5)
      // floats up out of its slot, a little higher still while it turns
      .to(b.pivot.position, { y: home.y + LIFT, duration: 0.5, ease: "power2.out" }, s + 0.7)
      .to(b.pivot.position, { y: home.y + LIFT + 0.35, duration: 0.8, ease: "sine.inOut" }, s + 1.2)
      .to(b.pivot.position, { y: home.y + LIFT, duration: 0.5, ease: "sine.inOut" }, s + 2.0)
      // turns gently left, then right, then faces us again
      .to(b.pivot.rotation, { y: b.home.rotation.y + SWAY, duration: 0.5, ease: "sine.inOut" }, s + 0.7)
      .to(b.pivot.rotation, { y: b.home.rotation.y - SWAY, duration: 0.8, ease: "sine.inOut" }, s + 1.2)
      .to(b.pivot.rotation, { y: b.home.rotation.y, duration: 0.5, ease: "sine.inOut" }, s + 2.0);
    // a slow, gentle push in while it turns, never cropping the bottle
    shot(s + 1.0, 1.0, { dist: 0.92 }, "sine.inOut");
    shot(s + 2.0, 0.6, { ty: p.y - 0.03, dist: 0.95 });
    tl.to(b.pivot.position, { y: home.y, duration: 0.4, ease: "power1.inOut" }, s + 2.2)
      .to(lights.tints[i] ?? {}, { intensity: 0, duration: 0.5 }, s + 2.3);
  });

  // ============ 6 FROM ABOVE ============
  cut(13.6, 0.5);
  shot(13.6, 1.6, { tx: row.x, ty: row.y + 0.05, tz: row.z - 0.02, dist: 1.3, yaw: 0.25, pitch: 1.22 });
  tl.to(smoke.tint, { ...rgb(SMOKE.amber), duration: 0.8 }, 13.4);
  lights.tints.forEach((l) => {
    tl.to(l, { intensity: 0.9, duration: 0.6 }, 14.0).to(l, { intensity: 0, duration: 0.5 }, 16.0);
  });

  // ============ 7 THE CLOSE: the lid comes down beneath us ============
  shot(16.0, 1.4, { dist: 1.9, pitch: 1.05 });
  // the reverse: front panel up first, then the lid comes down over it
  tl.to(front.rotation, { x: TRUNK.frontClosed, duration: 0.9 }, 16.2)
    .to(lid.rotation, { x: TRUNK.lidClosed, duration: 1.0 }, 16.9)
    .to(lid.position, { x: lidShutAt.x, y: lidShutAt.y, z: lidShutAt.z, duration: 0.35, ease: "power1.in" }, 17.55)
    .to(lights.interior, { intensity: 0, duration: 0.8 }, 16.3)
    .to(smoke.burst, { value: 0, duration: 0.8 }, 16.2);
  // back down to eye level
  shot(17.7, 0.9, { tx: 0, ty: -0.05, tz: 0, dist: 3.3, yaw: 0.32, pitch: 0.1 });

  // ============ 8 THE BAG ============
  cut(18.6);
  tl.to(smoke.tint, { ...rgb(SMOKE.gold), duration: 1.0 }, 18.4);
  shot(18.6, 1.4, { tx: 0.02, ty: 0.04, tz: 0, dist: 4.1, yaw: 0, pitch: 0.05 });
  tl.to(box.position, { x: -0.5, y: FINAL_FLOOR, duration: 1.1 }, 18.7)
    .to(box.scale, { x: 0.88, y: 0.88, z: 0.88, duration: 1.1 }, 18.7)
    .to(box.rotation, { y: 0.28, duration: 1.1 }, 18.7)
    // enters from the right, rising, turning to show front and side
    .set(bag, { visible: true }, 18.99)
    .to(bag.position, { x: 0.55, y: FINAL_FLOOR, z: -0.05, duration: 1.4, ease: "power3.out" }, 19.0)
    .to(bag.rotation, { y: -0.45, z: 0, duration: 1.4, ease: "power3.out" }, 19.0)
    .to(bag.rotation, { x: 0.04, duration: 0.15, ease: "power1.out" }, 20.4)
    .to(bag.rotation, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.4)" }, 20.55);

  // ============ 9 FINAL ============
  cut(21.6, 0.45);
  shot(21.6, 1.0, { ty: 0.08, dist: 4.6, pitch: -0.02 });
  tl.to(motion, { boxFloat: 1, bagFloat: 1, duration: 0.8 }, 21.6);
  if (mark) tl.to(mark, { opacity: 0.9, duration: 0.8 }, 21.7);
  tl.to({}, { duration: 0.5 }, 22.9); // short hold at the end

  return tl;
}
