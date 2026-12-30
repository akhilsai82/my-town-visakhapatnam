import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { LANDMARKS, landmarkById, landmarkNo, nearbyLandmarks } from '../data/landmarks';
import { GROUP_OF, GROUPS, STORIES } from '../data/stories';
import { useTown, type Chapter } from '../store';

const TOTAL = String(LANDMARKS.length).padStart(2, '0');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A landmark's own page. Reading down it moves the camera from chapter to chapter. */
export function LandmarkPanel({ map = true }: { /** False when there is no 3D model to point at. */ map?: boolean }) {
  const id = useTown((s) => s.landmark), chapter = useTown((s) => s.chapter), part = useTown((s) => s.part);
  const { selectLandmark, goHome, setChapter, setPart } = useTown.getState();
  const scroller = useRef<HTMLDivElement>(null), jump = useRef(0);

  useEffect(() => {
    const el = scroller.current;
    if (!el || !id) return;
    el.scrollTop = 0;
    if (!calm()) gsap.from(el.querySelectorAll('[data-chapter="intro"] > *'), { y: 18, autoAlpha: 0, duration: 0.55, stagger: 0.05, ease: 'power2.out', delay: 0.15, clearProps: 'all' });
    // The chapter being read is the last one whose heading has passed the upper third
    const read = () => {
      if (performance.now() < jump.current) return;
      const top = el.getBoundingClientRect().top, all = [...el.querySelectorAll<HTMLElement>('[data-chapter]')];
      const atEnd = el.scrollTop > 8 && el.scrollTop + el.clientHeight >= el.scrollHeight - 6;
      const now = atEnd ? all.at(-1) : all.filter((s) => s.getBoundingClientRect().top - top < el.clientHeight * 0.38).at(-1);
      setChapter((now ?? all[0]).dataset.chapter as Chapter);
    };
    el.addEventListener('scroll', read, { passive: true });
    return () => el.removeEventListener('scroll', read);
  }, [id, setChapter]);
  if (!id) return null;

  const l = landmarkById(id), story = STORIES[id], group = GROUPS[GROUP_OF[id]];
  const index = LANDMARKS.findIndex((x) => x.id === id), next = LANDMARKS[(index + 1) % LANDMARKS.length], before = LANDMARKS[(index + LANDMARKS.length - 1) % LANDMARKS.length];
  const chapters: [Chapter, string][] = [['intro', 'About'], ...(story.years ? [['years', 'History'] as [Chapter, string]] : []), ['look', 'Look closer'], ['place', 'Nearby']];
  const go = (c: Chapter) => {
    const el = scroller.current, to = el?.querySelector<HTMLElement>(`[data-chapter="${c}"]`);
    if (!el || !to) return;
    jump.current = performance.now() + 700;
    setChapter(c);
    el.scrollTo({ top: c === 'intro' ? 0 : to.offsetTop - 8, behavior: calm() ? 'auto' : 'smooth' });
  };

  return (
    <aside data-hud key={id} aria-label={l.name} className="sheet slide-in absolute z-20 flex flex-col overflow-hidden rounded-3xl [--from-y:40px] max-md:inset-x-3 max-md:bottom-3 max-md:h-[52dvh] md:top-24 md:right-8 md:bottom-6 md:w-[400px] md:[--from-x:60px] md:[--from-y:0px]">
      <header className="flex items-center gap-2 border-b border-line py-2 pr-3 pl-6 md:pl-8">
        <span className="flex-1 text-sm font-semibold tabular-nums">{landmarkNo(id)} <span className="text-soft">of {TOTAL}</span></span>
        <button type="button" onClick={() => selectLandmark(before.id)} aria-label={`Previous: ${before.name}`} className="knob rounded-full"><Arrow back /></button>
        <button type="button" onClick={() => selectLandmark(next.id)} aria-label={`Next: ${next.name}`} className="knob rounded-full"><Arrow /></button>
        <button type="button" onClick={goHome} aria-label="Close and go back to the city" className="knob rounded-full text-lg">✕</button>
      </header>
      <nav aria-label="Sections" className="flex gap-1 border-b border-line px-4 py-2 md:px-6">
        {chapters.map(([c, name]) => <button key={c} type="button" aria-current={chapter === c || undefined} onClick={() => go(c)} className="chapter-tab">{name}</button>)}
      </nav>

      <div ref={scroller} data-scroll tabIndex={-1} className="relative flex-1 overflow-y-auto overscroll-contain px-6 pt-5 pb-6 outline-none md:px-8">
        <section data-chapter="intro">
          <h2 className="m-0 text-[28px] leading-[1.15] font-bold tracking-tight text-balance">{l.name}</h2>
          <p className="mt-1 mb-0 text-lg text-soft" lang="te">{l.telugu}</p>
          <p className="mt-3 mb-0 flex items-center gap-2 text-sm font-semibold"><span aria-hidden className="size-2.5 rounded-full" style={{ background: group.color }} />{l.category}</p>
          <p className="mt-4 mb-0 text-[15px] leading-relaxed">{l.history}</p>
        </section>

        {story.years && (
          <section data-chapter="years" className="pt-9">
            <h3 className="mt-0 mb-3 text-lg font-bold">History</h3>
            <ol className="m-0 list-none p-0">
              {story.years.map(([when, what]) => (
                <li key={when} className="relative border-l-2 border-line pb-5 pl-5 last:pb-0">
                  <span aria-hidden className="absolute top-1.5 -left-[7px] size-3 rounded-full border-2 border-[var(--paper)] bg-accent" />
                  <p className="m-0 text-sm font-bold text-accent">{when}</p>
                  <p className="mt-0.5 mb-0 text-[15px] leading-snug">{what}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section data-chapter="look" className="pt-9">
          <h3 className="mt-0 mb-1 text-lg font-bold">Look closer</h3>
          <p className="mt-0 mb-3 text-[13px] text-soft">{map ? 'Pick one to fly to it. ' : ''}The model is an illustration, not a survey.</p>
          <ul className="m-0 list-none p-0">
            {story.parts.map((p, i) => {
              const text = <><span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${part === i ? 'bg-accent text-paper' : 'bg-ink/10'}`}>{i + 1}</span><span><span className="block text-[15px] font-semibold">{p.name}</span><span className="block text-sm leading-snug text-soft">{p.note}</span></span></>;
              return <li key={p.name}>{map ? <button type="button" aria-pressed={part === i} onClick={() => { setChapter('look'); jump.current = performance.now() + 700; setPart(part === i ? null : i); }} className="-mx-2 flex w-[calc(100%+16px)] gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-ink/10">{text}</button> : <div className="flex gap-3 py-2.5">{text}</div>}</li>;
            })}
          </ul>
        </section>

        <section data-chapter="place" className="pt-9">
          <h3 className="mt-0 mb-1 text-lg font-bold">Nearby</h3>
          <p className="mt-0 mb-3 text-[13px] text-soft">{l.lat.toFixed(4)}° N, {l.lon.toFixed(4)}° E. Straight-line distances. <a className="text-inherit underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${l.lat}&mlon=${l.lon}#map=16/${l.lat}/${l.lon}`}>Open in OpenStreetMap</a></p>
          <div className="flex flex-col gap-2">
            {nearbyLandmarks(id).map(({ landmark: n, km }) => (
              <button key={n.id} type="button" onClick={() => selectLandmark(n.id)} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-2.5 text-left text-[15px] hover:border-ink hover:bg-ink/10">
                <span className="text-xs font-semibold tabular-nums text-accent">{landmarkNo(n.id)}</span><span className="flex-1">{n.name}</span><span className="text-xs tabular-nums text-soft">{km.toFixed(1)} km</span>
              </button>
            ))}
          </div>
          {story.sources && <p className="mt-6 mb-0 text-[13px] leading-relaxed text-soft">Sources: {story.sources.map(([name, url], i) => <span key={url}>{i ? '; ' : ''}<a className="text-inherit underline" href={url} target="_blank" rel="noreferrer">{name}</a></span>)}</p>}
          <button type="button" onClick={goHome} className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper hover:opacity-85">Back to the city</button>
        </section>
      </div>
    </aside>
  );
}
const Arrow = ({ back }: { back?: boolean }) => <svg aria-hidden viewBox="0 0 20 20" className={`size-[18px] fill-none stroke-current stroke-[1.8] ${back ? 'rotate-180' : ''}`} strokeLinecap="round" strokeLinejoin="round"><path d="M4 10h12M11 5l5 5-5 5" /></svg>;
