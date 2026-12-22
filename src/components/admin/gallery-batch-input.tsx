'use client';

import { useState } from 'react';

/**
 * Native multi-file input (`name="images"`, `multiple`) stays in the DOM for `<form action>` upload;
 * this component renders parallel per-file `titles` and `descriptions` inputs aligned by selection index.
 */
export function GalleryBatchInput() {
  const [filesInfo, setFilesInfo] = useState<string[]>([]);

  return (
    <div>
      <div className="mb-3">
        <label htmlFor="images" className="form-label">
          Select Images
        </label>
        <input
          className="form-control"
          type="file"
          id="images"
          name="images[]"
          accept="image/*"
          multiple
          required
          onChange={(e) => {
            const list = Array.from(e.target.files ?? []);
            setFilesInfo(list.map((f) => f.name));
          }}
        />
        <small className="form-text text-muted">You can select multiple images to upload at once.</small>
      </div>

      {filesInfo.length > 0 ? (
        <div className="mt-3">
          {filesInfo.map((filename, i) => (
            <div key={`${i}-${filename}`} className="card border bg-light mb-3">
              <div className="card-body py-3">
                <p className="mb-2 fw-semibold text-dark small">
                  {i + 1}. <span>{filename}</span>
                </p>
                <div className="mb-2">
                  <label htmlFor={`title_${i}`} className="form-label mb-1">
                    Title
                  </label>
                  <input type="text" className="form-control" id={`title_${i}`} name={`titles[${i}]`} />
                </div>
                <div className="mb-1">
                  <label htmlFor={`desc_${i}`} className="form-label mb-1">
                    Description (Optional)
                  </label>
                  <textarea className="form-control" id={`desc_${i}`} name={`descriptions[${i}]`} rows={2}></textarea>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
