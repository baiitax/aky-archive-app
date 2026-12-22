import type { Metadata } from 'next';
import { requireAdminPage, MODERATION_ROLES, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTACT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { deleteContactMessageAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Contact Messages' };

const COLUMNS: PowerColumn[] = [
  { key: 'name', label: 'Sender', kind: 'primary' },
  { key: 'subject', label: 'Subject' },
  { key: 'preview', label: 'Message Preview', kind: 'multiline' },
  { key: 'status', label: 'Status', kind: 'badge' },
  { key: 'created_at', label: 'Received', kind: 'datetime' },
];

export default async function ContactMessagesAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage(...MODERATION_ROLES);
  const sp = await searchParams;
  const search = cleanSearchTerm(firstParam(sp.search));
  const rawStatus = firstParam(sp.status);
  // Legacy 'unread' alias maps to 'new' (matches CONTACT_STATUS_OPTIONS enum)
  const normStatus = rawStatus === 'unread' ? 'new' : rawStatus;
  const statusFilter = CONTACT_STATUS_OPTIONS.some((o) => o.value === normStatus) ? normStatus : '';
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 15);

  const canDel = (ctx.role === 'super_admin' || ctx.role === 'admin') && roleHasPermission(ctx.role, 'messages.moderate');

  let q = ctx.supabase
    .from('contact_messages')
    .select('id, name, email, subject, message, status, created_at', { count: 'exact' });
  if (statusFilter) q = q.eq('status', statusFilter);
  if (search) q = q.or(`name.ilike.%${search}%,subject.ilike.%${search}%,email.ilike.%${search}%`);

  const [res, totalRes, cNew, cRead, cReplied] = await Promise.all([
    q.order('created_at', { ascending: false }).range(from, to),
    ctx.supabase.from('contact_messages').select('id', { count: 'exact', head: true }),
    ctx.supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    ctx.supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'read'),
    ctx.supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'replied'),
  ]);

  const rows = (res.error ? [] : (res.data ?? [])) as unknown as Record<string, unknown>[];
  const total = res.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);

  const tabs = [
    { label: 'All', href: '/admin/contact-messages', active: !statusFilter, count: totalRes.count ?? 0 },
    { label: 'New', href: '/admin/contact-messages?status=new', active: statusFilter === 'new', count: cNew.count ?? 0 },
    { label: 'Read', href: '/admin/contact-messages?status=read', active: statusFilter === 'read', count: cRead.count ?? 0 },
    { label: 'Replied', href: '/admin/contact-messages?status=replied', active: statusFilter === 'replied', count: cReplied.count ?? 0 },
  ];

  const mappedRows: PowerRowData[] = rows.map((r) => ({
    id: sval(r.id),
    title: sval(r.name) || 'Sender',
    subtitle: sval(r.email),
    values: {
      // Citizen strings rendered strictly as JSX text
      subject: sval(r.subject) || '(No subject)',
      preview: sval(r.message).slice(0, 200),
      status: sval(r.status, 'new'),
      created_at: sval(r.created_at),
    },
    viewHref: `/admin/contact-messages/${sval(r.id)}`,
  }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Citizen Correspondence"
        title="Contact Messages"
        description="Messages sent through the public contact form. Open a message to read in full, add internal notes, or reply by email."
      />
      <AdminFlash status={firstParam(sp.msg) || firstParam(sp.status) || null} error={firstParam(sp.err) || firstParam(sp.error) || null} />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search sender, email, or subject…"
        tabs={tabs}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        canWrite={false}
        bulkTarget={{ mode: 'messages' }}
        canDeleteRow={canDel}
        deleteAction={deleteContactMessageAction}
        deleteConfirm="Permanently delete this contact message? This cannot be undone."
        emptyTitle={statusFilter || search ? 'No messages in this queue' : 'Inbox is clear'}
        emptyDescription="Messages submitted via the public contact form appear here."
      />
    </div>
  );
}
