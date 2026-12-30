import { useEffect, useState } from 'react';
import { cameraActions } from '../scene/CameraRig';
import { useTown } from '../store';
import { trackCompass } from './Pins';

const Icon = ({ d }: { d: string }) => <svg aria-hidden viewBox="0 0 20 20" className="size-[18px] fill-none stroke-current stroke-[1.7]" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

export function MapControls() {
  const panel = useTown((s) => s.landmark !== null), riding = useTown((s) => s.vehicle !== null), goHome = useTown((s) => s.goHome), quality = useTown((s) => s.quality), setQuality = useTown((s) => s.setQuality);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggleFull = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  return (
    <div data-hud className={`absolute right-3 bottom-8 z-10 flex flex-col gap-2 sm:right-[2.05vw] sm:bottom-[3.7vh] ${panel ? 'hidden' : riding ? 'max-sm:hidden' : ''}`}>
      <button type="button" className="sheet knob rounded-full" onClick={() => cameraActions.faceNorth()} aria-label="Turn the map north-up" title="North up">
        <svg ref={trackCompass as never} aria-hidden viewBox="0 0 24 24" className="size-6"><path d="M12 2.500 15.500 12h-7z" fill="#c1503a" /><path d="M12 21.500 8.500 12h7z" fill="currentColor" opacity=".35" /></svg>
      </button>
      <div className="sheet flex flex-col overflow-hidden rounded-2xl">
        <button type="button" className="knob" onClick={() => cameraActions.zoomBy(1.6)} aria-label="Zoom in" title="Zoom in"><Icon d="M10 4v12M4 10h12" /></button>
        <button type="button" className="knob border-t border-line" onClick={() => cameraActions.zoomBy(1 / 1.6)} aria-label="Zoom out" title="Zoom out"><Icon d="M4 10h12" /></button>
        <button type="button" className="knob border-t border-line" onClick={goHome} aria-label="Back to the whole city" title="Whole city"><Icon d="M3.500 9.500 10 4l6.500 5.500M5.500 8.500V16h9V8.500" /></button>
        {document.fullscreenEnabled && <button type="button" className="knob border-t border-line" onClick={toggleFull} aria-label={full ? 'Leave full screen' : 'Full screen'} title={full ? 'Leave full screen' : 'Full screen'}><Icon d={full ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5'} /></button>}
        <button type="button" className="knob border-t border-line text-[11px] font-bold" onClick={() => setQuality(quality === 'high' ? 'low' : 'high')} aria-label={`Graphics: ${quality === 'high' ? 'full' : 'light'}. Switch`} title={`Graphics: ${quality === 'high' ? 'full detail' : 'light, for slower devices'}`}>{quality === 'high' ? 'HQ' : 'LQ'}</button>
      </div>
    </div>
  );
}
