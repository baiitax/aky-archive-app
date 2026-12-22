import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { requireAdminPage } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { resolveSingleImage } from '@/lib/data/public';
import { APP_ROLE_OPTIONS } from '@/lib/admin-constants';
import { firstParam, sval } from '@/lib/admin/server-helpers';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'My Profile' };

export default async function MyProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage();
  const sp = await searchParams;

  const { data: profile } = await ctx.supabase
    .from('profiles')
    .select('full_name, username, email, bio, profile_image, app_role')
    .eq('id', ctx.user.id)
    .maybeSingle();
  const p = (profile ?? {}) as Record<string, unknown>;
  const fullName = sval(p.full_name) || ctx.user.email || '';
  const email = sval(p.email) || ctx.user.email || '';
  const username = sval(p.username);
  const bio = sval(p.bio);
  const roleLabel = APP_ROLE_OPTIONS.find((o) => o.value === ctx.role)?.label ?? ctx.role;

  const img = p.profile_image ? await resolveSingleImage(sval(p.profile_image)) : null;
  const imgSrc = img?.url ?? '/legacy-admin-images/profile/user-1.jpg';
  const imgW = img?.width && img.width > 0 ? img.width : 160;
  const imgH = img?.height && img.height > 0 ? img.height : 160;

  return (
    <div className="row">
      <div className="col-lg-12">
        <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
        <div className="card">
          <div className="card-body">
            <div className="row">
              <div className="col-lg-4 d-flex flex-column align-items-center justify-content-center text-center py-3">
                <Image
                  src={imgSrc}
                  alt={fullName || 'Profile'}
                  width={imgW}
                  height={imgH}
                  style={{ width: 160, height: 160, objectFit: 'cover', borderRadius: '50%' }}
                  className="mb-3"
                  unoptimized
                />
                <h5 className="mb-1 fw-semibold">{fullName}</h5>
                <p className="text-muted mb-0">{roleLabel}</p>
              </div>
              <div className="col-lg-8">
                <div className="d-flex justify-content-between align-items-center">
                  <h3 className="mb-0 h4">About Me</h3>
                  <Link href="/admin/profile/edit" className="btn btn-primary btn-sm">
                    Edit Profile
                  </Link>
                </div>
                <hr className="my-4" />
                <div className="row mb-3">
                  <div className="col-md-6 mb-2">
                    <label className="fw-semibold d-block">Full Name</label>
                    <p className="mb-0">{fullName || '—'}</p>
                  </div>
                  <div className="col-md-6 mb-2">
                    <label className="fw-semibold d-block">Username</label>
                    <p className="mb-0">{username || '—'}</p>
                  </div>
                  <div className="col-md-6 mb-2 mt-3">
                    <label className="fw-semibold d-block">Email</label>
                    <p className="mb-0">{email || '—'}</p>
                  </div>
                  <div className="col-md-6 mb-2 mt-3">
                    <label className="fw-semibold d-block">Role</label>
                    <p className="mb-0">{roleLabel}</p>
                  </div>
                  {bio ? (
                    <div className="col-12 mb-2 mt-3">
                      <label className="fw-semibold d-block">Bio</label>
                      <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>
                        {bio}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
