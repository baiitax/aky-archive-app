import type { Metadata } from 'next';
import { requireAdminPage, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { UserForm } from '@/components/admin/user-form';
import { createUserAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add New User' };

export default async function NewUserPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage('super_admin');
  const sp = await searchParams;
  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <UserForm action={createUserAction} isEdit={false} />
    </>
  );
}
