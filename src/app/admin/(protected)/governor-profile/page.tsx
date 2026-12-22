import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { AdminThumb } from '@/components/admin/admin-thumb';
import { TipTapEditor } from '@/components/admin/tiptap-editor';
import { GOVERNOR_SEED_PROFILE } from '@/lib/legacy-content/governor';
import { updateGovernorProfileAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Edit Governor's Profile" };

export default async function GovernorProfileAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage();
  const sp = await searchParams;
  const canEdit = roleHasPermission(ctx.role, 'content.update');

  const { data: row } = await ctx.supabase
    .from('governor_profile')
    .select('name, title, profile_image, biography, priorities')
    .eq('slug', 'governor-profile')
    .is('deleted_at', null)
    .limit(1)
    .maybeSingle();

  const name = row ? sval(row.name) : GOVERNOR_SEED_PROFILE.name;
  const title = row ? sval(row.title) : GOVERNOR_SEED_PROFILE.title;
  const imageRaw = row?.profile_image ? sval(row.profile_image) : GOVERNOR_SEED_PROFILE.profile_image;
  const biography = row ? sval(row.biography) || GOVERNOR_SEED_PROFILE.biography : GOVERNOR_SEED_PROFILE.biography;
  const priorities = row ? sval(row.priorities) || GOVERNOR_SEED_PROFILE.priorities : GOVERNOR_SEED_PROFILE.priorities;

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">Edit Governor&apos;s Profile</h5>
          </div>
          <div className="card-body">
            <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
            <form action={updateGovernorProfileAction}>
              <div className="row">
                <div className="col-md-8">
                  <div className="mb-3">
                    <label htmlFor="name" className="form-label">
                      Full Name
                    </label>
                    <input type="text" className="form-control" id="name" name="name" defaultValue={name} readOnly={!canEdit} required />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="title" className="form-label">
                      Title
                    </label>
                    <input type="text" className="form-control" id="title" name="title" defaultValue={title} readOnly={!canEdit} required />
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="mb-3">
                    <label htmlFor="profile_image" className="form-label">
                      Profile Image
                    </label>
                    {canEdit ? (
                      <input className="form-control" type="file" id="profile_image" name="profile_image" accept="image/*" />
                    ) : null}
                    {imageRaw ? (
                      <div className="mt-2">
                        <AdminThumb raw={imageRaw} alt="Current Profile Image" width={140} height={150} />
                        <p className="form-text text-muted">Current image. Uploading a new one will replace it.</p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="biography" className="form-label">
                  Biography
                </label>
                <TipTapEditor name="biography" initialHtml={biography} minHeight={300} />
              </div>

              <div className="mb-3">
                <label htmlFor="priorities" className="form-label">
                  Key Priorities
                </label>
                <TipTapEditor name="priorities" initialHtml={priorities} minHeight={220} />
              </div>

              {canEdit ? (
                <button type="submit" className="btn btn-primary">
                  Update Profile
                </button>
              ) : null}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
