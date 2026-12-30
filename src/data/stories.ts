import type { LandmarkId } from './landmarks';

/**
 * What fills each landmark's page. Dates were checked against the sources listed with them;
 * where sources disagree the text says so or leaves the date out. Kept free of three.js so
 * the simple map can use it too.
 */
export interface Part { name: string; note: string; /** Position on the model, in its own units: east, up, south. */ at: readonly [number, number, number]; /** Set when the part stands at another surveyed site. */ site?: string }
export interface Story {
  years?: readonly (readonly [when: string, what: string])[];
  parts: readonly Part[];
  /** Opening camera: turn in radians (0 looks north), and degrees above the horizon. */
  shot: readonly [turn: number, rise: number];
  sources?: readonly (readonly [string, string])[];
}

export const GROUPS = {
  heritage: { name: 'Heritage', color: '#b8563b' }, nature: { name: 'Parks and hills', color: '#6f9444' }, sport: { name: 'Sport', color: '#c26a8a' }, beach: { name: 'Beaches', color: '#dba53f' },
  transport: { name: 'Transport', color: '#3f86a0' }, learning: { name: 'Learning', color: '#7d6aa8' }, trade: { name: 'Industry and trade', color: '#6b655c' },
} as const;
export type Group = keyof typeof GROUPS;
export const GROUP_OF: Record<LandmarkId, Group> = {
  rushikonda: 'beach', zoo: 'nature', 'sagar-nagar': 'beach', tenneti: 'nature', kailasagiri: 'nature', simhachalam: 'heritage', station: 'transport', jagadamba: 'trade', 'vmrda-park': 'nature', 'rk-beach': 'beach', stadium: 'sport',
  port: 'transport', 'ross-hill': 'heritage', 'dolphins-nose': 'heritage', 'steel-plant': 'trade', 'andhra-univ': 'learning', airport: 'transport', gitam: 'learning', yarada: 'beach', bheemili: 'heritage',
};

const wiki = (page: string) => `https://en.wikipedia.org/wiki/${page}`;
export const STORIES: Record<LandmarkId, Story> = {
  rushikonda: {
    shot: [0.75, 40],
    years: [['2020', 'A 600-metre stretch of the beach is awarded Blue Flag certification.'], ['February 2025', 'The flag is suspended after complaints about litter and broken facilities.'], ['March 2025', 'The flag returns after a fresh audit.']],
    parts: [{ name: 'Beach cottages', note: 'Low roofs behind the sand, looking south over the bay.', at: [-1.3, 0.9, 0] }, { name: 'Palms and parasols', note: 'Shade along the bathing beach.', at: [1, 1.2, -0.3] }, { name: 'IT SEZ towers', note: 'Offices on the hill, about three kilometres north of the beach.', at: [2.9, 2.6, -0.6], site: 'it-sez' }],
    sources: [['Deccan Chronicle: Blue Flag restored', 'https://deccanchronicle.com/southern-states/andhra-pradesh/blue-flag-restored-at-rushikonda-beach-in-vizag-1868461'], ['Outlook Traveller: suspension', 'https://www.outlooktraveller.com/News/visakhapatnams-rushikonda-beach-temporarily-stripped-of-its-blue-flag-awardheres-why']],
  },
  zoo: {
    shot: [0.35, 46],
    parts: [{ name: 'Entrance pavilion', note: 'The round thatched hall where the walks begin.', at: [10.3, 1.6, -0.7] }, { name: 'Elephants', note: 'A paddock on the western side, close to a pool.', at: [-9.2, 1.3, -1.2] }, { name: 'Giraffes', note: 'Look for the long necks above the trees.', at: [-4.1, 1.7, -1.7] }, { name: 'Eastern pond', note: 'The largest of the three pools drawn here.', at: [7.7, 0.4, 4.4] }],
  },
  'sagar-nagar': {
    shot: [0.8, 38],
    parts: [{ name: 'Beach shacks', note: 'Painted roofs a few steps from the water.', at: [-0.9, 1, 0.1] }, { name: 'Palm line', note: 'Coconut palms between the road and the sand.', at: [1.4, 1.6, -0.2] }, { name: 'Houses on the road', note: 'The neighbourhood begins right behind the beach.', at: [-2.2, 1.5, -1] }],
  },
  tenneti: {
    shot: [0.7, 38],
    years: [['13 October 2020', 'The Bangladeshi cargo ship MV Maa, about 80 metres long, drags her anchor in a storm and is driven ashore below the park.'], ['Afterwards', 'Attempts to refloat her fail. The state proposes turning the ship into a floating restaurant.']],
    parts: [{ name: 'Terraced gardens', note: 'Planted steps running along the slope.', at: [0.2, 0.9, -0.6] }, { name: 'Pavilion', note: 'A six-sided shelter beside the road.', at: [-1.7, 1.5, 1.5] }, { name: 'Viewing deck', note: 'Stands on posts over the rocks.', at: [1.4, 0.8, 1.2] }],
    sources: [['Maritime Executive: MV Maa', 'https://maritime-executive.com/article/grounded-freighter-in-vizag-may-be-turned-into-a-restaurant'], ['Wikipedia: Tenneti Park', wiki('Tenneti_Park')]],
  },
  kailasagiri: {
    shot: [0.3, 36],
    years: [['2003', 'The state government names Kailasagiri its “Best Tourist Spot”.'], ['2025', 'A second, longer ropeway is announced as part of an upgrade to the park.']],
    parts: [{ name: 'Shiva', note: 'Seated, with one hand raised in blessing. The pair stand about 40 feet tall.', at: [-0.95, 4.7, 0] }, { name: 'Parvati', note: 'At his side, facing the same way.', at: [1.12, 3.9, 0.1] }, { name: 'Trident', note: 'Planted at the edge of the plinth.', at: [-2.05, 3.5, -0.2] }, { name: 'Ropeway', note: 'The original line to the top is about 350 metres long.', at: [2.1, 1.6, 2.1] }],
    sources: [['Wikipedia: Kailasagiri', wiki('Kailasagiri')], ['The Hans India: makeover', 'https://www.thehansindia.com/news/cities/visakhapatnam/kailasagiri-set-for-major-makeover-with-new-features-1154017']],
  },
  simhachalam: {
    shot: [0.05, 38],
    years: [['1098–99', 'An inscription of the Chola king Kulottunga I shows the temple was already important.'], ['13th century', 'Narasimhadeva I of the Eastern Ganga dynasty rebuilds much of the complex.'], ['1516', 'The Vijayanagara emperor Krishnadevaraya visits. He is said to have come again in 1519.']],
    parts: [{ name: 'Gopuram', note: 'The gateway tower, rising tier on tier to a row of finials.', at: [-3.9, 5.8, -0.7] }, { name: 'Flagstaff', note: 'The gilded dhwajasthambam in the open court.', at: [-0.6, 1.8, 1.4] }, { name: 'Shrine tower', note: 'A stepped vimana above one of the shrines.', at: [-1.6, 2.7, 0.3] }, { name: 'Pilgrim stair', note: 'Steps down the wooded hill to a gate at the bottom.', at: [2.8, -0.6, 3.6] }],
    sources: [['Wikipedia: Varaha Lakshmi Narasimha temple', wiki('Varaha_Lakshmi_Narasimha_temple,_Simhachalam')], ['Vajiram & Ravi: Simhachalam Temple', 'https://vajiramandravi.com/current-affairs/simhachalam-temple/']],
  },
  station: {
    shot: [-0.5, 40],
    years: [['7 October 1896', 'The station opens under the name Waltair.'], ['1899', 'The line to Cuttack opens.'], ['1987', 'Waltair station is renamed Visakhapatnam.']],
    parts: [{ name: 'Station front', note: 'Tiled roofs and a square central hall.', at: [-0.6, 2.2, -2.2] }, { name: 'Footbridge', note: 'Crosses every platform under one long roof.', at: [0.9, 2.6, 0] }, { name: 'Platforms', note: 'Expresses waiting under the canopy.', at: [-2.6, 1.4, -1.05] }],
    sources: [['Wikipedia: Visakhapatnam railway station', wiki('Visakhapatnam_railway_station')], ['Yo! Vizag: station history', 'https://yovizag.com/visakhapatnam-railway-station-legacy']],
  },
  jagadamba: {
    shot: [0.15, 36],
    parts: [{ name: 'Marquee', note: 'A row of bulbs over the doors, lit after dark.', at: [2.1, 1.5, 2.1] }, { name: 'Sun crest', note: 'The round sign above the corner entrance.', at: [1.55, 5, 1.55] }, { name: 'Shopfronts', note: 'Awnings along both side streets.', at: [2.9, 1.1, -1.4] }],
  },
  'vmrda-park': {
    shot: [0.6, 42],
    parts: [{ name: 'Fountain column', note: 'The eight paths of the park all meet here.', at: [0, 2.8, 0] }, { name: 'Skating rink', note: 'Beside the sea road.', at: [3.15, 0.4, -2.07] }, { name: 'Café', note: 'Tucked under the trees on the landward side.', at: [-2.1, 1, 3.26] }],
  },
  'rk-beach': {
    shot: [0.35, 36],
    years: [['1984', 'Kali Temple is built beside the beach, by the date local guides give.'], ['10 December 1996', 'The Victory at Sea memorial opens, for the sailors of the 1971 war.'], ['August 2002', 'INS Kursura, decommissioned the year before, opens as a museum.'], ['December 2017', 'The Navy’s TU-142 patrol aircraft becomes a museum too.']],
    parts: [{ name: 'Kali Temple', note: 'Bengali style, with nine pinnacles.', at: [-2.4, 3.2, -2.95] }, { name: 'Matsyadarshini', note: 'The seafront aquarium.', at: [1.7, 1.3, -3.05] }, { name: 'The sands', note: 'Snack carts, boats and volleyball, all drawn from imagination.', at: [0.3, 0.6, 0.9] }, { name: 'INS Kursura', note: 'A real submarine, 91 metres long, that you can walk through.', at: [1, 3.1, 1.4], site: 'kursura' }, { name: 'TU-142 aircraft', note: 'Flew 29 years for the Navy without an accident.', at: [-0.3, 2, -5], site: 'kursura' }, { name: 'Victory at Sea', note: 'The 1971 war memorial, shown in simplified form.', at: [0, 2.9, 0], site: 'victory' }],
    sources: [['Wikipedia: RK Beach', wiki('RK_Beach')], ['Wikipedia: Kali Temple', wiki('Kali_Temple,_Visakhapatnam')], ['Wikipedia: Victory at Sea Memorial', wiki('Victory_at_Sea_Memorial')], ['Indian Navy: Submarine Museum', 'https://indiannavy.nic.in/node/1077'], ['Indian Navy: TU-142M museum', 'https://indiannavy.nic.in/node/17496']],
  },
  stadium: {
    shot: [0.4, 42],
    years: [['2003', 'The ground opens.'], ['5 April 2005', 'M. S. Dhoni makes 148 against Pakistan here, his first one-day hundred.'], ['September 2009', 'It is renamed after Dr. Y. S. Rajasekhara Reddy.'], ['November 2016', 'India and England play its first Test match.']],
    parts: [{ name: 'The pitch', note: 'Twenty-two yards, with a game under way.', at: [0, 0.4, 0] }, { name: 'Covered stands', note: 'The round plan is mapped; the roofs are an illustration.', at: [0, 2.4, -3.7] }, { name: 'Floodlights', note: 'Lit after dark, for day–night matches.', at: [3.1, 4.9, 3.2] }],
    sources: [['Wikipedia: ACA–VDCA Cricket Stadium', wiki('ACA–VDCA_Cricket_Stadium')], ['ESPNcricinfo: ground page', 'https://www.espncricinfo.com/ci/content/ground/58547.html']],
  },
  port: {
    shot: [1.0, 34],
    years: [['1927–33', 'The Bengal Nagpur Railway digs the inner harbour, chiefly to export manganese ore.'], ['7 October 1933', 'The first ship, SS Jaladurga, comes in.'], ['19 December 1933', 'Lord Willingdon formally opens the port.']],
    parts: [{ name: 'Gantry crane', note: 'The trolley runs out along the boom and lowers a container.', at: [1.2, 4.5, -1.1] }, { name: 'Container yard', note: 'Boxes stacked up to three high.', at: [-4.4, 1.5, -2.3] }, { name: 'Quay', note: 'Cranes stand on rails along the water’s edge.', at: [2.6, 0.4, 1.2] }],
    sources: [['Visakhapatnam Port: our history', 'https://vizagport.com/Template/navigateTemplate/gnt/T3VyIEhpc3Rvcnk='], ['Wikipedia: Visakhapatnam Port', wiki('Visakhapatnam_Port')]],
  },
  'ross-hill': {
    shot: [0.4, 34],
    years: [['1864', 'Monsieur Ross, a judge, builds a house on the hilltop.'], ['1866–67', 'The house becomes a chapel. Sources differ on the exact year.'], ['1942', 'By local tradition, the bishop vows a yearly procession to the hill after an air raid on the town.']],
    parts: [{ name: 'Bell tower', note: 'Belfry, corner pinnacles and a slate-grey spire.', at: [0.93, 7.4, -0.12] }, { name: 'Church', note: 'White walls and pointed windows, on the flat crown of the hill.', at: [-0.4, 5.7, -0.12] }, { name: 'Pilgrims’ steps', note: 'Straight up the south face. The road winds round the hill instead.', at: [0.55, 2.4, 1.8] }],
    sources: [['Yo! Vizag: the legend of Ross Hill', 'https://yovizag.com/the-legend-of-the-historical-ross-hill-in-vizag'], ['Deccan Chronicle: Mary Matha feast', 'https://www.deccanchronicle.com/southern-states/andhra-pradesh/ap-thousands-throng-ross-hill-church-for-annual-mary-matha-feast-1845201']],
  },
  'dolphins-nose': {
    shot: [0.75, 36],
    years: [['1926', 'An inspection recommends the headland for a major lighthouse.'], ['15 June 1957', 'Lal Bahadur Shastri, then the transport minister, inaugurates the light.'], ['1997', 'The old incandescent lamp gives way to metal halide.']],
    parts: [{ name: 'Lantern', note: 'The light, its gallery and a domed cap.', at: [0, 4.6, 0] }, { name: 'Banded tower', note: 'Square masonry in black and white, 19 metres high.', at: [0.1, 1.5, 0.5] }, { name: 'Keeper’s quarters', note: 'A small walled station at the foot of the tower.', at: [-1.7, 0.6, 0.55] }],
    sources: [['Directorate General of Lighthouses', 'https://dgll.nic.in/DGLL-light-house-location/about-vishakhapatnam/dolphin-nose-lighthouse'], ['Lighthouses of India', 'https://ibiblio.org/lighthouse/inap.htm']],
  },
  'steel-plant': {
    shot: [0.35, 38],
    years: [['1966', 'After weeks of protest in which 32 people are killed in police firing, the city is promised its steel plant.'], ['20 January 1971', 'Indira Gandhi lays the foundation stone.'], ['1982', 'Rashtriya Ispat Nigam Limited is formed to run the works.'], ['1990', 'V. P. Singh dedicates the first blast furnace, Godavari.']],
    parts: [{ name: 'Cooling towers', note: 'Twin hyperbolic shells giving off steam.', at: [-6.8, 7.6, 0.4] }, { name: 'Blast furnace', note: 'The dark heart of the plant, glowing at its foot.', at: [-0.2, 6.3, 0.5] }, { name: 'Smokestacks', note: 'Banded red and white for aircraft.', at: [-1, 7.4, -4.2] }, { name: 'Rolling mill', note: 'The long blue shed.', at: [1.4, 2.9, 2.9] }],
    sources: [['The Hans India: the sacrifice behind the plant', 'https://www.thehansindia.com/posts/index/Andhra-Pradesh/2016-11-01/A-supreme-sacrifice-that-brought-VSP-to-Vizag/261901'], ['Wikipedia: Rashtriya Ispat Nigam', wiki('Rashtriya_Ispat_Nigam')]],
  },
  'andhra-univ': {
    shot: [0.35, 38],
    parts: [{ name: 'Central tower', note: 'Domed, with a clock looking over the lawn.', at: [0, 3.6, -0.2] }, { name: 'Colonnade', note: 'Shaded walks along both wings.', at: [-1.6, 1.2, 0.3] }, { name: 'Front lawn', note: 'Old trees between the building and the road.', at: [1.1, 1, 1.7] }],
  },
  airport: {
    shot: [0.3, 40],
    parts: [{ name: 'Terminal', note: 'Glass front under a wave-shaped roof.', at: [-0.6, 1.5, -0.7] }, { name: 'Control tower', note: 'Watches both of the crossing runways.', at: [3.6, 2.9, -0.9] }, { name: 'Apron', note: 'Aircraft turning round between flights.', at: [-1.7, 0.8, 1.5] }],
  },
  gitam: {
    shot: [0.4, 38],
    parts: [{ name: 'Dome', note: 'Sits over the round central block.', at: [0, 2.7, 0] }, { name: 'Teaching wings', note: 'Three floors on each side.', at: [-1.7, 1.7, -0.3] }, { name: 'Palm court', note: 'Along the front of the campus.', at: [1.2, 1.3, 1.8] }],
  },
  yarada: {
    shot: [0.5, 38],
    parts: [{ name: 'Coconut palms', note: 'They lean out along the back of the beach.', at: [-1.6, 1.7, 0] }, { name: 'Fishing boat', note: 'Pulled up above the tide.', at: [1.9, 0.4, 0.5] }, { name: 'Beach hut', note: 'Shade and tender coconuts.', at: [-0.6, 0.9, -0.4] }],
  },
  bheemili: {
    shot: [0.45, 36],
    years: [['17th century', 'The Dutch East India Company runs one of its main Coromandel settlements here.'], ['1861', 'Bheemunipatnam becomes a municipality, among the oldest in India.'], ['1868', 'The lighthouse is built.']],
    parts: [{ name: 'Clock tower', note: 'The centre of the old town.', at: [0, 3.3, 0] }, { name: 'Lighthouse', note: 'Beside the beach, near the river mouth.', at: [2, 2.4, -0.5] }, { name: 'Old bungalow', note: 'One of the tiled colonial houses.', at: [-2, 1.4, 0.1] }],
    sources: [['Wikipedia: Bheemunipatnam', wiki('Bheemunipatnam')], ['Yo! Vizag: heritage of Bheemili', 'https://yovizag.com/down-memory-lane-6-heritage-monuments-of-bheemili']],
  },
};
