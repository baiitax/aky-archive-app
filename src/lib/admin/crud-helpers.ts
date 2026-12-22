import 'server-only';

import { sanitizeEditorialHtml } from '@/lib/sanitize-core';

export function txt(fd: FormData, name: string): string {
  const v = fd.get(name);
  return typeof v === 'string' ? v.trim() : '';
}

export function optStr(fd: FormData, name: string): string | null {
  const s = txt(fd, name);
  return s === '' ? null : s;
}

export function richHtml(fd: FormData, name: string): string | null {
  const raw = fd.get(name);
  const s = typeof raw === 'string' ? sanitizeEditorialHtml(raw).trim() : '';
  if (!s) return null;
  const withoutEmptyP = s.replace(/<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '').trim();
  return withoutEmptyP || null;
}

export function dateOrNull(fd: FormData, name: string): string | null {
  const s = txt(fd, name);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

export function datetimeLocalToIso(fd: FormData, name: string): string | null {
  const s = txt(fd, name);
  if (!s || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function getStrArrayPreserveOrder(fd: FormData, baseName: string): string[] {
  const a = fd.getAll(baseName).filter((v): v is string => typeof v === 'string');
  const b = fd.getAll(`${baseName}[]`).filter((v): v is string => typeof v === 'string');
  // Inputs in our forms consistently use either `baseName` or `baseName[]` — avoid mixing both:
  return a.length > 0 ? a : b;
}

export function linesToArray(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function cleanSearchTerm(s: string | undefined): string {
  return (s ?? '').replace(/[%_,()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

export function parsePageParam(raw: string | string[] | undefined, perPage = 10): { page: number; from: number; to: number; perPage: number } {
  const p = Number(Array.isArray(raw) ? raw[0] : raw ?? '1');
  const page = Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  const from = (page - 1) * perPage;
  const to = from + perPage - 1;
  return { page, from, to, perPage };
}

/** Flash query helper for pages that already use `?status=` as a filter param. */
export function modFlashUrl(base: string, ok: boolean, message: string): string {
  const cleanBase = base.split('?')[0];
  const clean = message.replace(/[<>]/g, '').slice(0, 240);
  return `${cleanBase}?${ok ? 'msg' : 'err'}=${encodeURIComponent(clean)}`;
}

export function safeReturnUrl(raw: string | null, fallbackBase: string): string {
  if (!raw) return fallbackBase;
  const path = raw.split('?')[0];
  if (!path.startsWith('/admin/')) return fallbackBase;
  return path;
}

export function authorBadgeClass(status: string | null | undefined): string {
  switch (status) {
    case 'published':
      return 'bg-success';
    case 'draft':
      return 'bg-warning';
    case 'archived':
      return 'bg-secondary';
    default:
      return 'bg-secondary';
  }
}

export function commentsBadgeClass(status: string | null | undefined): string {
  switch (status) {
    case 'approved':
      return 'bg-success';
    case 'pending':
      return 'bg-warning';
    case 'rejected':
      return 'bg-danger';
    case 'spam':
      return 'bg-dark';
    default:
      return 'bg-secondary';
  }
}
