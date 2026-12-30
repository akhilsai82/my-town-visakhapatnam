import * as THREE from 'three';
import { nightUniform } from '../ink/materials';
import { sky } from '../world/sky';

const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/** The water around a hull: its dark reflection, lamplight after dark, and a foaming wake if it is under way. */
const make = (moving: number) => new THREE.ShaderMaterial({
  uniforms: { uNight: nightUniform, uTime: sky.uTime, uMoving: { value: moving } },
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 vP; void main() { vP = position.xz * vec2(15., 5.4) + vec2(-3.6, 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z -= .0012 * gl_Position.w; }',
  fragmentShader: /* glsl */ `uniform float uNight, uTime, uMoving; varying vec2 vP;
    void main() {
      float ripple = sin(vP.x * 5. + uTime * 2.) * .05 + sin(vP.x * 11. - uTime * 3.) * .025, side = abs(vP.y + ripple);
      float hull = (1. - smoothstep(.7, 1.55, side)) * (1. - smoothstep(2.6, 3.9, abs(vP.x)));
      float back = 2.9 - vP.x, spread = .3 + back * .2, thick = .16 + back * .035, fade = (1. - smoothstep(1., 11., back)) * smoothstep(-.2, .6, back);
      float arms = (1. - smoothstep(thick * .5, thick, abs(side - spread))) * fade, trail = (1. - smoothstep(.3, .95, side)) * smoothstep(5.2, 6., back) * (1. - smoothstep(6., 11., back)) * (.6 + .4 * sin(vP.x * 9. + uTime * 5.));
      float foam = uMoving * clamp(arms * .85 + trail * .8, 0., 1.), lamp = uNight * hull * (.5 + .5 * sin(vP.x * 7. + uTime * 2.4)) * .55;
      vec3 c = mix(mix(vec3(.05, .16, .22), vec3(1., .58, .2), lamp), vec3(.94, .97, .95) * (1. - .55 * uNight), foam);
      gl_FragColor = vec4(c, max(hull * .5, foam));
      #include <colorspace_fragment>
    }`,
});
const UNDER_WAY = make(1), MOORED = make(0);
/** Sits inside a ship's own group; the bow points along +x. `k` fits it to smaller boats. */
export const Wake = ({ moving = true, k = 1 }: { moving?: boolean; k?: number }) => (
  <mesh geometry={plane} material={moving ? UNDER_WAY : MOORED} position={[-3.6 * k, 0.02, 0]} scale={[15 * k, 1, 5.4 * k]} renderOrder={-4} raycast={() => null} dispose={null} />
);
