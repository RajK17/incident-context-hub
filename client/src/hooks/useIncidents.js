import { useCallback } from 'react';
import { api } from '../api/index.js';
import { useAsync } from './useAsync.js';
import { usePolling } from './usePolling.js';

export const POLL_MS = 10_000;

export function useIncidents({ status, severity, q, page }) {
  const load = useCallback(
    () =>
      api.incidents({
        status: status || undefined,
        severity: severity || undefined,
        q: q || undefined,
        page,
      }),
    [status, severity, q, page],
  );
  const result = useAsync(load);
  usePolling(result.reload, POLL_MS);
  return result;
}
