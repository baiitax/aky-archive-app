import Link from 'next/link';
import { sval } from '@/lib/admin/server-helpers';
import { isoDateOnly } from '@/lib/text';

export function CouncilForm({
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
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit Council Meeting' : 'Add New Council Meeting'}</h5>
          </div>
          <div className="card-body">
            <form action={action}>
              <div className="mb-3">
                <label htmlFor="title" className="form-label">
                  Title
                </label>
                <input type="text" className="form-control" id="title" name="title" defaultValue={initial ? sval(initial.title) : ''} required />
              </div>

              <div className="mb-3">
                <label htmlFor="description" className="form-label">
                  Description
                </label>
                <textarea className="form-control" id="description" name="description" rows={10} defaultValue={initial ? sval(initial.description) : ''}></textarea>
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="date" className="form-label">
                    Meeting Date
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="date"
                    name="date"
                    defaultValue={initial ? isoDateOnly(sval(initial.date)) : ''}
                    required
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="video" className="form-label">
                    Video URL (optional)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="video"
                    name="video"
                    placeholder="e.g., https://youtube.com/watch?v=..."
                    defaultValue={initial ? sval(initial.video) : ''}
                  />
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="featured_image" className="form-label">
                  Featured Image
                </label>
                <input className="form-control" type="file" id="featured_image" name="featured_image" accept="image/*" />
                {isEdit ? (
                  <small className="form-text text-muted d-block mt-1">
                    {initial && initial.featured_image ? 'Current image attached. Leave blank to keep.' : 'Leave blank to keep.'}
                  </small>
                ) : null}
              </div>

              <div className="mb-3">
                <label htmlFor="pdf_path" className="form-label">
                  PDF Document
                </label>
                <input className="form-control" type="file" id="pdf_path" name="pdf_path" accept=".pdf,application/pdf" />
                {isEdit ? (
                  <small className="form-text text-muted d-block mt-1">
                    {initial && initial.pdf_path ? 'Current PDF document attached. Leave blank to keep.' : 'Leave blank to keep.'}
                  </small>
                ) : null}
              </div>

              <div className="mb-3">
                <label htmlFor="gallery" className="form-label">
                  Image Gallery (optional)
                </label>
                <input className="form-control" type="file" id="gallery" name="gallery[]" multiple accept="image/*" />
                <br />
                <small className="form-text text-muted">
                  {isEdit ? 'Upload new images to add to the gallery. Existing images will be kept.' : 'You can select multiple images.'}
                </small>
              </div>

              <button type="submit" className="btn btn-primary">
                {isEdit ? 'Update Meeting' : 'Create Meeting'}
              </button>
              <Link href="/admin/council-meetings" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
