'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Keeps every open dashboard page in step with guest changes:
 * - other tabs of this browser refresh at once (BroadcastChannel),
 * - other devices are caught by a light poll while the tab is visible.
 * router.refresh() re-renders server data without losing client state.
 */
export default function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('elario-guests') : null;
    let last = '';
    let timer: number | undefined;
    const check = async (force = false) => {
      try {
        const res = await fetch('/api/guests/version', { cache: 'no-store' });
        const { v } = await res.json();
        if (force || (last && v !== last)) router.refresh();
        last = v;
      } catch { /* offline — try next tick */ }
    };
    channel?.addEventListener('message', () => void check(true));

    // Announce our own successful changes to the other tabs.
    const original = window.fetch;
    window.fetch = async (input, init) => {
      const res = await original(input, init);
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
      if (res.ok && method !== 'GET' && /\/api\/(guests|seating)/.test(url)) channel?.postMessage(Date.now());
      return res;
    };

    const onVisible = () => { if (document.visibilityState === 'visible') void check(); };
    document.addEventListener('visibilitychange', onVisible);
    void check();
    timer = window.setInterval(() => { if (document.visibilityState === 'visible') void check(); }, 8000);
    return () => {
      window.fetch = original;
      channel?.close();
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [router]);
  return null;
}
