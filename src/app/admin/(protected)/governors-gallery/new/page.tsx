import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminPage, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { GalleryBatchInput } from '@/components/admin/gallery-batch-input';
import { uploadGalleryItemsAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Add New Image(s) to Governor's Gallery" };

export default async function NewGalleryItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage('super_admin', 'admin', 'editor');
  const sp = await searchParams;

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">Add New Image(s) to Governor&apos;s Gallery</h5>
          </div>
          <div className="card-body">
            <AdminFlash error={firstParam(sp.error) || null} />
            <form action={uploadGalleryItemsAction}>
              <div className="mb-3">
                <GalleryBatchInput />
              </div>
              <button type="submit" className="btn btn-primary">
                Upload Images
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
