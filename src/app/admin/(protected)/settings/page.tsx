import type { Metadata } from 'next';
import { requireAdminPage, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { updateSettingsAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Application Settings' };

function asStr(v: unknown): string {
  if (typeof v === 'string') return v;
  if (v === null || v === undefined) return '';
  return String(v);
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin');
  const sp = await searchParams;

  const { data } = await ctx.supabase.from('site_settings').select('key, value');
  const map = new Map<string, string>();
  for (const r of (data ?? []) as Array<Record<string, unknown>>) {
    map.set(String(r.key), asStr(r.value));
  }

  const theme = map.get('default_theme') || 'light';

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">Application Settings</h5>
          </div>
          <div className="card-body">
            <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
            <form action={updateSettingsAction}>
              <div className="mb-3">
                <label htmlFor="site_name" className="form-label">
                  Site Name
                </label>
                <input type="text" className="form-control" id="site_name" name="site_name" defaultValue={map.get('site_name') ?? ''} />
              </div>
              <div className="mb-3">
                <label htmlFor="admin_email" className="form-label">
                  Admin Email
                </label>
                <input type="email" className="form-control" id="admin_email" name="admin_email" defaultValue={map.get('admin_email') ?? ''} />
              </div>
              <div className="mb-3">
                <label htmlFor="default_theme" className="form-label">
                  Default Theme
                </label>
                <select className="form-select" id="default_theme" name="default_theme" defaultValue={theme === 'dark' ? 'dark' : 'light'}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary">
                Update Settings
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
