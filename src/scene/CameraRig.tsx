import { useEffect, useRef } from 'react';
import { OrbitControls, OrthographicCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { landmarkById } from '../data/landmarks';
import { STORIES } from '../data/stories';
import { TOUR, useTown } from '../store';
import { BOUNDS } from '../world/geo';
import { readView } from '../world/view';
import { vehicleById } from '../world/simulation';
import { partPoint } from '../world/spots';

const DISTANCE = 480; // irrelevant to scale in an orthographic view; just clears the scene
const POLAR = THREE.MathUtils.degToRad(90 - 56); // 56° above the horizon
const SQUASH = Math.cos(POLAR); // how much north–south distance shortens on screen
/** What the overview frames, in world units: the cricket ground's hills down to the steel plant. */
const HOME = { x: -34, z: -9, w: 312, h: 228 };
const MAX_ZOOM = 150;
const PANEL_WIDTH = 432;

/** Fill the window with map, cropping like `background-size: cover`. */
const homeZoom = (w: number, h: number) => Math.max(w / HOME.w, h / (HOME.h * SQUASH));
/** On narrow screens the crop favours the city and its coast. */
const homeX = (w: number, h: number) => HOME.x + (w / h < 1.2 ? 14 : 0);
const minZoom = (w: number, h: number) => Math.max(w / ((BOUNDS.x1 - BOUNDS.x0) * 0.8), h / ((BOUNDS.z1 - BOUNDS.z0) * 0.8 * SQUASH), homeZoom(w, h) * 0.55);

/** `t` runs 0→1 on a GSAP tween; everything else is blended from it once per frame. */
interface Flight { from: THREE.Vector3; to: THREE.Vector3; z0: number; z1: number; az0: number; az1: number; up0: number; up1: number; t: number; dip: number }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const polarFor = (rise: number) => THREE.MathUtils.degToRad(90 - rise);
const KEYS: Record<string, [number, number]> = { w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };
export const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && !!e.target.closest('input, textarea, [data-scroll]');

/** Buttons and keys talk to the camera through this. */
export const cameraActions = {
  zoomBy: (_: number) => {},
  /** Turn back to north-up. */
  faceNorth: () => {},
};

/**
 * Map-style controls (drag or WASD to pan, wheel or pinch to zoom, right-drag or Q/E to turn)
 * plus smooth flights. Landmark pages lower the camera and swing it round for each chapter.
 * Any touch of the map cancels a flight, so the visitor is always in charge.
 */
export function CameraRig() {
  const controls = useRef<OrbitControlsImpl>(null);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);
  const landmark = useTown((s) => s.landmark), vehicle = useTown((s) => s.vehicle), place = useTown((s) => s.place), following = useTown((s) => s.following), chapter = useTown((s) => s.chapter), part = useTown((s) => s.part), homeTick = useTown((s) => s.homeTick);
  const stop = useTown((s) => s.tour?.stop);

  const gl = useThree((s) => s.gl);
  const flight = useRef<Flight | null>(null), tween = useRef<gsap.core.Tween | null>(null);
  const land = () => { tween.current?.kill(); tween.current = null; flight.current = null; };
  const held = useRef(new Set<string>());
  const zoomGoal = useRef(0), turnHome = useRef(true), followZoom = useRef(0);
  const shift = useRef({ x: 0, y: 0 }); // screen offset that makes room for the panel
  const tmp = useRef({ v: new THREE.Vector3(), sph: new THREE.Spherical() });
  const started = useRef(false);

  useEffect(() => {
    const ctl = controls.current;
    if (!ctl) return;
    const wide = size.width >= 768, { width: w, height: h } = size;
    const fly = (x: number, y: number, z: number, zoom: number, az = 0, up = POLAR, slow = 1) => {
      const to = new THREE.Vector3(x, y, z), from = ctl.target.clone(), z0 = (camera as THREE.OrthographicCamera).zoom;
      const px = from.distanceTo(to) * Math.min(z0, zoom), hop = Math.log2(1 + px / Math.max(w, h)); // screens to cross
      const now = new THREE.Spherical().setFromVector3(camera.position.clone().sub(ctl.target)), turn = az - now.theta;
      land();
      const f: Flight = { from, to, z0, z1: zoom, az0: now.theta, az1: now.theta + turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2, up0: now.phi, up1: up, t: 0, dip: Math.min(1.5, hop * 0.42) };
      const time = THREE.MathUtils.clamp(1.1 + hop * 0.5 + Math.abs(Math.log2(zoom / z0)) * 0.22 + Math.abs(f.az1 - f.az0) * 0.35, 1.1, 3.6) * slow;
      flight.current = f; zoomGoal.current = 0; turnHome.current = false;
      tween.current = gsap.to(f, { t: 1, duration: calm() ? 0.01 : time, ease: hop > 0.6 ? 'power2.inOut' : 'sine.inOut' });
    };
    followZoom.current = 0;
    const id = landmark ?? (stop === undefined ? null : TOUR[stop]);
    if (id) {
      const l = landmarkById(id), { shot: [az, rise], parts } = STORIES[id], freeW = wide && landmark ? w - PANEL_WIDTH : w, freeH = wide ? h : h * (landmark ? 0.45 : 0.8);
      const zoom = Math.min(l.focus < 2 ? 128 : 85, Math.min(freeW, freeH * 1.25) / (l.focus * (landmark ? 2.5 : 3.4))), p = new THREE.Vector3();
      if (landmark && part !== null && parts[part] && partPoint(id, parts[part], p, true)) fly(p.x, p.y - 0.1, p.z, Math.min(l.focus < 2 ? 140 : 95, zoom * (parts[part].site ? 1 : 1.55)), az + (part % 2 ? -0.22 : 0.22), polarFor(rise - 3));
      else {
        // One composition per chapter: the portrait, a walk round the side, a higher look at the parts, then the setting
        const [dz, da, dr] = !landmark ? [1, 0, 4] : { intro: [1, 0, 0], years: [1.18, -0.55, -3], look: [1.05, 0.4, 5], place: [0.3, -az, 56 - rise] }[chapter];
        fly(l.anchor[0], l.anchor[1] + 0.8, l.anchor[2], zoom * dz, az + da, polarFor(rise + dr), landmark ? 1 : 1.35);
      }
    } else if (vehicle) {
      land();
      if (following) followZoom.current = ['train', 'ship'].includes(vehicleById(vehicle)?.kind ?? '') ? 26 : 42;
    } else if (place) fly(place.x, 0, place.z, 24);
    else {
      const x = homeX(w, h), zoom = homeZoom(w, h);
      if (!started.current) {
        // Opening shot: come in low over the bay, then rise to the whole city
        started.current = true;
        ctl.target.set(x + 26, 0, HOME.z + 10);
        camera.position.setFromSphericalCoords(DISTANCE, polarFor(44), 0.34).add(ctl.target);
        (camera as THREE.OrthographicCamera).zoom = zoom * 1.5;
        fly(x, 0, HOME.z, zoom, 0, POLAR, 1.6);
      } else fly(x, 0, HOME.z, zoom);
    }
  }, [landmark, vehicle, following, place, stop, homeTick, size, camera, chapter, part]);
  useEffect(() => () => void tween.current?.kill(), []);

  useEffect(() => {
    const keys = held.current, down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (k in KEYS || k === 'q' || k === 'e') { keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); }
      else if (k === '+' || k === '=') cameraActions.zoomBy(1.4);
      else if (k === '-') cameraActions.zoomBy(1 / 1.4);
    }, up = (e: KeyboardEvent) => void keys.delete(e.key.toLowerCase()), clear = () => keys.clear();
    // Dragging the map with one pointer lets go of the vehicle; turning and zooming don't
    const pointers = new Map<number, [number, number]>(), el = gl.domElement;
    const press = (e: PointerEvent) => void pointers.set(e.pointerId, [e.clientX, e.clientY]), lift = (e: PointerEvent) => void pointers.delete(e.pointerId);
    const move = (e: PointerEvent) => { const p = pointers.get(e.pointerId); if (p && pointers.size === 1 && e.buttons === 1 && Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 8 && useTown.getState().following) useTown.getState().setFollowing(false); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', clear);
    el.addEventListener('pointerdown', press); window.addEventListener('pointermove', move); window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift);
    return () => {
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear);
      el.removeEventListener('pointerdown', press); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', lift); window.removeEventListener('pointercancel', lift);
    };
  }, [gl]);

  useEffect(() => {
    const cam = () => camera as THREE.OrthographicCamera;
    cameraActions.zoomBy = (f) => { land(); zoomGoal.current = THREE.MathUtils.clamp((zoomGoal.current || cam().zoom) * f, minZoom(size.width, size.height), MAX_ZOOM); if (followZoom.current) followZoom.current = zoomGoal.current; };
    cameraActions.faceNorth = () => { land(); turnHome.current = true; };
  }, [camera, size]);

  useFrame((state, rawDt) => {
    const cam = state.camera as THREE.OrthographicCamera, ctl = controls.current;
    if (!ctl) return;
    const dt = Math.min(rawDt, 0.05), k = 1 - Math.exp(-dt * 3.4), { v, sph } = tmp.current;
    const { tour } = useTown.getState();

    const followed = following ? vehicleById(vehicle) : undefined;
    if (followed) {
      v.copy(followed.pos).sub(ctl.target).multiplyScalar(1 - Math.exp(-dt * 4.5));
      ctl.target.add(v); cam.position.add(v);
      if (followZoom.current) cam.zoom *= Math.pow(followZoom.current / cam.zoom, k * 0.8);
    }
    const f = flight.current;
    if (f && !followed) {
      const e = f.t; // already eased; rises over long hops, like a drone
      ctl.target.lerpVectors(f.from, f.to, e);
      sph.set(DISTANCE, THREE.MathUtils.lerp(f.up0, f.up1, e), THREE.MathUtils.lerp(f.az0, f.az1, e));
      cam.position.copy(ctl.target).add(v.setFromSpherical(sph));
      cam.zoom = Math.max(minZoom(size.width, size.height), f.z0 * Math.pow(f.z1 / f.z0, e) * Math.pow(2, -f.dip * Math.sin(Math.PI * e)));
      if (f.t >= 1) land();
    }
    // Keyboard: pan along the ground in the direction the camera faces
    if (held.current.size) {
      land();
      if (followed) useTown.getState().setFollowing(false);
      let kx = 0, kz = 0, spin = 0;
      for (const key of held.current) { if (key === 'q') spin++; else if (key === 'e') spin--; else { kx += KEYS[key][0]; kz += KEYS[key][1]; } }
      sph.setFromVector3(v.copy(cam.position).sub(ctl.target));
      const c = Math.cos(sph.theta), q = Math.sin(sph.theta), go = (dt * 620) / cam.zoom;
      v.set((kx * c + kz * q) * go, 0, (kz * c - kx * q) * go);
      ctl.target.add(v); sph.theta += spin * dt * 1.3;
      cam.position.copy(ctl.target).add(v.setFromSpherical(sph));
    }
    if (zoomGoal.current) {
      cam.zoom *= Math.pow(zoomGoal.current / cam.zoom, 1 - Math.exp(-dt * 9));
      if (Math.abs(zoomGoal.current / cam.zoom - 1) < 0.002) zoomGoal.current = 0;
    }
    // Angle: back to north-up when asked, or a slow drift while touring
    const drift = tour && !tour.paused && !flight.current && !calm();
    if (turnHome.current || drift) {
      sph.setFromVector3(v.copy(cam.position).sub(ctl.target));
      const [az, rise] = tour ? STORIES[TOUR[tour.stop]].shot : [0, 0];
      const azimuth = drift ? az + Math.sin(state.clock.elapsedTime * 0.3) * 0.34 : 0, polar = drift ? polarFor(rise + 4) : POLAR;
      const kk = drift ? 1 - Math.exp(-dt * 0.7) : k;
      let turn = azimuth - sph.theta;
      turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2; // shortest way round
      sph.theta += turn * kk; sph.phi += (polar - sph.phi) * kk; sph.radius = DISTANCE;
      if (!drift && Math.abs(turn) < 0.001 && Math.abs(POLAR - sph.phi) < 0.001) turnHome.current = false;
      cam.position.copy(ctl.target).add(v.setFromSpherical(sph));
    }

    // Keep the view on the map
    if (!f) {
      const halfW = size.width / cam.zoom / 2, halfH = size.height / cam.zoom / 2 / SQUASH;
      const fit = (c: number, lo: number, hi: number, half: number) => (hi - lo < half * 2 ? (lo + hi) / 2 : THREE.MathUtils.clamp(c, lo + half, hi - half));
      v.set(fit(ctl.target.x, BOUNDS.x0 + 4, BOUNDS.x1 - 4, halfW), ctl.target.y, fit(ctl.target.z, BOUNDS.z0 + 6, BOUNDS.z1 - 4, halfH)).sub(ctl.target).multiplyScalar(0.35);
      ctl.target.add(v); cam.position.add(v);
    }

    // Slide the picture out from under the info panel (side on desktop, bottom on phones).
    const wide = size.width >= 768, s = shift.current;
    s.x += ((landmark && wide ? PANEL_WIDTH / 2 : 0) - s.x) * k;
    s.y += ((landmark && !wide ? size.height * 0.24 : 0) - s.y) * k;
    if (Math.abs(s.x) + Math.abs(s.y) > 0.3) cam.setViewOffset(size.width, size.height, s.x, s.y, size.width, size.height);
    else if (cam.view?.enabled) cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.lookAt(ctl.target);
    readView(cam, cam.zoom);
  }, -1);

  return (
    <>
      <OrthographicCamera makeDefault near={60} far={900} zoom={homeZoom(size.width, size.height) * 1.12} />
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.09}
        zoomSpeed={1.7}
        minZoom={minZoom(size.width, size.height)}
        maxZoom={MAX_ZOOM}
        minPolarAngle={0.12}
        maxPolarAngle={1.0}
        screenSpacePanning={false}
        zoomToCursor={!landmark && !vehicle}
        mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }}
        touches={{ ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }}
        onStart={() => {
          land();
          zoomGoal.current = 0;
          followZoom.current = 0;
          turnHome.current = false;
          const s = useTown.getState();
          if (s.tour && !s.tour.paused) s.pauseTour(true); // hands on the map pause the tour
        }}
      />
    </>
  );
}
