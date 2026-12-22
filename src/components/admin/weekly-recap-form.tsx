import Link from 'next/link';
import { sval } from '@/lib/admin/server-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { TipTapEditor } from '@/components/admin/tiptap-editor';
import { AdminThumb } from '@/components/admin/admin-thumb';

export function WeeklyRecapForm({
  action,
  initial,
  isEdit,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: Record<string, unknown> | null;
  isEdit: boolean;
}) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit Weekly Recap' : 'Add Weekly Recap'}</h5>
          </div>
          <div className="card-body">
            <form action={action}>
              <div className="row">
                <div className="col-md-8 mb-3">
                  <label htmlFor="title" className="form-label">
                    Title
                  </label>
                  <input type="text" className="form-control" id="title" name="title" defaultValue={initial ? sval(initial.title) : ''} required />
                </div>
                <div className="col-md-4 mb-3">
                  <label htmlFor="recap_date" className="form-label">
                    Recap Date
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="recap_date"
                    name="recap_date"
                    defaultValue={initial ? sval(initial.recap_date).slice(0, 10) : today}
                    required
                  />
                </div>
              </div>
              <div className="mb-3">
                <label htmlFor="summary" className="form-label">
                  Summary
                </label>
                <textarea className="form-control" id="summary" name="summary" rows={4} defaultValue={initial ? sval(initial.summary) : ''}></textarea>
              </div>
              <div className="mb-3">
                <label className="form-label">Content</label>
                <TipTapEditor name="content" initialHtml={initial ? sval(initial.content) : ''} />
              </div>
              <div className="mb-3">
                <label htmlFor="featured_image" className="form-label">
                  Featured Image
                </label>
                <input className="form-control" type="file" id="featured_image" name="featured_image" accept="image/*" />
                {isEdit && initial?.featured_image ? (
                  <div className="mt-2">
                    <AdminThumb raw={sval(initial.featured_image)} alt="Featured" width={180} height={110} />
                  </div>
                ) : null}
              </div>
              <div className="mb-3">
                <label htmlFor="content_status" className="form-label">
                  Status
                </label>
                <select
                  className="form-select"
                  id="content_status"
                  name="content_status"
                  defaultValue={initial ? sval(initial.content_status, 'published') : 'published'}
                  style={{ maxWidth: 260 }}
                >
                  {CONTENT_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary">
                {isEdit ? 'Update Weekly Recap' : 'Add Weekly Recap'}
              </button>
              <Link href="/admin/weekly-recap" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
