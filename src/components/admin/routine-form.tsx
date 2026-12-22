import Link from 'next/link';
import { sval } from '@/lib/admin/server-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';

export function RoutineForm({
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
      <div className="col-lg-9">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit Routine Entry' : 'Add Routine Entry'}</h5>
          </div>
          <div className="card-body">
            <form action={action}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="routine_date" className="form-label">
                    Date
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="routine_date"
                    name="routine_date"
                    defaultValue={initial ? sval(initial.routine_date).slice(0, 10) : today}
                    required
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="location" className="form-label">
                    Location
                  </label>
                  <input type="text" className="form-control" id="location" name="location" defaultValue={initial ? sval(initial.location) : ''} />
                </div>
              </div>
              <div className="mb-3">
                <label htmlFor="title" className="form-label">
                  Title
                </label>
                <input type="text" className="form-control" id="title" name="title" defaultValue={initial ? sval(initial.title) : ''} required />
              </div>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="start_time" className="form-label">
                    Start Time
                  </label>
                  <input type="time" className="form-control" id="start_time" name="start_time" defaultValue={initial ? sval(initial.start_time).slice(0, 5) : ''} />
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="end_time" className="form-label">
                    End Time
                  </label>
                  <input type="time" className="form-control" id="end_time" name="end_time" defaultValue={initial ? sval(initial.end_time).slice(0, 5) : ''} />
                </div>
              </div>
              <div className="mb-3">
                <label htmlFor="description" className="form-label">
                  Description
                </label>
                <textarea className="form-control" id="description" name="description" rows={4} defaultValue={initial ? sval(initial.description) : ''}></textarea>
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
                {isEdit ? 'Update Routine' : 'Add Routine'}
              </button>
              <Link href="/admin/routine" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
