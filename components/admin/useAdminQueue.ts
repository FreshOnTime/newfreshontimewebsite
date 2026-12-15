'use client';
import { useEffect, useState } from 'react';
import { readWorkspace } from '@/lib/api/workspace-read';
export function useAdminQueue<T>(url: string, field: string) {
  const [items, setItems] = useState<T[]>([]), [pages, setPages] = useState(1), [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); let active = true;
    setLoading(true); setError('');
    void (async () => {
      try {
        const data = await readWorkspace<Record<string, unknown> & { pagination?: { total?: number; pages?: number }; total?: number; pages?: number }>(url, controller.signal);
        const rows = data?.[field];
        if (!Array.isArray(rows)) throw new Error('Unable to load this list. Please try again.');
        const { total, pages } = data.pagination || data;
        if (active) {
          setItems(rows);
          setTotal(typeof total === 'number' && Number.isFinite(total) ? total : rows.length);
          setPages(typeof pages === 'number' && Number.isFinite(pages) ? Math.max(1, pages) : 1);
        }
      } catch (failure) { if (active) setError(failure instanceof Error ? failure.message : 'Unable to load this list'); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; controller.abort(); };
  }, [url, field, version]);
  return { items, pages, total, loading, error, reload: () => setVersion(value => value+1) };
}
