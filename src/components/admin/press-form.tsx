import Link from 'next/link';
import { sval } from '@/lib/admin/server-helpers';
import { isoDateOnly } from '@/lib/text';
import { TipTapEditor } from '@/components/admin/tiptap-editor';

export function PressForm({
  action,
  initial,
  isEdit,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: Record<string, unknown> | null;
  isEdit: boolean;
}) {
  const currentPdfName = initial ? sval(initial.pdf_filename) || sval(initial.pdf_storage_path) : '';

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit Press Release' : 'Add New Press Release'}</h5>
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
                <label className="form-label">Content</label>
                <TipTapEditor name="content" initialHtml={initial ? sval(initial.content) : ''} minHeight={320} />
              </div>

              <div className="mb-3">
                <label htmlFor="release_date" className="form-label">
                  Release Date
                </label>
                <input
                  type="date"
                  className="form-control"
                  id="release_date"
                  name="release_date"
                  defaultValue={initial ? isoDateOnly(sval(initial.release_date)) : ''}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="featured_image" className="form-label">
                  {isEdit ? 'Featured Image' : 'Featured Image (optional)'}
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
                  {isEdit ? 'PDF Document' : 'PDF Document (optional)'}
                </label>
                <input className="form-control" type="file" id="pdf_path" name="pdf_path" accept=".pdf,application/pdf" />
                {isEdit ? (
                  <small className="form-text text-muted d-block mt-1">
                    {currentPdfName ? `Current: PDF document. Leave blank to keep.` : 'Leave blank to keep.'}
                  </small>
                ) : null}
              </div>

              <button type="submit" className="btn btn-primary">
                {isEdit ? 'Update Press Release' : 'Create Press Release'}
              </button>
              <Link href="/admin/press-releases" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
