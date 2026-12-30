import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './index.css';
import { boot, hasWebGL } from './boot';
import { loadGeo } from './world/geo';

const show = (node: ReactNode) => createRoot(document.getElementById('root')!).render(<StrictMode>{node}</StrictMode>);

/** Every path ends in something usable: the 3D map, the simple map, or a message with a way on. */
async function start() {
  const simple = new URLSearchParams(location.search).get('map') === 'simple', webgl = simple || hasWebGL();
  boot.step('Fetching the map', 0.08);
  // The map data comes first: every module under App reads it as it loads.
  const problem = await loadGeo((done) => boot.step('Fetching the map', 0.08 + done * 0.42)).then(() => null, (e: unknown) => e ?? new Error('unknown'));
  if (problem) console.error(problem);
  if (simple || !webgl || problem) {
    const [{ SimpleMap }, { startRouter }] = await Promise.all([import('./ui/SimpleMap'), import('./router')]);
    startRouter();
    show(<SimpleMap why={problem ? 'Some of the map data could not be loaded, so this is the simple map.' : webgl ? undefined : 'This browser has no 3D graphics (WebGL 2), so this is the simple map.'} />);
    boot.ready();
    return;
  }
  boot.step('Unpacking the drawing tools', 0.6);
  const { App } = await import('./App');
  boot.step('Drawing the city', 0.85);
  show(<App />); // the scene calls boot.ready() after its first frames
}
start().catch((e: unknown) => { console.error(e); boot.stuck('Something went wrong while starting the map.'); });
