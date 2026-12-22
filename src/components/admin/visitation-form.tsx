import Link from 'next/link';
import { sval } from '@/lib/admin/server-helpers';
import { isoDateOnly } from '@/lib/text';
import { TipTapEditor } from '@/components/admin/tiptap-editor';

export function VisitationForm({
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
        <h1 className="h4 mb-3 fw-semibold">{isEdit ? 'Edit Visitation' : 'Add New Visitation'}</h1>
        <div className="card">
          <div className="card-header">
            <h6 className="card-title mb-0">Visitation Information</h6>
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
                <label className="form-label">Description</label>
                <TipTapEditor name="description" initialHtml={initial ? sval(initial.description) : ''} minHeight={260} />
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="visitation_date" className="form-label">
                    Visitation Date
                  </label>
                  <input
                    type="date"
                    className="form-control"
                    id="visitation_date"
                    name="visitation_date"
                    defaultValue={initial ? isoDateOnly(sval(initial.visitation_date)) : ''}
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
                <label htmlFor="featured_image" className="form-label">
                  Featured Image
                </label>
                <input className="form-control" type="file" id="featured_image" name="featured_image" accept="image/*" />
                {isEdit ? <small className="form-text text-muted d-block mt-1">Leave blank to keep the current image.</small> : null}
              </div>

              <div className="mb-3">
                <label htmlFor="video_url" className="form-label">
                  Video URL
                </label>
                <input type="url" className="form-control" id="video_url" name="video_url" defaultValue={initial ? sval(initial.video_url) : ''} />
              </div>

              <div className="mb-3">
                <label htmlFor="gallery" className="form-label">
                  Image Gallery (optional)
                </label>
                <input className="form-control" type="file" id="gallery" name="gallery[]" multiple accept="image/*" />
                <small className="form-text text-muted d-block mt-1">
                  {isEdit ? 'Upload new images to add to the gallery.' : 'You can select multiple images.'}
                </small>
              </div>

              <button type="submit" className="btn btn-primary">
                {isEdit ? 'Update' : 'Submit'}
              </button>
              <Link href="/admin/governor-visitations" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
