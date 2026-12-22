import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { findKanoSpec } from '@/lib/admin/kano-info-fields';
import { KANO_INFO_SEEDS } from '@/lib/legacy-content/kano-info';
import { updateKanoInfoAction } from '../actions';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ pageKey: string }> }): Promise<Metadata> {
  const { pageKey } = await params;
  const spec = findKanoSpec(pageKey);
  return { title: spec ? `Edit Kano Info: ${spec.label}` : 'Kano Info' };
}

export default async function EditKanoInfoSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ pageKey: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { pageKey } = await params;
  const spec = findKanoSpec(pageKey);
  if (!spec) notFound();

  const ctx = await requireAdminPage();
  const sp = await searchParams;
  const canEdit = roleHasPermission(ctx.role, 'content.update');

  const seed = KANO_INFO_SEEDS.find((s) => s.page_key === pageKey);
  const seedContent = (seed?.content ?? {}) as Record<string, unknown>;

  const { data: row } = await ctx.supabase
    .from('kano_info_sections')
    .select('title, content')
    .eq('slug', pageKey)
    .is('deleted_at', null)
    .limit(1)
    .maybeSingle();

  const dbContent = row?.content && typeof row.content === 'object' && !Array.isArray(row.content)
    ? (row.content as Record<string, unknown>)
    : {};
  const merged: Record<string, unknown> = { ...seedContent, ...dbContent };

  return (
    <div className="row">
      <div className="col-lg-10">
        <div className="card">
          <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
            <h5 className="card-title mb-0">{spec.label}</h5>
            <Link href={spec.publicPath} target="_blank" className="btn btn-sm btn-outline-primary">
              View Public Page
            </Link>
          </div>
          <div className="card-body">
            <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
            <form action={updateKanoInfoAction.bind(null, spec.pageKey)}>
              {spec.strings.map((f) => (
                <div className="mb-3" key={f.key}>
                  <label htmlFor={f.key} className="form-label">
                    {f.label}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id={f.key}
                    name={f.key}
                    defaultValue={sval(merged[f.key])}
                    readOnly={!canEdit}
                    required={f.key === 'h1'}
                  />
                </div>
              ))}
              {spec.arrays.map((f) => {
                const arr = Array.isArray(merged[f.key]) ? (merged[f.key] as unknown[]).map((x) => sval(x)).filter(Boolean) : [];
                const initialText = f.key === 'paragraphs' && arr.length === 0
                  ? (Array.isArray(seedContent[f.key]) ? (seedContent[f.key] as unknown[]).map((x) => sval(x)).join('\n') : '')
                  : arr.join('\n');
                return (
                  <div className="mb-3" key={f.key}>
                    <label htmlFor={f.key} className="form-label">
                      {f.label}
                    </label>
                    <textarea
                      className="form-control"
                      id={f.key}
                      name={f.key}
                      rows={f.key === 'lgas' ? 12 : 7}
                      defaultValue={initialText}
                      readOnly={!canEdit}
                    ></textarea>
                  </div>
                );
              })}
              {canEdit ? (
                <button type="submit" className="btn btn-primary">
                  Update Section
                </button>
              ) : null}
              <Link href="/admin/kano-info" className="btn btn-secondary ms-2">
                Back to Kano Info
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
