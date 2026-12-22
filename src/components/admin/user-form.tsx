import Link from 'next/link';
import { sval } from '@/lib/admin/server-helpers';
import { APP_ROLE_OPTIONS, USER_STATUS_OPTIONS } from '@/lib/admin-constants';

export function UserForm({
  action,
  initial,
  isEdit,
  isSelf = false,
}: {
  action: (fd: FormData) => Promise<void>;
  initial?: Record<string, unknown> | null;
  isEdit: boolean;
  isSelf?: boolean;
}) {
  const roleValue = initial ? sval(initial.app_role, 'viewer') : 'viewer';
  const statusValue = initial ? (initial.is_active === false ? 'Inactive' : 'Active') : 'Active';

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title mb-0">{isEdit ? 'Edit User' : 'Add New User'}</h5>
          </div>
          <div className="card-body">
            <form action={action}>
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
                    defaultValue={initial ? sval(initial.full_name) : ''}
                    required
                  />
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="username" className="form-label">
                    Username
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="username"
                    name="username"
                    defaultValue={initial ? sval(initial.username) : ''}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="email" className="form-label">
                  Email Address
                </label>
                <input type="email" className="form-control" id="email" name="email" defaultValue={initial ? sval(initial.email) : ''} required />
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="password" className="form-label">
                    {isEdit ? 'New Password' : 'Password'}
                  </label>
                  <input type="password" className="form-control" id="password" name="password" autoComplete="new-password" required={!isEdit} />
                  {isEdit ? <small className="form-text text-muted d-block mt-1">Leave blank to keep the current password.</small> : null}
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="password_confirm" className="form-label">
                    {isEdit ? 'Confirm New Password' : 'Confirm Password'}
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    id="password_confirm"
                    name="password_confirm"
                    autoComplete="new-password"
                    required={!isEdit}
                  />
                </div>
              </div>

              <div className="row">
                <div className="col-md-6 mb-3">
                  <label htmlFor="role" className="form-label">
                    Role
                  </label>
                  <select className="form-select" id="role" name="role" defaultValue={roleValue} disabled={isSelf}>
                    {APP_ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  {isSelf && isEdit ? <small className="form-text text-muted d-block mt-1">You cannot change your own role.</small> : null}
                </div>
                <div className="col-md-6 mb-3">
                  <label htmlFor="status" className="form-label">
                    Status
                  </label>
                  <select className="form-select" id="status" name="status" defaultValue={statusValue} disabled={isSelf}>
                    {USER_STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  {isSelf && isEdit ? <small className="form-text text-muted d-block mt-1">You cannot change your own status.</small> : null}
                </div>
              </div>

              {/* Hidden inputs carry role/status when disabled for self-edit so server sees consistent values */}
              {isSelf ? (
                <>
                  <input type="hidden" name="role" value={roleValue} />
                  <input type="hidden" name="status" value={statusValue} />
                </>
              ) : null}

              <button type="submit" className="btn btn-primary">
                {isEdit ? 'Update User' : 'Create User'}
              </button>
              <Link href="/admin/users" className="btn btn-secondary ms-2">
                Cancel
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
