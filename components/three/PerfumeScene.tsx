"use client";

import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { buildBag, buildTrunk } from "./trunkRig";
import { addBottleLabels } from "./bottleLabels";
import { applyBottleFinish } from "./bottleFinish";
import { PRODUCT } from "@/lib/product";
import { createScrollTimeline, initialMotion, type Motion } from "./ScrollController";

export const BOX_URL = "/models/elegant_essence_trunk.glb";
export const BAG_URL = "/models/paper-bag.glb";

/** Light colours that tell the three bottles apart in the showcase. */
const TINTS = [
  { color: "#e4e9ff", x: -0.45 }, // white
  { color: "#ff9a52", x: 0 }, // orange
  { color: "#b46cff", x: 0.45 }, // purple
];

/** A warm glow behind the product, like a studio backdrop. */
function Backdrop() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(256, 226, 0, 256, 250, 270);
      g.addColorStop(0, "#a8783a");
      g.addColorStop(0.22, "#6b4820");
      g.addColorStop(0.5, "#2a1b0e");
      g.addColorStop(0.78, "#0d0907");
      g.addColorStop(1, "#050403");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
      // soft smoke: a few faint warm clouds drifting across the glow
      for (let i = 0; i < 14; i++) {
        const x = 90 + Math.random() * 330;
        const y = 120 + Math.random() * 260;
        const r = 40 + Math.random() * 90;
        const c = ctx.createRadialGradient(x, y, 0, x, y, r);
        c.addColorStop(0, "rgba(214,160,90,0.10)");
        c.addColorStop(1, "rgba(214,160,90,0)");
        ctx.fillStyle = c;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useLayoutEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={[0, 0.15, -3.2]} renderOrder={-1}>
      <planeGeometry args={[14, 9]} />
      <meshBasicMaterial map={texture} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** Fine gold dust that rises through the light as you scroll (still when you stop). */
function GoldDust({ count, motion }: { count: number; motion: Motion }) {
  const { geometry, material, base, speeds } = useMemo(() => {
    const base = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      base[i * 3] = (Math.random() - 0.5) * 6;
      base[i * 3 + 1] = Math.random() * 3.6; // height within a 3.6-unit band
      base[i * 3 + 2] = -2.6 + Math.random() * 3.6;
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
      g.addColorStop(0, "rgba(255,236,190,1)");
      g.addColorStop(0.35, "rgba(240,196,120,0.55)");
      g.addColorStop(1, "rgba(240,196,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    }
    const sprite = new THREE.CanvasTexture(c);
    const material = new THREE.PointsMaterial({
      map: sprite,
      size: 0.028,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    return { geometry, material, base, speeds };
  }, [count]);

  useLayoutEffect(
    () => () => {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
    [geometry, material]
  );

  const last = useRef(-1);
  useFrame(() => {
    if (motion.scroll === last.current) return; // not scrolling: nothing moves
    last.current = motion.scroll;
    const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const rise = (base[i * 3 + 1] + motion.scroll * speeds[i]) % 3.6;
      pos.setY(i, -1.6 + rise);
    }
    pos.needsUpdate = true;
  });

  return <points geometry={geometry} material={material} renderOrder={5} />;
}

/** The large engraved ZEESH, floating just in front of the glow. */
function useWordmark() {
  const { canvas, texture, material } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 512;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return { canvas, texture, material };
  }, []);

  useLayoutEffect(() => {
    let cancelled = false;
    const draw = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx || cancelled) return;
      const family =
        getComputedStyle(document.documentElement).getPropertyValue("--font-bodoni").trim() || "Didot, serif";
      ctx.clearRect(0, 0, 2048, 512);
      const g = ctx.createLinearGradient(0, 40, 0, 470);
      g.addColorStop(0, "rgba(243,240,234,0.16)");
      g.addColorStop(1, "rgba(184,146,90,0.03)");
      ctx.fillStyle = g;
      ctx.font = `400 400px ${family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.letterSpacing = "40px";
      ctx.fillText("ZEESH", 1024, 270);
      texture.needsUpdate = true;
    };
    draw();
    document.fonts.ready.then(draw);
    return () => {
      cancelled = true;
      texture.dispose();
      material.dispose();
    };
  }, [canvas, texture, material]);

  return material;
}

/**
 * Framing for the current screen. Narrow (portrait) screens need the camera
 * further back so the widest moments (three bottles, box beside bag) still fit,
 * and lower so the product sits above the captions.
 */
function frameFor(width: number, height: number) {
  const aspect = width / Math.max(height, 1);
  const phone = width < 768;
  if (aspect >= 1.3) {
    // desktop, laptop, landscape phone/tablet
    const short = height < 520; // landscape phone: captions take more of the screen
    return { zMul: short ? 1.1 : 1, yOff: short ? -0.24 : -0.16, stage: 1, mark: 1, phone };
  }
  if (aspect >= 0.75) {
    // square-ish and portrait tablets
    return { zMul: aspect >= 1 ? 1.08 : 1.2, yOff: -0.22, stage: 1, mark: 0.62, phone };
  }
  // portrait phones: smaller stage, camera further back and lower
  const narrow = aspect < 0.5;
  return { zMul: narrow ? 1.42 : 1.32, yOff: -0.32, stage: 0.72, mark: 0.4, phone: true };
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
  const motion = useMemo(initialMotion, []);
  const wordmark = useWordmark();

  const stageRef = useRef<THREE.Group>(null);
  const boxFloatRef = useRef<THREE.Group>(null);
  const bagFloatRef = useRef<THREE.Group>(null);
  const boxRef = useRef<THREE.Group>(null);
  const bagRef = useRef<THREE.Group>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const interiorRef = useRef<THREE.PointLight>(null);
  const tintRefs = useRef<(THREE.PointLight | null)[]>([]);

  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const fit = useMemo(() => frameFor(width, height), [width, height]);
  const fitRef = useRef(fit);
  fitRef.current = fit;

  // Per frame: camera framing and the gentle floats. The floats follow the
  // scroll position, not a clock, so everything is still when scrolling stops.
  useFrame(({ camera }) => {
    const t = motion.scroll * 1.6;
    const f = fitRef.current;

    // Full-frame and centred. The camera sits a little low so the product
    // fills the upper part of the screen and the story text has the bottom.
    camera.position.set(motion.camX, motion.camY + f.yOff, motion.camZ * f.zMul);
    camera.lookAt(motion.camX, motion.lookY + f.yOff, 0);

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
    trunk.bottles.forEach((b, i) => {
      b.bob.position.y = Math.sin(t * 1.1 + i * 1.7) * 0.5 * motion.bottleFloat; // cm
      b.bob.rotation.y = Math.sin(t * 0.6 + i) * 0.35 * motion.bottleFloat;
    });
  });

  // Real glass and ZEESH labels on the three bottles.
  useLayoutEffect(() => {
    trunk.model.updateMatrixWorld(true);
    const removeFinish = applyBottleFinish(
      trunk.bottles,
      PRODUCT.scents.map((s) => ({ glow: s.glow }))
    );
    const removeLabels = addBottleLabels(
      trunk.bottles,
      PRODUCT.scents.map((s) => ({ script: s.label }))
    );
    return () => {
      removeLabels();
      removeFinish();
    };
  }, [trunk]);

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
        onTime,
      });
    }, section);

    ScrollTrigger.refresh();
    onReady();

    return () => ctx.revert();
  }, [trunk, bag, motion, wordmark, sectionRef, onTime, onReady]);

  const mobile = fit.phone;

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
      <Environment preset="studio" />
      <Backdrop />
      <GoldDust count={mobile ? 90 : 260} motion={motion} />
      <mesh position={[0, 0.3, -3.0]} scale={fit.mark} material={wordmark} renderOrder={0}>
        <planeGeometry args={[7.2, 1.8]} />
      </mesh>

      <group ref={stageRef} scale={fit.stage}>
        {/* boxRef: scroll timeline. boxFloatRef: scroll-driven float on the box's own axis. */}
        <group ref={boxRef}>
          <group ref={boxFloatRef}>
            <primitive object={trunk.model} />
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
