# Where the map comes from

## Sources and licences

| Data | Source | Licence |
| --- | --- | --- |
| Coast, roads, railways, water, land use, runways, building positions | [OpenStreetMap](https://www.openstreetmap.org/copyright), via the Overpass API | ODbL 1.0. Keep the "© OpenStreetMap contributors" credit visible. The processed files in `public/geo` are derived from OSM data, so ODbL applies if you share them. |
| Elevation | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Terrarium format, zoom 12) on AWS Open Data | Open data from several agencies. Check its [attribution list](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) before publishing the site. |
| Live weather (fetched by the browser, not stored) | [Open-Meteo](https://open-meteo.com/) | CC BY 4.0; the free service is for non-commercial use |

No API key is used, and the running site makes no calls to map services. Everything is read from `public/geo`.

## Projection

Local equirectangular, centred on 17.72° N, 83.31° E. One world unit is 100 m; x is east, z is south, y is up. The code is in `src/world/projection.ts`, and every layer goes through it.

## Taken from real data

- Coastline, harbour, rivers, lakes and beaches
- Road and railway routes, simplified slightly
- Hill positions and shapes
- Landmark locations (`src/data/sites.ts` names the OSM object used for each)
- Many building positions, from mapped OSM footprints

## Approximate or illustrative

- **Heights** are drawn 2.2 times taller than life so the hills read from above.
- **Symbols are enlarged.** Landmarks, roads, buildings, trees and vehicles are drawn bigger than scale, more so when zoomed out.
- **Landmark models** are drawings, not surveys. The ground beneath them is levelled, and Ross Hill, which the elevation data misses, is raised by hand.
- **Landmark histories** cite their sources on each page. Some sources disagree on dates, and the text says so where it matters.
- **Buildings** are a selection. OSM coverage is uneven, so gaps are filled along mapped streets. Shapes, heights and colours are generated.
- **Trees** follow mapped woodland plus a guess from slope and height. They are not individual real trees.
- **The zoo's** paths and enclosures are invented.
- **PM Palem and Sagar Nagar** labels were placed by hand.
- **NH 16** follows OSM, which routes it along the Anandapuram bypass. The older city stretch is tagged separately.
- **Traffic, trains, ships and people** are simulated. Vehicles keep to real roads and tracks, but timetables, bus routes and shipping lanes are made up.

## Rebuilding

```
npm run geo:fetch   # download raw data to .geo-cache (skips files already there)
npm run geo         # rebuild public/geo
npm run geo:check   # confirm roads, trains, buildings and landmarks are on land
```

Delete `.geo-cache` first if you want fresh data. These scripts need Node 24 or newer.
