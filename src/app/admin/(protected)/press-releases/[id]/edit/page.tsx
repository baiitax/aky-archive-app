import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, firstParam, isUuid } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PressForm } from '@/components/admin/press-form';
import { updatePressReleaseAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Press Release' };

export default async function EditPressReleasePage({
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
    redirect(flashUrl('/admin/press-releases', 'error', 'Invalid press release ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'press_releases', id);
  if (!row) {
    redirect(flashUrl('/admin/press-releases', 'error', 'Press release not found.'));
  }

  return (
    <>
      <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
      <PressForm action={updatePressReleaseAction.bind(null, sval(row.id))} initial={row} isEdit={true} />
    </>
  );
}
