import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, firstParam, isUuid } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { VisitationForm } from '@/components/admin/visitation-form';
import { updateVisitationAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Edit Visitation" };

export default async function EditVisitationPage({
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
    redirect(flashUrl('/admin/governor-visitations', 'error', 'Invalid ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'governor_visitations', id);
  if (!row) {
    redirect(flashUrl('/admin/governor-visitations', 'error', 'Visitation not found.'));
  }

  return (
    <>
      <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
      <VisitationForm action={updateVisitationAction.bind(null, sval(row.id))} initial={row} isEdit={true} />
    </>
  );
}
