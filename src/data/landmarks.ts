import { heightAt } from '../world/geo';
import { project } from '../world/projection';
import { SITES } from './sites';

/**
 * The landmarks, numbered in order. Where each one stands comes from data/sites.ts
 * (real coordinates). `size` is [scale up close, scale from the overview]: like a printed
 * tourist map, landmarks are drawn larger than life when you look at the whole city.
 * `focus` is the framed radius when the camera flies in, in units of 100 m.
 * A line break in `label` is where the name wraps on the map.
 */
export type LabelSide = 'right' | 'left' | 'below' | 'above' | 'below-left';

export interface LandmarkData {
  id: string;
  label: string;
  side: LabelSide;
  telugu: string;
  category: string;
  focus: number;
  size: readonly [number, number];
  /** Where the pin's tip sits beside the model, in the model's own units (east, south). */
  pin: readonly [number, number];
  /** Extra landmarks give up their label first when space is short. */
  minor?: boolean;
  history: string;
}

const DATA = [
  {
    id: 'rushikonda',
    label: 'Rushikonda Beach & IT SEZ',
    side: 'right',
    telugu: 'రుషికొండ',
    category: 'Technology / Beach',
    focus: 6,
    size: [1.01, 1.5], pin: [2.6, 0.6],
    history:
      'North of the city, software campuses climbed the red hills behind Rushikonda. The beach below earned Blue Flag certification in 2020, so this may be the only tech district in the state where people keep a surfboard near the office.',
  },
  {
    id: 'stadium',
    label: 'ACA–VDCA Cricket\nStadium',
    side: 'left',
    telugu: 'ఏసీఏ–వీడీసీఏ క్రికెట్ స్టేడియం',
    category: 'Sport',
    focus: 1.6,
    size: [0.28, 1], pin: [-5, 0.6],
    history:
      'Vizag’s international cricket ground opened in 2003 at Madhurawada, with hills on the skyline. Its full name is the Dr. Y. S. Rajasekhara Reddy ACA–VDCA Cricket Stadium. Published capacities range from 25,000 to 27,500.',
  },
  {
    id: 'zoo',
    label: 'Indira Gandhi\nZoological Park',
    side: 'below',
    telugu: 'ఇందిరా గాంధీ జూ పార్క్',
    category: 'Nature',
    focus: 7.5,
    size: [0.52, 0.8], pin: [8, -9],
    history:
      'Opened to visitors in 1977 and named after the former prime minister, the zoo sits among the Eastern Ghats beside the Kambalakonda forest. Its enclosures are spread through wooded hills between the highway and the sea.',
  },
  {
    id: 'sagar-nagar',
    label: 'Sagar Nagar Beach',
    side: 'right',
    telugu: 'సాగర్ నగర్ బీచ్',
    category: 'Beach',
    focus: 4,
    size: [0.81, 1.7], pin: [2.4, 1],
    history:
      'A quieter stretch of sand between Kailasagiri and Rushikonda. Olive ridley turtles come ashore to nest along this coast, and their eggs are guarded in hatcheries until the young can be released.',
  },
  {
    id: 'tenneti',
    label: 'Tenneti Park',
    side: 'right',
    telugu: 'తెన్నేటి పార్క్',
    category: 'Nature',
    focus: 3.6,
    size: [0.68, 1.2], pin: [3, 1.4],
    history:
      'A cliff-top park named after Tenneti Viswanadham, the freedom fighter and politician. In October 2020 a storm drove the cargo ship MV Maa aground on the rocks just below it.',
  },
  {
    id: 'kailasagiri',
    label: 'Kailasagiri',
    side: 'right',
    telugu: 'కైలాసగిరి',
    category: 'Nature',
    focus: 3.8,
    size: [0.57, 1.75], pin: [-3.2, 1.2],
    history:
      'A hilltop park above the Bay of Bengal, laid out by the city’s development authority. Families come up for the giant white Shiva and Parvati, the ropeway, and a view that takes in the whole curve of the coast.',
  },
  {
    id: 'simhachalam',
    label: 'Sri Varaha Lakshmi\nNarasimha Swamy\nTemple (Simhachalam)',
    side: 'right',
    telugu: 'సింహాచలం',
    category: 'Cultural',
    focus: 5,
    size: [0.68, 2.35], pin: [5.6, -1.6],
    history:
      'A hilltop shrine to Varaha Narasimha, the lion-and-boar form of Vishnu. Inscriptions here reach back to 1098 CE, and the Eastern Ganga king Narasimhadeva I rebuilt much of the temple in the 13th century. The deity stays covered in sandalwood paste all year, except for one day: Chandanotsavam.',
  },
  {
    id: 'station',
    label: 'Visakhapatnam\nRailway Station',
    side: 'below-left',
    telugu: 'విశాఖపట్నం రైల్వే స్టేషన్',
    category: 'Transport',
    focus: 5,
    size: [0.74, 1.4], pin: [-3.4, -1.6],
    history:
      'Railways reached Visakhapatnam in the 1890s with the coastal line between Madras and Calcutta. The station, code VSKP, is one of the busiest on the east coast and the departure point for the hill railway to Araku.',
  },
  {
    id: 'jagadamba',
    label: 'Jagadamba\nCentre',
    side: 'above',
    telugu: 'జగదాంబ సెంటర్',
    category: 'Commercial',
    focus: 3.4,
    size: [0.54, 1.4], pin: [0.4, -6.4],
    history:
      'The city’s busiest junction is named after a cinema. Shops, tailors, sweet stalls and bus stops gathered around the Jagadamba theatre and made the crossing the heart of town.',
  },
  {
    id: 'vmrda-park',
    label: 'VMRDA Park',
    side: 'right',
    telugu: 'వీఎంఆర్‌డీఏ పార్క్',
    category: 'Nature',
    focus: 3.4,
    size: [0.57, 1.05], pin: [5.4, 1],
    history:
      'The big seafront garden beside RK Beach, long known as VUDA Park before the development authority changed its name. Families come for the lawns, the fountain and the evening breeze.',
  },
  {
    id: 'rk-beach',
    label: 'RK Beach',
    side: 'right',
    telugu: 'ఆర్కే బీచ్',
    category: 'Beach',
    focus: 1.8,
    size: [0.42, 1.05], pin: [4, 0.9],
    history:
      'Vizag’s best-loved beach takes its name from the Ramakrishna Mission ashram beside it. The evening crowd strolls between Kali Temple and the aquarium, and a kilometre up Beach Road a real submarine and a naval aircraft stand open as museums.',
  },
  {
    id: 'port',
    label: 'Visakhapatnam Port',
    side: 'left',
    telugu: 'విశాఖపట్నం పోర్టు',
    category: 'Transport',
    focus: 5,
    size: [0.74, 1.35], pin: [5, 1],
    history:
      'Opened in 1933, this natural harbour is sheltered by the headland known as Dolphin’s Nose. It grew into one of India’s major ports, shipping iron ore, coal, oil and containers through its inner and outer harbours.',
  },
  {
    id: 'ross-hill',
    label: 'Ross Hill Church',
    side: 'right',
    telugu: 'రాస్ హిల్ చర్చి',
    category: 'Heritage',
    focus: 1.9,
    size: [0.5, 1.6], pin: [-4.2, 0.8],
    history:
      'The hill takes its name from Monsieur Ross, who built a house on top in 1864. It later became a chapel dedicated to Mother Mary. A mosque and a Venkateswara temple stand on the hills beside it, all three watching over the harbour.',
  },
  {
    id: 'dolphins-nose',
    label: 'Dolphin’s Nose Lighthouse',
    side: 'right',
    telugu: 'డాల్ఫిన్స్ నోస్',
    category: 'Heritage / Nature',
    focus: 3.6,
    size: [0.57, 2], pin: [1.7, 1],
    history:
      'A rocky headland shaped like a dolphin’s snout pushes into the bay and shelters the harbour behind it. The lighthouse on top guides ships towards the port entrance.',
  },
  {
    id: 'steel-plant',
    label: 'Vizag Steel Plant\n(RINL)',
    side: 'below',
    telugu: 'విశాఖ ఉక్కు',
    category: 'Industrial',
    focus: 8.5,
    size: [0.94, 1.6], pin: [11, -6.8],
    history:
      '“Visakha Ukku, Andhrula Hakku”: Visakha steel is the Andhras’ right. That 1960s slogan won the city India’s first shore-based integrated steel plant.',
  },
  {
    id: 'andhra-univ', label: 'Andhra University', side: 'above', telugu: 'ఆంధ్ర విశ్వవిద్యాలయం', category: 'Education', focus: 3.6, size: [0.68, 1.15], pin: [3.8, -0.6], minor: true,
    history: 'Founded in 1926, Andhra University spreads over the high ground of Waltair between the city and the sea. Its two campuses, north and south, are among the greenest parts of central Vizag.',
  },
  {
    id: 'airport', label: 'Visakhapatnam Airport', side: 'below', telugu: 'విశాఖపట్నం విమానాశ్రయం', category: 'Transport', focus: 5, size: [0.81, 1.25], pin: [-4.4, 0.4], minor: true,
    history: 'The city airfield shares its runways with INS Dega, the naval air station. The terminal stands on the north side, close to NAD Junction and Gopalapatnam.',
  },
  {
    id: 'gitam', label: 'GITAM University', side: 'left', telugu: 'గీతం విశ్వవిద్యాలయం', category: 'Education', focus: 3.6, size: [0.68, 1.15], pin: [-3.2, 0.4], minor: true,
    history: 'GITAM began as an engineering college in 1980 and is now a deemed university. Its campus sits between the Rushikonda hills and the beach, beside its own medical college and hospital.',
  },
  {
    id: 'yarada', label: 'Yarada Beach', side: 'right', telugu: 'యారాడ బీచ్', category: 'Beach', focus: 4.5, size: [0.81, 1.5], pin: [2.6, 1], minor: true,
    history: 'Yarada lies on the far side of the Dolphin’s Nose hills, closed in by green slopes on three sides and the Bay of Bengal on the fourth. The road in climbs over the ridge from the port side.',
  },
  {
    id: 'bheemili', label: 'Bheemunipatnam', side: 'right', telugu: 'భీమునిపట్నం', category: 'Heritage / Beach', focus: 4, size: [0.68, 1.7], pin: [3, 1], minor: true,
    history: 'Bheemili, as everyone calls it, stands where the Gosthani river meets the sea, at the far end of the long Beach Road from Vizag. It was a Dutch trading post in the 17th century, and a Dutch cemetery survives in the town.',
  },
] as const satisfies readonly LandmarkData[];

export type LandmarkId = (typeof DATA)[number]['id'];
export interface Landmark extends LandmarkData {
  id: LandmarkId;
  name: string;
  /** World position of the landmark on the ground: its pin, and what the camera looks at. */
  anchor: [number, number, number];
  lat: number;
  lon: number;
}

/** Ground position of a surveyed site. */
export function siteAt(id: string): [number, number, number] {
  const s = SITES.find((q) => q.id === id)!, [x, z] = project(s.lat, s.lon);
  return [x, heightAt(x, z), z];
}

export const LANDMARKS: readonly Landmark[] = DATA.map((l) => {
  const { lat, lon } = SITES.find((s) => s.id === l.id)!;
  return { ...l, name: l.label.replaceAll('\n', ' '), anchor: siteAt(l.id), lat, lon };
});

const byId = new Map<string, Landmark>(LANDMARKS.map((l) => [l.id, l]));
export const landmarkById = (id: LandmarkId): Landmark => byId.get(id)!;

/** "01", "02" … */
export const landmarkNo = (id: LandmarkId) => String(LANDMARKS.findIndex((l) => l.id === id) + 1).padStart(2, '0');

/** The three closest landmarks, with the straight-line distance in kilometres. */
export function nearbyLandmarks(id: LandmarkId): { landmark: Landmark; km: number }[] {
  const [x, , z] = landmarkById(id).anchor;
  return LANDMARKS.filter((l) => l.id !== id)
    .map((landmark) => ({ landmark, km: Math.hypot(landmark.anchor[0] - x, landmark.anchor[2] - z) / 10 }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 3);
}
