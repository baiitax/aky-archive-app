'use client';

import { useState } from 'react';

interface VideoRow {
  key: string;
  title: string;
  videoUrl: string;
  description: string;
  thumbnailUrl: string;
}

export function VideoBatchInput() {
  const [rows, setRows] = useState<VideoRow[]>([
    { key: 'row-0', title: '', videoUrl: '', description: '', thumbnailUrl: '' },
  ]);

  function updateRow(key: string, field: keyof Omit<VideoRow, 'key'>, value: string) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  }

  return (
    <div>
      <ol className="text-muted small mb-4 ps-3">
        <li>Enter one or more video URLs (such as YouTube links) to add.</li>
        <li>For each video, you can provide a title and description.</li>
        <li>You can also provide a custom thumbnail URL for each video. If no thumbnail is provided, a default will be used.</li>
      </ol>

      {rows.map((row, idx) => (
        <div key={row.key} className="card bg-light border mb-3">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <strong className="small text-muted">Video {idx + 1}</strong>
              {rows.length > 1 ? (
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}>
                  Remove
                </button>
              ) : null}
            </div>

            <div className="mb-3">
              <label htmlFor={`video_url_${idx}`} className="form-label">
                Video URL
              </label>
              <input
                type="url"
                className="form-control"
                id={`video_url_${idx}`}
                name="video_urls"
                placeholder="https://www.youtube.com/watch?v=..."
                required
                value={row.videoUrl}
                onChange={(e) => updateRow(row.key, 'videoUrl', e.target.value)}
              />
            </div>

            <div className="row">
              <div className="col-md-6 mb-3">
                <label htmlFor={`title_${idx}`} className="form-label">
                  Title
                </label>
                <input
                  type="text"
                  className="form-control"
                  id={`title_${idx}`}
                  name="titles"
                  required
                  value={row.title}
                  onChange={(e) => updateRow(row.key, 'title', e.target.value)}
                />
              </div>
              <div className="col-md-6 mb-3">
                <label htmlFor={`thumb_${idx}`} className="form-label">
                  Thumbnail URL (Optional)
                </label>
                <input
                  type="url"
                  className="form-control"
                  id={`thumb_${idx}`}
                  name="thumbnails"
                  value={row.thumbnailUrl}
                  onChange={(e) => updateRow(row.key, 'thumbnailUrl', e.target.value)}
                />
              </div>
            </div>

            <div className="mb-1">
              <label htmlFor={`desc_${idx}`} className="form-label">
                Description
              </label>
              <textarea
                className="form-control"
                id={`desc_${idx}`}
                name="descriptions"
                rows={3}
                value={row.description}
                onChange={(e) => updateRow(row.key, 'description', e.target.value)}
              ></textarea>
            </div>
          </div>
        </div>
      ))}

      <div className="mb-4">
        <button
          type="button"
          className="btn btn-sm btn-outline-primary"
          onClick={() =>
            setRows((prev) => [
              ...prev,
              { key: `row-${prev.length}-${prev.length * 7}`, title: '', videoUrl: '', description: '', thumbnailUrl: '' },
            ])
          }
        >
          + Add Another Video URL
        </button>
      </div>
    </div>
  );
}
