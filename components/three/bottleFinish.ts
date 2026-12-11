import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BottleRig } from "./trunkRig";

/*
 * Solid, near-black perfume glass (nothing shows through), identical on all
 * three bottles: the top 80% is black glass, the bottom 20% glows with
 * colour (orange, purple, or grey for the white scent) and is slightly
 * see-through. Glossy coat for the reflections.
 *
 * Each bottle in the GLB is:
 *   pCylinder1 = body, pPipe1 = collar, pCylinder2 = neck,
 *   pCylinder3 = cap top, pPipe2 = cap ring
 */

export type GlassSpec = {
  /** Colour glowing in the lower part of the bottle. */
  glow: string;
};

/** Shared by all three bottles. */
const DARK_GLASS = "#0a0706";
const GLOW_STRENGTH = 1.1;
/** Fraction of the bottle height that carries the colour. */
const GLOW_HEIGHT = 0.2;
/** Opacity of the coloured part (0.8 = 20% see-through). The black part is fully solid. */
const GLOW_OPACITY = 0.8;

const baseName = (name: string) => name.replace(/_\d+$/, "");

/**
 * Vertical gradient on the body, stored as vertex colours with alpha:
 * glow colour and slight transparency at the bottom, solid dark glass above.
 */
function paintGradient(geometry: THREE.BufferGeometry, top: THREE.Color, base: THREE.Color) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) return;
  const pos = geometry.getAttribute("position");
  const colors = new Float32Array(pos.count * 4);
  const c = new THREE.Color();
  const span = box.max.y - box.min.y || 1;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - box.min.y) / span;
    // Fully coloured near the base, fading to black by GLOW_HEIGHT.
    const k = THREE.MathUtils.smoothstep(t, GLOW_HEIGHT * 0.25, GLOW_HEIGHT * 1.1);
    c.copy(base).lerp(top, k);
    colors[i * 4] = c.r;
    colors[i * 4 + 1] = c.g;
    colors[i * 4 + 2] = c.b;
    colors[i * 4 + 3] = GLOW_OPACITY + (1 - GLOW_OPACITY) * k;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 4));
}

export function applyBottleFinish(bottles: BottleRig[], glass: GlassSpec[]) {
  const disposables: { dispose: () => void }[] = [];

  const gold = new THREE.MeshPhysicalMaterial({
    color: "#c9a258",
    metalness: 1,
    roughness: 0.2,
    envMapIntensity: 1.5,
  });
  disposables.push(gold);

  const dark = new THREE.Color(DARK_GLASS);

  // Cap, neck and collar: polished dark glass, the same on every bottle.
  const cap = new THREE.MeshPhysicalMaterial({
    color: "#120d0a",
    metalness: 0,
    roughness: 0.04,
    clearcoat: 0.8,
    clearcoatRoughness: 0.04,
    specularIntensity: 0.7,
    envMapIntensity: 0.7,
  });
  disposables.push(cap);

  bottles.forEach((bottle, i) => {
    const glow = new THREE.Color(glass[i]?.glow ?? "#555555");

    const body = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      vertexColors: true, // the gradient (and its alpha) lives in the vertex colours
      transparent: true,
      // The long white stripe was the scene's lights mirrored by the glossy glass
      // (a sharp highlight running down a cylinder). The lights stay as they are;
      // the glass is just less mirror-like, so the stripe spreads into a soft
      // sheen and the white label text stays readable.
      metalness: 0,
      roughness: 0.38,
      clearcoat: 0,
      specularIntensity: 0.5,
      envMapIntensity: 0.14,
    });
    // Let the coloured lower part glow softly, as if lit from within.
    body.onBeforeCompile = (shader: { fragmentShader: string }) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vColor.rgb * ${GLOW_STRENGTH.toFixed(2)};`
      );
    };
    disposables.push(body);

    bottle.bob.traverse((o: THREE.Object3D) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || mesh.name.startsWith("ZEESH_label")) return;

      // Smooth the faceted shading while keeping the sharp rims sharp.
      // (New geometry, so the cached GLTF is untouched.)
      const smoothed = toCreasedNormals(mesh.geometry, THREE.MathUtils.degToRad(35));
      mesh.geometry = smoothed;
      disposables.push(smoothed);

      switch (baseName(mesh.name)) {
        case "pCylinder1":
          paintGradient(smoothed, dark, glow);
          mesh.material = body;
          mesh.renderOrder = 1; // before the labels, which sit on top

          break;
        case "pPipe2":
          mesh.material = gold; // thin ring: the only metal accent
          break;
        default:
          mesh.material = cap;
      }
    });
  });

  return () => disposables.forEach((d) => d.dispose());
}
