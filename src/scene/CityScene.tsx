import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Landmarks } from '../landmarks';
import { boot } from '../boot';
import { useTown } from '../store';
import { PartProjector } from '../ui/PartMarks';
import { PinProjector } from '../ui/Pins';
import { Atmosphere } from './Atmosphere';
import { CameraRig } from './CameraRig';
import { Greenery } from './Greenery';
import { People } from './People';
import { Roads } from './Roads';
import { StreetLamps } from './StreetLamps';
import { Terrain } from './Terrain';
import { Town } from './Town';
import { Weather } from './Weather';
import { picker, Vehicles } from './Vehicles';

/** Lifts the loading screen once real frames have been drawn, and notes when that was. */
let frames = 0, shownAt = Infinity;
function FirstFrames() {
  useFrame(() => { if (frames < 4 && ++frames === 4) { shownAt = performance.now(); boot.ready(); } });
  return null;
}

export function CityScene() {
  const low = useTown((s) => s.quality === 'low');
  return (
    <Canvas
      flat // no tone mapping: palette colours reach the screen as written
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={low ? 1 : [1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.debug.checkShaderErrors = import.meta.env.DEV; // asking forces the browser to wait for the driver
        gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); useTown.setState({ graphics: 'lost' }); });
        gl.domElement.addEventListener('webglcontextrestored', () => { gl.shadowMap.needsUpdate = true; useTown.setState({ graphics: 'ok' }); });
      }}
      onPointerMissed={(e) => {
        const s = useTown.getState();
        const near = e.type === 'click' ? picker.near(e.offsetX, e.offsetY) : undefined;
        if (near) s.followVehicle(near);
        else if (s.vehicle) s.followVehicle(null);
        s.setMenu(false);
      }}
    >
      {/* Drop to the light version if this machine can't keep up; never switch back and forth */}
      <PerformanceMonitor ms={400} iterations={8} bounds={() => [24, 200]} onDecline={() => { const s = useTown.getState(); if (s.autoQuality && performance.now() - shownAt > 9000 && document.visibilityState === 'visible') s.setQuality('low', true); }} />
      <CameraRig />
      <Atmosphere />
      <Terrain />
      <Roads />
      <Greenery />
      <Town />
      <StreetLamps />
      <Landmarks />
      <Vehicles />
      <People />
      <Weather />
      <PinProjector />
      <PartProjector />
      <FirstFrames />
    </Canvas>
  );
}
