'use client';

import { useState } from 'react';
import type { MilestoneItem } from '@/lib/models';

interface RowItem {
  key: string;
  title: string;
  date: string;
  description: string;
}

export function MilestoneEditor({ initial = [] }: { initial?: MilestoneItem[] }) {
  const [rows, setRows] = useState<RowItem[]>(() =>
    initial.map((m, idx) => ({
      key: `init-${idx}-${m.title ?? ''}`,
      title: m.title ?? '',
      date: m.date ?? '',
      description: m.description ?? '',
    }))
  );

  function updateRow(key: string, field: 'title' | 'date' | 'description', value: string) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  }

  return (
    <div>
      {rows.map((row) => (
        <div key={row.key} className="card bg-light border mb-3">
          <div className="card-body py-3">
            <div className="row align-items-end">
              <div className="col-md-5 mb-2">
                <label className="form-label mb-1">Title</label>
                <input
                  type="text"
                  name="milestone_title[]"
                  className="form-control"
                  value={row.title}
                  onChange={(e) => updateRow(row.key, 'title', e.target.value)}
                />
              </div>
              <div className="col-md-3 mb-2">
                <label className="form-label mb-1">Date</label>
                <input
                  type="date"
                  name="milestone_date[]"
                  className="form-control"
                  value={row.date ? row.date.slice(0, 10) : ''}
                  onChange={(e) => updateRow(row.key, 'date', e.target.value)}
                />
              </div>
              <div className="col-md-12 mb-2">
                <label className="form-label mb-1">Description</label>
                <textarea
                  name="milestone_description[]"
                  className="form-control"
                  rows={2}
                  value={row.description}
                  onChange={(e) => updateRow(row.key, 'description', e.target.value)}
                />
              </div>
              <div className="col-12 d-flex justify-content-end">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-sm btn-outline-primary"
        onClick={() =>
          setRows((prev) => [
            ...prev,
            { key: `new-${prev.length}-${Date.now()}`, title: '', date: '', description: '' },
          ])
        }
      >
        Add Milestone
      </button>
    </div>
  );
}
