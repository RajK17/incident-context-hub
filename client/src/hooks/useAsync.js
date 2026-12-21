import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client.js';

/**
 * Runs `load` whenever it changes (wrap it in useCallback) and on reload().
 * A slow, older response is ignored so it cannot overwrite a newer one.
 */
export function useAsync(load) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const data = await load();
      if (request === latest.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (request !== latest.current) return;
      setState((old) => ({ ...old, error: errorMessage(error), loading: false }));
    }
  }, [load]);

  useEffect(() => {
    reload();
  }, [reload]);

  const setData = useCallback((data) => setState((old) => ({ ...old, data })), []);
  return { ...state, reload, setData };
}
