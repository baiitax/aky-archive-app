import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { APP_ROLE_OPTIONS } from '@/lib/admin-constants';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Users & Roles' };

const ROLE_LABELS: Record<string, string> = Object.fromEntries(APP_ROLE_OPTIONS.map((r) => [r.value, r.label]));

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'User', kind: 'primary' },
  { key: 'username', label: 'Username', kind: 'mono' },
  { key: 'app_role', label: 'Role' },
  { key: 'is_active', label: 'Account Status', kind: 'badge' },
  { key: 'created_at', label: 'Joined', kind: 'date' },
];

export default async function UsersAdminListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin');
  const sp = await searchParams;
  const search = cleanSearchTerm(firstParam(sp.search));
  const roleFilter = firstParam(sp.app_role) || '';
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 20);

  let query = ctx.supabase
    .from('profiles')
    .select('id, full_name, username, email, app_role, is_active, created_at', { count: 'exact' });
  if (search) {
    query = query.or(`full_name.ilike.%${search}%,username.ilike.%${search}%,email.ilike.%${search}%`);
  }
  if (roleFilter) query = query.eq('app_role', roleFilter);

  const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];

  const mappedRows: PowerRowData[] = rows.map((r) => ({
    id: sval(r.id),
    title: sval(r.full_name) || sval(r.username) || sval(r.email) || 'User',
    subtitle: sval(r.email),
    values: {
      username: sval(r.username),
      app_role: ROLE_LABELS[sval(r.app_role)] || sval(r.app_role),
      is_active: r.is_active === false ? 'Inactive' : 'Active',
      created_at: sval(r.created_at),
    },
    editHref: `/admin/users/${sval(r.id)}/edit`,
  }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Administration · Super Admin Only"
        title="Users & Roles"
        description="Manage workbench accounts, editorial roles, and account activation. Only super admins can access this page."
        actionHref="/admin/users/new"
        actionLabel="New User"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search name, username, or email…"
        filter={{ param: 'app_role', label: 'Role', value: roleFilter, options: APP_ROLE_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        canWrite
        emptyTitle={search || roleFilter ? 'No matching users' : 'No users found'}
        emptyDescription="Try adjusting your search or role filter."
      />
    </div>
  );
}
