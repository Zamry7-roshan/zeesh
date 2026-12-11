import * as THREE from "three";
import type { BottleRig } from "./trunkRig";

/*
 * ZEESH labels, printed on the front of each bottle.
 * Printed straight onto the glass, two layers:
 *   - gold foil (metallic): monogram and rules
 *   - white ink: wordmark, fragrance name and details
 * Measured from the bottle bodies in elegant_essence_trunk.glb (cm):
 * the body is a straight cylinder, radius ~1.40, from 4.5 to 8.0 cm.
 */

export type LabelSpec = {
  script: string; // fragrance name in script
};

const INK = "#f6f1e7";
const PLAQUE = "#0f0e11";
// "plaque" draws a dark panel behind the text; add it to the layer list in addBottleLabels to use it.
type Layer = "plaque" | "ink" | "gold";

const LABEL = {
  bottom: 0.45, // cm above the bottle's base
  height: 3.1,
  radiusBottom: 1.432,
  radiusTop: 1.39,
  arc: 2.1, // radians of wrap (~120°)
  canvas: { w: 1024, h: 1080 },
};

const GOLD = "#c9a258";

type Fonts = { serif: string; script: string; sans: string };

function cssFont(variable: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || fallback;
}

async function loadFonts(): Promise<Fonts> {
  const fonts = {
    serif: cssFont("--font-bodoni", "Didot, 'Bodoni 72', serif"),
    script: cssFont("--font-script", "'Snell Roundhand', cursive"),
    sans: cssFont("--font-hanken", "system-ui, sans-serif"),
  };
  try {
    await Promise.all([
      document.fonts.load(`120px ${fonts.serif}`),
      document.fonts.load(`160px ${fonts.script}`),
      document.fonts.load(`40px ${fonts.sans}`),
    ]);
  } catch {
    // Fall back to whatever is available; the label still renders.
  }
  return fonts;
}

function spaced(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  tracking: number
) {
  const widths = [...text].map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = "left";
  [...text].forEach((c, i) => {
    ctx.fillText(c, x, y);
    x += widths[i] + tracking;
  });
}

/** Draws one layer of the label. Same layout for both, so they line up exactly. */
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLayer(
  canvas: HTMLCanvasElement,
  layer: Layer,
  spec: LabelSpec,
  fonts: Fonts
) {
  const { w, h } = LABEL.canvas;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  ctx.textBaseline = "middle";
  const cx = w / 2;

  if (layer === "plaque") {
    ctx.fillStyle = PLAQUE;
    roundRect(ctx, 24, 18, w - 48, h - 36, 64);
    ctx.fill();
    return;
  }

  if (layer === "gold") {
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = GOLD;


    // Monogram: a Z inside a diamond
    const my = 160;
    const r = 92;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, my - r);
    ctx.lineTo(cx + r, my);
    ctx.lineTo(cx, my + r);
    ctx.lineTo(cx - r, my);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    const r2 = r - 14;
    ctx.moveTo(cx, my - r2);
    ctx.lineTo(cx + r2, my);
    ctx.lineTo(cx, my + r2);
    ctx.lineTo(cx - r2, my);
    ctx.closePath();
    ctx.stroke();
    ctx.font = `500 104px ${fonts.serif}`;
    ctx.textAlign = "center";
    ctx.fillText("Z", cx, my + 6);

    // Rules either side of the fragrance name, and one under the details
    ctx.fillRect(cx - 300, 468, 600, 3);
    ctx.fillRect(cx - 300, 735, 600, 3);
    ctx.fillRect(cx - 40, 905, 80, 3);
    return;
  }

  // Ink layer
  ctx.fillStyle = INK;
  ctx.font = `500 84px ${fonts.serif}`;
  spaced(ctx, "ZEESH", cx, 318, 30);
  ctx.font = `400 36px ${fonts.sans}`;
  spaced(ctx, "THE ART OF FRAGRANCE", cx, 405, 12);

  ctx.font = `400 200px ${fonts.script}`;
  ctx.textAlign = "center";
  let size = 200;
  while (ctx.measureText(spec.script).width > w * 0.82 && size > 90) {
    size -= 8;
    ctx.font = `400 ${size}px ${fonts.script}`;
  }
  ctx.fillText(spec.script, cx, 600);

  ctx.font = `500 52px ${fonts.sans}`;
  spaced(ctx, "EAU DE PARFUM", cx, 820, 14);
  ctx.font = `400 40px ${fonts.sans}`;
  spaced(ctx, "100 ml   3.4 fl. oz", cx, 970, 4);
}

function labelGeometry(radiusOffset: number) {
  return new THREE.CylinderGeometry(
    LABEL.radiusTop + radiusOffset,
    LABEL.radiusBottom + radiusOffset,
    LABEL.height,
    64,
    1,
    true,
    -LABEL.arc / 2, // centred on the bottle's front (+z)
    LABEL.arc
  );
}

/**
 * Adds a label to each bottle. Returns a cleanup that frees the textures.
 * Labels appear immediately and are redrawn once the web fonts have loaded.
 */
export function addBottleLabels(bottles: BottleRig[], specs: LabelSpec[], onRedraw?: () => void) {
  const disposables: { dispose: () => void }[] = [];
  const layers: { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture; layer: Layer; spec: LabelSpec }[] = [];
  const meshes: THREE.Mesh[] = [];

  bottles.forEach((bottle, i) => {
    const spec = specs[i];
    if (!spec) return;

    // The bob group shares the pivot's frame: origin = bottle centre, in cm.
    const bounds = new THREE.Box3().setFromObject(bottle.bob);
    const inverse = new THREE.Matrix4().copy(bottle.bob.matrixWorld).invert();
    bounds.applyMatrix4(inverse);
    const y = bounds.min.y + LABEL.bottom + LABEL.height / 2;

    (["ink", "gold"] as Layer[]).forEach((layer, k) => {
      const canvas = document.createElement("canvas");
      canvas.width = LABEL.canvas.w;
      canvas.height = LABEL.canvas.h;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;

      const material =
        layer === "plaque"
          ? new THREE.MeshPhysicalMaterial({
              map: texture,
              alphaTest: 0.5, // crisp rounded corners without sorting issues
              roughness: 0.3,
              clearcoat: 1,
              clearcoatRoughness: 0.06,
              envMapIntensity: 1.2,
              polygonOffset: true,
              polygonOffsetFactor: -1,
            })
          : layer === "gold"
          ? new THREE.MeshStandardMaterial({
              map: texture,
              transparent: true,
              metalness: 1,
              roughness: 0.25,
              envMapIntensity: 1.6,
              polygonOffset: true,
              polygonOffsetFactor: -3,
            })
          : new THREE.MeshStandardMaterial({
              map: texture,
              transparent: true,
              metalness: 0,
              roughness: 0.55,
              polygonOffset: true,
              polygonOffsetFactor: -2,
            });

      const geometry = labelGeometry(0.03 + k * 0.006);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = `ZEESH_label_${bottle.name}_${layer}`;
      mesh.position.set(0, y, 0);
      mesh.renderOrder = 2 + k;
      bottle.bob.add(mesh);

      meshes.push(mesh);
      layers.push({ canvas, texture, layer, spec });
      disposables.push(texture, material, geometry);
    });
  });

  let cancelled = false;
  loadFonts().then((fonts) => {
    if (cancelled) return;
    layers.forEach(({ canvas, texture, layer, spec }) => {
      drawLayer(canvas, layer, spec, fonts);
      texture.needsUpdate = true;
    });
    onRedraw?.();
  });

  return () => {
    cancelled = true;
    meshes.forEach((m) => m.removeFromParent());
    disposables.forEach((d) => d.dispose());
  };
}
