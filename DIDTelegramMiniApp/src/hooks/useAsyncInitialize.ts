import { useEffect, useState } from 'react';

export function useAsyncInitialize<T>(
  asyncFunc: () => Promise<T>,
  deps: any[] = []
) {
  const [state, setState] = useState<T | null>(null);

  useEffect(() => {
    asyncFunc().then(setState);
  }, deps);

  return state;
}