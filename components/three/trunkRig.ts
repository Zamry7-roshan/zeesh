import * as THREE from "three";

/*
 * Everything in this file was measured from the actual GLB files.
 *
 * elegant_essence_trunk.glb
 *   - Exported OPEN: lid tilted back, front panel folded down.
 *   - Lid and front-panel hardware are loose nodes, so we gather them
 *     under hinge pivots.
 *   - Bottles: group3 = white (left), group8 = orange (centre),
 *     group9 = purple (right). Each is a body + collar + cap.
 *   - Coordinates below are in the model's "RootNode" space (centimetres).
 */
export const TRUNK = {
  root: "RootNode",
  bottles: [
    { node: "group3", name: "White" },
    { node: "group8", name: "Orange" },
    { node: "group9", name: "Purple" },
  ],
  lidParts: [
    "group2", // lid shell
    "group11", // carry handle
    "pCube37",
    "pCube38",
    "pCube40",
    "pCube41",
    "pCube49",
    "pSphere63",
    "pCube59",
    "pCube24", // lid stays
    "pCube34",
    "pCube35",
    "pCube36",
  ],
  frontParts: [
    "group6", // front panel
    "pCube28",
    "pCube29",
    "pCube30",
    "pCube31",
    "pCube32",
    "pCube33",
    "pSphere46",
    "pCube60",
    "pSphere68",
  ],
  // One mesh holds every brass corner ball; the ones above this height ride on the lid.
  cornerBalls: "pSphere36",
  lidBallsAboveY: 6.9,
  // Hinges sit a hair (0.5–0.8 mm) off the body so closed surfaces never
  // share a plane with it; shared planes flicker (z-fighting) as things move.
  // Lid comes all the way down: its front edge overlaps the top of the front
  // panel slightly, so no gap or line of light shows when closed.
  lidHinge: new THREE.Vector3(0, 8.27, -1.52),
  lidClosed: 0.785, // radians from the modelled (open) pose
  // When closed, the lid also drops 7 mm and comes 1.2 mm forward, so its front
  // edge covers the top strip of the front panel (down to the lock plate), as on
  // a real trunk. Applied only in the closed pose; the open lid uses the hinge.
  lidClosedOffset: new THREE.Vector3(0, -0.7, 0.12),
  frontHinge: new THREE.Vector3(0, 0.884, 4.611),
  frontClosed: -1.41,
  // The panel is 11.05 cm wide, the body 11.28 cm: widen the panel so no
  // sub-pixel sliver of body edge shows beside it (it crawls when moving).
  frontWiden: 1.021,
  // Clasp on the lid: in the closed pose it sat 2.4 mm behind the lock plate and
  // stopped short of it. This offset (cm, closed-pose space) brings it forward
  // and down so it hooks over the top of the plate.
  claspParts: ["group7", "pCylinder7", "pSphere35"],
  // (relative to the lid; the lid's own closed offset already moves it 7 mm down)
  claspOffset: new THREE.Vector3(0, 0.4, 0.18),
  /** Set false to hide the clasp. */
  showClasp: true,
} as const;

/**
 * Inside of the trunk (walls, tray, floor, lid and panel linings).
 * Their textures are tinted dark so the interior reads as deep velvet,
 * keeping the stitching and studs.
 */
export const INTERIOR_TINT = "#2b201b";
const INTERIOR_MATERIALS = new Set([
  "BODY_1", // inner walls
  "DRAWER", // tray front
  "CUSHION1", // tray top
  "CUSHION", // lid lining (was red)
  "CUSHION2", // inside of the front panel
  "WOODEN_BOARD", // floor
  "DRAWER_HANDLE_CLOTH",
  "DRAWER_HANDLE_CLOTH1",
  "COMPANY_TAG",
]);

/**
 * Outer leather. The trunk's leather texture also carries its gold edge strips,
 * so only the dark leather pixels are recoloured (to LEATHER_COLOR, keeping
 * their natural variation); every gold part stays exactly as it was.
 * A fine pebbled grain and a soft waxy sheen make it read as real leather.
 */
<<<<<<< HEAD
export const LEATHER_COLOR = "#011d42"; // deep red. Brighter red: "#a3261f". Oxblood: "#5a1416". Cognac: "#8f4d2a".
=======
export const LEATHER_COLOR = "#490103"; // deep red. Brighter red: "#a3261f". Oxblood: "#5a1416". Cognac: "#8f4d2a".
>>>>>>> acab3d8a85200f1c78e68b739704ff367a60730c
const LEATHER_MATERIALS = new Set(["BODY_2", "BODY_3", "BODY_4"]);
/** Trim material: keeps its own colour, only made less shiny. */
const SATIN_ONLY = new Set(["SIDE_COVER"]);

/** Recolours the dark leather areas of a texture; gold and light areas are left alone. */
function recolourLeather(source: THREE.Texture): THREE.Texture {
  const image = source.image as CanvasImageSource & { width: number; height: number };
  if (!image?.width) return source;
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return source;
  ctx.drawImage(image, 0, 0);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  const target = new THREE.Color(LEATHER_COLOR); // linear
  const tr = Math.round(Math.pow(target.r, 1 / 2.2) * 255);
  const tg = Math.round(Math.pow(target.g, 1 / 2.2) * 255);
  const tb = Math.round(Math.pow(target.b, 1 / 2.2) * 255);
  const LEATHER_LUM = 41; // average brightness of the leather in the texture
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    const goldish = r > 120 && r - b > 50; // gold strips and brass print
    if (lum < 95 && !goldish) {
      const k = Math.min(1.6, lum / LEATHER_LUM);
      // blend softly near the threshold so edges of the gold strips stay clean
      const w = lum < 80 ? 1 : (95 - lum) / 15;
      d[i] = r + (Math.min(255, tr * k) - r) * w;
      d[i + 1] = g + (Math.min(255, tg * k) - g) * w;
      d[i + 2] = b + (Math.min(255, tb * k) - b) * w;
    }
  }
  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = source.flipY;
  texture.colorSpace = source.colorSpace;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.channel = source.channel;
  texture.anisotropy = 8;
  return texture;
}

/** A tileable pebbled-leather normal map, generated once. */
let grainTexture: THREE.CanvasTexture | null = null;
function leatherGrain() {
  if (grainTexture) return grainTexture;
  const size = 256;
  // height field: soft random pebbles
  const height = new Float32Array(size * size);
  for (let k = 0; k < 900; k++) {
    const cx = Math.random() * size;
    const cy = Math.random() * size;
    const r = 3 + Math.random() * 6;
    for (let dy = -r - 1; dy <= r + 1; dy++) {
      for (let dx = -r - 1; dx <= r + 1; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy) / r;
        if (d >= 1) continue;
        const x = (Math.floor(cx + dx) + size) % size;
        const y = (Math.floor(cy + dy) + size) % size;
        height[y * size + x] = Math.max(height[y * size + x], Math.cos((d * Math.PI) / 2));
      }
    }
  }
  // height → normal (tileable)
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const h = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = (h(x - 1, y) - h(x + 1, y)) * 1.5;
        const ny = (h(x, y - 1) - h(x, y + 1)) * 1.5;
        const len = Math.hypot(nx, ny, 1);
        const i = (y * size + x) * 4;
        img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
        img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
        img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  grainTexture = new THREE.CanvasTexture(canvas);
  grainTexture.wrapS = grainTexture.wrapT = THREE.RepeatWrapping;
  grainTexture.repeat.set(10, 10);
  grainTexture.anisotropy = 8;
  return grainTexture;
}

function leatherFinish(root: THREE.Object3D) {
  const done = new Map<THREE.Material, THREE.Material>();
  root.traverse((o: THREE.Object3D) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const original = mesh.material as THREE.MeshStandardMaterial;
    const isLeather = LEATHER_MATERIALS.has(original.name);
    const isSatin = SATIN_ONLY.has(original.name);
    if (!isLeather && !isSatin) return;

    let next = done.get(original);
    if (!next) {
      if (isLeather) {
        next = new THREE.MeshPhysicalMaterial({
          name: original.name,
          map: original.map ? recolourLeather(original.map) : null,
          aoMap: original.aoMap,
          metalness: 0,
          roughness: 0.58,
          normalMap: leatherGrain(),
          normalScale: new THREE.Vector2(0.35, 0.35),
          // waxed leather: a soft, wide sheen on top
          clearcoat: 0.18,
          clearcoatRoughness: 0.45,
          sheen: 0.2,
          sheenRoughness: 0.6,
          sheenColor: new THREE.Color("#e0928a"), // warm red, so the sheen stays leather-coloured
          envMapIntensity: 0.45,
        });
      } else {
        const m = original.clone();
        m.roughness = 2.2; // multiplies the texture's roughness: glossy → satin
        m.metalness = 0;
        m.envMapIntensity = 0.35;
        next = m;
      }
      done.set(original, next);
    }
    mesh.material = next;
  });
}

function darkenInterior(root: THREE.Object3D) {
  const done = new Map<THREE.Material, THREE.Material>();
  root.traverse((o: THREE.Object3D) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const original = mesh.material as THREE.MeshStandardMaterial;
    if (!INTERIOR_MATERIALS.has(original.name)) return;
    let dark = done.get(original);
    if (!dark) {
      const m = original.clone(); // cached GLTF material stays untouched
      m.color = new THREE.Color(INTERIOR_TINT);
      m.roughness = 0.9; // soft, velvet-like
      m.envMapIntensity = 0.5;
      dark = m;
      done.set(original, m);
    }
    mesh.material = dark;
  });
}

export const BAG_TISSUE = "bag_with_gift_paper_paper_n3d_2";

export const BOX_HEIGHT = 0.95; // world units, closed trunk incl. handle
export const BAG_HEIGHT = 1.15;

export type BottleRig = {
  name: string;
  /** Animated by the scroll timeline (trunk cm space). */
  pivot: THREE.Object3D;
  /** Idle float, driven per frame. */
  bob: THREE.Object3D;
  /** Exact resting pose inside the trunk. */
  home: { position: THREE.Vector3; rotation: THREE.Euler; scale: THREE.Vector3 };
};

export type TrunkRig = {
  model: THREE.Object3D;
  /** The model's RootNode: trunk centimetre space. */
  root: THREE.Object3D;
  /** Materials of the thin line of light leaking from under the closed lid. */
  seam: THREE.MeshBasicMaterial[];
  lid: THREE.Object3D;
  front: THREE.Object3D;
  bottles: BottleRig[];
};

export type BagRig = {
  model: THREE.Object3D;
};

function component(
  a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  i: number,
  c: number
) {
  if (c === 0) return a.getX(i);
  if (c === 1) return a.getY(i);
  if (c === 2) return a.getZ(i);
  return a.getW(i);
}

function subsetGeometry(geo: THREE.BufferGeometry, triangles: number[]) {
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes) as [
    string,
    THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  ][]) {
    const size = attr.itemSize;
    const array = new Float32Array(triangles.length * 3 * size);
    triangles.forEach((t, i) => {
      for (let k = 0; k < 3; k++) {
        for (let c = 0; c < size; c++) {
          array[(i * 3 + k) * size + c] = component(attr, t + k, c);
        }
      }
    });
    out.setAttribute(name, new THREE.BufferAttribute(array, size));
  }
  return out;
}

/** Split the corner-ball mesh so the balls on the lid move with it. */
function splitCornerBalls(root: THREE.Object3D, lid: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  root.traverse((o: THREE.Object3D) => {
    const mesh = o as THREE.Mesh;
    if (
      mesh.isMesh &&
      (o.name === TRUNK.cornerBalls || o.name.startsWith(`${TRUNK.cornerBalls}_`))
    ) {
      meshes.push(mesh);
    }
  });

  const toRoot = new THREE.Matrix4();
  const v = new THREE.Vector3();

  for (const mesh of meshes) {
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const pos = source.getAttribute("position");
    toRoot.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);

    const lidTris: number[] = [];
    const bodyTris: number[] = [];
    for (let t = 0; t + 2 < pos.count; t += 3) {
      let y = 0;
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, t + k).applyMatrix4(toRoot);
        y += v.y;
      }
      (y / 3 > TRUNK.lidBallsAboveY ? lidTris : bodyTris).push(t);
    }
    if (!lidTris.length || !mesh.parent) continue;

    // New geometries, so the cached GLTF stays untouched.
    const lidBalls = new THREE.Mesh(subsetGeometry(source, lidTris), mesh.material);
    lidBalls.position.copy(mesh.position);
    lidBalls.quaternion.copy(mesh.quaternion);
    lidBalls.scale.copy(mesh.scale);
    mesh.parent.add(lidBalls);
    lidBalls.updateMatrixWorld(true);
    lid.attach(lidBalls);

    mesh.geometry = subsetGeometry(source, bodyTris);
  }
}

/** Scale to a fixed height, centre on X/Z and stand it on y = 0. */
function normalise(object: THREE.Object3D, height: number) {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const s = height / size.y;
  object.scale.multiplyScalar(s);
  object.position.set(-center.x * s, -bounds.min.y * s, -center.z * s);
  object.updateMatrixWorld(true);
}

/**
 * A thin line of warm light where the lid meets the front panel, as if
 * the trunk were lit from inside. It fades out once the lid opens.
 * Placed in RootNode space (cm), just in front of the closed seam.
 */
function addSeamLight(root: THREE.Object3D) {
  const line = new THREE.MeshBasicMaterial({
    color: "#ffd9a0",
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const lineMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 0.09), line);
  lineMesh.position.set(0, 9.25, 4.47);
  lineMesh.renderOrder = 8;

  // soft halo around the line
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "rgba(255,190,110,0)");
    g.addColorStop(0.5, "rgba(255,190,110,0.85)");
    g.addColorStop(1, "rgba(255,190,110,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 64);
    const fade = ctx.createLinearGradient(0, 0, 256, 0);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(0.15, "rgba(0,0,0,0)");
    fade.addColorStop(0.85, "rgba(0,0,0,0)");
    fade.addColorStop(1, "rgba(0,0,0,1)");
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 256, 64);
  }
  const haloTexture = new THREE.CanvasTexture(canvas);
  const halo = new THREE.MeshBasicMaterial({
    map: haloTexture,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const haloMesh = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 2.4), halo);
  haloMesh.position.set(0, 9.25, 4.49);
  haloMesh.renderOrder = 8;

  root.add(lineMesh, haloMesh);
  return [line, halo];
}

export function buildTrunk(source: THREE.Object3D): TrunkRig {
  const model = source.clone(true);
  model.updateMatrixWorld(true);

  const root = model.getObjectByName(TRUNK.root) ?? model;

  const makePivot = (name: string, at: THREE.Vector3, parent: THREE.Object3D = root) => {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.copy(at);
    parent.add(pivot);
    pivot.updateMatrixWorld(true);
    return pivot;
  };

  const gather = (pivot: THREE.Object3D, names: readonly string[]) => {
    for (const name of names) {
      const part = root.getObjectByName(name);
      if (part) pivot.attach(part);
      else console.warn(`ZEESH: part "${name}" not found in trunk model`);
    }
  };

  const lid = makePivot("ZEESH_lid", TRUNK.lidHinge);
  gather(lid, TRUNK.lidParts);

  const clasp = makePivot("ZEESH_clasp", new THREE.Vector3(), lid);
  gather(clasp, TRUNK.claspParts);
  // Express the closed-pose offset in the lid's own (rotating) frame.
  clasp.position.copy(TRUNK.claspOffset).applyEuler(new THREE.Euler(-TRUNK.lidClosed, 0, 0));
  clasp.visible = TRUNK.showClasp;
  splitCornerBalls(root, lid);

  const front = makePivot("ZEESH_front", TRUNK.frontHinge);
  gather(front, TRUNK.frontParts);
  front.scale.x = TRUNK.frontWiden;

  // Each bottle gets a pivot at its own centre (so it turns on its own axis)
  // and an inner "bob" group for the idle float.
  const bottles: BottleRig[] = TRUNK.bottles.map(({ node, name }) => {
    const bottleNode = root.getObjectByName(node);
    if (!bottleNode) throw new Error(`ZEESH: bottle "${node}" not found in trunk model`);
    const center = new THREE.Box3().setFromObject(bottleNode).getCenter(new THREE.Vector3());
    root.worldToLocal(center);
    const pivot = makePivot(`ZEESH_bottle_${name}`, center);
    const bob = makePivot(`ZEESH_bottle_${name}_bob`, new THREE.Vector3(), pivot);
    bob.attach(bottleNode);
    return {
      name,
      pivot,
      bob,
      home: {
        position: pivot.position.clone(),
        rotation: pivot.rotation.clone(),
        scale: pivot.scale.clone(),
      },
    };
  });

  darkenInterior(model);
  leatherFinish(model);
  const seam = addSeamLight(root);

  // Start closed.
  lid.rotation.x = TRUNK.lidClosed;
  lid.position.copy(TRUNK.lidHinge).add(TRUNK.lidClosedOffset);
  front.rotation.x = TRUNK.frontClosed;

  const wrapper = new THREE.Group();
  wrapper.add(model);
  normalise(model, BOX_HEIGHT);

  return { model: wrapper, root, seam, lid, front, bottles };
}

export function buildBag(source: THREE.Object3D): BagRig {
  const model = source.clone(true);
  const wrapper = new THREE.Group();
  wrapper.add(model);
  normalise(model, BAG_HEIGHT);

  // The bag is shown empty and clean: no tissue paper.
  const tissue = model.getObjectByName(BAG_TISSUE);
  if (tissue) tissue.visible = false;

  model.traverse((o: THREE.Object3D) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
    // The bag walls are modelled as an outer and an inner layer of paper a hair
    // apart, but the GLB marks them double-sided. Drawing both sides makes the
    // inner layer flicker through the outer one as the bag moves. Each layer's
    // front side already faces the right way (outside out, inside in).
    mat.side = THREE.FrontSide;
    mat.envMapIntensity = 1.4; // let the black card catch the studio reflections
    mesh.material = mat;
  });

  return { model: wrapper };
}
