import Link from 'next/link';
import { PROJECT_CATEGORIES, PROJECT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { parseMilestonesJson, isoDateOnly } from '@/lib/text';
import { sval } from '@/lib/admin/server-helpers';
import { TipTapEditor } from '@/components/admin/tiptap-editor';
import { MilestoneEditor } from '@/components/admin/milestone-editor';

export function ProjectForm({
  action,
  initial,
  ministries,
  isEdit,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: Record<string, unknown> | null;
  ministries: string[];
  isEdit: boolean;
}) {
  const currentStatus = initial ? sval(initial.status, 'Not Started') : 'Not Started';
  const statusOptions = isEdit ? ['Not Started', 'In Progress', 'Ongoing', 'On Hold', 'Completed'] : [...PROJECT_STATUS_OPTIONS];
  const milestones = parseMilestonesJson(initial ? sval(initial.milestones) : '[]');

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit Project' : 'Add New Project'}</h5>
          </div>
          <div className="card-body">
            <form action={action}>
              <div className="mb-3">
                <label htmlFor="title" className="form-label">
                  Project Title
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="title"
                  name="title"
                  defaultValue={initial ? sval(initial.title) : ''}
                  required
                />
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="ministry" className="form-label">
                    Ministry
                  </label>
                  <select
                    className="form-select"
                    id="ministry"
                    name="ministry"
                    defaultValue={initial ? sval(initial.ministry) : ''}
                    required
                  >
                    <option value="">Select Ministry</option>
                    {ministries.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="category" className="form-label">
                    Category
                  </label>
                  <select
                    className="form-select"
                    id="category"
                    name="category"
                    defaultValue={initial ? sval(initial.category) : ''}
                    required
                  >
                    <option value="">{isEdit ? 'Select a Category' : 'Select Category'}</option>
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="lead" className="form-label">
                  Lead Paragraph
                </label>
                <textarea className="form-control" id="lead" name="lead" rows={2} defaultValue={initial ? sval(initial.lead) : ''}></textarea>
              </div>

              <div className="mb-3">
                <label className="form-label">Overview</label>
                <TipTapEditor name="overview" initialHtml={initial ? sval(initial.overview) : ''} minHeight={260} />
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="status" className="form-label">
                    Status
                  </label>
                  <select className="form-select" id="status" name="status" defaultValue={currentStatus}>
                    {statusOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="progress" className="form-label">
                    Progress (%)
                  </label>
                  <input
                    type="number"
                    className="form-control"
                    id="progress"
                    name="progress"
                    min={0}
                    max={100}
                    defaultValue={initial ? Number(initial.progress ?? 0) : 0}
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="start_date" className="form-label">
                    Start Date
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="start_date"
                    name="start_date"
                    defaultValue={initial ? isoDateOnly(sval(initial.start_date)) : ''}
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="completion_date" className="form-label">
                    Completion Date
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="completion_date"
                    name="completion_date"
                    defaultValue={initial ? isoDateOnly(sval(initial.completion_date)) : ''}
                  />
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="featured_image" className="form-label">
                  Featured Image
                </label>
                <input className="form-control" type="file" id="featured_image" name="featured_image" accept="image/*" />
              </div>

              <div className="mb-3">
                <label htmlFor="gallery" className="form-label">
                  Image Gallery
                </label>
                <input className="form-control" type="file" id="gallery" name="gallery[]" multiple accept="image/*" />
                {isEdit ? (
                  <>
                    <br />
                    <small className="form-text text-muted">Upload new images to add to the gallery.</small>
                  </>
                ) : null}
              </div>

              <div className="mb-3">
                <label htmlFor="video_url" className="form-label">
                  Video URL
                </label>
                <input
                  type="text"
                  className="form-control"
                  id="video_url"
                  name="video_url"
                  placeholder="e.g., https://youtube.com/watch?v=..."
                  defaultValue={initial ? sval(initial.video) : ''}
                />
              </div>

              <div className="mb-3">
                <label htmlFor="map_embed" className="form-label">
                  Map Embed Code
                </label>
                <textarea className="form-control" id="map_embed" name="map_embed" rows={3} defaultValue={initial ? sval(initial.map_embed) : ''}></textarea>
              </div>

              <div className="mb-3">
                <label className="form-label">Milestones</label>
                <MilestoneEditor initial={milestones} />
              </div>

              <button type="submit" className="btn btn-primary">
                {isEdit ? 'Update Project' : 'Create Project'}
              </button>
              <Link href="/admin/projects" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
