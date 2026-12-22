import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminPage, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { KANO_INFO_FIELD_SPECS } from '@/lib/admin/kano-info-fields';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Kano Info' };

export default async function KanoInfoAdminIndexPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage();
  const sp = await searchParams;
  const canEdit = roleHasPermission(ctx.role, 'content.update');

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-body">
            <h5 className="card-title mb-0">Kano Info Sections</h5>
            <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
            <div className="table-responsive mt-3">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Page</th>
                    <th>Public URL</th>
                    {canEdit ? <th>Actions</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {KANO_INFO_FIELD_SPECS.map((s) => (
                    <tr key={s.pageKey}>
                      <td>{s.label}</td>
                      <td>
                        <Link href={s.publicPath} target="_blank" className="text-primary">
                          {s.publicPath}
                        </Link>
                      </td>
                      {canEdit ? (
                        <td>
                          <Link href={`/admin/kano-info/${s.pageKey}`} className="btn btn-sm btn-info">
                            Edit
                          </Link>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
