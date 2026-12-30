# MY Town — Visakhapatnam

An illustrated 3D map of Vizag drawn from real map data, built with React, TypeScript, React Three Fiber, GSAP, Zustand and Tailwind CSS.

```
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production bundle in dist/
```

**Controls:** drag, WASD or arrow keys to move; scroll, pinch or +/− to zoom; right-drag or Q/E to turn. F follows a vehicle, N goes to the next one of that kind, Esc steps back. The HQ/LQ button switches to a lighter version for slow machines.

**Addresses:** `#/` is the map, `#/landmark/<id>` a landmark's page and `#/about` the notes. Add `?map=simple` for the flat map that needs no WebGL.

Map sources, licences and known approximations are in [GEODATA.md](GEODATA.md).

## Where things live

| Folder | What it does |
| --- | --- |
| `public/geo/` | The processed map: heights, coast, roads, rails, buildings |
| `scripts/` | Download, build and check that map |
| `src/world/` | Map loading and projection, zoom scaling, traffic simulation, crowd |
| `src/data/sites.ts` | Latitude and longitude of every landmark |
| `src/data/places.ts` | Neighbourhood, hill and sea labels |
| `src/data/landmarks.ts` | Names, copy, model sizes, pin offsets, label sides, camera framing |
| `src/landmarks/` | Landmark models, placed by their entry in `sites.ts` |
| `src/scene/` | Terrain and sea, roads, greenery, town, vehicles, people, lights, camera |
| `src/ink/` | The drawing kit: toon and ink materials, `InkBuilder`, `<InkModel>`, trees, palms, signs |
| `src/ui/` | Top bar and search, pins and labels, landmark panel, tour, map controls, activity panel |
| `src/data/stories.ts` | Landmark pages: dates, sources, numbered parts, opening camera angle, category |
| `src/router.ts` | Keeps the address bar and the store in step |
| `index.html`, `src/boot.ts`, `src/main.tsx` | Loading screen, WebGL check and fallbacks |
| `src/store.ts` | Zustand UI state |

## Editing a landmark

Every model is a function that receives an `InkBuilder`:

```ts
function buildKiosk(b: InkBuilder) {
  b.box(1, 0.8, 1, 0, 0, 0, '#f4e6cc');          // width, height, depth, x, y, z, colour
  b.gable(1.2, 0.4, 1.2, 0, 0.8, 0, '#cd7a56');  // y is always the BASE of the part
  b.pane(0.4, 0.4, 0, 0.2, 0.51, 'z', LIT);      // window that glows at night
}
```

- `x` is east, `z` is south, `y` is up. The camera looks north from the `+z` side; turn models a little so two sides show.
- Pass `{ edges: false }` to skip outlines on tiny parts, and `{ hull: true }` to outline round ones.
- Each function is baked into one merged mesh plus one ink-line object, so extra parts are cheap.
- Keep build functions at module level: the function itself is the cache key.

## Quick changes

- Palette and light balance: `scene/Atmosphere.tsx`, `ink/materials.ts`
- Traffic: `src/world/simulation.ts`
- Crowd: `src/world/crowd.ts`
- Opening view: `HOME` in `scene/CameraRig.tsx`
- Tour stops: `TOUR` in `store.ts`
- Move a landmark: edit `src/data/sites.ts`, then run `npm run geo:fetch` (first time only), `npm run geo` and `npm run geo:check`

## When something fails

| Problem | What the visitor gets |
| --- | --- |
| No WebGL 2 | The simple map, with every landmark page |
| Map data missing, or stalled for 20 seconds twice | The simple map, drawn from whatever arrived |
| The 3D scene throws an error | The simple map |
| The graphics context is lost | A notice while it recovers, then the simple map after 6 seconds |
| Loading takes over 15 seconds | Buttons to reload or open the simple map |
| Scripts fail to download | A message with the same buttons |
