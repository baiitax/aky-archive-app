import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminPage, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { VideoBatchInput } from '@/components/admin/video-batch-input';
import { createVideoItemsAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add New Video' };

export default async function NewVideoPage({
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
            <h5 className="card-title mb-0">Add New Video</h5>
          </div>
          <div className="card-body">
            <AdminFlash error={firstParam(sp.error) || null} />
            <form action={createVideoItemsAction}>
              <VideoBatchInput />
              <button type="submit" className="btn btn-primary">
                Add Video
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
