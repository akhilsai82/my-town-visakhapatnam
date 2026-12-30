import { useEffect, useState } from 'react';

/** Re-read a value from the live simulation every `ms`. React skips the render if it is unchanged. */
export function useSample<T extends string | number | boolean>(read: () => T, ms: number): T {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setValue(read()), ms);
    return () => clearInterval(id);
  });
  return value;
}
