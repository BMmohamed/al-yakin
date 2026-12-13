"use client";

import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import {
  AdditiveBlending,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PointLight,
  Spherical,
  Vector3,
} from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import {
  CLOSE_ALL_SECONDS,
  FLASH_SECONDS,
  TOUR_DOOR_SECONDS,
  T_INTRO_END,
  applyDoor,
  applyFlash,
  applyIntro,
  buildRig,
  easeInOutCubic,
  easeOutCubic,
  flashEnvelope,
  framingFor,
  normalizeCar,
  planDoorTour,
  poseToVectors,
  resetRig,
  sampleCamera,
  tourDoorOrder,
  type CarRig,
  type DoorTour,
  type RigPart,
} from "./carRig";
import { pickCarModelUrl } from "./modelUrls";

/** The model's geometry is Meshopt-compressed: bind three's decoder. */
const useMeshopt = false; // drei's own decoder is replaced by the one below
const bindMeshopt = (loader: { setMeshoptDecoder: (decoder: unknown) => unknown }) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
};

/** Vertical field of view (degrees) on 4:3 and wider stages. */
const BASE_FOV = 30;
/** The framing is fitted down to 4:3; narrower stages keep its width. */
const NARROWEST_FITTED_ASPECT = 4 / 3;

/**
 * Taller than 4:3 (the 3:4 phone stage): widen the vertical field so the
 * horizontal one stays as at 4:3. Same camera, same car width on screen,
 * just more room above and below it.
 */
function fovFor(aspect: number) {
  if (aspect >= NARROWEST_FITTED_ASPECT) return BASE_FOV;
  const halfWidth = Math.tan(((BASE_FOV / 2) * Math.PI) / 180) * NARROWEST_FITTED_ASPECT;
  return (2 * Math.atan(halfWidth / aspect) * 180) / Math.PI;
}

function setFov(camera: PerspectiveCamera, fov: number) {
  if (camera.fov === fov) return;
  camera.fov = fov;
  camera.updateProjectionMatrix();
}

function FitFieldOfView() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const aspect = useThree((state) => state.size.width / state.size.height);
  useLayoutEffect(() => setFov(camera, fovFor(aspect)), [camera, aspect]);
  return null;
}

const MIN_DISTANCE = 3.8;
const MAX_DISTANCE = 12;

export type HeroCarApi = {
  /** factor < 1 zooms in, > 1 zooms out. */
  zoom: (factor: number) => void;
  resetView: () => void;
  /** Restarts the intro, closing the doors first if they are open. */
  replayIntro: () => void;
  /**
   * Open: a steady ~6.5 s 360° orbit that opens each door as the camera
   * comes up to it, ending on the hero view. Shut: all four close together, no camera move.
   */
  setDoors: (open: boolean) => void;
};

/** Doors fully open: the warm cabin light at this intensity (candela). */
const CABIN_LIGHT_INTENSITY = 3.2;
/** A replay first shuts open doors this fast. */
const CLOSE_BEFORE_REPLAY_SECONDS = 0.4;

export type CarStageProps = {
  apiRef: RefObject<HeroCarApi | null>;
  /** False while the hero is off screen: rendering pauses. */
  active: boolean;
  /** Orbit / zoom allowed: false for the whole intro. */
  interactive: boolean;
  reducedMotion: boolean;
  /**
   * The stage is on screen (it replaced the still of the intro's first
   * frame). The intro holds on that frame until then.
   */
  revealed: boolean;
  onReady: () => void;
  /** The last part (the roof) is home, ~3.24 s. */
  onAssembled?: () => void;
  /** The camera has been handed to the visitor. */
  onIntroEnd: () => void;
  /** The visitor rotated or zoomed the car. */
  onInteract: () => void;
  /** The door tour is over (finished, or cut short): unlock the controls. */
  onTourEnd: () => void;
  onError: () => void;
};

/* ------------------------------------------------------------------ */

function CarModel({ rigRef }: { rigRef: RefObject<CarRig | null> }) {
  // Phones get the lighter textures. Chosen once: the page preloaded it.
  const [url] = useState(pickCarModelUrl);
  const { scene } = useGLTF(url, false, useMeshopt, bindMeshopt);

  useLayoutEffect(() => {
    normalizeCar(scene);
    const rig = buildRig(scene);
    rigRef.current = rig;
    return () => {
      resetRig(rig);
      rigRef.current = null;
    };
  }, [scene, rigRef]);

  return <primitive object={scene} />;
}

/**
 * Showroom lighting from local Lightformers (drei's HDR presets come from a
 * CDN the site's Content-Security-Policy blocks): soft top box, long side
 * strips for the reflections along the body, and a ring key light.
 */
function StudioLights() {
  return (
    <>
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} rotation-x={Math.PI / 2} position={[0, 6, 0]} scale={[12, 6, 1]} />
        <Lightformer intensity={1.4} position={[0, 4, -10]} scale={[14, 6, 1]} />
        <Lightformer intensity={1.6} rotation-y={Math.PI / 2} position={[-8, 1.6, 0]} scale={[24, 1.4, 1]} />
        <Lightformer intensity={1.6} rotation-y={-Math.PI / 2} position={[8, 1.6, 0]} scale={[24, 1.4, 1]} />
        <Lightformer form="ring" color="#fff6e6" intensity={5} position={[5, 4, 7]} scale={2.5} />
      </Environment>
      <ambientLight intensity={0.25} />
      <directionalLight position={[4, 7, 6]} intensity={1.1} color="#fff8ee" />
      {/* Soft cool rim from behind, to separate the roofline from the backdrop. */}
      <directionalLight position={[-3, 3.5, -7]} intensity={1.4} color="#dfe8ff" />
    </>
  );
}

/** Thin glow ring that sweeps across the floor as the car closes. */
function FloorRing({ ringRef }: { ringRef: RefObject<Mesh | null> }) {
  return (
    <mesh ref={ringRef} rotation-x={-Math.PI / 2} position-y={0.012} renderOrder={2} visible={false}>
      <ringGeometry args={[0.965, 1, 160]} />
      <meshBasicMaterial
        color="#fff1d6"
        transparent
        opacity={0}
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}

/**
 * Soft warm light inside the cabin, off until the doors open, so the seats
 * and dashboard read clearly. Always mounted (intensity 0 when shut) so
 * opening the doors never recompiles the materials' shaders.
 */
function CabinLight({ lightRef }: { lightRef: RefObject<PointLight | null> }) {
  return (
    <pointLight
      ref={lightRef}
      position={[0, 1.05, 0.05]}
      color="#ffe6c7"
      intensity={0}
      distance={3.2}
      decay={2}
    />
  );
}

/* ------------------------------------------------------------------ */

type DoorAnimation = {
  value: number;
  from: number;
  to: number;
  /** Negative while waiting to start. */
  elapsed: number;
  duration: number;
};

type Tween = {
  from: Spherical;
  to: Spherical;
  fromTarget: Vector3;
  toTarget: Vector3;
  elapsed: number;
  duration: number;
};

type StageState = {
  started: boolean;
  introActive: boolean;
  introTime: number;
  assembled: boolean;
  flashTime: number;
  tween: Tween | null;
  /** One animation per door that has moved. */
  doors: Map<RigPart, DoorAnimation>;
  tour: { plan: DoorTour; elapsed: number } | null;
  /** Replay asked while the doors were open: start once they are shut. */
  replayAfterDoors: boolean;
  /** The intro clock runs from the frame after the stage is first shown. */
  clockRunning: boolean;
};

const _position = new Vector3();
const _target = new Vector3();
const _offset = new Vector3();
const _spherical = new Spherical();

type DirectorProps = Omit<CarStageProps, "active" | "interactive" | "onError"> & {
  rigRef: RefObject<CarRig | null>;
  ringRef: RefObject<Mesh | null>;
  cabinLightRef: RefObject<PointLight | null>;
};

/**
 * Runs the intro (T_INTRO_END s), then hands the camera to OrbitControls;
 * takes it back only for the door tour.
 */
function Director({
  rigRef,
  ringRef,
  cabinLightRef,
  apiRef,
  reducedMotion,
  revealed,
  onReady,
  onAssembled,
  onIntroEnd,
  onInteract,
  onTourEnd,
}: DirectorProps) {
  const get = useThree((state) => state.get);
  const controlsReady = useThree((state) => Boolean(state.controls));

  const stateRef = useRef<StageState>({
    started: false,
    introActive: false,
    introTime: 0,
    assembled: false,
    flashTime: -1,
    tween: null,
    doors: new Map(),
    tour: null,
    replayAfterDoors: false,
    clockRunning: false,
  });

  // Latest callbacks, without restarting effects when they change.
  const callbacks = useRef({ onReady, onAssembled, onIntroEnd, onInteract, onTourEnd });
  const revealedRef = useRef(revealed);
  useEffect(() => {
    callbacks.current = { onReady, onAssembled, onIntroEnd, onInteract, onTourEnd };
    revealedRef.current = revealed;
  });

  useEffect(() => {
    const s = stateRef.current;
    const view = () => {
      const { camera, controls } = get();
      return { camera: camera as PerspectiveCamera, controls: controls as OrbitControlsImpl | null };
    };

    const startTween = (toPosition: Vector3, toTarget: Vector3, duration: number) => {
      const { camera, controls } = view();
      if (!controls) return;
      const from = new Spherical().setFromVector3(_offset.subVectors(camera.position, controls.target));
      const to = new Spherical().setFromVector3(_offset.subVectors(toPosition, toTarget));
      // Turn the short way round.
      while (to.theta - from.theta > Math.PI) to.theta -= Math.PI * 2;
      while (to.theta - from.theta < -Math.PI) to.theta += Math.PI * 2;
      s.tween = {
        from,
        to,
        fromTarget: controls.target.clone(),
        toTarget: toTarget.clone(),
        elapsed: 0,
        duration,
      };
    };

    const endTour = () => {
      if (!s.tour) return;
      s.tour = null;
      callbacks.current.onTourEnd();
    };

    const closeAllDoors = (duration: number) => {
      for (const door of s.doors.values()) moveDoor(door, 0, duration);
    };

    apiRef.current = {
      zoom: (factor) => {
        const { camera, controls } = view();
        if (!controls || s.introActive || s.tour) return;
        const distance = camera.position.distanceTo(controls.target);
        const next = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, distance * factor));
        _position.subVectors(camera.position, controls.target).setLength(next).add(controls.target);
        startTween(_position, controls.target, 0.45);
      },
      resetView: () => {
        if (s.introActive || s.tour) return;
        poseToVectors(framingFor(view().camera.aspect).hero, _position, _target);
        startTween(_position, _target, 1.1);
      },
      replayIntro: () => {
        endTour();
        s.tween = null;
        if (anyDoorOpen(s)) {
          // Shut the doors first: the burst starts from a clean, closed car.
          closeAllDoors(CLOSE_BEFORE_REPLAY_SECONDS);
          s.replayAfterDoors = true;
        } else {
          startIntro(s);
        }
      },
      setDoors: (open) => {
        const rig = rigRef.current;
        const { camera, controls } = view();
        if (!rig || !controls || s.introActive || s.replayAfterDoors) return;
        if (!open) {
          // Quick and calm: all four together, the camera stays put.
          endTour();
          closeAllDoors(CLOSE_ALL_SECONDS);
          return;
        }
        if (s.tour) return;
        s.tween = null;
        if (reducedMotion) {
          for (const part of tourDoorOrder(rig)) moveDoor(doorAnimation(s, part), 1, TOUR_DOOR_SECONDS);
          callbacks.current.onTourEnd();
          return;
        }
        const plan = planDoorTour(rig, camera.position, controls.target, framingFor(camera.aspect));
        for (const { part, opensAt } of plan.doors) {
          moveDoor(doorAnimation(s, part), 1, TOUR_DOOR_SECONDS, opensAt);
        }
        s.tour = { plan, elapsed: 0 };
      },
    };

    // Input only ever arrives while the controls are enabled (never during
    // the intro or the tour): it cancels a button tween and hides the hint.
    const { controls } = view();
    const onStart = () => {
      s.tween = null;
      callbacks.current.onInteract();
    };
    controls?.addEventListener("start", onStart);

    return () => {
      apiRef.current = null;
      controls?.removeEventListener("start", onStart);
    };
  }, [get, apiRef, rigRef, controlsReady, reducedMotion]);

  useFrame((frame, delta) => {
    const rig = rigRef.current;
    const camera = frame.camera as PerspectiveCamera;
    const controls = frame.controls as OrbitControlsImpl | null;
    if (!rig || !controls) return;
    const s = stateRef.current;
    const dt = Math.min(delta, 0.1);

    // OrbitControls re-applies touch-action: none on connect. pan-y keeps a
    // vertical swipe scrolling the page; sideways drags and pinches go to 3D.
    keepVerticalScroll(controls.domElement);

    if (!s.started) {
      s.started = true;
      if (reducedMotion) {
        poseToVectors(framingFor(camera.aspect).hero, camera.position, controls.target);
        camera.lookAt(controls.target);
        s.assembled = true;
        callbacks.current.onReady();
        callbacks.current.onAssembled?.();
        callbacks.current.onIntroEnd();
        return;
      }
      startIntro(s);
      callbacks.current.onReady();
    }

    if (s.introActive) {
      // Hold the first frame (it matches the still) until the stage is
      // shown; the clock starts on the frame after, so nothing jumps.
      if (s.clockRunning) s.introTime += dt;
      else if (revealedRef.current) s.clockRunning = true;
      applyIntro(rig, s.introTime);
      if (!s.assembled && s.introTime >= rig.assembledAt) {
        s.assembled = true;
        s.flashTime = 0;
        callbacks.current.onAssembled?.();
      }
      sampleCamera(s.introTime, camera.position, controls.target, framingFor(camera.aspect));
      camera.lookAt(controls.target);
      if (s.introTime >= T_INTRO_END) {
        s.introActive = false;
        callbacks.current.onIntroEnd();
      }
    }

    // Doors: each swings about its own hinge; the cabin light follows them.
    if (!s.introActive) {
      if (stepDoors(s, dt)) setCabinLight(cabinLightRef.current, cabinLevel(s));
      if (s.replayAfterDoors && !doorsMoving(s)) {
        s.replayAfterDoors = false;
        startIntro(s);
      }
    }

    // Door tour: the camera and its look-at point follow the planned path;
    // the controls (disabled meanwhile) take over from the exact end pose.
    if (s.tour) {
      s.tour.elapsed += dt;
      s.tour.plan.sample(s.tour.elapsed, camera.position, controls.target);
      camera.lookAt(controls.target);
      if (s.tour.elapsed >= s.tour.plan.duration) {
        s.tour = null;
        callbacks.current.onTourEnd();
      }
    }

    if (s.tween) {
      const tween = s.tween;
      tween.elapsed += dt;
      const k = easeInOutCubic(Math.min(1, tween.elapsed / tween.duration));
      controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
      _spherical.set(
        tween.from.radius + (tween.to.radius - tween.from.radius) * k,
        tween.from.phi + (tween.to.phi - tween.from.phi) * k,
        tween.from.theta + (tween.to.theta - tween.from.theta) * k
      );
      camera.position.setFromSpherical(_spherical).add(controls.target);
      camera.lookAt(controls.target);
      if (k >= 1) s.tween = null;
    }

    // Closing flash: headlights glow and a ring sweeps across the floor.
    if (s.flashTime >= 0) {
      s.flashTime += dt;
      const over = s.flashTime > FLASH_SECONDS;
      const glow = over ? 0 : flashEnvelope(s.flashTime);
      applyFlash(rig, glow);
      showRing(ringRef.current, over ? -1 : s.flashTime, glow);
      if (over) s.flashTime = -1;
    }
  });

  return null;
}

function doorAnimation(s: StageState, part: RigPart): DoorAnimation {
  let door = s.doors.get(part);
  if (!door) {
    door = { value: 0, from: 0, to: 0, elapsed: 0, duration: 0 };
    s.doors.set(part, door);
  }
  return door;
}

/** Swing a door to `to` (0 shut, 1 open) over `duration`, after `delay`. */
function moveDoor(door: DoorAnimation, to: number, duration: number, delay = 0) {
  door.from = door.value;
  door.to = to;
  door.elapsed = -delay;
  door.duration = duration;
}

/** Advance every door; true if any moved this frame. */
function stepDoors(s: StageState, dt: number) {
  let moved = false;
  for (const [part, door] of s.doors) {
    if (door.elapsed >= door.duration) continue;
    door.elapsed += dt;
    if (door.elapsed <= 0) continue; // still waiting its turn
    // A delayed door starts from where it actually is now.
    if (door.elapsed - dt <= 0) door.from = door.value;
    const k = easeOutCubic(Math.min(1, door.elapsed / door.duration));
    door.value = door.from + (door.to - door.from) * k;
    applyDoor(part, door.value);
    moved = true;
  }
  return moved;
}

function doorsMoving(s: StageState) {
  for (const door of s.doors.values()) if (door.elapsed < door.duration) return true;
  return false;
}

function anyDoorOpen(s: StageState) {
  for (const door of s.doors.values()) if (door.value > 0.001 || door.to > 0) return true;
  return false;
}

/** Cabin light 0–1: up as soon as the first door opens, full with all four. */
function cabinLevel(s: StageState) {
  let max = 0;
  let sum = 0;
  for (const door of s.doors.values()) {
    max = Math.max(max, door.value);
    sum += door.value;
  }
  return Math.min(1, 0.5 * max + 0.5 * (sum / 4));
}

function setCabinLight(light: PointLight | null, level: number) {
  if (light) light.intensity = CABIN_LIGHT_INTENSITY * level;
}

function startIntro(s: StageState) {
  s.introActive = true;
  s.introTime = 0;
  s.assembled = false;
  s.tween = null;
  s.tour = null;
}

function keepVerticalScroll(surface: HTMLElement | undefined) {
  if (surface && surface.style.touchAction !== "pan-y") surface.style.touchAction = "pan-y";
}

/** `time` < 0 hides the ring. */
function showRing(ring: Mesh | null, time: number, glow: number) {
  if (!ring) return;
  ring.visible = time >= 0;
  if (time < 0) return;
  ring.scale.setScalar(2.0 + easeOutCubic(Math.min(1, time / FLASH_SECONDS)) * 1.6);
  (ring.material as MeshBasicMaterial).opacity = glow * 0.3;
}

/* ------------------------------------------------------------------ */

class StageErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function CarStage({ active, interactive, onError, ...props }: CarStageProps) {
  const rigRef = useRef<CarRig | null>(null);
  const ringRef = useRef<Mesh | null>(null);
  const cabinLightRef = useRef<PointLight | null>(null);

  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: BASE_FOV, near: 0.1, far: 80, position: [0, 2, 8] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <FitFieldOfView />
      <StudioLights />
      <StageErrorBoundary onError={onError}>
        <Suspense fallback={null}>
          <CarModel rigRef={rigRef} />
          <Director rigRef={rigRef} ringRef={ringRef} cabinLightRef={cabinLightRef} {...props} />
        </Suspense>
      </StageErrorBoundary>
      <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={12} blur={2.6} far={3} resolution={512} />
      <FloorRing ringRef={ringRef} />
      <CabinLight lightRef={cabinLightRef} />
      <OrbitControls
        makeDefault
        enabled={interactive}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={MIN_DISTANCE}
        maxDistance={MAX_DISTANCE}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2.08}
        rotateSpeed={0.6}
        zoomSpeed={0.7}
      />
    </Canvas>
  );
}

