import Link from 'next/link';
import { sval } from '@/lib/admin/server-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';

export function MinistryForm({
  action,
  initial,
  isEdit,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: Record<string, unknown> | null;
  isEdit: boolean;
}) {
  return (
    <div className="row">
      <div className="col-lg-8">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit Ministry' : 'Add New Ministry'}</h5>
          </div>
          <div className="card-body">
            <form action={action}>
              <div className="mb-3">
                <label htmlFor="name" className="form-label">
                  Ministry Name
                </label>
                <input type="text" className="form-control" id="name" name="name" defaultValue={initial ? sval(initial.name) : ''} required />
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
                >
                  {CONTENT_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary">
                {isEdit ? 'Update Ministry' : 'Add Ministry'}
              </button>
              <Link href="/admin/ministries" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
