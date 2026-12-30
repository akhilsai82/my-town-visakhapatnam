import { landmarkById, type LandmarkId } from './data/landmarks';
import { useTown } from './store';

/**
 * Shareable addresses: #/ is the map, #/landmark/<id> a landmark's page, #/about the notes.
 * The store stays in charge; this only mirrors it into the address bar and back.
 */
const read = () => {
  const [page, id] = location.hash.replace(/^#\/?/, '').split('/');
  return { landmark: page === 'landmark' && landmarkById(id as LandmarkId) ? (id as LandmarkId) : null, about: page === 'about' };
};
const TITLE = 'MY Town — Visakhapatnam';

export function startRouter() {
  const follow = () => {
    const to = read(), s = useTown.getState();
    if (to.landmark) { if (s.landmark !== to.landmark) s.selectLandmark(to.landmark); else if (s.about) s.setAbout(false); }
    else if (to.about) { if (!s.about) s.setAbout(true); }
    else if (s.landmark) s.goHome();
    else if (s.about) s.setAbout(false);
  };
  const mirror = () => {
    const { landmark, about } = useTown.getState(), hash = about ? '#/about' : landmark ? `#/landmark/${landmark}` : '#/';
    document.title = landmark ? `${landmarkById(landmark).name} — MY Town` : TITLE;
    if ((location.hash || '#/') !== hash) history.pushState(null, '', hash);
  };
  follow();
  mirror();
  const stop = useTown.subscribe(mirror);
  window.addEventListener('popstate', follow);
  window.addEventListener('hashchange', follow);
  return () => { stop(); window.removeEventListener('popstate', follow); window.removeEventListener('hashchange', follow); };
}
