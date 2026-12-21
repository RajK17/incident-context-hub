import { useCallback, useState } from 'react';
import { errorMessage } from '../api/client.js';
import { api } from '../api/index.js';
import { useAsync } from './useAsync.js';

const NEXT_STATUS = { acknowledge: 'acknowledged', resolve: 'resolved' };

/** Loads one incident and applies actions optimistically, rolling back if the server refuses. */
export function useIncident(id) {
  const load = useCallback(() => api.incident(id), [id]);
  const result = useAsync(load);
  const [actionError, setActionError] = useState(null);
  const { data, setData, reload } = result;

  async function act(action) {
    const previous = data;
    setActionError(null);
    setData({ ...data, status: NEXT_STATUS[action] });
    try {
      await api[action](id);
    } catch (error) {
      setData(previous);
      setActionError(errorMessage(error));
    }
    await reload();
  }

  async function addNote(message) {
    setActionError(null);
    try {
      await api.addNote(id, message);
      await reload();
      return true;
    } catch (error) {
      setActionError(errorMessage(error));
      return false;
    }
  }

  return { ...result, act, addNote, actionError };
}
