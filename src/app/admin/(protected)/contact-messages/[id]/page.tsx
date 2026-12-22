import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LuArrowLeft, LuMail } from 'react-icons/lu';
import { requireAdminPage, MODERATION_ROLES, findAdminRow, sval, flashUrl, firstParam, isUuid } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { ReplyMailForm } from '@/components/admin/reply-mail-form';
import { CONTACT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { updateContactDetailsAction, updateContactStatusAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'View Message' };

const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatReceivedFull(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const h24 = d.getUTCHours();
  const ampm = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${MONTHS_FULL[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}, ${h12}:${mm} ${ampm}`;
}

export default async function ViewContactMessagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage(...MODERATION_ROLES);
  const { id } = await params;
  const sp = await searchParams;

  if (!isUuid(id) && !/^\d+$/.test(id)) {
    redirect(flashUrl('/admin/contact-messages', 'error', 'Invalid message ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'contact_messages', id);
  if (!row) {
    redirect(flashUrl('/admin/contact-messages', 'error', 'Message not found.'));
  }

  // IMPORTANT: Never mutate `status` on GET. Only explicit POST buttons/forms below update status or admin_notes.
  const st = sval(row.status, 'new');
  const emailClean = sval(row.email).replace(/["\s<>]/g, '');
  const rid = sval(row.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:p-6">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0B4D32] dark:text-emerald-300">Citizen Message</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[var(--wb-ink)] sm:text-3xl">Message from {sval(row.name)}</h1>
        </div>
        <Link href="/admin/contact-messages" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--wb-line-strong)] px-3.5 text-xs font-semibold text-[var(--wb-ink)] hover:border-[#0B4D32]">
          <LuArrowLeft className="h-3.5 w-3.5" /> Back to inbox
        </Link>
      </div>

      <AdminFlash status={firstParam(sp.msg) || firstParam(sp.status) || null} error={firstParam(sp.err) || firstParam(sp.error) || null} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--wb-line)] pb-4">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[var(--wb-ink)]">
                <LuMail className="h-4 w-4 text-[#0B4D32] dark:text-emerald-300" /> Message details
              </h2>
              {st === 'new' ? (
                <form action={updateContactStatusAction}>
                  <input type="hidden" name="id" value={rid} />
                  <input type="hidden" name="status" value="read" />
                  <input type="hidden" name="return_to" value={`/admin/contact-messages/${rid}`} />
                  <button type="submit" className="min-h-[36px] rounded-lg bg-[#E8F3EE] px-3 text-xs font-semibold text-[#0B4D32] hover:bg-[#d6ebdf] dark:bg-emerald-500/15 dark:text-emerald-300">
                    Mark as read
                  </button>
                </form>
              ) : null}
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-12 sm:text-sm">
              <dt className="font-semibold text-[var(--wb-muted)] sm:col-span-3">From</dt>
              <dd className="text-[var(--wb-ink)] sm:col-span-9 [overflow-wrap:anywhere]">{sval(row.name)}</dd>
              <dt className="font-semibold text-[var(--wb-muted)] sm:col-span-3">Email</dt>
              <dd className="text-[var(--wb-ink)] sm:col-span-9 [overflow-wrap:anywhere]">
                {emailClean ? <a href={`mailto:${emailClean}`} className="text-[#0B4D32] underline dark:text-emerald-300">{sval(row.email)}</a> : '—'}
              </dd>
              <dt className="font-semibold text-[var(--wb-muted)] sm:col-span-3">Subject</dt>
              <dd className="text-[var(--wb-ink)] sm:col-span-9 [overflow-wrap:anywhere]">{sval(row.subject) || '—'}</dd>
              <dt className="font-semibold text-[var(--wb-muted)] sm:col-span-3">Received</dt>
              <dd className="font-mono text-xs text-[var(--wb-ink-soft)] sm:col-span-9">{formatReceivedFull(sval(row.created_at)) || sval(row.created_at)}</dd>
            </dl>

            {/* Citizen message rendered strictly as pre-wrapped JSX text (never HTML) */}
            <div className="mt-5 rounded-2xl bg-[var(--wb-surface-muted)] p-4 sm:p-5">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--wb-ink)] [overflow-wrap:anywhere]">{sval(row.message)}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:p-6">
            <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Status &amp; internal notes</h2>
            <form action={updateContactDetailsAction.bind(null, rid)} className="mt-4 space-y-4">
              <div>
                <label htmlFor="status" className="mb-1.5 block text-xs font-semibold text-[var(--wb-ink)]">Status</label>
                <select id="status" name="status" defaultValue={st} className="w-full rounded-xl border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] px-3.5 py-2.5 text-sm text-[var(--wb-ink)] outline-none focus:border-[#0B4D32] sm:max-w-xs">
                  {CONTACT_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="admin_notes" className="mb-1.5 block text-xs font-semibold text-[var(--wb-ink)]">Admin Notes (only visible to staff)</label>
                <textarea id="admin_notes" name="admin_notes" rows={4} defaultValue={sval(row.admin_notes)} className="w-full rounded-xl border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] px-3.5 py-2.5 text-sm text-[var(--wb-ink)] outline-none focus:border-[#0B4D32]" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="submit" className="min-h-[42px] rounded-xl bg-[#0B4D32] px-4 text-xs font-semibold text-white hover:bg-[#093d28]">Update message</button>
                <Link href="/admin/contact-messages" className="inline-flex min-h-[42px] items-center rounded-xl border border-[var(--wb-line-strong)] px-4 text-xs font-semibold text-[var(--wb-ink-soft)]">Back to list</Link>
              </div>
            </form>
          </section>
        </div>

        <aside className="xl:col-span-4">
          <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:p-6">
            <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Reply via Email</h2>
            <p className="mt-1 mb-4 text-xs text-[var(--wb-muted)]">Opens your default email client with this recipient pre-filled.</p>
            <ReplyMailForm recipientEmail={emailClean} defaultSubject={`Re: ${sval(row.subject)}`} />
          </section>
        </aside>
      </div>
    </div>
  );
}
