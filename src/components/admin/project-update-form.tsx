import Link from 'next/link';
import { sval } from '@/lib/admin/server-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';

export function ProjectUpdateForm({
  action,
  initial,
  projects,
  isEdit,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: Record<string, unknown> | null;
  projects: { id: string; title: string }[];
  isEdit: boolean;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const selectedProject = initial ? sval(initial.project_id) : projects.length === 1 ? projects[0].id : '';
  return (
    <div className="row">
      <div className="col-lg-9">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit Project Update' : 'Add Project Update'}</h5>
          </div>
          <div className="card-body">
            <form action={action}>
              <div className="mb-3">
                <label htmlFor="project_id" className="form-label">
                  Project
                </label>
                <select className="form-select" id="project_id" name="project_id" defaultValue={selectedProject} required>
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-3">
                <label htmlFor="title" className="form-label">
                  Title
                </label>
                <input type="text" className="form-control" id="title" name="title" defaultValue={initial ? sval(initial.title) : ''} required />
              </div>
              <div className="mb-3">
                <label htmlFor="update_date" className="form-label">
                  Update Date
                </label>
                <input
                  type="date"
                  className="form-control"
                  id="update_date"
                  name="update_date"
                  defaultValue={initial ? sval(initial.update_date).slice(0, 10) : today}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="description" className="form-label">
                  Description
                </label>
                <textarea className="form-control" id="description" name="description" rows={5} defaultValue={initial ? sval(initial.description) : ''}></textarea>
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
                {isEdit ? 'Update Project Update' : 'Add Project Update'}
              </button>
              <Link href="/admin/project-updates" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
