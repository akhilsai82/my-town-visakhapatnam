/** Small solid icons, coloured by the surrounding text. */
const size = 'size-[1.15em] shrink-0 fill-current';

export const SunIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className={size}>
    <circle cx="10" cy="10" r="4.2" />
    {Array.from({ length: 8 }, (_, i) => <rect key={i} x="9.1" y="0.6" width="1.8" height="3.4" rx="0.9" transform={`rotate(${i * 45} 10 10)`} />)}
  </svg>
);
export const MoonIcon = () => (
  <svg aria-hidden viewBox="0 0 20 20" className={size}><path d="M7.500 1.800a8.600 8.600 0 1 0 10.900 10.900A7.400 7.400 0 0 1 7.500 1.800z" /></svg>
);
