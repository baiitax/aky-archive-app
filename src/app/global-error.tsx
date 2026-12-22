'use client';

import { LuRotateCcw } from 'react-icons/lu';
import { ERROR_500 } from '@/lib/legacy-content/site';

export default function RootGlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FAF9F6', color: '#0F172A', fontFamily: 'system-ui, sans-serif', padding: '24px' }}>
        <div style={{ maxWidth: 480, textAlign: 'center', background: '#fff', padding: 40, borderRadius: 24, border: '1px solid #E2E8F0' }}>
          <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, color: '#0B4D32' }}>ERROR {ERROR_500.code}</p>
          <h1 style={{ fontSize: 32, marginTop: 12 }}>{ERROR_500.title}</h1>
          <p style={{ fontSize: 14, color: '#475569', marginTop: 12 }}>{ERROR_500.text}</p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 28, padding: '12px 20px', background: '#0B4D32', color: '#fff', borderRadius: 10, border: 0, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <LuRotateCcw size={16} /> Try again
          </button>
        </div>
      </body>
    </html>
  );
}
