'use client';

import { useState } from 'react';
import { LuSearch } from 'react-icons/lu';

export function LgaFilterGrid({ lgas }: { lgas: readonly string[] }) {
  const [q, setQ] = useState('');
  const s = q.trim().toLowerCase();
  const shown = lgas.filter((name) => !s || name.toLowerCase().includes(s));

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <label htmlFor="lga-search" className="sr-only">Filter local government areas</label>
          <input
            id="lga-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find a Local Government Area…"
            className="field-input !pl-10"
          />
        </div>
        <p className="font-mono text-xs text-muted tabular">{shown.length} of {lgas.length} LGAs</p>
      </div>

      {shown.length === 0 ? (
        <p className="mt-8 rounded-xl border border-line bg-surface p-6 text-sm text-muted">No Local Government Area matches “{q}”.</p>
      ) : (
        <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((name) => {
            const originalIdx = lgas.indexOf(name);
            return (
              <li
                key={name}
                className="flex min-h-[44px] items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3.5 transition-colors hover:border-brand"
              >
                <span className="font-mono text-xs font-semibold text-brand tabular">{String(originalIdx + 1).padStart(2, '0')}</span>
                <span className="text-sm font-semibold text-ink break-words">{name}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
