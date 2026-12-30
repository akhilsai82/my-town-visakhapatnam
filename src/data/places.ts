import { project } from '../world/projection';

/** Neighbourhoods and towns, at their OpenStreetMap `place` coordinates. `rank` 1 shows from the overview; 3 only close up. PM Palem has no OSM place node, so its label is placed by hand. */
const RAW: [string, number, number, 1 | 2 | 3][] = [
  ['Bheemunipatnam', 17.891, 83.451, 1], ['Tagarapuvalasa', 17.93, 83.426, 1], ['Anandapuram', 17.9039, 83.3705, 1], ['Madhurawada', 17.81, 83.354, 1], ['Kommadi', 17.8249, 83.3558, 2], ['PM Palem', 17.7985, 83.3535, 2], ['Rushikonda', 17.793, 83.385, 2],
  ['MVP Colony', 17.742, 83.336, 2], ['Hanumanthawaka', 17.76, 83.33, 3], ['Maddilapalem', 17.735, 83.321, 2], ['Seethammadhara', 17.743, 83.306, 2], ['Akkayyapalem', 17.738, 83.299, 3], ['Dwaraka Nagar', 17.729, 83.309, 2], ['RTC Complex', 17.7239, 83.307, 3], ['Siripuram', 17.723, 83.318, 3], ['Daba Gardens', 17.7172, 83.2986, 3], ['Maharani Peta', 17.708, 83.302, 3], ['Kancharapalem', 17.737, 83.27, 2], ['Arilova', 17.768, 83.308, 2], ['Waltair Uplands', 17.7285, 83.316, 3], ['Pedda Waltair', 17.731, 83.333, 3],
  ['Pendurthi', 17.821, 83.207, 1], ['Vepagunta', 17.7744, 83.2154, 2], ['Gopalapatnam', 17.748, 83.22, 1], ['NAD Junction', 17.7448, 83.2334, 3], ['Marripalem', 17.741, 83.248, 2], ['Adavivaram', 17.782, 83.266, 3], ['Kothavalasa', 17.896, 83.184, 1],
  ['Malkapuram', 17.687, 83.243, 2], ['Scindia', 17.688, 83.262, 3], ['Gajuwaka', 17.681, 83.213, 1], ['Auto Nagar', 17.6967, 83.1892, 3], ['Kurmannapalem', 17.687, 83.169, 2], ['Duvvada', 17.701, 83.155, 1], ['Sheela Nagar', 17.72, 83.202, 2], ['Ukkunagaram', 17.655, 83.149, 2], ['Gangavaram Port', 17.625, 83.232, 2], ['Aganampudi', 17.686, 83.135, 3], ['Old Town', 17.694, 83.292, 3],
];
export const PLACES = RAW.map(([name, lat, lon, rank]) => { const [x, z] = project(lat, lon); return { name, x, z, rank }; });
/** Broad natural features, lettered across the map. */
export const FEATURES = ([['Bay of Bengal', 17.684, 83.378, 'sea'], ['Kambalakonda', 17.7935, 83.318, 'hill'], ['Simhachalam Hills', 17.7615, 83.275, 'hill'], ['Dolphin’s Nose Hills', 17.673, 83.262, 'hill']] as const).map(([name, lat, lon, kind]) => { const [x, z] = project(lat, lon); return { name, x, z, kind }; });
