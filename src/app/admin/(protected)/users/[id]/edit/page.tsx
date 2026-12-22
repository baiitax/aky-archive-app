import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, firstParam, isUuid } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { UserForm } from '@/components/admin/user-form';
import { updateUserAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit User' };

export default async function EditUserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin');
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id) && !/^\d+$/.test(id)) {
    redirect(flashUrl('/admin/users', 'error', 'Invalid user ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'profiles', id);
  if (!row) {
    redirect(flashUrl('/admin/users', 'error', 'Invalid user ID.'));
  }

  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <UserForm action={updateUserAction.bind(null, sval(row.id))} initial={row} isEdit={true} isSelf={sval(row.id) === ctx.user.id} />
    </>
  );
}
