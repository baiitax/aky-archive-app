import type { AppRole } from '@/lib/models';

export type Permission =
  | 'admin.dashboard.view'
  | 'admin.analytics.view'
  | 'content.read'
  | 'content.create'
  | 'content.update'
  | 'content.publish'
  | 'content.delete'
  | 'storage.upload'
  | 'comments.moderate'
  | 'messages.moderate'
  | 'users.manage'
  | 'settings.manage'
  | 'audit.read';

export const ALL_ROLES: readonly AppRole[] = ['super_admin', 'admin', 'editor', 'moderator', 'viewer'] as const;

/**
 * Role matrix shared by Server Actions, route handlers, protected pages, and sidebar visibility.
 * Mirrors Postgres RLS policies in supabase/migrations/0003_rls_policies.sql.
 */
export const ROLE_MATRIX: Record<Permission, readonly AppRole[]> = {
  'admin.dashboard.view': ['super_admin', 'admin', 'editor', 'moderator', 'viewer'],
  'admin.analytics.view': ['super_admin', 'admin', 'editor', 'moderator', 'viewer'],
  'content.read': ['super_admin', 'admin', 'editor', 'moderator', 'viewer'],
  'content.create': ['super_admin', 'admin', 'editor'],
  'content.update': ['super_admin', 'admin', 'editor'],
  'content.publish': ['super_admin', 'admin', 'editor'],
  // Legacy content actions allowed both `admin` and `editor` on delete — preserved; soft-delete via `deleted_at`.
  'content.delete': ['super_admin', 'admin', 'editor'],
  'storage.upload': ['super_admin', 'admin', 'editor'],
  'comments.moderate': ['super_admin', 'admin', 'moderator'],
  'messages.moderate': ['super_admin', 'admin', 'moderator'],
  'users.manage': ['super_admin'],
  'settings.manage': ['super_admin'],
  'audit.read': ['super_admin', 'admin'],
};

export function roleHasPermission(role: AppRole, permission: Permission): boolean {
  return ROLE_MATRIX[permission].includes(role);
}

export function rolesFor(permission: Permission): AppRole[] {
  return [...ROLE_MATRIX[permission]];
}

export const LEGACY_ROLE_MAP = {
  admin: 'admin',
  editor: 'editor',
  author: 'viewer',
} as const;
