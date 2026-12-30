/** Small solid icons, coloured by the surrounding text. */
const size = 'size-[1.15em] shrink-0 fill-current';

export const SunIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className={size}>
    <circle cx="10" cy="10" r="4.2" />
    {Array.from({ length: 8 }, (_, i) => <rect key={i} x="9.1" y="0.6" width="1.8" height="3.4" rx="0.9" transform={`rotate(${i * 45} 10 10)`} />)}
  </svg>
);
export const CompassIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className="size-[1.15em] shrink-0 fill-none stroke-current stroke-[1.6]"><circle cx="10" cy="10" r="8" /><path d="m13.400 6.600-2 4.800-4.800 2 2-4.800z" className="fill-current" strokeLinejoin="round" /></svg>
);
export const PinIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className={size}><path fillRule="evenodd" d="M10 1a6.500 6.500 0 0 0-6.500 6.500C3.500 12 10 19 10 19s6.500-7 6.500-11.500A6.500 6.500 0 0 0 10 1zm0 4.200a2.400 2.400 0 1 1 0 4.800 2.400 2.400 0 0 1 0-4.800z" /></svg>
);
export const MoonIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className={size}><path d="M7.500 1.800a8.600 8.600 0 1 0 10.900 10.900A7.400 7.400 0 0 1 7.500 1.800z" /></svg>
);
