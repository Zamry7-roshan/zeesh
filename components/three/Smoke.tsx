"use client";
// three.js objects are mutable by design (textures redrawn, uniforms and
// positions updated per frame), so this file opts out of the React Compiler.
"use no memo";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Motion } from "./ScrollController";
import { THEME } from "@/lib/theme";

/*
 * Procedural smoke: layered fbm noise with domain warping, on soft-edged planes.
 * - Time comes from the scroll position, so smoke only moves while you scroll.
 * - On desktop it curls away from the pointer.
 * - All layers share one tint colour, which the scroll timeline animates
 *   (amber, then the colour of each perfume).
 */

export type SmokeControls = {
  /** Shared smoke colour; tween its r/g/b. */
  tint: THREE.Color;
  /** Opacity of the full-screen veil used for chapter transitions. */
  curtain: { value: number };
  /** Opacity of the smoke pouring out of the open trunk. */
  burst: { value: number };
};

export function useSmokeControls(): SmokeControls {
  return useMemo(
    () => ({ tint: new THREE.Color(THEME.smoke), curtain: { value: 0 }, burst: { value: 0 } }),
    []
  );
}

const vertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const fragment = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float uTime;
  uniform vec3 uTint;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uScale;
  uniform float uRise;
  uniform float uBright;
  uniform vec2 uPointer;
  uniform float uPointerOn;
  uniform vec2 uRes;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < OCTAVES; i++) {
      v += a * noise(p);
      p = m * p + vec2(3.1, 1.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    #include <logdepthbuf_fragment>
    float t = uTime;
    vec2 p = vUv * uScale + vec2(uSeed, uSeed * 0.37);
    p.y -= t * uRise;

    // domain warp: slow, curling motion
    vec2 q = vec2(fbm(p + vec2(0.0, t * 0.12)), fbm(p + vec2(5.2, 1.3) - t * 0.09));

    // the pointer stirs the smoke around itself and thins it
    vec2 sp = gl_FragCoord.xy / uRes;
    vec2 dp = sp - uPointer;
    dp.x *= uRes.x / uRes.y;
    float infl = uPointerOn * exp(-dot(dp, dp) * 26.0);
    q += infl * vec2(-dp.y, dp.x) * 3.0;

    float f = fbm(p + 2.2 * q + vec2(t * 0.05, 0.0));
    float dens = smoothstep(0.36, 0.92, f) * (1.0 - infl * 0.6);

    float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x)
               * smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.6, vUv.y);

    vec3 col = uTint * (0.5 + f * 0.95) * uBright;
    gl_FragColor = vec4(col, dens * edge * uOpacity);
    #include <colorspace_fragment>
  }
`;

/** Pointer position in 0–1 screen space, eased; shared by every layer. */
class PointerTracker {
  uniform = { value: new THREE.Vector2(0.5, 0.5) };
  on = { value: 0 };
  target = new THREE.Vector2(0.5, 0.5);

  aim(clientX: number, clientY: number) {
    this.target.set(clientX / window.innerWidth, 1 - clientY / window.innerHeight);
  }
  disable() {
    this.on.value = 0;
  }
  /** Eases toward the pointer; returns true while still moving. */
  step(delta: number) {
    const u = this.uniform.value;
    const dist = u.distanceTo(this.target);
    const easingOn = this.on.value < 0.999;
    this.on.value = THREE.MathUtils.lerp(this.on.value, 1, 1 - Math.exp(-delta * 2));
    if (dist > 0.0005) u.lerp(this.target, 1 - Math.exp(-delta * 4));
    return dist > 0.0005 || easingOn;
  }
}
type PointerState = PointerTracker;

export function usePointer(enabled: boolean): PointerState {
  const state = useMemo(() => new PointerTracker(), []);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    if (!enabled) {
      state.disable();
      return;
    }
    const move = (e: PointerEvent) => {
      state.aim(e.clientX, e.clientY);
      invalidate(); // the scene renders on demand: ask for a frame
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [enabled, state, invalidate]);

  // Only eases after the pointer has moved; still when the pointer is still.
  useFrame((_, delta) => {
    if (!enabled) return;
    if (state.step(delta)) invalidate();
  });

  return state;
}

type LayerProps = {
  motion: Motion;
  controls: SmokeControls;
  pointer: PointerState;
  size: [number, number];
  position?: [number, number, number];
  /** A fixed opacity, or a shared uniform the timeline animates. */
  opacity: number | { value: number };
  scale?: number;
  rise?: number;
  speed?: number;
  seed: number;
  brightness?: number;
  octaves: number;
  /** Keep the plane this far in front of the camera, filling the view. */
  followCamera?: number;
  renderOrder?: number;
};

/** Per-frame update of one smoke layer (outside React: it changes 3D objects). */
function updateLayer(o: {
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh | null;
  camera: THREE.PerspectiveCamera;
  gl: THREE.WebGLRenderer;
  time: number;
  followCamera?: number;
  followDist: number;
  size: [number, number];
  forward: THREE.Vector3;
}) {
  const { material, mesh: m, camera, followCamera, size, forward } = o;
  material.uniforms.uTime.value = o.time;
  o.gl.getDrawingBufferSize(material.uniforms.uRes.value);
  if (!m) return;
  // Skip drawing entirely while a layer is faded out (veil, trunk smoke).
  m.visible = material.uniforms.uOpacity.value > 0.002;
  if (!m.visible || !followCamera) return;
  // A veil just in front of the lens, sized to fill the frame. In close-ups
  // it moves nearer, so it always passes between the camera and the subject.
  const fd = Math.min(followCamera, Math.max(0.05, o.followDist * 0.55));
  camera.getWorldDirection(forward);
  m.position.copy(camera.position).addScaledVector(forward, fd);
  m.quaternion.copy(camera.quaternion);
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * fd * 1.35;
  m.scale.set((h * camera.aspect) / size[0], h / size[1], 1);
}

export function SmokeLayer({
  motion,
  controls,
  pointer,
  size,
  position = [0, 0, 0],
  opacity,
  scale = 2.4,
  rise = 0.12,
  speed = 0.55,
  seed,
  brightness = 1,
  octaves,
  followCamera,
  renderOrder = 4,
}: LayerProps) {
  const mesh = useRef<THREE.Mesh>(null);

  const material = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      defines: { OCTAVES: octaves },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: controls.tint }, // shared Color: one tween recolours every layer
        uOpacity: typeof opacity === "number" ? { value: opacity } : opacity,
        uSeed: { value: seed },
        uScale: { value: scale },
        uRise: { value: rise },
        uBright: { value: brightness },
        uPointer: pointer.uniform,
        uPointerOn: pointer.on,
        uRes: { value: new THREE.Vector2(1, 1) },
      },
    });
    return m;
  }, [controls, opacity, pointer, seed, scale, rise, brightness, octaves]);

  useLayoutEffect(() => () => material.dispose(), [material]);

  const forward = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, gl }) => {
    updateLayer({
      material,
      mesh: mesh.current,
      camera: camera as THREE.PerspectiveCamera,
      gl,
      time: motion.scroll * speed,
      followCamera,
      followDist: motion.dist,
      size,
      forward,
    });
  });

  return (
    <mesh ref={mesh} position={position} material={material} renderOrder={renderOrder} frustumCulled={!followCamera}>
      <planeGeometry args={size} />
    </mesh>
  );
}
