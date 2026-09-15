'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiErrorMessage } from '@/lib/client-api';

export function PulseRefresh() {
  const router = useRouter();
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');

  async function refresh(force) {
    if (state === 'refreshing') return;
    setState('refreshing');
    setError('');
    try {
      const url = force ? '/api/admin/integrations/refresh?force=1' : '/api/admin/integrations/refresh';
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(await apiErrorMessage(res, 'Refresh failed'));
      const data = await res.json();
      if (data.skipped) throw new Error('A refresh is already running');
      setState('done');
      setTimeout(() => setState('idle'), 2500);
      router.refresh();
    } catch (err) {
      setState('error');
      setError(err.message);
      setTimeout(() => setState('idle'), 4000);
    }
  }

  const labels = { idle: '', refreshing: 'refreshing…', done: 'refreshed ✓', error: 'error' };
  const label = labels[state];

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      {state === 'error' && (
        <span style={{
          fontSize: 11,
          letterSpacing: '0.06em',
          color: 'rgb(180,0,0)',
          fontFamily: 'var(--font-mono)',
          maxWidth: 280,
        }}>
          {error}
        </span>
      )}
      {state !== 'error' && label && (
        <span style={{
          fontSize: 11,
          letterSpacing: '0.1em',
          color: 'var(--ink-soft)',
          fontFamily: 'var(--font-mono)',
        }}>
          {label}
        </span>
      )}
      <button
        type="button"
        onClick={() => refresh(false)}
        disabled={state === 'refreshing'}
        style={{
          padding: '9px 18px',
          border: '1px solid var(--ink)',
          background: 'transparent',
          color: 'var(--ink)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          cursor: state === 'refreshing' ? 'default' : 'pointer',
          opacity: state === 'refreshing' ? 0.5 : 1,
        }}
      >
        Refresh Now
      </button>
      <button
        type="button"
        onClick={() => refresh(true)}
        disabled={state === 'refreshing'}
        title="Re-run security and SEO checks even if they were updated recently"
        style={{
          padding: '9px 18px',
          border: '1px solid rgba(0,0,0,0.2)',
          background: 'transparent',
          color: 'var(--ink-soft)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          cursor: state === 'refreshing' ? 'default' : 'pointer',
          opacity: state === 'refreshing' ? 0.5 : 1,
        }}
      >
        Rescan Health
      </button>
    </div>
  );
}
