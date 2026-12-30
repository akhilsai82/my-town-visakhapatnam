/**
 * Landmark positions, taken from OpenStreetMap features (see `osm`). Shared by the data
 * pipeline (keeps buildings off them) and the app. Distances are in world units of 100 m.
 *   clear  radius kept free of ordinary buildings and trees
 *   pad    radius levelled in the terrain so the model stands flat
 *   reach  half-size of the model itself, in model units: trees keep clear of it at any zoom
 *   raise  minimum ground height, where 30 m elevation data misses a small real hill
 */
export interface Site { id: string; lat: number; lon: number; clear: number; pad?: number; raise?: number; reach?: number; osm: string }
export const SITES: readonly Site[] = [
  { id: 'rushikonda', lat: 17.7822, lon: 83.3843, clear: 2.2, reach: 2.4, osm: 'just inland of natural=beach “Rushikonda Beach”' },
  { id: 'it-sez', lat: 17.8112, lon: 83.3881, clear: 3.6, pad: 2.6, osm: 'place=quarter “IT SEZ”' },
  { id: 'zoo', lat: 17.7661, lon: 83.3496, clear: 6.5, reach: 13, pad: 6.8, osm: 'tourism=zoo “Indira Gandhi Zoological Park”' },
  { id: 'sagar-nagar', lat: 17.7655, lon: 83.3612, clear: 1.8, reach: 2.6, osm: 'shore beside Sagar Nagar; label point placed by hand on the mapped coastline' },
  { id: 'tenneti', lat: 17.7476, lon: 83.3494, clear: 2, reach: 2.6, osm: 'leisure=park “Tenneti Park”' },
  { id: 'kailasagiri', lat: 17.7493, lon: 83.3418, clear: 3, reach: 3, pad: 1.7, osm: 'leisure=park “Kailasagiri Park”' },
  { id: 'simhachalam', lat: 17.7665, lon: 83.2505, clear: 5, reach: 5.2, pad: 4.2, osm: 'beside “Simhachalam Hill Top Bus Station”; shrine itself is unnamed in OSM' },
  { id: 'station', lat: 17.7214, lon: 83.2906, clear: 4, reach: 5, pad: 3, osm: 'railway=station “Visakhapatnam”' },
  { id: 'jagadamba', lat: 17.7123, lon: 83.302, clear: 2.4, reach: 3.3, pad: 1.4, osm: 'amenity=cinema “Jagadamba Cinemas”' },
  { id: 'vmrda-park', lat: 17.7239, lon: 83.3406, clear: 3.2, reach: 5, pad: 2, raise: 0.15, osm: 'leisure=park “VUDA Park”' },
  { id: 'rk-beach', lat: 17.71209, lon: 83.31976, clear: 2, reach: 3.6, pad: 1.2, osm: 'natural=beach “Ramakrishna Beach”, beside place_of_worship “Kali Temple” and tourism=aquarium “Matsyadarshini”' },
  { id: 'kursura', lat: 17.7173, lon: 83.3297, clear: 2.1, pad: 0.8, raise: 0.12, osm: 'historic=ship “INS Kursura Museum”, with tourism=museum “TU 142 Aircraft Museum” 100 m north' },
  { id: 'victory', lat: 17.71864, lon: 83.332, clear: 0.9, pad: 0.4, reach: 1.8, osm: 'historic=memorial “Victory at Sea 1971”' },
  { id: 'harrier', lat: 17.7174, lon: 83.32835, clear: 0.8, pad: 0.4, reach: 1.4, osm: 'tourism=museum “VMRDA Sea Harrier Museum”' },
  { id: 'stadium', lat: 17.7974, lon: 83.3522, clear: 2, pad: 1.6, reach: 4.8, osm: 'leisure=stadium “Dr. YS Rajasekhara Reddy ACA-VDCA Cricket Stadium”' },
  { id: 'port', lat: 17.6946, lon: 83.2998, clear: 3, reach: 5, pad: 1.6, raise: 0.15, osm: 'industrial=port “Visakha Container Terminal”' },
  { id: 'ross-hill', lat: 17.6904, lon: 83.28675, clear: 2.2, reach: 4.4, pad: 0.8, raise: 0.3, osm: 'amenity=place_of_worship “Ross Hill Church”' },
  { id: 'dolphins-nose', lat: 17.6765, lon: 83.2927, clear: 2, reach: 1.6, pad: 0.9, osm: 'man_made=lighthouse “Dolphin’s Nose Lighthouse”' },
  { id: 'steel-plant', lat: 17.6318, lon: 83.1935, clear: 9, reach: 10, osm: 'inside landuse=industrial “Visakhapatnam Steel Plant”' },
  { id: 'andhra-univ', lat: 17.7305, lon: 83.3228, clear: 2.4, reach: 3.6, pad: 1.8, osm: 'amenity=university “Andhra University”' },
  { id: 'airport', lat: 17.7275, lon: 83.2235, clear: 3, reach: 4.2, pad: 2.5, osm: 'aeroway=terminal beside the INS Dega runway' },
  { id: 'gitam', lat: 17.7816, lon: 83.3773, clear: 2.4, reach: 3.2, pad: 1.6, osm: 'amenity=university “GITAM University”' },
  { id: 'yarada', lat: 17.6545, lon: 83.2655, clear: 2, reach: 2.4, osm: 'natural=beach “yarada Beach”' },
  { id: 'bheemili', lat: 17.8906, lon: 83.4533, clear: 2.4, reach: 3, pad: 1.4, osm: 'man_made=tower “Bheemunipatnam Clock Tower”' },
];
