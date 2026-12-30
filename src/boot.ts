/** The loading screen lives in index.html so that it works even if no script here ever loads. */
interface Boot { step(text: string, share: number): void; ready(): void; stuck(text?: string): void }
declare global { interface Window { __boot?: Boot } }
export const boot: Boot = window.__boot ?? { step() {}, ready() {}, stuck() {} };

/** Three.js needs WebGL 2. Ask for a context the same way it will, then hand it straight back. */
export function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}
