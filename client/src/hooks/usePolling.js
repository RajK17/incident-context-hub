import { useEffect } from 'react';

export function usePolling(callback, intervalMs) {
  useEffect(() => {
    const timer = setInterval(callback, intervalMs);
    return () => clearInterval(timer);
  }, [callback, intervalMs]);
}
