import {
  Box3,
  Color,
  Euler,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from "three";

/* ------------------------------------------------------------------ */
/* Scene scale and timeline (seconds)                                  */
/* ------------------------------------------------------------------ */

/** Length of the car, in scene units, once normalised. */
export const CAR_LENGTH = 4.5;
/** 0–1: how far the parts fly apart (0.7 = clear but balanced). */
export const EXPLODE_STRENGTH = 0.7;

/*
 * 4.0 s in all:
 *   0.0–1.1  every part flies out, the camera eases back;
 *   1.1–3.24 the parts snap home one by one (roof last);
 *   ~3.24    light flash, the camera settles;
 *   4.0      controls handed to the visitor.
 */
/** Every part flies out together until this time. */
export const T_EXPLODE_END = 1.1;
/** Each part snaps home in this long… */
export const RETURN_SECONDS = 0.38;
/** …starting this long after the part before it. */
export const RETURN_GAP = 0.16;
/** The struts follow the tailgate by this much (same step). */
const STRUT_LAG = 0.06;
/** Parts waiting their turn keep drifting out slightly, never frozen. */
const HOLD_DRIFT = 0.05;
/** Camera settled, controls handed to the visitor. */
export const T_INTRO_END = 4.0;

/** Doors open to this angle (rad, 58°). */
export const DOOR_OPEN_ANGLE = (58 * Math.PI) / 180;

/* ------------------------------------------------------------------ */
/* Easing                                                              */
/* ------------------------------------------------------------------ */

export const easeOutQuart = (x: number) => 1 - (1 - x) ** 4;
export const easeOutCubic = (x: number) => 1 - (1 - x) ** 3;
export const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/* ------------------------------------------------------------------ */
/* Normalising the model                                               */
/* ------------------------------------------------------------------ */

/**
 * The Sketchfab export nests several scales (down to 0.0001) and rotations.
 * Put the car in a clean frame instead: front towards +Z, longest side
 * CAR_LENGTH, centred on X/Z, tyres resting on y = 0. With the front at +Z
 * and up at +Y, the car's left side is +X.
 */
export function normalizeCar(scene: Object3D) {
  scene.position.set(0, 0, 0);
  scene.rotation.set(0, 0, 0);
  scene.scale.setScalar(1);
  scene.updateMatrixWorld(true);

  const box = new Box3().setFromObject(scene, true);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());

  // The car's length runs along the longer horizontal side; its front is
  // the end away from the tailgate (`weimen`).
  const axis = size.x > size.z ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1);
  const tailgate = scene.getObjectByName("weimen");
  if (tailgate) {
    const tail = new Box3().setFromObject(tailgate).getCenter(new Vector3());
    if (tail.dot(axis) > center.dot(axis)) axis.negate();
  }
  scene.rotation.y = -Math.atan2(axis.x, axis.z);
  scene.scale.setScalar(CAR_LENGTH / Math.max(size.x, size.z));
  scene.updateMatrixWorld(true);

  const placed = new Box3().setFromObject(scene, true);
  const placedCenter = placed.getCenter(new Vector3());
  scene.position.set(-placedCenter.x, -placed.min.y, -placedCenter.z);
  scene.updateMatrixWorld(true);
}

/* ------------------------------------------------------------------ */
/* The exploded parts                                                  */
/* ------------------------------------------------------------------ */

type PartKind =
  | "door"
  | "tailgate"
  | "roof"
  | "wheel"
  | "strut"
  | "interior"
  | "body";

/** Real groups of the GLB (the second wheel of each pair is named `_1`). */
const PART_PATTERN =
  /^(zhumen0[12]|houmen0[34]|weimen|tianchuan|lungu0[12]|chengan0[12]|neishi|waiguan)(?:_\d+)?$/;

const KIND_BY_GROUP: Record<string, PartKind> = {
  zhumen01: "door", // front left
  zhumen02: "door", // front right
  houmen03: "door", // rear left
  houmen04: "door", // rear right
  weimen: "tailgate",
  chengan01: "strut", // tailgate gas struts
  chengan02: "strut",
  tianchuan: "roof", // panoramic roof
  lungu01: "wheel",
  lungu02: "wheel",
  neishi: "interior",
  waiguan: "body",
};

type Motion = {
  /** Direction in the normalised scene frame (x left, y up, z front). */
  dir: [number, number, number];
  /** Distance at full strength; scaled by EXPLODE_STRENGTH. */
  dist: number;
  /** Air rotation (rad, scene axes) about the part's own centre. */
  rot: [number, number, number];
};

/** Distances × 0.7 land between 1.5 and 2.8 units. */
function motionFor(kind: PartKind, side: number, isFront: boolean): Motion {
  switch (kind) {
    case "door":
      return {
        dir: [side, 0.22, isFront ? 0.18 : -0.18],
        dist: isFront ? 3.3 : 3.0,
        rot: [0, -side * 0.24, side * 0.12],
      };
    case "tailgate":
      return { dir: [0, 0.45, -1], dist: 3.4, rot: [0.26, 0, 0] };
    case "strut":
      // Out with the tailgate they hold, splayed a little to their side.
      return { dir: [side * 0.35, 0.55, -1], dist: 2.6, rot: [0.2, 0, side * 0.16] };
    case "roof":
      return { dir: [0, 1, 0], dist: 4.0, rot: [-0.14, 0, 0.12] };
    case "wheel":
      return { dir: [side, 0.06, 0], dist: 2.7, rot: [0.28, 0, -side * 0.18] };
    case "body":
      // The shell lifts straight up, uncovering the cabin.
      return { dir: [0, 1, 0], dist: 2.15, rot: [0.12, 0, 0] };
    case "interior":
      // The cabin slides out of the open back, then in again under the shell.
      return { dir: [0, 0.15, -1], dist: 2.2, rot: [0, 0.12, 0] };
  }
}

export type RigPart = {
  object: Object3D;
  /** +1 on the car's +X side, −1 on the other. */
  side: number;
  /**
   * Doors only: a point on the vertical hinge axis (see `findHinge`; the
   * GLB's door origins are nowhere near the hinges).
   */
  hinge: Vector3 | null;
  /** GLB group name without the `_1` suffix. */
  group: string;
  kind: PartKind;
  motion: Motion;
  /** When this part starts back (s, intro time). */
  returnStart: number;
  /** World-space centre of the part when assembled. */
  center: Vector3;
  baseWorld: Matrix4;
  parentInverse: Matrix4;
  basePosition: Vector3;
  baseQuaternion: Quaternion;
  baseScale: Vector3;
  atRest: boolean;
};

export type CarRig = {
  parts: RigPart[];
  /** The last part is home: time of the light flash. */
  assembledAt: number;
  /** Light materials (`emiss`) that flash when the car closes. */
  flash: { material: MeshStandardMaterial; baseIntensity: number; baseEmissive: Color }[];
};

/**
 * Assembly, one part after another: shell then cabin, the four wheels,
 * the doors (front left, front right, rear left, rear right), the tailgate
 * with its struts, and the panoramic roof last.
 */
function scheduleParts(parts: RigPart[]) {
  const byGroup = (name: string) => parts.filter((p) => p.group === name);
  // "Left" as the GLB names it: the side the front-left door is on.
  const leftDoor = byGroup("zhumen01")[0];
  const left = leftDoor ? Math.sign(leftDoor.center.x) || 1 : 1;
  const wheels = parts
    .filter((p) => p.kind === "wheel")
    .sort((a, b) => {
      const axle = Math.sign(b.center.z) - Math.sign(a.center.z); // front first
      return axle !== 0 ? axle : b.center.x * left - a.center.x * left; // left first
    });

  const steps: RigPart[][] = [
    byGroup("waiguan"),
    byGroup("neishi"),
    ...wheels.map((wheel) => [wheel]),
    byGroup("zhumen01"),
    byGroup("zhumen02"),
    byGroup("houmen03"),
    byGroup("houmen04"),
    [...byGroup("weimen"), ...byGroup("chengan01"), ...byGroup("chengan02")],
    byGroup("tianchuan"),
  ].filter((step) => step.length > 0);

  let assembledAt = T_EXPLODE_END;
  steps.forEach((step, index) => {
    const start = T_EXPLODE_END + index * RETURN_GAP;
    for (const part of step) {
      part.returnStart = start + (part.kind === "strut" ? STRUT_LAG : 0);
      assembledAt = Math.max(assembledAt, part.returnStart + RETURN_SECONDS);
    }
  });
  // Anything not named in the order comes back with the last step.
  for (const part of parts) {
    if (!steps.some((step) => step.includes(part))) {
      part.returnStart = assembledAt - RETURN_SECONDS;
    }
  }
  return assembledAt;
}

type StoredBase = { p: Vector3; q: Quaternion; s: Vector3 };

/* Where the hinge sits, as fractions of the door's own box. */
/** Front slice: the first 9 % of the door's length. */
const HINGE_SLICE_LENGTH = 0.09;
/** Height band 20–55 %: below the mirror and window frame, above the sill. */
const HINGE_SLICE_BOTTOM = 0.2;
const HINGE_SLICE_TOP = 0.55;
/** Pull the axis back from the front edge… */
const HINGE_BACK_INSET = 0.025;
/** …and in from the outer skin, to where the metal hinge sits. */
const HINGE_SIDE_INSET = 0.03;

const _vertex = new Vector3();

/**
 * The hinge axis of a door, from its actual vertices: only the points in a
 * thin front slice, mid-height, count, so the wing mirror (front doors)
 * and the flared body line (rear doors) cannot push the axis outwards and
 * open a gap at the pillar. Front is +Z; `side` is the door's ±X side.
 */
function findHinge(door: Object3D, bounds: Box3, side: number): Vector3 {
  const length = bounds.max.z - bounds.min.z;
  const height = bounds.max.y - bounds.min.y;
  const sliceStart = bounds.max.z - length * HINGE_SLICE_LENGTH;
  const bandLow = bounds.min.y + height * HINGE_SLICE_BOTTOM;
  const bandHigh = bounds.min.y + height * HINGE_SLICE_TOP;

  let front = -Infinity;
  let outer = -Infinity; // furthest out, measured along `side`
  door.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const positions = object.geometry.getAttribute("position");
    if (!positions) return;
    for (let i = 0; i < positions.count; i++) {
      _vertex.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
      if (_vertex.z < sliceStart || _vertex.y < bandLow || _vertex.y > bandHigh) continue;
      front = Math.max(front, _vertex.z);
      outer = Math.max(outer, _vertex.x * side);
    }
  });

  if (!Number.isFinite(front)) {
    // No geometry in the slice (should not happen): fall back to the box.
    front = bounds.max.z;
    outer = side > 0 ? bounds.max.x : -bounds.min.x;
  }
  return new Vector3(
    (outer - HINGE_SIDE_INSET) * side,
    (bandLow + bandHigh) / 2,
    front - HINGE_BACK_INSET
  );
}

/** Find the part groups, record their assembled transforms, and schedule them. */
export function buildRig(scene: Object3D): CarRig {
  const found: { object: Object3D; group: string }[] = [];
  scene.traverse((object) => {
    const match = PART_PATTERN.exec(object.name);
    if (!match) return;
    // Skip a match nested inside a part already taken.
    for (let a = object.parent; a; a = a.parent) {
      if (found.some((f) => f.object === a)) return;
    }
    found.push({ object, group: match[1] });
  });

  // useGLTF caches the scene: restore any transform an earlier mount left.
  for (const { object } of found) {
    const stored = object.userData.rigBase as StoredBase | undefined;
    if (stored) {
      object.position.copy(stored.p);
      object.quaternion.copy(stored.q);
      object.scale.copy(stored.s);
    } else {
      object.userData.rigBase = {
        p: object.position.clone(),
        q: object.quaternion.clone(),
        s: object.scale.clone(),
      } satisfies StoredBase;
    }
  }
  scene.updateMatrixWorld(true);

  const parts: RigPart[] = found.map(({ object, group }) => {
    const kind = KIND_BY_GROUP[group];
    const bounds = new Box3().setFromObject(object, true);
    const center = bounds.getCenter(new Vector3());
    const side = center.x >= 0 ? 1 : -1;
    const parent = object.parent ?? scene;
    const hinge = kind === "door" ? findHinge(object, bounds, side) : null;
    return {
      object,
      side,
      hinge,
      group,
      kind,
      motion: motionFor(kind, side, center.z > 0),
      returnStart: T_EXPLODE_END,
      center,
      baseWorld: object.matrixWorld.clone(),
      parentInverse: parent.matrixWorld.clone().invert(),
      basePosition: object.position.clone(),
      baseQuaternion: object.quaternion.clone(),
      baseScale: object.scale.clone(),
      atRest: true,
    };
  });
  const assembledAt = scheduleParts(parts);

  const flash: CarRig["flash"] = [];
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (
        material instanceof MeshStandardMaterial &&
        material.name === "emiss" &&
        !flash.some((f) => f.material === material)
      ) {
        flash.push({
          material,
          baseIntensity: material.emissiveIntensity,
          baseEmissive: material.emissive.clone(),
        });
      }
    }
  });

  return { parts, assembledAt, flash };
}

const _matrix = new Matrix4();
const _rotation = new Matrix4();
const _toOrigin = new Matrix4();
const _euler = new Euler();
const _offset = new Vector3();

/**
 * Move a part `amount` (0 assembled → 1 fully apart) along its scene-frame
 * direction. The offset and rotation are built in world space, about the
 * part's centre, then brought into the parent's (tiny-scaled) local space,
 * so every part travels the same real distance.
 */
export function applyPart(part: RigPart, amount: number) {
  const { object } = part;
  if (amount <= 0.0001 || part.motion.dist === 0) {
    if (!part.atRest) {
      object.position.copy(part.basePosition);
      object.quaternion.copy(part.baseQuaternion);
      object.scale.copy(part.baseScale);
      part.atRest = true;
    }
    return;
  }
  part.atRest = false;
  const { dir, dist, rot } = part.motion;
  _offset
    .set(dir[0], dir[1], dir[2])
    .normalize()
    .multiplyScalar(dist * EXPLODE_STRENGTH * amount)
    .add(part.center);
  _euler.set(rot[0] * amount, rot[1] * amount, rot[2] * amount);
  _matrix
    .makeTranslation(_offset)
    .multiply(_rotation.makeRotationFromEuler(_euler))
    .multiply(_toOrigin.makeTranslation(-part.center.x, -part.center.y, -part.center.z))
    .multiply(part.baseWorld)
    .premultiply(part.parentInverse);
  _matrix.decompose(object.position, object.quaternion, object.scale);
}

const _yaw = new Matrix4();

/**
 * Swing a door `openness` (0 closed → 1 open) about its hinge: a vertical
 * axis through `part.hinge`, turned so the rear edge goes outwards.
 */
export function applyDoor(part: RigPart, openness: number) {
  const { object, hinge } = part;
  if (!hinge) return;
  if (openness <= 0.0001) {
    applyPart(part, 0);
    return;
  }
  part.atRest = false;
  _matrix
    .makeTranslation(hinge)
    .multiply(_yaw.makeRotationY(-part.side * DOOR_OPEN_ANGLE * openness))
    .multiply(_toOrigin.makeTranslation(-hinge.x, -hinge.y, -hinge.z))
    .multiply(part.baseWorld)
    .premultiply(part.parentInverse);
  _matrix.decompose(object.position, object.quaternion, object.scale);
}

/** Slow outward drift while a part waits its turn (1 → 1 + HOLD_DRIFT). */
function holdAmount(t: number) {
  return 1 + HOLD_DRIFT * (1 - Math.exp(-(t - T_EXPLODE_END) * 1.2));
}

/** Explode amount of a part at intro time `t`. */
export function introAmount(part: RigPart, t: number) {
  if (t <= 0) return 0;
  if (t < T_EXPLODE_END) return easeOutQuart(t / T_EXPLODE_END);
  if (t < part.returnStart) return holdAmount(t);
  const progress = (t - part.returnStart) / RETURN_SECONDS;
  if (progress >= 1) return 0;
  return holdAmount(part.returnStart) * (1 - easeOutCubic(progress));
}

export function applyIntro(rig: CarRig, introTime: number) {
  for (const part of rig.parts) applyPart(part, introAmount(part, introTime));
}

export function resetRig(rig: CarRig | null) {
  if (!rig) return;
  for (const part of rig.parts) applyPart(part, 0);
  applyFlash(rig, 0);
}

/** Envelope of the light flash / floor ring, `s` seconds after closing. */
export const FLASH_SECONDS = 0.8;
export function flashEnvelope(s: number) {
  if (s < 0 || s > FLASH_SECONDS) return 0;
  return s < 0.1 ? s / 0.1 : Math.exp(-(s - 0.1) * 6);
}

const FLASH_COLOR = new Color("#fff4e0");

/** Headlight glow, 0 (normal) → 1 (peak). */
export function applyFlash(rig: CarRig, glow: number) {
  for (const { material, baseIntensity, baseEmissive } of rig.flash) {
    material.emissive.copy(baseEmissive).lerp(FLASH_COLOR, glow * 0.8);
    material.emissiveIntensity = baseIntensity + glow * 2.5;
  }
}

/* ------------------------------------------------------------------ */
/* Smooth paths                                                        */
/* ------------------------------------------------------------------ */

type Channel = { values: number[]; tangents: number[] };

/**
 * Monotone cubic (Fritsch–Carlson): smooth, no overshoot, settles at the
 * end. `fromRest` also starts it at zero speed.
 */
function buildChannel(times: number[], values: number[], fromRest: boolean): Channel {
  const n = values.length;
  const slopes = values.slice(0, -1).map((v, i) => (values[i + 1] - v) / (times[i + 1] - times[i]));
  const tangents = new Array<number>(n).fill(0);
  tangents[0] = fromRest ? 0 : slopes[0];
  for (let i = 1; i < n - 1; i++) {
    tangents[i] = slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2;
  }
  tangents[n - 1] = 0;
  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const a = tangents[i] / slopes[i];
    const b = tangents[i + 1] / slopes[i];
    const h = Math.hypot(a, b);
    if (h > 3) {
      tangents[i] = (3 / h) * a * slopes[i];
      tangents[i + 1] = (3 / h) * b * slopes[i];
    }
  }
  return { values, tangents };
}

function sampleChannel(times: number[], channel: Channel, t: number) {
  const last = times.length - 1;
  if (t <= times[0]) return channel.values[0];
  if (t >= times[last]) return channel.values[last];
  let i = 0;
  while (t > times[i + 1]) i++;
  const h = times[i + 1] - times[i];
  const s = (t - times[i]) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  return (
    (2 * s3 - 3 * s2 + 1) * channel.values[i] +
    (s3 - 2 * s2 + s) * h * channel.tangents[i] +
    (-2 * s3 + 3 * s2) * channel.values[i + 1] +
    (s3 - s2) * h * channel.tangents[i + 1]
  );
}

/** A smooth path through keyed values (one channel per value). */
function createPath<K extends string>(keys: ({ t: number } & Record<K, number>)[], names: K[], fromRest: boolean) {
  const times = keys.map((k) => k.t);
  const channels = names.map((name) => buildChannel(times, keys.map((k) => k[name]), fromRest));
  const duration = times[times.length - 1];
  return {
    duration,
    sample(t: number): Record<K, number> {
      const time = clamp01(t / duration) * duration;
      const out = {} as Record<K, number>;
      names.forEach((name, i) => {
        out[name] = sampleChannel(times, channels[i], time);
      });
      return out;
    },
  };
}

const deg = (radians: number) => (radians * 180) / Math.PI;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/* ------------------------------------------------------------------ */
/* Intro camera                                                        */
/* ------------------------------------------------------------------ */

/**
 * The intro never leaves the front-left three-quarter view: the front
 * points to the lower left of the frame and the car's left side (+X) shows.
 * Azimuth is in degrees from the front (+Z) towards the left (+X); elevation
 * in degrees above the target; the path only dollies out and in, drifting
 * a few degrees around FINAL_AZIMUTH.
 */
type CameraPose = {
  az: number;
  el: number;
  dist: number;
  ty: number;
  /** Look-at point off the vertical axis (default 0). */
  tx?: number;
  tz?: number;
};

const FINAL_AZIMUTH = 38;

const INTRO_KEYS: ({ t: number } & CameraPose)[] = [
  { t: 0.0, az: FINAL_AZIMUTH - 4, el: 15, dist: 7.4, ty: 0.75 }, // close start
  { t: 0.9, az: FINAL_AZIMUTH - 7, el: 17, dist: 11.6, ty: 1.65 }, // eases back over the burst
  { t: 1.7, az: FINAL_AZIMUTH - 5, el: 17.5, dist: 11.4, ty: 1.5 }, // near still
  { t: 3.3, az: FINAL_AZIMUTH + 5, el: 18, dist: 9.6, ty: 1.0 }, // slow drift as it closes
  { t: T_INTRO_END, az: FINAL_AZIMUTH, el: 17, dist: 8.2, ty: 0.72 }, // dolly in, settle
];

/** The hero view on a wide (16:9) stage. */
const WIDE_HERO: CameraPose = INTRO_KEYS[INTRO_KEYS.length - 1];

/**
 * The hero view on a phone's portrait stage (framed as 4:3 across): close,
 * the car filling ~90 % of the width, and aimed a little off the axis so
 * it sits centred. The visitor can zoom out from here.
 */
const COMPACT_HERO: CameraPose = { ...WIDE_HERO, dist: 5.68, ty: 0.55, tx: -0.15, tz: 0.35 };

/**
 * Camera framing for the stage's shape (width / height), between 16:9
 * and 4:3: the hero view where the intro and the door tour come to rest,
 * and how much wider the tour orbit must be to keep the whole car in a
 * narrower frame.
 */
export type Framing = { hero: CameraPose; tourScale: number };

let lastFraming: { aspect: number; framing: Framing } | null = null;

export function framingFor(aspect: number): Framing {
  if (lastFraming?.aspect === aspect) return lastFraming.framing;
  const k = clamp01((16 / 9 - aspect) / (16 / 9 - 4 / 3)); // 0 wide … 1 compact
  const framing: Framing = {
    hero: {
      az: WIDE_HERO.az,
      el: WIDE_HERO.el,
      dist: lerp(WIDE_HERO.dist, COMPACT_HERO.dist, k),
      ty: lerp(WIDE_HERO.ty, COMPACT_HERO.ty, k),
      tx: lerp(0, COMPACT_HERO.tx!, k),
      tz: lerp(0, COMPACT_HERO.tz!, k),
    },
    tourScale: lerp(1.02, 1.26, k),
  };
  lastFraming = { aspect, framing };
  return framing;
}

const introPath = createPath(INTRO_KEYS, ["az", "el", "dist", "ty"], false);

/** Camera position and target for a pose. */
export function poseToVectors(pose: CameraPose, position: Vector3, target: Vector3) {
  target.set(pose.tx ?? 0, pose.ty, pose.tz ?? 0);
  const az = rad(pose.az);
  const el = rad(pose.el);
  const radius = pose.dist * Math.cos(el);
  position.set(
    target.x + radius * Math.sin(az),
    pose.ty + pose.dist * Math.sin(el),
    target.z + radius * Math.cos(az)
  );
}

/** The intro is keyed for 16:9; its last beat settles onto `framing`'s hero view. */
export function sampleCamera(t: number, position: Vector3, target: Vector3, framing: Framing) {
  const pose: CameraPose = introPath.sample(t);
  const settle = smooth((t - 3.3) / (T_INTRO_END - 3.3));
  const hero = framing.hero;
  pose.dist += (hero.dist - WIDE_HERO.dist) * settle;
  pose.ty += (hero.ty - WIDE_HERO.ty) * settle;
  pose.tx = (hero.tx ?? 0) * settle;
  pose.tz = (hero.tz ?? 0) * settle;
  poseToVectors(pose, position, target);
}

/* ------------------------------------------------------------------ */
/* Door tour: one continuous 360° orbit that opens the doors in turn    */
/* ------------------------------------------------------------------ */

/** Each door swings open in this long during the tour. */
export const TOUR_DOOR_SECONDS = 0.6;
/** The tour closes all four doors together, in this long. */
export const CLOSE_ALL_SECONDS = 0.6;

/**
 * The tour orbit is an ellipse round the car's vertical axis, matching its
 * long shape: the whole car and its open doors stay in frame (30° lens,
 * 16:9) at every angle, ~6 % from the edges. Side on it needs ~6.3, front
 * and back up to ~7.1. Open doors reach 1.97 units out (measured), so the
 * camera never comes near one.
 */
const TOUR_RADIUS_SIDE = 6.4;
const TOUR_RADIUS_END = 7.3;
/** Camera height on the tour: a standing adult's eye line, looking down a little. */
const TOUR_HEIGHT = 2.05;
/** Orbit speed (deg/s), held constant between the two short eases. */
const TOUR_SPEED = 60;
const TOUR_EASE_IN = 0.4;
const TOUR_EASE_OUT = 0.5;
/** Dolly from the visitor's view onto the orbit, and back onto the hero view. */
const TOUR_DOLLY_IN = 1.1;
const TOUR_DOLLY_OUT = 1.4;
/** A view the visitor turned far round can make a long sweep: cap its length. */
const TOUR_MAX_SECONDS = 8.5;
/** Seat height the camera looks at through each door. */
const CABIN_EYE_Y = 0.92;
/**
 * Camera azimuth (deg) just behind each door, in tour order: driver, rear
 * left, rear right, passenger. A door starts opening TOUR_DOOR_SECONDS
 * before the camera gets there, so it is fully open as the camera slides
 * in behind it.
 */
const BEHIND_DOOR_AZ = [114, 138, 222, 246];
/** How far the look-at point leans from the car's centre into the cabin. */
const CABIN_LEAN = 0.5;

export type DoorTour = {
  duration: number;
  /** Doors in tour order with the time each starts to open. */
  doors: { part: RigPart; opensAt: number }[];
  sample: (t: number, position: Vector3, target: Vector3) => void;
};

/**
 * Doors in tour order, from their hinge positions in the normalised frame
 * (front +Z, left +X): driver (front left) → behind the driver (rear left)
 * → rear right → front passenger (front right).
 */
export function tourDoorOrder(rig: CarRig): RigPart[] {
  const doors = rig.parts.filter((part) => part.hinge);
  const front = (a: RigPart, b: RigPart) => b.hinge!.z - a.hinge!.z;
  const left = doors.filter((d) => d.hinge!.x > 0).sort(front);
  const right = doors.filter((d) => d.hinge!.x <= 0).sort(front);
  return [left[0], left[1], right[1], right[0]].filter(Boolean);
}

type Point = { tx: number; ty: number; tz: number };

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Radius of the tour ellipse at azimuth `angle` (rad). */
function tourRadius(angle: number) {
  const side = Math.sin(angle) / TOUR_RADIUS_SIDE;
  const end = Math.cos(angle) / TOUR_RADIUS_END;
  return 1 / Math.hypot(side, end);
}
const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

/** A point in the cabin seen through a door: the seats, or the wheel and dash. */
function cabinTarget(door: RigPart | undefined, isFront: boolean, center: Point): Point {
  if (!door) return center;
  const hinge = door.hinge!;
  const cabin = { tx: hinge.x * 0.4, ty: CABIN_EYE_Y, tz: hinge.z - (isFront ? 0.45 : 0.55) };
  return {
    tx: lerp(center.tx, cabin.tx, CABIN_LEAN),
    ty: lerp(center.ty, cabin.ty, CABIN_LEAN),
    tz: lerp(center.tz, cabin.tz, CABIN_LEAN),
  };
}

/**
 * Angle swept by `t`: a short ease in, constant speed, a short ease out.
 * The eases are velocity smoothsteps, so speed never jumps.
 */
function sweepProfile(sweep: number, duration: number) {
  const speed = sweep / (duration - (TOUR_EASE_IN + TOUR_EASE_OUT) / 2);
  const ramp = (u: number) => u * u * u - (u * u * u * u) / 2; // ∫ smoothstep
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= duration) return sweep;
    if (t < TOUR_EASE_IN) return speed * TOUR_EASE_IN * ramp(t / TOUR_EASE_IN);
    if (t > duration - TOUR_EASE_OUT) {
      return sweep - speed * TOUR_EASE_OUT * ramp((duration - t) / TOUR_EASE_OUT);
    }
    return speed * (TOUR_EASE_IN / 2 + t - TOUR_EASE_IN);
  };
}

/**
 * Plan the tour from wherever the camera is now: one unbroken orbit
 * (anticlockwise seen from above: left side → round the back → right side
 * → round the front) at a steady TOUR_SPEED, ending on the hero view. From
 * the hero view that is a full 360°, ~6.5 s. Each door opens as the camera
 * comes up to it; the look-at point leans into the cabin at each door.
 */
export function planDoorTour(
  rig: CarRig,
  startPosition: Vector3,
  startTarget: Vector3,
  framing: Framing
): DoorTour {
  const order = tourDoorOrder(rig);
  const [driver, rearLeft, rearRight, passenger] = order;

  const heroPosition = new Vector3();
  const heroTarget = new Vector3();
  poseToVectors(framing.hero, heroPosition, heroTarget);

  // End one turn past the hero azimuth; start within half a turn of it.
  const heroAz = deg(Math.atan2(heroPosition.x, heroPosition.z));
  const endAz = heroAz + 360;
  let startAz = deg(Math.atan2(startPosition.x, startPosition.z));
  startAz = heroAz + ((((startAz - heroAz + 180) % 360) + 360) % 360) - 180;
  const sweep = endAz - startAz;
  const duration = Math.min(TOUR_MAX_SECONDS, sweep / TOUR_SPEED + (TOUR_EASE_IN + TOUR_EASE_OUT) / 2);
  const sweptAt = sweepProfile(sweep, duration);
  const speed = sweep / (duration - (TOUR_EASE_IN + TOUR_EASE_OUT) / 2);

  /** When the camera reaches azimuth `az` (bisection; the sweep only grows). */
  const timeAt = (az: number) => {
    let lo = 0;
    let hi = duration;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (startAz + sweptAt(mid) < az) lo = mid;
      else hi = mid;
    }
    return hi;
  };

  // A door opens TOUR_DOOR_SECONDS before the camera is behind it; one the
  // camera has already passed (a view turned far round) opens at once.
  const doors: DoorTour["doors"] = order.map((part, i) => {
    let trigger = BEHIND_DOOR_AZ[i] - TOUR_DOOR_SECONDS * speed;
    while (trigger < startAz) trigger += 360;
    return { part, opensAt: trigger <= endAz ? timeAt(trigger) : i * 0.12 };
  });

  // Look-at point by azimuth: the car's centre between doors, leaning into
  // the cabin behind each one. Keyed over one turn from 60° and wrapped.
  const center: Point = { tx: 0, ty: CABIN_EYE_Y - 0.1, tz: -0.1 };
  const lookPath = createPath<"tx" | "ty" | "tz">(
    [
      { t: 60, ...center },
      { t: BEHIND_DOOR_AZ[0], ...cabinTarget(driver, true, center) },
      { t: BEHIND_DOOR_AZ[1], ...cabinTarget(rearLeft, false, center) },
      { t: 180, ...center },
      { t: BEHIND_DOOR_AZ[2], ...cabinTarget(rearRight, false, center) },
      { t: BEHIND_DOOR_AZ[3], ...cabinTarget(passenger, true, center) },
      { t: 300, ...center },
      { t: 420, ...center },
    ],
    ["tx", "ty", "tz"],
    false
  );

  const startRadius = Math.hypot(startPosition.x, startPosition.z);
  const heroRadius = Math.hypot(heroPosition.x, heroPosition.z);

  return {
    duration,
    doors,
    sample(t, position, target) {
      const az = startAz + sweptAt(t);
      const into = smooth(t / TOUR_DOLLY_IN);
      const out = smooth((t - (duration - TOUR_DOLLY_OUT)) / TOUR_DOLLY_OUT);
      const look = lookPath.sample(((((az - 60) % 360) + 360) % 360) + 60);

      const angle = rad(az);
      const orbit = tourRadius(angle) * framing.tourScale;
      const radius = lerp(lerp(startRadius, orbit, into), heroRadius, out);
      position.set(
        radius * Math.sin(angle),
        lerp(lerp(startPosition.y, TOUR_HEIGHT, into), heroPosition.y, out),
        radius * Math.cos(angle)
      );
      target.set(
        lerp(lerp(startTarget.x, look.tx, into), heroTarget.x, out),
        lerp(lerp(startTarget.y, look.ty, into), heroTarget.y, out),
        lerp(lerp(startTarget.z, look.tz, into), heroTarget.z, out)
      );
    },
  };
}
