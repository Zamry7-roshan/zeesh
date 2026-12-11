import * as THREE from "three";
import { TRUNK, type TrunkRig } from "./trunkRig";

/*
 * ZEESH in gold foil on the front of the trunk, centred below the lock plate.
 * It is the first thing in frame when the page opens. It is attached to the
 * front panel, so it swings down with it when the trunk opens.
 */

const SIZE = { w: 7.2, h: 2.4 }; // cm
const CLOSED_CENTRE = new THREE.Vector3(0, 4.7, 4.3); // cm, on the closed panel face

function cssFont(variable: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || fallback;
}

function draw(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  const serif = cssFont("--font-bodoni", "Didot, serif");
  const sans = cssFont("--font-hanken", "system-ui, sans-serif");
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff"; // tinted gold by the material
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // ZEESH, widely spaced
  ctx.font = `500 ${Math.round(h * 0.42)}px ${serif}`;
  const letters = "ZEESH".split("");
  const track = h * 0.16;
  const widths = letters.map((c) => ctx.measureText(c).width);
  let x = w / 2 - (widths.reduce((a, b) => a + b, 0) + track * (letters.length - 1)) / 2;
  ctx.textAlign = "left";
  letters.forEach((c, i) => {
    ctx.fillText(c, x, h * 0.42);
    x += widths[i] + track;
  });

  // fine rules and the line beneath
  ctx.fillRect(w * 0.08, h * 0.12, w * 0.84, Math.max(2, h * 0.012));
  ctx.fillRect(w * 0.08, h * 0.7, w * 0.84, Math.max(2, h * 0.012));
  ctx.textAlign = "center";
  ctx.font = `400 ${Math.round(h * 0.11)}px ${sans}`;
  ctx.fillText("T H E   A R T   O F   F R A G R A N C E", w / 2, h * 0.84);
}

export function addTrunkEmblem(trunk: TrunkRig, onRedraw?: () => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 400;
  draw(canvas);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const material = new THREE.MeshStandardMaterial({
    map: texture,
    color: "#e2bd72",
    metalness: 1,
    roughness: 0.3,
    transparent: true,
    envMapIntensity: 1.4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const geometry = new THREE.PlaneGeometry(SIZE.w, SIZE.h);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "ZEESH_emblem";
  mesh.renderOrder = 3;

  // Place it in the front panel's own frame, using the panel's closed pose,
  // so it sits on the panel whatever the panel is doing right now.
  const front = trunk.front;
  const closed = new THREE.Matrix4()
    .compose(front.position, new THREE.Quaternion().setFromEuler(new THREE.Euler(TRUNK.frontClosed, 0, 0)), front.scale)
    .invert();
  mesh.position.copy(CLOSED_CENTRE).applyMatrix4(closed);
  mesh.rotation.x = -TRUNK.frontClosed;
  mesh.scale.x = 1 / front.scale.x;
  front.add(mesh);

  let cancelled = false;
  document.fonts.ready.then(() => {
    if (cancelled) return;
    draw(canvas);
    texture.needsUpdate = true;
    onRedraw?.();
  });

  return () => {
    cancelled = true;
    mesh.removeFromParent();
    geometry.dispose();
    material.dispose();
    texture.dispose();
  };
}
