"use client";
// three.js objects are mutable by design (textures redrawn, uniforms and
// positions updated per frame), so this file opts out of the React Compiler.
"use no memo";

import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { buildBag, buildTrunk, type BottleRig } from "./trunkRig";
import { addBottleLabels } from "./bottleLabels";
import { applyBottleFinish } from "./bottleFinish";
import { addTrunkEmblem } from "./trunkEmblem";
import { PRODUCT } from "@/lib/product";
import { THEME } from "@/lib/theme";
import { createScrollTimeline, initialMotion, type Motion } from "./ScrollController";
import { SmokeLayer, usePointer, useSmokeControls } from "./Smoke";

export const BOX_URL = "/models/elegant_essence_trunk.glb";
export const BAG_URL = "/models/paper-bag.glb";
/** Studio lighting map, served from this site (not a third-party CDN). */
export const STUDIO_HDR = "/hdri/studio_small_03_1k.hdr";

/** Light colours that tell the three bottles apart in the showcase. */
const TINTS = [
  { color: "#e4e9ff", x: -0.45 }, // white
  { color: "#ff9a52", x: 0 }, // orange
  { color: "#b46cff", x: 0.45 }, // purple
];

/** The backdrop texture: a soft radial light in the theme colours. */
function createBackdropTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(256, 226, 0, 256, 250, 270);
    const [c0, c1, c2, c3, c4] = THEME.backdrop;
    g.addColorStop(0, c0);
    g.addColorStop(0.22, c1);
    g.addColorStop(0.5, c2);
    g.addColorStop(0.78, c3);
    g.addColorStop(1, c4);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A soft studio backdrop behind the product, in the theme colours. */
function Backdrop() {
  const texture = useMemo(() => createBackdropTexture(), []);
  useLayoutEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0, 0.15, -3.2]} renderOrder={-1}>
      <planeGeometry args={[14, 9]} />
      <meshBasicMaterial map={texture} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** Builds the particle cloud. Outside React: it uses random numbers and canvas drawing. */
function createDust(count: number) {
  const base = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    base[i * 3] = (Math.random() - 0.5) * 6;
    base[i * 3 + 1] = Math.random() * 3.6; // height within a 3.6-unit band
    base[i * 3 + 2] = -2.6 + Math.random() * 2.3; // stays behind the trunk, never in front of the lens
    speeds[i] = 0.05 + Math.random() * 0.12;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));

  // round, soft sprite
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.5)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const material = new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(c),
    color: THEME.dust,
    size: 0.02,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  let last = -1;
  return {
    geometry,
    material,
    /** Moves the particles for a scroll position (no-op if it hasn't changed). */
    update(scroll: number) {
      if (scroll === last) return;
      last = scroll;
      const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        pos.setY(i, -1.6 + ((base[i * 3 + 1] + scroll * speeds[i]) % 3.6));
      }
      pos.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
  };
}

/** Fine particles that rise through the light as you scroll (still when you stop). */
function GoldDust({ count, motion }: { count: number; motion: Motion }) {
  const dust = useMemo(() => createDust(count), [count]);
  useLayoutEffect(() => () => dust.dispose(), [dust]);
  useFrame(() => dust.update(motion.scroll));
  return <points geometry={dust.geometry} material={dust.material} renderOrder={5} />;
}

/** The large engraved ZEESH: material plus a redraw (after the web fonts load). */
function createWordmark() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 512;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false });
  const draw = () => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-bodoni").trim() || "Didot, serif";
    ctx.clearRect(0, 0, 2048, 512);
    const g = ctx.createLinearGradient(0, 40, 0, 470);
    g.addColorStop(0, THEME.wordmarkTop);
    g.addColorStop(1, THEME.wordmarkBottom);
    ctx.fillStyle = g;
    ctx.font = `400 400px ${family}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.letterSpacing = "40px";
    ctx.fillText("ZEESH", 1024, 270);
    texture.needsUpdate = true;
  };
  return {
    material,
    draw,
    dispose() {
      texture.dispose();
      material.dispose();
    },
  };
}

function useWordmark(invalidate: () => void) {
  const wordmark = useMemo(() => createWordmark(), []);
  useLayoutEffect(() => {
    let cancelled = false;
    wordmark.draw();
    document.fonts.ready.then(() => {
      if (cancelled) return;
      wordmark.draw();
      invalidate();
    });
    return () => {
      cancelled = true;
      wordmark.dispose();
    };
  }, [wordmark, invalidate]);
  return wordmark.material;
}

/** Gentle scroll-driven float on the bottles (amount 0 = still). */
function floatBottles(bottles: BottleRig[], t: number, amount: number) {
  bottles.forEach((b, i) => {
    b.bob.position.y = Math.sin(t * 1.1 + i * 1.7) * 0.5 * amount; // cm
    b.bob.rotation.y = Math.sin(t * 0.6 + i) * 0.35 * amount;
  });
}

/**
 * Fitting for the current screen. The story's camera distances are tuned for a
 * wide screen; narrow (portrait) screens move the camera back so the subject
 * still fits across, and every screen shifts the frame so the product sits
 * above the captions (as a fraction of the camera distance, so it holds for
 * wide shots and macro shots alike).
 */
function frameFor(width: number, height: number) {
  const aspect = width / Math.max(height, 1);
  const phone = width < 768;
  const zMul = Math.pow(Math.max(1, 1.2 / aspect), 0.55);
  const short = aspect >= 1.3 && height < 520; // landscape phone
  const lift = aspect >= 1.3 ? (short ? -0.07 : -0.045) : -0.065;
  const mark = aspect >= 1.3 ? 1 : aspect >= 0.75 ? 0.62 : 0.4;
  return { zMul, lift, mark, phone };
}

type Props = {
  sectionRef: RefObject<HTMLElement | null>;
  onTime: (time: number, duration: number) => void;
  onReady: () => void;
};

export default function PerfumeScene({ sectionRef, onTime, onReady }: Props) {
  const boxAsset = useGLTF(BOX_URL);
  const bagAsset = useGLTF(BAG_URL);

  const trunk = useMemo(() => buildTrunk(boxAsset.scene), [boxAsset.scene]);
  const bag = useMemo(() => buildBag(bagAsset.scene), [bagAsset.scene]);
  const motion = useMemo(() => initialMotion(), []);
  const wordmark = useWordmark(useThree((s) => s.invalidate));
  const smoke = useSmokeControls();

  const stageRef = useRef<THREE.Group>(null);
  const boxFloatRef = useRef<THREE.Group>(null);
  const bagFloatRef = useRef<THREE.Group>(null);
  const boxRef = useRef<THREE.Group>(null);
  const bagRef = useRef<THREE.Group>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const interiorRef = useRef<THREE.PointLight>(null);
  const tintRefs = useRef<(THREE.PointLight | null)[]>([]);

  const invalidate = useThree((s) => s.invalidate);
  // The scene renders on demand: every scroll update asks for a frame.
  const onTimeAndDraw = useMemo(
    () => (time: number, duration: number) => {
      onTime(time, duration);
      invalidate();
    },
    [onTime, invalidate]
  );
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const fit = useMemo(() => frameFor(width, height), [width, height]);
  // The per-frame camera reads the latest fitting through this ref,
  // updated after render (never during it).
  const fitRef = useRef(fit);
  useLayoutEffect(() => {
    fitRef.current = fit;
  }, [fit]);

  const mobile = fit.phone;
  // Smoke and camera respond to the mouse only on devices with a real pointer.
  const finePointer = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches,
    []
  );
  const pointer = usePointer(finePointer && !mobile);

  const target = useMemo(() => new THREE.Vector3(), []);
  const offset = useMemo(() => new THREE.Vector3(), []);

  // Per frame: the orbit camera and the gentle floats. Floats follow the
  // scroll position, not a clock, so everything is still when scrolling stops.
  useFrame(({ camera }) => {
    const t = motion.scroll * 1.6;
    const f = fitRef.current;

    const d = motion.dist * f.zMul;
    const cp = Math.cos(motion.pitch);
    offset.set(Math.sin(motion.yaw) * cp, Math.sin(motion.pitch), Math.cos(motion.yaw) * cp).multiplyScalar(d);
    target.set(motion.tx, motion.ty + f.lift * d, motion.tz);
    camera.position.copy(target).add(offset);

    // The camera leans a little toward the mouse (desktop only).
    const px = (pointer.uniform.value.x - 0.5) * pointer.on.value;
    const py = (pointer.uniform.value.y - 0.5) * pointer.on.value;
    camera.position.x += px * 0.06 * d;
    camera.position.y += py * 0.04 * d;
    camera.lookAt(target);

    const box = boxFloatRef.current;
    if (box) {
      box.position.y = Math.sin(t * 0.9) * 0.025 * motion.boxFloat;
      box.rotation.y = Math.sin(t * 0.45) * 0.05 * motion.boxFloat;
    }
    const bagG = bagFloatRef.current;
    if (bagG) {
      bagG.position.y = Math.sin(t * 0.9 + 1.3) * 0.025 * motion.bagFloat;
      bagG.rotation.y = Math.sin(t * 0.45 + 0.8) * 0.06 * motion.bagFloat;
    }
    floatBottles(trunk.bottles, t, motion.bottleFloat);
  });

  // Glass and labels on the three bottles, and the gold ZEESH emblem on the trunk.
  useLayoutEffect(() => {
    trunk.model.updateMatrixWorld(true);
    const removeFinish = applyBottleFinish(
      trunk.bottles,
      PRODUCT.scents.map((s) => ({ glow: s.glow }))
    );
    const removeLabels = addBottleLabels(
      trunk.bottles,
      PRODUCT.scents.map((s) => ({ script: s.label })),
      invalidate
    );
    const removeEmblem = addTrunkEmblem(trunk, invalidate);
    return () => {
      removeEmblem();
      removeLabels();
      removeFinish();
    };
  }, [trunk, invalidate]);

  // One timeline, built once the models exist, removed on unmount.
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const box = boxRef.current;
    const bagG = bagRef.current;
    const spot = spotRef.current;
    const interior = interiorRef.current;
    const tints = tintRefs.current.filter((l): l is THREE.PointLight => !!l);
    if (!section || !box || !bagG || !spot || !interior || tints.length !== 3) return;

    const ctx = gsap.context(() => {
      createScrollTimeline({
        section,
        box,
        bag: bagG,
        trunk,
        motion,
        lights: { spot, interior, tints },
        mark: wordmark,
        smoke,
        onTime: onTimeAndDraw,
      });
    }, section);

    ScrollTrigger.refresh();
    onReady();

    return () => ctx.revert();
  }, [trunk, bag, motion, wordmark, smoke, sectionRef, onTimeAndDraw, onReady]);

  const oct = 3; // smoke detail: 3 layers of noise is plenty and keeps scrolling smooth

  return (
    <>
      <ambientLight intensity={0.35} />
      {/* Dramatic key from above the product */}
      <spotLight
        ref={spotRef}
        position={[0.5, 3.2, 2.4]}
        angle={0.42}
        penumbra={0.85}
        distance={10}
        color="#fff3e2"
      />
      <directionalLight position={[-3, 1.5, -3]} intensity={mobile ? 1.0 : 1.5} color="#cdd6ff" />
      {!mobile && <directionalLight position={[3, 2, 2]} intensity={0.8} color="#ffe9c9" />}
      <Environment files={STUDIO_HDR} />
      <Backdrop />
      <GoldDust count={mobile ? 60 : 140} motion={motion} />

      {/* Smoke: a deep layer behind everything, a low mist, and the veil for chapter cuts */}
      <SmokeLayer motion={motion} controls={smoke} pointer={pointer} size={[12, 6]} position={[0, 0.25, -2.7]}
        opacity={0.32} scale={2.2} rise={0.1} seed={1.3} brightness={0.9} octaves={oct} renderOrder={1} />
      <SmokeLayer motion={motion} controls={smoke} pointer={pointer} size={[7, 2.4]} position={[0, -0.9, -0.7]}
        opacity={0.28} scale={3} rise={0.05} speed={0.4} seed={7.1} brightness={0.8} octaves={3} renderOrder={3} />
      <SmokeLayer motion={motion} controls={smoke} pointer={pointer} size={[1, 1]} followCamera={1.2}
        opacity={smoke.curtain} scale={3.2} rise={0.25} speed={0.9} seed={11} brightness={1.05} octaves={3} renderOrder={20} />
      <mesh position={[0, 0.3, -3.0]} scale={fit.mark} material={wordmark} renderOrder={0}>
        <planeGeometry args={[7.2, 1.8]} />
      </mesh>

      <group ref={stageRef}>
        {/* boxRef: scroll timeline. boxFloatRef: scroll-driven float on the box's own axis. */}
        <group ref={boxRef}>
          <group ref={boxFloatRef}>
            <primitive object={trunk.model} />
            {/* Smoke rising out of the open trunk, behind the bottles */}
            <SmokeLayer motion={motion} controls={smoke} pointer={pointer} size={[1.5, 1.7]} position={[0, 0.95, -0.05]}
              opacity={smoke.burst} scale={2.6} rise={0.4} speed={0.7} seed={3.7} brightness={1.15} octaves={3} renderOrder={6} />
            {/* Warm light inside the open trunk */}
            <pointLight ref={interiorRef} position={[0, 0.5, 0.3]} distance={1.4} decay={2} color="#ffcf8f" />
            {/* Coloured rims behind the three bottles in the showcase */}
            {TINTS.map((tint, i) => (
              <pointLight
                key={tint.color}
                ref={(l: THREE.PointLight | null) => {
                  tintRefs.current[i] = l;
                }}
                position={[tint.x, 0.85, 0.6]}
                distance={0.9}
                decay={2}
                color={tint.color}
              />
            ))}
          </group>
        </group>

        <group ref={bagRef}>
          <group ref={bagFloatRef}>
            <primitive object={bag.model} />
          </group>
        </group>
      </group>
    </>
  );
}

useGLTF.preload(BOX_URL);
useGLTF.preload(BAG_URL);
