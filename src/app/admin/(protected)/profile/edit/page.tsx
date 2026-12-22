import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { AdminThumb } from '@/components/admin/admin-thumb';
import { updateOwnProfileAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Profile' };

export default async function EditOwnProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage();
  const sp = await searchParams;
  const { data: profile } = await ctx.supabase
    .from('profiles')
    .select('full_name, username, email, bio, profile_image')
    .eq('id', ctx.user.id)
    .maybeSingle();
  const p = (profile ?? {}) as Record<string, unknown>;
  const canUploadImage = roleHasPermission(ctx.role, 'storage.upload');

  return (
    <div className="row">
      <div className="col-lg-8 mx-auto">
        <AdminFlash error={firstParam(sp.error) || null} />
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">Edit Profile</h5>
          </div>
          <div className="card-body">
            {/* Only own fields full_name, username, bio, profile_image submitted; Email shown read-only with NO name attr */}
            <form action={updateOwnProfileAction}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="full_name" className="form-label">
                    Full Name
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="full_name"
                    name="full_name"
                    defaultValue={sval(p.full_name)}
                    required
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="username" className="form-label">
                    Username
                  </label>
                  <input type="text" className="form-control" id="username" name="username" defaultValue={sval(p.username)} required />
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="email_display" className="form-label">
                  Email
                </label>
                <input type="email" className="form-control" id="email_display" value={sval(p.email) || ctx.user.email || ''} readOnly disabled />
              </div>

              <div className="mb-3">
                <label htmlFor="bio" className="form-label">
                  Bio
                </label>
                <textarea className="form-control" id="bio" name="bio" rows={4} defaultValue={sval(p.bio)}></textarea>
              </div>

              {canUploadImage ? (
                <div className="mb-3">
                  <label htmlFor="profile_image" className="form-label">
                    Profile Image
                  </label>
                  <input className="form-control" type="file" id="profile_image" name="profile_image" accept="image/*" />
                  <div className="mt-2">
                    <AdminThumb raw={sval(p.profile_image)} alt="Profile" width={96} height={96} />
                  </div>
                </div>
              ) : null}

              <button type="submit" className="btn btn-primary">
                Update Profile
              </button>
              <Link href="/admin/profile" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
