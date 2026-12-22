import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, firstParam, isUuid } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { AdminThumb } from '@/components/admin/admin-thumb';
import { updateGalleryItemAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Gallery Item' };

export default async function EditGalleryItemPage({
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
    redirect(flashUrl('/admin/governors-gallery', 'error', 'Invalid ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'governors_gallery', id);
  if (!row) {
    redirect(flashUrl('/admin/governors-gallery', 'error', 'Gallery item not found.'));
  }

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">Edit Gallery Item</h5>
          </div>
          <div className="card-body">
            <AdminFlash error={firstParam(sp.error) || null} />
            <form action={updateGalleryItemAction.bind(null, sval(row.id))}>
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
                <textarea className="form-control" id="description" name="description" rows={5} defaultValue={sval(row.description)}></textarea>
              </div>
              <div className="mb-3">
                <label htmlFor="image" className="form-label">
                  Image
                </label>
                <input className="form-control" type="file" id="image" name="image" accept="image/*" />
              </div>
              <div className="mb-3">
                <label className="form-label">Current Image</label>
                <AdminThumb raw={sval(row.image_path)} alt={sval(row.title)} width={180} height={120} />
              </div>
              <button type="submit" className="btn btn-primary">
                Update Gallery Item
              </button>
              <Link href="/admin/governors-gallery" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
