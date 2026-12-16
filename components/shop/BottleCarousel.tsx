"use client";
// three.js objects are mutable by design (textures redrawn, uniforms and
// positions updated per frame), so this file opts out of the React Compiler.
"use no memo";

import { memo, Suspense, useEffect, useLayoutEffect, useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { SCENTS } from "@/lib/product";
import type { BottleRig } from "@/components/three/trunkRig";
import { applyBottleFinish } from "@/components/three/bottleFinish";
import { addBottleLabels } from "@/components/three/bottleLabels";

const TRUNK_URL = "/models/elegant_essence_trunk.glb";
const STUDIO_HDR = "/hdri/studio_small_03_1k.hdr";
const SPACING = 6.6; // cm between bottles
const SPACING_NARROW = 5.3; // closer on phones, so the next bottles peek in at the edges
const BOTTLE_FLOOR = -2.95; // cm: bottles stand on this line

/**
 * Takes one bottle out of the trunk model (with its exact shape, glass and
 * label), centred on its own origin, in centimetres.
 */
function extractBottle(scene: THREE.Object3D, node: string, name: string): BottleRig | null {
  scene.updateMatrixWorld(true);
  const root = scene.getObjectByName("RootNode") ?? scene;
  const src = root.getObjectByName(node);
  if (!src) return null;

  const copy = src.clone(true);
  // keep its true size and orientation relative to the trunk (cm space)
  new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(src.matrixWorld).decompose(copy.position, copy.quaternion, copy.scale);

  const holder = new THREE.Group();
  holder.add(copy);
  holder.updateMatrixWorld(true);
  const centre = new THREE.Box3().setFromObject(holder).getCenter(new THREE.Vector3());
  copy.position.sub(centre);

  const pivot = new THREE.Group();
  const bob = new THREE.Group();
  pivot.add(bob);
  bob.add(copy);
  pivot.updateMatrixWorld(true);
  return {
    name,
    pivot,
    bob,
    home: { position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3(1, 1, 1) },
  };
}

/** Puts a bottle at its carousel position (outside React: it changes the 3D object). */
function placeRig(rig: BottleRig, p: { x: number; z: number; ry: number; s: number }) {
  rig.pivot.position.set(p.x, 0, p.z);
  rig.pivot.rotation.y = p.ry;
  rig.pivot.scale.setScalar(p.s);
}

/**
 * Distance that fits the carousel to its box: tall enough for the front bottle
 * with some air, wide enough to show it with the neighbours peeking in.
 * Phones (narrow) get the same framing instead of a tiny bottle.
 */
function fitCamera(camera: THREE.Camera, width: number, height: number) {
  const aspect = width / Math.max(height, 1);
  const t = Math.tan(THREE.MathUtils.degToRad(15)); // half of fov 30
  const byHeight = 4.7 / t; // ~9.4 cm visible from top to bottom
  const byWidth = (SPACING * 1.15) / 2 / (t * aspect);
  camera.position.set(0, 0.4, Math.max(byHeight, byWidth));
  camera.lookAt(0, 0, 0);
}

function FitCamera() {
  const camera = useThree((s) => s.camera);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    fitCamera(camera, width, height);
    invalidate();
  }, [camera, width, height, invalidate]);
  return null;
}

type SceneProps = { active: number; onSelect: (index: number) => void };

function Bottles({ active, onSelect }: SceneProps) {
  const { scene } = useGLTF(TRUNK_URL);
  const invalidate = useThree((s) => s.invalidate);
  const narrow = useThree((s) => s.size.width / Math.max(s.size.height, 1) < 1.1);
  const spacing = narrow ? SPACING_NARROW : SPACING;

  const rigs = useMemo(
    () =>
      SCENTS.map((s) => extractBottle(scene, s.node, s.label)).filter((r): r is BottleRig => !!r),
    [scene]
  );

  // glass and labels, as in the film
  useLayoutEffect(() => {
    const removeFinish = applyBottleFinish(rigs, SCENTS.map((s) => ({ glow: s.glow })));
    const removeLabels = addBottleLabels(rigs, SCENTS.map((s) => ({ script: s.label })), invalidate);
    invalidate();
    return () => {
      removeLabels();
      removeFinish();
    };
  }, [rigs, invalidate]);

  // carousel layout: the active bottle centred and forward, the others set back and turned in
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tweens = rigs.map((rig, i) => {
      const offset = i - active;
      const target = {
        x: offset * spacing,
        z: -Math.abs(offset) * 2.4,
        ry: offset * -0.38,
        s: offset === 0 ? 1 : 0.84,
      };
      const state = {
        x: rig.pivot.position.x,
        z: rig.pivot.position.z,
        ry: rig.pivot.rotation.y,
        s: rig.pivot.scale.x,
      };
      return gsap.to(state, {
        ...target,
        duration: reduce ? 0 : 0.9,
        ease: "power3.out",
        onUpdate: () => {
          placeRig(rig, state);
          invalidate();
        },
      });
    });
    return () => tweens.forEach((t) => t.kill());
  }, [active, rigs, invalidate, spacing]);

  return (
    <group position={[0, BOTTLE_FLOOR + 2.9, 0]}>
      {rigs.map((rig, i) => (
        <primitive
          key={rig.name}
          object={rig.pivot}
          onClick={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            onSelect(i);
          }}
          onPointerOver={() => (document.body.style.cursor = i === active ? "grab" : "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        />
      ))}
    </group>
  );
}

function BottleCarousel({ active, onSelect }: SceneProps) {
  const mobile = typeof window !== "undefined" && window.innerWidth < 768;
  return (
    <Canvas
      frameloop="demand"
      dpr={mobile ? [1, 1.25] : [1, 1.5]}
      camera={{ position: [0, 0.4, 17], fov: 30, near: 0.5, far: 80 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
    >
      <FitCamera />
      <ambientLight intensity={0.35} />
      <spotLight position={[4, 14, 10]} angle={0.45} penumbra={0.85} intensity={600} distance={60} color="#fff3e2" />
      <directionalLight position={[-6, 3, -6]} intensity={1.4} color="#cdd6ff" />
      <Environment files={STUDIO_HDR} />
      <Suspense fallback={null}>
        <Bottles active={active} onSelect={onSelect} />
      </Suspense>
      <ContactShadows position={[0, BOTTLE_FLOOR - 0.05, 0]} opacity={0.35} blur={2.6} scale={30} far={6} color="#0b1427" />
    </Canvas>
  );
}

// Only re-render when the bottle in front changes (not on quantity taps etc.)
export default memo(BottleCarousel);

useGLTF.preload(TRUNK_URL);
