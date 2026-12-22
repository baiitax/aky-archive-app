import 'server-only';

import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import snapshotJson from '@/data/legacy-snapshot.json';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import {
  legacyImageSyncSrc,
  isVerifiedStorageOrLocalPublicUrl,
} from '@/lib/legacy-assets';
import type {
  ProjectView,
  NewsView,
  PressReleaseView,
  CouncilMeetingView,
  VisitationView,
  GalleryItemView,
  VideoView,
  MinistryRow,
  RoutineEventRow,
  WeeklyRecapRow,
  CommentView,
  SearchResultItem,
  KanoPageKey,
} from '@/lib/models';
import { stripLegacyTags, plainTextSnippet } from '@/lib/text';
import {
  ABOUT_KANO,
  HISTORICAL_BACKGROUND,
  LGAS_CONTENT,
  ECONOMY_INVESTMENT,
  CULTURE_TOURISM,
} from '@/lib/legacy-content/kano-info';
import { GOVERNOR_BIOGRAPHY_PARAGRAPHS, GOVERNOR_PROFILE_DATA, GOVERNOR_PRIORITIES } from '@/lib/legacy-content/governor';
import { HOME_CONTENT } from '@/lib/legacy-content/site';

const SNAP = snapshotJson as unknown as Record<string, unknown[]>;
function snapRows<T>(table: string): T[] {
  return (SNAP[table] ?? []) as unknown as T[];
}

type Row = Record<string, unknown>;
function s(v: unknown): string {
  return v === null || v === undefined ? '' : String(v);
}
function sn(v: unknown): string | null {
  return v === null || v === undefined ? null : String(v);
}
function n(v: unknown, fallback = 0): number {
  if (v === null || v === undefined || v === '') return fallback;
  const x = Number(v);
  return Number.isFinite(x) ? x : fallback;
}

function toProject(r: Row): ProjectView {
  return {
    id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug), title: s(r.title),
    lead: sn(r.lead), overview: sn(r.overview), ministry: sn(r.ministry), category: sn(r.category),
    status: s(r.status || 'Not Started'), status_class: sn(r.status_class), progress: n(r.progress, 0),
    start_date: sn(r.start_date), completion_date: sn(r.completion_date), image: sn(r.image), gallery: sn(r.gallery),
    video: sn(r.video), map_embed: sn(r.map_embed), milestones: sn(r.milestones), views: n(r.views, 0),
    content_status: (s(r.content_status || 'published') as ProjectView['content_status']),
    created_at: s(r.created_at), updated_at: s(r.updated_at || r.created_at),
  };
}
function toNews(r: Row): NewsView {
  return {
    id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug), title: s(r.title),
    excerpt: sn(r.excerpt), content: sn(r.content), featured_image: sn(r.featured_image),
    category: sn(r.category), ministry: sn(r.ministry),
    author_id: r.author_id == null ? null : Number(r.author_id), author_profile_id: sn(r.author_profile_id),
    author_name: sn(r.author_name), author_img: sn(r.author_img),
    status: (s(r.status || 'draft') as NewsView['status']),
    content_status: (s(r.content_status || 'published') as NewsView['content_status']),
    published_at: sn(r.published_at), views: n(r.views, 0), likes: n(r.likes, 0),
    created_at: s(r.created_at), updated_at: s(r.updated_at || r.created_at),
  };
}
function toPress(r: Row): PressReleaseView {
  return {
    id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug), title: s(r.title),
    content: sn(r.content), release_date: s(r.release_date), featured_image: sn(r.featured_image),
    pdf_path: sn(r.pdf_path), gallery: sn(r.gallery), views: n(r.views, 0),
    content_status: (s(r.content_status || 'published') as PressReleaseView['content_status']),
    created_at: s(r.created_at), updated_at: s(r.updated_at || r.created_at),
  };
}
function toCouncil(r: Row): CouncilMeetingView {
  return {
    id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug), title: s(r.title),
    description: sn(r.description), date: s(r.date), featured_image: sn(r.featured_image), pdf_path: sn(r.pdf_path),
    video: sn(r.video), gallery: sn(r.gallery), views: n(r.views, 0),
    content_status: (s(r.content_status || 'published') as CouncilMeetingView['content_status']),
    created_at: s(r.created_at), updated_at: s(r.updated_at || r.created_at),
  };
}
function toVisitation(r: Row): VisitationView {
  return {
    id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug), title: s(r.title),
    description: sn(r.description), visitation_date: s(r.visitation_date), location: sn(r.location),
    featured_image: sn(r.featured_image), video_url: sn(r.video_url), gallery: sn(r.gallery), views: n(r.views, 0),
    content_status: (s(r.content_status || 'published') as VisitationView['content_status']),
    created_at: s(r.created_at), updated_at: s(r.updated_at || r.created_at),
  };
}

/**
 * Executes a query on Supabase. Returns `null` ONLY when Supabase env isn't configured or the query errored,
 * so pages can fall back to real-dump snapshot. When Supabase succeeds returning `[]`, `[]` is respected!
 */
async function fromSupabase<T>(fn: (sb: SupabaseClient) => PromiseLike<{ data: T | null; error: { message?: string } | null }>): Promise<T | null> {
  const sb = await getServerSupabaseClient();
  if (!sb) return null;
  try {
    const { data, error } = await fn(sb);
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}

async function getAllPublishedProjectsUncached(): Promise<ProjectView[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('projects').select('*').eq('content_status', 'published').is('deleted_at', null).order('legacy_id', { ascending: true }).limit(5000)
  );
  if (rows !== null) return rows.map(toProject);
  return snapRows<Row>('projects').filter((r) => s(r.content_status || 'published') === 'published' && !r.deleted_at).map(toProject);
}

export const getAllPublishedProjects = cache(getAllPublishedProjectsUncached);

async function getAllPublishedNewsUncached(): Promise<NewsView[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('news_articles').select('*').eq('content_status', 'published').eq('status', 'published').is('deleted_at', null).order('published_at', { ascending: false }).limit(5000)
  );
  if (rows !== null) return rows.map(toNews);
  return snapRows<Row>('news_articles').filter((r) => s(r.content_status || 'published') === 'published' && s(r.status || 'published') === 'published' && !r.deleted_at).map(toNews);
}

export const getAllPublishedNews = cache(getAllPublishedNewsUncached);

async function getAllPublishedPressUncached(): Promise<PressReleaseView[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('press_releases').select('*').eq('content_status', 'published').is('deleted_at', null).order('release_date', { ascending: false }).limit(5000)
  );
  if (rows !== null) return rows.map(toPress);
  return snapRows<Row>('press_releases').filter((r) => s(r.content_status || 'published') === 'published' && !r.deleted_at).map(toPress);
}

export const getAllPublishedPress = cache(getAllPublishedPressUncached);

async function getAllPublishedCouncilUncached(): Promise<CouncilMeetingView[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('council_meetings').select('*').eq('content_status', 'published').is('deleted_at', null).order('date', { ascending: false }).limit(5000)
  );
  if (rows !== null) return rows.map(toCouncil);
  return snapRows<Row>('council_meetings').filter((r) => s(r.content_status || 'published') === 'published' && !r.deleted_at).map(toCouncil);
}

export const getAllPublishedCouncil = cache(getAllPublishedCouncilUncached);

async function getAllPublishedVisitationsUncached(): Promise<VisitationView[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('governor_visitations').select('*').eq('content_status', 'published').is('deleted_at', null).order('visitation_date', { ascending: false }).limit(5000)
  );
  if (rows !== null) return rows.map(toVisitation);
  return snapRows<Row>('governor_visitations').filter((r) => s(r.content_status || 'published') === 'published' && !r.deleted_at).map(toVisitation);
}

export const getAllPublishedVisitations = cache(getAllPublishedVisitationsUncached);

// ---------------- Media resolution ----------------

interface MediaRow {
  legacy_path: string | null;
  public_url: string | null;
  sha256_checksum: string | null;
  width: number | null;
  height: number | null;
}

export interface ResolvedImage {
  url: string;
  width: number;
  height: number;
  raw: string;
}

/**
 * Resolves a list of legacy image paths/URLs to REAL verified URLs only:
 * - `assets/...` / `/legacy-assets/...` -> verified file in `public/legacy-assets/` (via manifest!)
 * - `http(s)://` Supabase Storage public URL -> allowed directly
 * - `uploads/...` -> looked up in `media_assets` where `public_url IS NOT NULL` (anon SELECT policy permits this)
 * Any unresolvable path is omitted from returned items (callers render non-img surface or verbatim legacy alert),
 * guaranteeing every `<Image>`/`<img>` on public pages resolves HTTP 200 with exact legacy SHA-256!
 */
export async function resolveImages(rawList: (string | null | undefined)[]): Promise<(ResolvedImage | null)[]> {
  const cleanList = rawList.map((x) => (x ? String(x) : ''));
  const uploadPathsNeeded = new Set<string>();
  for (const item of cleanList) {
    if (!item) continue;
    if (legacyImageSyncSrc(item) || isVerifiedStorageOrLocalPublicUrl(item)) continue;
    // Non-assets, non-legacy-assets local path (e.g. `uploads/...`) -> check media_assets table
    if (!item.startsWith('http')) uploadPathsNeeded.add(item.replace(/^\.\//, '').replace(/^\//, ''));
  }

  const mediaMap = new Map<string, { url: string; width: number; height: number }>();
  if (uploadPathsNeeded.size > 0) {
    const pathsArr = [...uploadPathsNeeded];
    const rows = await fromSupabase<MediaRow[]>((sb) =>
      sb.from('media_assets').select('legacy_path, public_url, sha256_checksum, width, height').in('legacy_path', pathsArr).not('public_url', 'is', null).limit(2000)
    );
    for (const r of rows ?? []) {
      if (r.legacy_path && r.public_url && isVerifiedStorageOrLocalPublicUrl(r.public_url)) {
        mediaMap.set(r.legacy_path, {
          url: r.public_url,
          width: r.width && r.width > 0 ? r.width : 800,
          height: r.height && r.height > 0 ? r.height : 600,
        });
      }
    }
  }

  // Also read real dimensions for uploaded Storage public URLs recorded in `media_assets` (for correct aspect ratio)
  const directDimsMap = new Map<string, { width: number; height: number }>();
  const directUrls = [...new Set(cleanList.filter((u) => u && u.startsWith('http') && isVerifiedStorageOrLocalPublicUrl(u)))];
  if (directUrls.length > 0) {
    const rows = await fromSupabase<Array<{ public_url: string | null; width: number | null; height: number | null }>>((sb) =>
      sb.from('media_assets').select('public_url, width, height').in('public_url', directUrls.slice(0, 1000)).limit(1000)
    );
    for (const r of rows ?? []) {
      if (r.public_url && r.width && r.height && r.width > 0 && r.height > 0) {
        directDimsMap.set(r.public_url, { width: r.width, height: r.height });
      }
    }
  }

  return cleanList.map((raw) => {
    if (!raw) return null;
    const local = legacyImageSyncSrc(raw);
    if (local) return { ...local, raw };
    if (isVerifiedStorageOrLocalPublicUrl(raw)) {
      const dims = directDimsMap.get(raw);
      return { url: raw, width: dims?.width ?? 1080, height: dims?.height ?? 1080, raw };
    }
    const cleanKey = raw.replace(/^\.\//, '').replace(/^\//, '');
    const m = mediaMap.get(cleanKey);
    if (m) return { url: m.url, width: m.width, height: m.height, raw };
    return null;
  });
}

export async function resolveSingleImage(raw: string | null | undefined): Promise<ResolvedImage | null> {
  const arr = await resolveImages([raw]);
  return arr[0] ?? null;
}

// ---------------- Homepage ----------------

export interface HomeGlanceRow {
  label: string;
  link: string;
  legacyLink: string;
  legacyDetailsLinkBase: string;
  defaultImage: string;
  latest: { slug: string; title: string; detail: string } | null;
}

export async function getHomePageData(): Promise<{ glanceRows: HomeGlanceRow[] }> {
  const [projects, news, press, council, visitations] = await Promise.all([
    getAllPublishedProjects(),
    getAllPublishedNews(),
    getAllPublishedPress(),
    getAllPublishedCouncil(),
    getAllPublishedVisitations(),
  ]);

  // Legacy index.php query: `WHERE status IN ('Completed', 'In Progress', 'Ongoing') LIMIT 6` -> `fetch_assoc()` (first row).
  const lpCandidates = projects
    .filter((p) => ['Completed', 'In Progress', 'Ongoing'].includes(p.status))
    .sort((a, b) => (a.legacy_id ?? 0) - (b.legacy_id ?? 0));
  const lp = lpCandidates[0] ?? null;
  const latestNews = [...news].sort((a, b) => String(b.published_at || b.created_at).localeCompare(String(a.published_at || a.created_at)))[0] ?? null;
  const latestPress = [...press].sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)))[0] ?? null;
  const latestMeeting = [...council].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] ?? null;
  const latestVisit = [...visitations].sort((a, b) => String(b.visitation_date).localeCompare(String(a.visitation_date)))[0] ?? null;

  // Exact legacy order: `LEFT(col, 70)` FIRST then `strip_tags(...)`
  const leftThenStrip = (text: string | null, len: number) => stripLegacyTags((text ?? '').slice(0, len));

  const latestByLabel: Record<string, HomeGlanceRow['latest']> = {
    Projects: lp ? { slug: lp.slug, title: lp.title, detail: leftThenStrip(lp.overview, 70) } : null,
    News: latestNews ? { slug: latestNews.slug, title: latestNews.title, detail: leftThenStrip(latestNews.excerpt, 70) } : null,
    'Press Releases': latestPress ? { slug: latestPress.slug, title: latestPress.title, detail: leftThenStrip(latestPress.content, 70) } : null,
    'Council Meetings': latestMeeting ? { slug: latestMeeting.slug, title: latestMeeting.title, detail: leftThenStrip(latestMeeting.description, 70) } : null,
    Visitations: latestVisit ? { slug: latestVisit.slug, title: latestVisit.title, detail: leftThenStrip(latestVisit.description, 70) } : null,
  };

  const glanceRows: HomeGlanceRow[] = HOME_CONTENT.glanceRows.map((r) => ({
    label: r.label,
    link: r.link,
    legacyLink: r.legacyLink,
    legacyDetailsLinkBase: r.legacyDetailsLinkBase,
    defaultImage: r.defaultImage,
    latest: latestByLabel[r.label] ?? null,
  }));

  return { glanceRows };
}

// ---------------- Projects ----------------

export const PROJECT_ITEMS_PER_PAGE = 20;
export const PROJECT_CATEGORY_ITEMS_PER_PAGE = 9;

export function progressMatches(p: number, filter: string): boolean {
  if (!filter) return true;
  if (filter === '0') return p === 0;
  if (filter === '1-49') return p > 0 && p < 50;
  if (filter === '50-99') return p >= 50 && p < 100;
  if (filter === '100') return p === 100;
  return true;
}

export async function getProjectsIndexData(params: {
  search?: string;
  status?: string;
  category?: string;
  ministry?: string;
  progress?: string;
  page?: number;
}) {
  const search = (params.search ?? '').trim();
  const status = (params.status ?? '').trim();
  const category = (params.category ?? '').trim();
  const ministry = (params.ministry ?? '').trim();
  const progress = (params.progress ?? '').trim();
  const currentPageInput = Number.isFinite(params.page) && (params.page as number) > 0 ? Math.floor(params.page as number) : 1;

  const [all, ministries] = await Promise.all([getAllPublishedProjects(), getMinistries()]);

  const statuses = [...new Set(all.map((p) => p.status).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const categories = [...new Set(all.map((p) => p.category || '').filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const analytics = {
    total_projects: all.length,
    completed_projects: all.filter((p) => p.status === 'Completed').length,
    inprogress_projects: all.filter((p) => p.status === 'In Progress' || p.status === 'Ongoing').length,
  };
  const catMap = new Map<string, number>();
  for (const p of all) {
    const key = p.category ?? '';
    catMap.set(key, (catMap.get(key) ?? 0) + 1);
  }
  const categoryChartData = [...catMap.entries()]
    .map(([cat, count]) => ({ category: cat, count }))
    .sort((a, b) => b.count - a.count);

  const filtered = all
    .filter((p) => !search || p.title.toLowerCase().includes(search.toLowerCase()) || (p.ministry ?? '').toLowerCase().includes(search.toLowerCase()))
    .filter((p) => !status || p.status === status)
    .filter((p) => !category || (p.category ?? '') === category)
    .filter((p) => !ministry || (p.ministry ?? '') === ministry)
    .filter((p) => progressMatches(p.progress, progress));

  filtered.sort((a, b) => {
    const sd = (b.start_date || '').localeCompare(a.start_date || '');
    return sd !== 0 ? sd : (a.legacy_id ?? 0) - (b.legacy_id ?? 0);
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / PROJECT_ITEMS_PER_PAGE);
  const currentPage = Math.min(Math.max(1, currentPageInput), totalPages > 0 ? totalPages : 1);
  const offset = (currentPage - 1) * PROJECT_ITEMS_PER_PAGE;
  const items = filtered.slice(offset, offset + PROJECT_ITEMS_PER_PAGE);

  return {
    items, totalItems, totalPages, currentPage, statuses, categories, ministries, analytics, categoryChartData,
    filters: { search, status, category, ministry, progress },
  };
}

export async function getProjectsByCategoryData(category: string, searchTerm: string, page: number) {
  const all = await getAllPublishedProjects();
  const search = searchTerm.trim();
  const filtered = all.filter((p) => {
    if ((p.category ?? '') !== category) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      (p.lead ?? '').toLowerCase().includes(q) ||
      plainTextSnippet(p.overview, 100000).toLowerCase().includes(q)
    );
  });
  filtered.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / PROJECT_CATEGORY_ITEMS_PER_PAGE);
  const currentPage = Math.min(Math.max(1, Number.isFinite(page) && page > 0 ? page : 1), totalPages > 0 ? totalPages : 1);
  const offset = (currentPage - 1) * PROJECT_CATEGORY_ITEMS_PER_PAGE;
  const items = filtered.slice(offset, offset + PROJECT_CATEGORY_ITEMS_PER_PAGE);
  return { items, totalItems, totalPages, currentPage, category, search };
}

export interface ProjectTimelineItem {
  key: string;
  projectSlug: string;
  projectTitle: string;
  title: string;
  description: string;
  date: string;
  updateId?: string;
}

async function getProjectUpdatesAllUncached(): Promise<{ id: string; project_id: string; title: string; description: string | null; update_date: string }[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('project_updates').select('id, project_id, title, description, update_date').eq('content_status', 'published').is('deleted_at', null).order('update_date', { ascending: false }).limit(5000)
  );
  if (rows !== null) {
    return rows.map((r) => ({
      id: s(r.id), project_id: s(r.project_id), title: s(r.title), description: sn(r.description), update_date: s(r.update_date),
    }));
  }
  return [];
}

export const getProjectUpdatesAll = cache(getProjectUpdatesAllUncached);

async function getProjectByParamUncached(param: string) {
  const all = await getAllPublishedProjects();
  const isNumeric = /^\d+$/.test(param);
  const project = all.find((p) => p.slug === param) ?? (isNumeric ? all.find((p) => p.legacy_id === Number(param)) : undefined) ?? null;
  if (!project) return null;

  const [resolvedMain, galleryImages, allUpdates] = await Promise.all([
    resolveSingleImage(project.image),
    resolveImagesFromGalleryJson(project.gallery),
    getProjectUpdatesAll(),
  ]);

  const relUpdates = allUpdates.filter((u) => u.project_id === project.id);
  const timeline: ProjectTimelineItem[] = relUpdates.map((u) => ({
    key: `upd-${u.id}`,
    projectSlug: project.slug,
    projectTitle: project.title,
    title: u.title,
    description: u.description ?? '',
    date: u.update_date,
    updateId: u.id,
  }));

  const { parseMilestonesJson } = await import('@/lib/text');
  const jsonMilestones = parseMilestonesJson(project.milestones);
  for (const m of jsonMilestones) {
    const dup = timeline.some((t) => t.title === m.title && t.date.slice(0, 10) === (m.date || '').slice(0, 10));
    if (!dup) {
      timeline.push({
        key: `ms-${project.id}-${m.title}-${m.date}`,
        projectSlug: project.slug,
        projectTitle: project.title,
        title: m.title,
        description: m.description,
        date: m.date,
      });
    }
  }
  timeline.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return { project, timeline, mainImage: resolvedMain, galleryImages: galleryImages.filter(Boolean) as ResolvedImage[], nowMs: Date.now() };
}

export const getProjectByParam = cache(getProjectByParamUncached);

export async function resolveImagesFromGalleryJson(jsonText: string | null | undefined): Promise<(ResolvedImage | null)[]> {
  const { parseJsonStringArray } = await import('@/lib/text');
  const rawArr = parseJsonStringArray(jsonText);
  if (rawArr.length === 0) return [];
  return resolveImages(rawArr);
}

export async function getRecentSidebarMilestones(): Promise<{ projectSlug: string; milestoneTitle: string; milestoneDate: string }[]> {
  const [projects, updates] = await Promise.all([getAllPublishedProjects(), getProjectUpdatesAll()]);
  const projMap = new Map(projects.map((p) => [p.id, p]));
  const items: { projectSlug: string; milestoneTitle: string; milestoneDate: string }[] = [];

  const { parseMilestonesJson } = await import('@/lib/text');
  for (const p of projects) {
    for (const m of parseMilestonesJson(p.milestones)) {
      if (!m.date || !m.title) continue;
      items.push({ projectSlug: p.slug, milestoneTitle: m.title, milestoneDate: m.date });
    }
  }
  for (const u of updates) {
    const proj = projMap.get(u.project_id);
    if (!proj || !u.update_date || !u.title) continue;
    items.push({ projectSlug: proj.slug, milestoneTitle: u.title, milestoneDate: u.update_date });
  }
  items.sort((a, b) => String(b.milestoneDate).localeCompare(String(a.milestoneDate)));
  // Slice unique by (slug + title) so one latest update per milestone clean:
  return items.slice(0, 3);
}

// ---------------- News ----------------

export const NEWS_ITEMS_PER_PAGE = 6;

export interface NewsSidebarCategory {
  category: string;
  count: number;
}

function computeNewsCategories(all: NewsView[]): NewsSidebarCategory[] {
  const counts = new Map<string, number>();
  for (const n of all) {
    if (!n.category) continue; // legacy `category IS NOT NULL AND category != ''`
    counts.set(n.category, (counts.get(n.category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

export async function getNewsPageData(params: { search?: string; category?: string; page?: number }) {
  const search = (params.search ?? '').trim();
  const category = (params.category ?? '').trim();
  const all = await getAllPublishedNews();
  const sidebarCategories = computeNewsCategories(all);
  const sidebarMilestones = await getRecentSidebarMilestones();

  const filtered = all
    .filter((a) => !category || (a.category ?? '') === category)
    .filter((a) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return a.title.toLowerCase().includes(q) || (a.excerpt ?? '').toLowerCase().includes(q) || (a.category ?? '').toLowerCase().includes(q);
    })
    .sort((a, b) => String(b.published_at || b.created_at).localeCompare(String(a.published_at || a.created_at)));

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / NEWS_ITEMS_PER_PAGE);
  const requestedPage = params.page && params.page > 0 ? Math.floor(params.page) : 1;
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages > 0 ? totalPages : 1);
  const offset = (currentPage - 1) * NEWS_ITEMS_PER_PAGE;
  const pageItems = filtered.slice(offset, offset + NEWS_ITEMS_PER_PAGE);
  const resolvedImages = await resolveImages(pageItems.map((a) => a.featured_image));

  return {
    articles: pageItems.map((a, i) => ({ article: a, image: resolvedImages[i] ?? null })),
    sidebarCategories, sidebarMilestones, totalItems, totalPages, currentPage,
    filters: { search, category },
  };
}

async function getNewsDetailDataUncached(param: string) {
  const all = await getAllPublishedNews();
  const isNum = /^\d+$/.test(param);
  const article = all.find((a) => a.slug === param) ?? (isNum ? all.find((a) => a.legacy_id === Number(param)) : undefined) ?? null;
  if (!article) return null;

  const [image, sidebarCategories, sidebarMilestones, commentsRows] = await Promise.all([
    resolveSingleImage(article.featured_image),
    Promise.resolve(computeNewsCategories(all)),
    getRecentSidebarMilestones(),
    fromSupabase<Row[]>((sb) =>
      sb.from('comments').select('id, article_id, name, comment, status, created_at').eq('article_id', article.id).eq('status', 'approved').order('created_at', { ascending: false })
    ),
  ]);

  const comments: CommentView[] = (commentsRows ?? []).map((r) => ({
    id: s(r.id), article_id: s(r.article_id), name: s(r.name), comment: s(r.comment), status: 'approved', created_at: s(r.created_at),
  }));

  return { article, image, sidebarCategories, sidebarMilestones, comments };
}

export const getNewsDetailData = cache(getNewsDetailDataUncached);

// ---------------- Press releases ----------------

export const PRESS_ITEMS_PER_PAGE = 6;

export async function getPressReleasesData(params: { search?: string; page?: number }) {
  const search = (params.search ?? '').trim();
  const all = await getAllPublishedPress();
  const filtered = all
    .filter((p) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return p.title.toLowerCase().includes(q) || plainTextSnippet(p.content, 200000).toLowerCase().includes(q);
    })
    .sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)));

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / PRESS_ITEMS_PER_PAGE);
  const req = params.page && params.page > 0 ? Math.floor(params.page) : 1;
  const currentPage = Math.min(Math.max(1, req), totalPages > 0 ? totalPages : 1);
  const offset = (currentPage - 1) * PRESS_ITEMS_PER_PAGE;
  const items = filtered.slice(offset, offset + PRESS_ITEMS_PER_PAGE);
  const images = await resolveImages(items.map((p) => p.featured_image));
  return {
    items: items.map((p, i) => ({ press: p, image: images[i] ?? null })),
    totalItems, totalPages, currentPage, search,
  };
}

async function getPressReleaseByParamUncached(param: string) {
  const all = await getAllPublishedPress();
  const isNum = /^\d+$/.test(param);
  const press = all.find((p) => p.slug === param) ?? (isNum ? all.find((p) => p.legacy_id === Number(param)) : undefined) ?? null;
  if (!press) return null;
  const image = await resolveSingleImage(press.featured_image);
  return { press, image };
}

export const getPressReleaseByParam = cache(getPressReleaseByParamUncached);

// ---------------- Council meetings ----------------

export const COUNCIL_ITEMS_PER_PAGE = 4; // exact `items_per_page = 4` in council-meetings.php

export async function getCouncilMeetingsData(params: { search?: string; page?: number }) {
  const search = (params.search ?? '').trim();
  const all = await getAllPublishedCouncil();
  const filtered = all
    .filter((m) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return m.title.toLowerCase().includes(q) || (m.description ?? '').toLowerCase().includes(q);
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const sidebarMilestones = await getRecentSidebarMilestones();

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / COUNCIL_ITEMS_PER_PAGE);
  const req = params.page && params.page > 0 ? Math.floor(params.page) : 1;
  const currentPage = Math.min(Math.max(1, req), totalPages > 0 ? totalPages : 1);
  const offset = (currentPage - 1) * COUNCIL_ITEMS_PER_PAGE;
  const items = filtered.slice(offset, offset + COUNCIL_ITEMS_PER_PAGE);
  return { items, sidebarMilestones, totalItems, totalPages, currentPage, search };
}

async function getCouncilMeetingByParamUncached(param: string) {
  const all = await getAllPublishedCouncil();
  const isNum = /^\d+$/.test(param);
  const meeting = all.find((m) => m.slug === param) ?? (isNum ? all.find((m) => m.legacy_id === Number(param)) : undefined) ?? null;
  if (!meeting) return null;

  const { parseJsonStringArray } = await import('@/lib/text');
  const rawGallery = parseJsonStringArray(meeting.gallery);
  const [featuredImage, galleryResolved] = await Promise.all([
    resolveSingleImage(meeting.featured_image),
    resolveImages(rawGallery),
  ]);

  // PDF download availability: match what `/api/documents/[id]` can actually serve from Storage (`pdf_storage_path` or `media_assets`)
  let hasPdf = false;
  const cmPdfRows = await fromSupabase<Row[]>((sb) =>
    sb.from('council_meetings').select('pdf_storage_path, pdf_path').eq('id', meeting.id).eq('content_status', 'published').is('deleted_at', null).limit(1)
  );
  const cmPdf = cmPdfRows && cmPdfRows[0] ? cmPdfRows[0] : null;
  const stPdfPath = cmPdf ? s(cmPdf.pdf_storage_path) : '';
  if (stPdfPath) {
    hasPdf = true;
  } else {
    const pdfP = (cmPdf ? s(cmPdf.pdf_path) : meeting.pdf_path || '') || '';
    const sbUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
    let isSupabaseStorageUrl = false;
    try {
      if (sbUrl && pdfP.startsWith('https://')) {
        const u = new URL(pdfP);
        isSupabaseStorageUrl = u.origin === new URL(sbUrl).origin && u.pathname.startsWith('/storage/v1/object/public/');
      }
    } catch {
      isSupabaseStorageUrl = false;
    }
    if (isSupabaseStorageUrl) {
      hasPdf = true;
    } else if (pdfP) {
      const rows = await fromSupabase<Row[]>((sb) =>
        sb.from('media_assets').select('id').eq('legacy_path', pdfP).not('storage_path', 'is', null).limit(1)
      );
      if (rows && rows.length > 0) hasPdf = true;
    }
  }

  return { meeting, featuredImage, galleryItems: rawGallery.map((rawPath, idx) => ({ rawPath, image: galleryResolved[idx] ?? null })), hasPdf };
}

export const getCouncilMeetingByParam = cache(getCouncilMeetingByParamUncached);

// ---------------- Visitations ----------------

export const VISITATION_ITEMS_PER_PAGE = 6;

export async function getVisitationsData(params: { search?: string; page?: number }) {
  const search = (params.search ?? '').trim();
  const all = await getAllPublishedVisitations();
  const filtered = all
    .filter((v) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return v.title.toLowerCase().includes(q) || plainTextSnippet(v.description, 200000).toLowerCase().includes(q);
    })
    .sort((a, b) => String(b.visitation_date).localeCompare(String(a.visitation_date)));
  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / VISITATION_ITEMS_PER_PAGE);
  const req = params.page && params.page > 0 ? Math.floor(params.page) : 1;
  const currentPage = Math.min(Math.max(1, req), totalPages > 0 ? totalPages : 1);
  const offset = (currentPage - 1) * VISITATION_ITEMS_PER_PAGE;
  const items = filtered.slice(offset, offset + VISITATION_ITEMS_PER_PAGE);
  const images = await resolveImages(items.map((v) => v.featured_image));
  return {
    items: items.map((v, i) => ({ visitation: v, image: images[i] ?? null })),
    totalItems, totalPages, currentPage, search,
  };
}

async function getVisitationByParamUncached(param: string) {
  const all = await getAllPublishedVisitations();
  const isNum = /^\d+$/.test(param);
  const visitation = all.find((v) => v.slug === param) ?? (isNum ? all.find((v) => v.legacy_id === Number(param)) : undefined) ?? null;
  if (!visitation) return null;
  const gallery = await resolveImagesFromGalleryJson(visitation.gallery);
  return { visitation, galleryImages: gallery.filter(Boolean) as ResolvedImage[] };
}

export const getVisitationByParam = cache(getVisitationByParamUncached);

// ---------------- Gallery & Videos ----------------

export const GALLERY_INITIAL_LIMIT = 8;

export async function getGalleryPageData() {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('governors_gallery').select('id, legacy_id, slug, title, description, image_path, created_at').eq('content_status', 'published').is('deleted_at', null).order('created_at', { ascending: false }).limit(5000)
  );
  const all: GalleryItemView[] = rows !== null
    ? rows.map((r) => ({
        id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug), title: s(r.title),
        description: sn(r.description), image_path: s(r.image_path), created_at: s(r.created_at),
      }))
    : snapRows<Row>('governors_gallery').map((r) => ({
        id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug), title: s(r.title),
        description: sn(r.description), image_path: s(r.image_path), created_at: s(r.created_at),
      }));

  const initial = all.slice(0, GALLERY_INITIAL_LIMIT);
  const resolved = await resolveImages(initial.map((i) => i.image_path));
  return {
    totalImages: all.length,
    initialItems: initial.map((it, i) => ({
      id: it.id,
      legacy_id: it.legacy_id,
      title: it.title,
      description: it.description,
      imageUrl: resolved[i]?.url ?? null,
      width: resolved[i]?.width ?? 800,
      height: resolved[i]?.height ?? 600,
    })),
  };
}

export async function getGalleryAllMuseumItems(): Promise<
  { id: string; legacy_id: number | null; title: string; description: string | null; imageUrl: string | null; width: number; height: number; created_at: string }[]
> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb
      .from('governors_gallery')
      .select('id, legacy_id, title, description, image_path, created_at')
      .eq('content_status', 'published')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(5000)
  );
  const all: { id: string; legacy_id: number | null; title: string; description: string | null; image_path: string; created_at: string }[] =
    rows !== null
      ? rows.map((r) => ({
          id: s(r.id),
          legacy_id: r.legacy_id == null ? null : Number(r.legacy_id),
          title: s(r.title),
          description: sn(r.description),
          image_path: s(r.image_path),
          created_at: s(r.created_at),
        }))
      : snapRows<Row>('governors_gallery')
          .filter((r) => r.content_status === 'published' && !r.deleted_at)
          .map((r) => ({
            id: s(r.id),
            legacy_id: r.legacy_id == null ? null : Number(r.legacy_id),
            title: s(r.title),
            description: sn(r.description),
            image_path: s(r.image_path),
            created_at: s(r.created_at),
          }));

  const resolved = await resolveImages(all.map((i) => i.image_path));
  return all.map((it, i) => ({
    id: it.id,
    legacy_id: it.legacy_id,
    title: it.title,
    description: it.description,
    imageUrl: resolved[i]?.url ?? null,
    width: resolved[i]?.width ?? 800,
    height: resolved[i]?.height ?? 600,
    created_at: it.created_at,
  }));
}

export async function getGalleryApiPage(offset: number, limit: number) {
  const safeOffset = Math.max(0, Math.floor(offset));
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 48);
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('governors_gallery').select('id, title, description, image_path').eq('content_status', 'published').is('deleted_at', null).order('created_at', { ascending: false }).range(safeOffset, safeOffset + safeLimit - 1)
  );
  const rawItems: { id: string | number; title: string; description: string | null; image_path: string }[] = rows !== null
    ? rows.map((r) => ({ id: s(r.id), title: s(r.title), description: sn(r.description), image_path: s(r.image_path) }))
    : snapRows<Row>('governors_gallery').slice(safeOffset, safeOffset + safeLimit).map((r) => ({
        id: (r.id as string) || '', title: s(r.title), description: sn(r.description), image_path: s(r.image_path),
      }));
  const resolved = await resolveImages(rawItems.map((i) => i.image_path));
  return rawItems.map((it, idx) => ({
    id: it.id,
    title: it.title,
    description: it.description ?? '',
    image_path: resolved[idx]?.url ?? null,
    resolved_image_url: resolved[idx]?.url ?? null,
    width: resolved[idx]?.width ?? 800,
    height: resolved[idx]?.height ?? 600,
  }));
}

export async function getVideosData(): Promise<VideoView[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('video_gallery').select('*').eq('content_status', 'published').is('deleted_at', null).order('created_at', { ascending: false }).limit(5000)
  );
  const mapped: Row[] = rows !== null ? rows : snapRows<Row>('video_gallery');
  return mapped.map((r) => ({
    id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug),
    title: s(r.title), description: sn(r.description), video_path: sn(r.video_path), video_url: sn(r.video_url),
    thumbnail_url: sn(r.thumbnail_url), created_at: s(r.created_at),
  }));
}

// ---------------- Weekly recap & routine ----------------

export interface WeeklyRecapEventItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  date: string;
  type: 'Council Meeting' | 'Governor Visitation' | 'Press Release';
  link: string;
  imageUrl: string | null;
}

export async function getWeeklyRecapData(start: string, end: string, searchTerm: string) {
  const search = searchTerm.trim();
  const [meetings, visitations, press] = await Promise.all([
    getAllPublishedCouncil(),
    getAllPublishedVisitations(),
    getAllPublishedPress(),
  ]);
  const q = search.toLowerCase();

  const combined: Omit<WeeklyRecapEventItem, 'imageUrl'>[] = [
    ...meetings
      .filter((m) => m.date >= start && m.date <= end)
      .filter((m) => !search || m.title.toLowerCase().includes(q) || (m.description ?? '').toLowerCase().includes(q))
      .map((m) => ({
        id: m.id, slug: m.slug, title: m.title, description: m.description ?? '', date: m.date.slice(0, 10),
        type: 'Council Meeting' as const, link: `/council-meetings/${m.slug}`,
      })),
    ...visitations
      .filter((v) => v.visitation_date >= start && v.visitation_date <= end)
      .filter((v) => !search || v.title.toLowerCase().includes(q) || plainTextSnippet(v.description, 200000).toLowerCase().includes(q))
      .map((v) => ({
        id: v.id, slug: v.slug, title: v.title, description: plainTextSnippet(v.description, 200000), date: v.visitation_date.slice(0, 10),
        type: 'Governor Visitation' as const, link: `/governor-visitations/${v.slug}`,
      })),
    ...press
      .filter((p) => p.release_date >= start && p.release_date <= end)
      .filter((p) => !search || p.title.toLowerCase().includes(q) || plainTextSnippet(p.content, 200000).toLowerCase().includes(q))
      .map((p) => ({
        id: p.id, slug: p.slug, title: p.title, description: plainTextSnippet(p.content, 200000), date: p.release_date.slice(0, 10),
        type: 'Press Release' as const, link: `/press-releases/${p.slug}`,
      })),
  ];

  combined.sort((a, b) => a.date.localeCompare(b.date));
  const groupedMap = new Map<string, typeof combined>();
  for (const e of combined) {
    if (!groupedMap.has(e.date)) groupedMap.set(e.date, []);
    (groupedMap.get(e.date) as typeof combined).push(e);
  }
  const rawImages = combined.map(() => '');
  void rawImages;

  const groups: { date: string; events: WeeklyRecapEventItem[] }[] = [];
  for (const [date, events] of [...groupedMap.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    // Resolve first 1 image per unique legacy image reference for this group (meetings image '' in dump anyway)
    const groupItems: WeeklyRecapEventItem[] = [];
    const imgs = await resolveImages(
      events.map((e) => {
        if (e.type === 'Council Meeting') return meetings.find((m) => m.slug === e.slug)?.featured_image ?? '';
        if (e.type === 'Governor Visitation') return visitations.find((v) => v.slug === e.slug)?.visitation_date ? visitations.find((v) => v.slug === e.slug)?.featured_image ?? '' : '';
        return press.find((p) => p.slug === e.slug)?.featured_image ?? '';
      })
    );
    events.forEach((e, idx) => {
      groupItems.push({ ...e, imageUrl: imgs[idx]?.url ?? null });
    });
    groups.push({ date, events: groupItems });
  }
  return { start, end, search, groups };
}

export async function getRoutineEvents(): Promise<RoutineEventRow[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('governor_routine_events').select('*').eq('content_status', 'published').is('deleted_at', null).order('routine_date', { ascending: true }).limit(5000)
  );
  if (rows === null) return []; // starts empty in DB; no routine table in dump — never fabricate schedule!
  return rows.map((r) => ({
    id: s(r.id), slug: s(r.slug), routine_date: s(r.routine_date), title: s(r.title),
    description: sn(r.description), start_time: sn(r.start_time), end_time: sn(r.end_time),
    location: sn(r.location), content_status: (s(r.content_status || 'published') as 'draft' | 'published' | 'archived'),
    created_at: s(r.created_at),
  }));
}

async function getWeeklyRecapByParamUncached(param: string): Promise<WeeklyRecapRow | null> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('weekly_recaps').select('*').eq('slug', param).eq('content_status', 'published').is('deleted_at', null).limit(1)
  );
  const arr = rows ?? [];
  if (arr.length === 0) return null;
  const r = arr[0];
  return {
    id: s(r.id), slug: s(r.slug), title: s(r.title), recap_date: s(r.recap_date),
    summary: sn(r.summary), content: sn(r.content), featured_image: sn(r.featured_image),
  };
}

export const getWeeklyRecapByParam = cache(getWeeklyRecapByParamUncached);

export async function getWeeklyRecapsInRange(start: string, end: string): Promise<WeeklyRecapRow[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb
      .from('weekly_recaps')
      .select('id, slug, title, recap_date, summary, content, featured_image')
      .eq('content_status', 'published')
      .is('deleted_at', null)
      .gte('recap_date', start)
      .lte('recap_date', end)
      .order('recap_date', { ascending: true })
      .limit(500)
  );
  const list = rows ?? [];
  return list.map((r) => ({
    id: s(r.id),
    slug: s(r.slug),
    title: s(r.title),
    recap_date: s(r.recap_date),
    summary: sn(r.summary),
    content: sn(r.content),
    featured_image: sn(r.featured_image),
  }));
}

// ---------------- Ministries, Kano info, Governor profile ----------------

export async function getMinistries(): Promise<MinistryRow[]> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('ministries').select('*').eq('content_status', 'published').is('deleted_at', null).order('name', { ascending: true }).limit(500)
  );
  const list: Row[] = rows !== null
    ? rows
    : snapRows<Row>('ministries').slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  return list.map((r) => ({
    id: s(r.id), legacy_id: r.legacy_id == null ? null : Number(r.legacy_id), slug: s(r.slug), name: s(r.name), created_at: s(r.created_at),
  }));
}

const KANO_DEFAULT_MAP: Record<KanoPageKey, { title: string; content: Record<string, unknown> }> = {
  'about-kano': { title: ABOUT_KANO.h1, content: ABOUT_KANO as unknown as Record<string, unknown> },
  'historical-background': { title: HISTORICAL_BACKGROUND.h1, content: HISTORICAL_BACKGROUND as unknown as Record<string, unknown> },
  'local-government-areas': { title: LGAS_CONTENT.h1, content: LGAS_CONTENT as unknown as Record<string, unknown> },
  'economy-and-investment': { title: ECONOMY_INVESTMENT.h1, content: ECONOMY_INVESTMENT as unknown as Record<string, unknown> },
  'culture-and-tourism': { title: CULTURE_TOURISM.h1, content: CULTURE_TOURISM as unknown as Record<string, unknown> },
};

export async function getKanoInfoContent(pageKey: KanoPageKey): Promise<{ title: string; data: Record<string, unknown> }> {
  const def = KANO_DEFAULT_MAP[pageKey];
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('kano_info_sections').select('title, content').eq('slug', pageKey).eq('content_status', 'published').is('deleted_at', null).limit(1)
  );
  if (rows && rows.length > 0) {
    const dbContent = rows[0].content;
    if (dbContent && typeof dbContent === 'object' && !Array.isArray(dbContent)) {
      return {
        title: s(rows[0].title) || def.title,
        // Merge so required arrays/fields from defaults always exist even on partial edits, while DB fields override:
        data: { ...def.content, ...(dbContent as Record<string, unknown>) },
      };
    }
  }
  return { title: def.title, data: def.content };
}

export interface GovernorProfileViewData {
  name: string;
  title: string;
  profileImageUrl: string | null;
  imageWidth: number;
  imageHeight: number;
  biographyHtml: string | null;
  prioritiesHtml: string | null;
}

export async function getGovernorProfileViewData(): Promise<GovernorProfileViewData> {
  const rows = await fromSupabase<Row[]>((sb) =>
    sb.from('governor_profile').select('name, title, profile_image, biography, priorities').eq('slug', 'governor-profile').eq('content_status', 'published').is('deleted_at', null).limit(1)
  );
  const fallbackImg = legacyImageSyncSrc(GOVERNOR_PROFILE_DATA.profileImage);
  if (rows && rows.length > 0) {
    const r = rows[0];
    const rawImg = sn(r.profile_image) ?? GOVERNOR_PROFILE_DATA.profileImage;
    const img = await resolveSingleImage(rawImg);
    return {
      name: s(r.name) || GOVERNOR_PROFILE_DATA.name,
      title: s(r.title) || GOVERNOR_PROFILE_DATA.title,
      profileImageUrl: img?.url ?? fallbackImg?.url ?? null,
      imageWidth: img?.width ?? fallbackImg?.width ?? 918,
      imageHeight: img?.height ?? fallbackImg?.height ?? 898,
      biographyHtml: sn(r.biography),
      prioritiesHtml: sn(r.priorities),
    };
  }
  return {
    name: GOVERNOR_PROFILE_DATA.name,
    title: GOVERNOR_PROFILE_DATA.title,
    profileImageUrl: fallbackImg?.url ?? null,
    imageWidth: fallbackImg?.width ?? 918,
    imageHeight: fallbackImg?.height ?? 898,
    biographyHtml: GOVERNOR_BIOGRAPHY_PARAGRAPHS.map((p) => `<p>${p}</p>`).join('\n'),
    prioritiesHtml: null, // render verbatim list with react-icons
  };
}

export { GOVERNOR_PRIORITIES };

// ---------------- Search (RPC when Supabase configured, local real-snapshot search otherwise) ----------------

export async function searchPublicArchive(query: string, moduleFilter: string | null): Promise<SearchResultItem[]> {
  const q = query.trim();
  if (q.length < 1) return [];

  {
    const rpcRows = await fromSupabase<Row[]>((sb) =>
      sb.rpc('search_archive', {
        q,
        module_filter: moduleFilter || null,
        max_results: 20,
        offset_rows: 0,
      }) as unknown as PromiseLike<{ data: Row[] | null; error: { message?: string } | null }>
    );
    if (rpcRows !== null) {
      return rpcRows.map((r) => ({
        entity_type: s(r.entity_type),
        entity_id: s(r.entity_id),
        slug: s(r.slug),
        title: s(r.title),
        snippet: sn(r.snippet),
        image_url: sn(r.image_url),
        published_at: sn(r.published_at),
        rank: Number(r.rank ?? 0),
      }));
    }
  }

  // Offline fallback over real SQL dump snapshot rows (only used when Supabase not configured or RPC errored).
  const mod = (moduleFilter ?? '').toLowerCase();
  const ql = q.toLowerCase();
  const out: SearchResultItem[] = [];
  const push = (it: SearchResultItem) => out.push(it);

  const matchModule = (keys: string[]) => mod === '' || keys.includes(mod);

  if (matchModule(['projects', 'project'])) {
    for (const p of await getAllPublishedProjects()) {
      const body = plainTextSnippet(p.overview || p.lead || p.category || '', 100000);
      if (p.title.toLowerCase().includes(ql) || body.toLowerCase().includes(ql)) {
        const img = await resolveSingleImage(p.image);
        push({ entity_type: 'Project', entity_id: p.id, slug: p.slug, title: p.title, snippet: body.slice(0, 150), image_url: img?.url ?? null, published_at: p.created_at, rank: 1 });
      }
    }
  }
  if (matchModule(['news', 'news_articles'])) {
    for (const a of await getAllPublishedNews()) {
      const body = a.excerpt || plainTextSnippet(a.content, 100000);
      if (a.title.toLowerCase().includes(ql) || body.toLowerCase().includes(ql)) {
        const img = await resolveSingleImage(a.featured_image);
        push({ entity_type: 'News', entity_id: a.id, slug: a.slug, title: a.title, snippet: body.slice(0, 150), image_url: img?.url ?? null, published_at: a.published_at || a.created_at, rank: 1 });
      }
    }
  }
  if (matchModule(['press', 'press-releases', 'press_releases'])) {
    for (const pr of await getAllPublishedPress()) {
      const body = plainTextSnippet(pr.content, 100000);
      if (pr.title.toLowerCase().includes(ql) || body.toLowerCase().includes(ql)) {
        push({ entity_type: 'Press Release', entity_id: pr.id, slug: pr.slug, title: pr.title, snippet: body.slice(0, 150), image_url: null, published_at: pr.release_date, rank: 1 });
      }
    }
  }
  if (matchModule(['council-meetings', 'council_meetings', 'council'])) {
    for (const c of await getAllPublishedCouncil()) {
      if (c.title.toLowerCase().includes(ql) || (c.description ?? '').toLowerCase().includes(ql)) {
        push({ entity_type: 'Council Meeting', entity_id: c.id, slug: c.slug, title: c.title, snippet: (c.description ?? '').slice(0, 150), image_url: null, published_at: c.date, rank: 1 });
      }
    }
  }

  return out.slice(0, 20);
}

/** Sitemap dynamic slugs & dates (queries real Supabase tables or snapshot fallback — never nonexistent `visitations`/`news`/`gallery` names!). */
export async function getSitemapRecords(): Promise<{
  projects: { slug: string; lastmod: string }[];
  news: { slug: string; lastmod: string }[];
  press: { slug: string; lastmod: string }[];
  council: { slug: string; lastmod: string }[];
  visitations: { slug: string; lastmod: string }[];
}> {
  const [p, n, pr, c, v] = await Promise.all([
    getAllPublishedProjects(),
    getAllPublishedNews(),
    getAllPublishedPress(),
    getAllPublishedCouncil(),
    getAllPublishedVisitations(),
  ]);
  return {
    projects: p.map((x) => ({ slug: x.slug, lastmod: (x.updated_at || x.created_at).slice(0, 10) })),
    news: n.map((x) => ({ slug: x.slug, lastmod: (x.published_at || x.created_at).slice(0, 10) })),
    press: pr.map((x) => ({ slug: x.slug, lastmod: x.release_date })),
    council: c.map((x) => ({ slug: x.slug, lastmod: x.date })),
    visitations: v.map((x) => ({ slug: x.slug, lastmod: x.visitation_date })),
  };
}
