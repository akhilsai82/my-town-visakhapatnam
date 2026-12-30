import { Airport, AndhraUniversity, Bheemili, Gitam } from './Extra';
import { Jagadamba } from './Jagadamba';
import { Kailasagiri } from './Kailasagiri';
import { Port } from './Port';
import { RKBeach } from './RKBeach';
import { Rushikonda } from './Rushikonda';
import { RossHill } from './RossHill';
import { DolphinsNose, SagarNagar, TennetiPark, VmrdaPark, Yarada } from './Shore';
import { Simhachalam } from './Simhachalam';
import { Stadium } from './Stadium';
import { Station } from './Station';
import { SteelPlant } from './SteelPlant';
import { Zoo } from './Zoo';

/** Comment one out to work on the others in isolation. */
export function Landmarks() {
  return (
    <>
      <Rushikonda />
      <Zoo />
      <Stadium />
      <SagarNagar />
      <TennetiPark />
      <Kailasagiri />
      <Simhachalam />
      <Station />
      <Jagadamba />
      <VmrdaPark />
      <RKBeach />
      <Port />
      <RossHill />
      <DolphinsNose />
      <SteelPlant />
      <AndhraUniversity />
      <Airport />
      <Gitam />
      <Yarada />
      <Bheemili />
    </>
  );
}
