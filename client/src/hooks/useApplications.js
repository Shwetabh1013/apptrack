import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api/client';
import { PAGE_SIZE } from '../utils/constants';

// Owns the list + stats data and reloads it whenever the filters change.
export function useApplications({ status, search, sort, page }) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // If filters change quickly, an older request could finish after a newer
  // one and overwrite fresh results. Each load gets an id, and only the
  // latest load is allowed to update state.
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError('');
    try {
      const [list, statsData] = await Promise.all([
        api.listApplications({ status, search, sort, page, limit: PAGE_SIZE }),
        api.getStats(),
      ]);
      if (requestId !== latestRequest.current) return;
      setItems(list.items);
      setMeta(list.meta);
      setStats(statsData);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err.message);
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [status, search, sort, page]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, meta, stats, loading, error, reload: load };
}
