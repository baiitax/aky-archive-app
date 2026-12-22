import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, firstParam, isUuid } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { updateVideoAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Video' };

export default async function EditVideoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin', 'editor');
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id) && !/^\d+$/.test(id)) {
    redirect(flashUrl('/admin/video-gallery', 'error', 'Invalid video ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'video_gallery', id);
  if (!row) {
    redirect(flashUrl('/admin/video-gallery', 'error', 'Video not found.'));
  }

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">Edit Video</h5>
          </div>
          <div className="card-body">
            <AdminFlash error={firstParam(sp.error) || null} />
            <form action={updateVideoAction.bind(null, sval(row.id))}>
              <div className="mb-3">
                <label htmlFor="title" className="form-label">
                  Title
                </label>
                <input type="text" className="form-control" id="title" name="title" defaultValue={sval(row.title)} required />
              </div>
              <div className="mb-3">
                <label htmlFor="description" className="form-label">
                  Description
                </label>
                <textarea className="form-control" id="description" name="description" rows={3} defaultValue={sval(row.description)}></textarea>
              </div>
              <div className="mb-3">
                <label htmlFor="video_url" className="form-label">
                  Video URL
                </label>
                <input
                  type="url"
                  className="form-control"
                  id="video_url"
                  name="video_url"
                  defaultValue={sval(row.video_url)}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="thumbnail_url" className="form-label">
                  Thumbnail URL (Optional)
                </label>
                <input type="url" className="form-control" id="thumbnail_url" name="thumbnail_url" defaultValue={sval(row.thumbnail_url)} />
              </div>
              <button type="submit" className="btn btn-primary">
                Update Video
              </button>
              <Link href="/admin/video-gallery" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
