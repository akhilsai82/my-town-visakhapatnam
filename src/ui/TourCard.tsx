import { useEffect, useState } from 'react';
import { landmarkById } from '../data/landmarks';
import { STORIES } from '../data/stories';
import { TOUR, useTown } from '../store';

const STAY = 7600; // flight time plus a pause to look around

/** Drives the guided tour and shows where we are. */
export function TourCard() {
  const tour = useTown((s) => s.tour), { stepTour, pauseTour, goHome } = useTown.getState();
  const stop = tour?.stop, paused = tour?.paused;
  const [left, setLeft] = useState(STAY);
  useEffect(() => setLeft(STAY), [stop]);
  useEffect(() => {
    if (stop === undefined || paused) return;
    const began = performance.now(), had = left;
    const id = setTimeout(() => stepTour(1), had);
    return () => { clearTimeout(id); setLeft(Math.max(600, had - (performance.now() - began))); };
    // `left` is only read when a leg starts or resumes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop, paused, stepTour]);
  if (!tour) return null;
  const l = landmarkById(TOUR[tour.stop]), first = STORIES[l.id].parts[0];
  return (
    <section data-hud aria-label="Guided tour" className="sheet slide-in absolute bottom-8 left-1/2 z-20 w-[min(440px,calc(100%-24px))] -translate-x-1/2 rounded-3xl p-4 [--from-y:30px] max-sm:bottom-9 sm:bottom-[3.7vh]">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1 pl-1" aria-live="polite">
          <p className="m-0 text-xs font-semibold tabular-nums text-soft">Stop {tour.stop + 1} of {TOUR.length}</p>
          <p className="m-0 truncate text-lg leading-snug font-bold">{l.name}</p>
          <p className="m-0 truncate text-[13px] text-soft">{first.name}: {first.note}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" className="knob rounded-full" onClick={() => pauseTour(!tour.paused)} aria-label={tour.paused ? 'Resume tour' : 'Pause tour'}>
            <svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-current">{tour.paused ? <path d="M6 3.500v13l11-6.500z" /> : <path d="M5 4h3.500v12H5zM11.500 4H15v12h-3.500z" />}</svg>
          </button>
          <button type="button" className="knob rounded-full" onClick={() => stepTour(1)} aria-label="Skip to next stop"><svg aria-hidden viewBox="0 0 20 20" className="size-5 fill-current"><path d="M4 3.500v13l8.500-6.500zM13.500 4H16v12h-2.500z" /></svg></button>
          <button type="button" className="knob rounded-full text-base" onClick={goHome} aria-label="Leave the tour">✕</button>
        </div>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>
        {TOUR.map((id, i) => <span key={id} className={`h-1 flex-1 rounded-full ${i <= tour.stop ? 'bg-accent' : 'bg-line'}`} />)}
      </div>
    </section>
  );
}
