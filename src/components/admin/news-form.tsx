import Link from 'next/link';
import { NEWS_STATUS_OPTIONS } from '@/lib/admin-constants';
import { sval } from '@/lib/admin/server-helpers';
import { formatInputDatetimeLocal } from '@/lib/text';
import { TipTapEditor } from '@/components/admin/tiptap-editor';

export interface AuthorOption {
  id: string;
  label: string;
  legacy_id: number | null;
}

export function NewsForm({
  action,
  initial,
  ministries,
  authors,
  isEdit,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: Record<string, unknown> | null;
  ministries: string[];
  authors: AuthorOption[];
  isEdit: boolean;
}) {
  const initialAuthorUuid = initial ? sval(initial.author_profile_id) : '';
  const matchedByLegacy = initial
    ? authors.find((a) => a.legacy_id !== null && a.legacy_id === Number(initial.author_id))?.id ?? ''
    : '';
  const selectedAuthor = initialAuthorUuid || matchedByLegacy;
  const initialStatus = initial ? sval(initial.status, 'draft') : 'draft';

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit Article' : 'Add New Article'}</h5>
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
                <label htmlFor="excerpt" className="form-label">
                  Excerpt
                </label>
                <textarea className="form-control" id="excerpt" name="excerpt" rows={3} defaultValue={initial ? sval(initial.excerpt) : ''}></textarea>
              </div>

              <div className="mb-3">
                <label className="form-label">Content</label>
                <TipTapEditor name="content" initialHtml={initial ? sval(initial.content) : ''} minHeight={320} />
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="category" className="form-label">
                    Category
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="category"
                    name="category"
                    placeholder="e.g., Agriculture, Technology"
                    defaultValue={initial ? sval(initial.category) : ''}
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="ministry" className="form-label">
                    Ministry
                  </label>
                  <select className="form-select" id="ministry" name="ministry" defaultValue={initial ? sval(initial.ministry) : ''}>
                    <option value="">Select Ministry</option>
                    {ministries.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="featured_image" className="form-label">
                  Featured Image
                </label>
                <input className="form-control" type="file" id="featured_image" name="featured_image" accept="image/*" />
                {isEdit ? (
                  <small className="form-text text-muted d-block mt-1">Leave blank to keep the current image.</small>
                ) : null}
              </div>

              <div className="mb-3">
                <label htmlFor="author_id" className="form-label">
                  Author
                </label>
                <select className="form-select" id="author_id" name="author_id" defaultValue={selectedAuthor} required>
                  <option value="">Select Author</option>
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="status" className="form-label">
                    Status
                  </label>
                  <select className="form-select" id="status" name="status" defaultValue={initialStatus}>
                    {NEWS_STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="published_at" className="form-label">
                    Publish Date (optional)
                  </label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    id="published_at"
                    name="published_at"
                    defaultValue={initial ? formatInputDatetimeLocal(sval(initial.published_at)) : ''}
                  />
                  <small className="form-text text-muted">
                    If status is &apos;Published&apos; and this is empty, the current time will be used.
                  </small>
                </div>
              </div>

              <button type="submit" className="btn btn-primary">
                {isEdit ? 'Update Article' : 'Create Article'}
              </button>
              <Link href="/admin/news" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
