#!/usr/bin/env tsx
/**
 * Migrate every real institutional row from legacy `akyarchi_kano.sanitized.sql` (MySQL / phpMyAdmin dump)
 * into live Supabase PostgreSQL, with strict fidelity rules:
 *   - Never wipes/truncates/deletes rows; upserts transactionally in topological order.
 *   - ON CONFLICT (legacy_id) DO UPDATE for all MySQL dump tables (original MySQL `id` -> `legacy_id`).
 *   - `projects.status` stays progress text ('Not Started' / 'In Progress' / 'Completed'); visibility is `content_status`.
 *   - Rich HTML columns sanitized with sanitize-html allowlist (`src/lib/sanitize-core.ts`); words preserved verbatim.
 *   - Binary `uploads/...` files uploaded byte-for-byte to `archive-media` / `archive-documents` (deduped by SHA-256 in
 *     `media_assets`) ONLY when real binaries exist on disk and match a DB-referenced path; missing binaries are
 *     flagged in `migration-report.json` (never failing import) and never replaced with stock/fake URLs.
 *   - Never invents rows for omitted `users`/`profiles`, `comments`, `contact_messages`, `settings`/`site_settings`,
 *     `password_resets`, `weekly_recaps`, `governor_routine_events`.
 *
 * Usage (from app root):
 *   npx tsx scripts/migrate-sql-to-supabase.ts --dry-run
 *   npx tsx scripts/migrate-sql-to-supabase.ts --execute
 *
 * Optional flags:
 *   --sql=<path>          Path to akyarchi_kano.sanitized.sql
 *   --legacy-dir=<path>   Legacy repo root (for locating uploads/ and read-only cleanliness check)
 *   --uploads-dir=<path>  Explicit uploads/ root directory to match DB-referenced uploads/... paths against
 *   --report=<path>       Report JSON path (default: <app root>/migration-report.json)
 *
 * Env (from shell env or gitignored .env.local, never printed):
 *   PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD (used for `--execute` SQL via `pg` with discrete params + ssl)
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (used ONLY if real referenced upload files exist on disk
 *     and need uploading to Supabase Storage REST API; never required for SQL-only migration when uploads/ is absent!)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { Client } from 'pg';

import {
  parseMysqlDump,
  applyTinyInt1Conversion,
  normalizeLegacyDate,
  normalizeLegacyTimestamp,
  type ParsedDump,
} from './lib/mysql-dump-parser';
import { createPgClient, PROJECT_ROOT } from './lib/pg-client';
import { slugify } from '../src/lib/slug';
import { sanitizeEditorialHtml, findStrippedTagCounts } from '../src/lib/sanitize-core';
import { parseJsonStringArray } from '../src/lib/text';
import { KANO_INFO_SEEDS } from '../src/lib/legacy-content/kano-info';
import {
  IMAGE_EXTENSIONS,
  DOCUMENT_EXTENSIONS,
  extensionOf,
  isUnsafeOrExecutableExtension,
  validateFileBuffer,
  buildSafeStorageKey,
} from '../src/lib/uploads/magic';

type Row = Record<string, unknown>;

interface CliOptions {
  mode: 'dry-run' | 'execute';
  sqlPath: string;
  legacyDir: string;
  uploadsDir: string | null;
  reportPath: string;
}

function flagValue(argv: string[], flag: string): string | undefined {
  const eq = argv.find((a) => a.startsWith(`${flag}=`));
  if (eq) return eq.slice(flag.length + 1);
  const idx = argv.indexOf(flag);
  if (idx >= 0 && argv[idx + 1] && !argv[idx + 1].startsWith('--')) return argv[idx + 1];
  return undefined;
}

function parseArgs(argv: string[]): CliOptions {
  if (argv.includes('--dry-run') && argv.includes('--execute')) {
    console.error('Choose either --dry-run or --execute, not both.');
    process.exit(2);
  }
  const mode: 'dry-run' | 'execute' = argv.includes('--execute') ? 'execute' : 'dry-run';

  const sqlFlag = flagValue(argv, '--sql');
  const legacyFlag = flagValue(argv, '--legacy-dir');
  const defaultSqlCandidates = [
    path.resolve(PROJECT_ROOT, 'legacy-aky-archive', 'akyarchi_kano.sanitized.sql'),
    '/home/user/legacy-aky-archive/akyarchi_kano.sanitized.sql',
    path.resolve(PROJECT_ROOT, '.tmp', 'legacy-aky-archive', 'akyarchi_kano.sanitized.sql'),
  ];
  const defaultSql = defaultSqlCandidates.find((p) => fs.existsSync(p)) ?? defaultSqlCandidates[0];
  const sqlPath = path.resolve(sqlFlag ?? defaultSql);

  let legacyDir: string;
  if (legacyFlag) legacyDir = path.resolve(legacyFlag);
  else {
    const dirOfSql = path.dirname(sqlPath);
    legacyDir = fs.existsSync(path.join(dirOfSql, 'akyarchi_kano.sanitized.sql')) ? dirOfSql : path.dirname(sqlPath);
  }

  const uploadsFlag = flagValue(argv, '--uploads-dir');
  let uploadsDir: string | null = uploadsFlag ? path.resolve(uploadsFlag) : path.join(legacyDir, 'uploads');
  if (!uploadsFlag && (!uploadsDir || !fs.existsSync(uploadsDir))) {
    uploadsDir = null; // uploads/ absent from repo — handled gracefully via missingMedia!
  }

  const reportFlag = flagValue(argv, '--report');
  const reportPath = reportFlag ? path.resolve(reportFlag) : path.join(PROJECT_ROOT, 'migration-report.json');
  return { mode, sqlPath, legacyDir, uploadsDir, reportPath };
}

// ---------------- Helpers ----------------

function str(v: unknown): string {
  return v === null || v === undefined ? '' : String(v);
}
function strOrNull(v: unknown): string | null {
  return v === null || v === undefined ? null : String(v);
}
function num(v: unknown, fallback = 0): number {
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Cleans encoding edge cases (NUL bytes not allowed in Postgres text, unpaired UTF-16 surrogates) without changing words. */
function cleanUtf8(s: string): string {
  return s.replace(/\u0000/g, '').toWellFormed();
}
function cleanVal(v: unknown): unknown {
  return typeof v === 'string' ? cleanUtf8(v) : v;
}

const HTML_ENTITIES: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…',
  bull: '•', middot: '·', trade: '™', copy: '©', reg: '®', deg: '°', minus: '−', lrm: '\u200e', rlm: '\u200f',
};

function decodeHtmlEntities(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]+);/g, (all, ent: string) => {
    if (ent.startsWith('#x') || ent.startsWith('#X')) return String.fromCodePoint(parseInt(ent.slice(2), 16));
    if (ent.startsWith('#')) return String.fromCodePoint(parseInt(ent.slice(1), 10));
    return Object.prototype.hasOwnProperty.call(HTML_ENTITIES, ent) ? HTML_ENTITIES[ent] : all;
  });
}

/** Extracts human-visible text (ignoring invisible direction/format marks & entity encoding) for preservation checks. */
function textOnly(html: string): string {
  const noScript = html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const once = decodeHtmlEntities(noScript.replace(/<[^>]*>/g, ' '));
  return decodeHtmlEntities(once)
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Deterministic collision-free slugs from title (sorted by legacy_id ascending so order is stable on every run).
 * Fallback when title is empty or only non-sluggable symbols: `record-<legacy_id>`.
 */
function buildTableSlugs(items: { legacy_id: number; title: string }[]): Map<number, string> {
  const used = new Set<string>();
  const out = new Map<number, string>();
  const sorted = [...items].sort((a, b) => a.legacy_id - b.legacy_id);
  for (const it of sorted) {
    const cleanTitle = it.title.trim();
    let base = slugify(cleanTitle || 'record');
    if (!cleanTitle || base === 'record') {
      base = `record-${it.legacy_id}`;
    }
    let candidate = base;
    let n = 2;
    while (used.has(candidate)) {
      candidate = `${base}-${n++}`;
    }
    used.add(candidate);
    out.set(it.legacy_id, candidate);
  }
  return out;
}

/** Runs built-in assertions proving our shared char-by-char parser handles tricky MySQL escapes & HTML content. */
function runParserSelfTest(): { passed: boolean; checks: string[] } {
  const fixture = String.raw`
CREATE TABLE @BT@selftest_demo@BT@ (
  @BT@id@BT@ int NOT NULL,
  @BT@title@BT@ text,
  @BT@active@BT@ tinyint(1) NOT NULL,
  @BT@flag_null@BT@ tinyint(1) DEFAULT NULL,
  @BT@zero_dt@BT@ datetime DEFAULT NULL,
  @BT@zero_date@BT@ date DEFAULT NULL,
  @BT@nullable_text@BT@ text,
  @BT@nulled@BT@ text,
  PRIMARY KEY (@BT@id@BT@)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO @BT@selftest_demo@BT@ (@BT@id@BT@, @BT@title@BT@, @BT@active@BT@, @BT@flag_null@BT@, @BT@zero_dt@BT@, @BT@zero_date@BT@, @BT@nullable_text@BT@, @BT@nulled@BT@) VALUES
(1, '<p>Comma, paren (one), and \'single\' + \"double\" + backslash \\ end</p>\nline2\r\n', 1, NULL, '0000-00-00 00:00:00', '0000-00-00', 'NULL', NULL),
(2, 'Title (2), \'ok\'', 0, 1, '2025-01-02 03:04:05', '2025-01-02', NULL, 'plain');
`.replace(/@BT@/g, String.fromCharCode(96));

  const parsed = parseMysqlDump(fixture);
  const rows = parsed.rows.selftest_demo ?? [];
  const checks: string[] = [];
  const assert = (cond: boolean, label: string) => {
    if (!cond) throw new Error(`Parser self-test FAILED: ${label}`);
    checks.push(label);
  };

  assert(rows.length === 2, 'parsed 2 tuples despite commas/parens/quotes inside HTML strings');
  const r0 = rows[0] ?? {};
  const expectedTitle = "<p>Comma, paren (one), and 'single' + \"double\" + backslash \\ end</p>\nline2\r\n";
  assert(r0.title === expectedTitle, 'MySQL escaped single quote, double quote, newline, CR and backslash unescaped exactly');
  assert(r0.nullable_text === 'NULL' && r0.nulled === null, 'distinguished quoted NULL string from SQL NULL literal');
  const typed = applyTinyInt1Conversion(r0, parsed.tables.selftest_demo?.columns ?? []);
  const typed2 = applyTinyInt1Conversion(rows[1] ?? {}, parsed.tables.selftest_demo?.columns ?? []);
  assert(typed.active === true && typed.flag_null === null, 'tinyint(1) 1 -> true and NULL -> null');
  assert(typed2.active === false && typed2.flag_null === true, 'tinyint(1) 0 -> false and 1 -> true');
  assert(normalizeLegacyTimestamp(r0.zero_dt) === null, 'zero datetime 0000-00-00 00:00:00 -> null');
  assert(normalizeLegacyDate(r0.zero_date) === null, 'zero date 0000-00-00 -> null');
  assert(normalizeLegacyTimestamp(rows[1]?.zero_dt) === '2025-01-02T03:04:05+00:00', 'valid datetime preserved in +00:00 timezone');

  return { passed: true, checks };
}

// ---------------- Transform dump rows into Postgres target rows ----------------

const DUMP_TABLES = [
  'ministries', 'projects', 'news_articles', 'press_releases', 'council_meetings',
  'governor_visitations', 'governors_gallery', 'video_gallery', 'page_views', 'page_visits',
] as const;

const TOPO_ORDER = [
  'ministries', 'projects', 'project_updates', 'news_articles', 'press_releases',
  'council_meetings', 'governor_visitations', 'governors_gallery', 'video_gallery',
  'weekly_recaps', 'governor_routine_events', 'kano_info_sections', 'page_views', 'page_visits',
] as const;

interface TableSpec {
  table: string;
  columns: string[];
  conflictTarget: 'legacy_id' | 'slug';
  fromMysqlDump: boolean;
}

const TABLE_SPECS: TableSpec[] = [
  {
    table: 'ministries',
    columns: ['legacy_id', 'name', 'slug', 'content_status', 'deleted_at', 'created_at', 'updated_at'],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'projects',
    columns: [
      'legacy_id', 'slug', 'title', 'lead', 'overview', 'ministry', 'category', 'status', 'status_class',
      'progress', 'start_date', 'completion_date', 'image', 'gallery', 'video', 'user_id', 'map_embed',
      'milestones', 'views', 'content_status', 'deleted_at', 'created_at', 'updated_at',
    ],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'project_updates',
    columns: ['legacy_id', 'slug', 'project_id', 'title', 'description', 'update_date', 'content_status', 'deleted_at'],
    conflictTarget: 'slug',
    fromMysqlDump: false, // derived only from non-empty projects.milestones JSON (all '[]' in dump -> 0 rows)
  },
  {
    table: 'news_articles',
    columns: [
      'legacy_id', 'slug', 'title', 'excerpt', 'content', 'featured_image', 'category', 'author_id',
      'status', 'content_status', 'published_at', 'views', 'likes', 'deleted_at', 'created_at', 'updated_at',
    ],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'press_releases',
    columns: [
      'legacy_id', 'slug', 'title', 'content', 'release_date', 'featured_image', 'pdf_path', 'gallery',
      'views', 'content_status', 'deleted_at', 'created_at', 'updated_at',
    ],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'council_meetings',
    columns: [
      'legacy_id', 'slug', 'title', 'description', 'date', 'featured_image', 'pdf_path', 'video',
      'gallery', 'views', 'content_status', 'deleted_at', 'created_at', 'updated_at',
    ],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'governor_visitations',
    columns: [
      'legacy_id', 'slug', 'title', 'description', 'visitation_date', 'location', 'featured_image',
      'video_url', 'gallery', 'views', 'content_status', 'deleted_at', 'created_at', 'updated_at',
    ],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'governors_gallery',
    columns: [
      'legacy_id', 'slug', 'title', 'description', 'image_path', 'content_status', 'deleted_at', 'created_at', 'updated_at',
    ],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'video_gallery',
    columns: [
      'legacy_id', 'slug', 'title', 'description', 'video_path', 'video_url', 'thumbnail_url',
      'content_status', 'deleted_at', 'created_at', 'updated_at',
    ],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'weekly_recaps',
    columns: ['legacy_id', 'slug', 'title', 'recap_date', 'summary', 'content', 'featured_image', 'content_status', 'deleted_at'],
    conflictTarget: 'legacy_id',
    fromMysqlDump: false, // PHP table omitted from dump -> stays EMPTY (0 invented rows)
  },
  {
    table: 'governor_routine_events',
    columns: ['legacy_id', 'slug', 'routine_date', 'title', 'description', 'start_time', 'end_time', 'location', 'content_status', 'deleted_at'],
    conflictTarget: 'legacy_id',
    fromMysqlDump: false, // legacy PHP `governor_routine` omitted from dump -> stays EMPTY (0 invented rows)
  },
  {
    table: 'kano_info_sections',
    columns: ['legacy_id', 'slug', 'page_key', 'title', 'content', 'content_status', 'deleted_at'],
    conflictTarget: 'slug', // `legacy_id` NULL on verbatim PHP-derived content sections -> conflict on unique `slug`
    fromMysqlDump: false, // 5 verbatim hardcoded PHP sections (about-kano.php etc.), reported separately from SQL dump parity
  },
  {
    table: 'page_views',
    columns: ['legacy_id', 'page_url', 'referrer_url', 'view_timestamp'],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
  {
    table: 'page_visits',
    columns: ['legacy_id', 'page_slug', 'visit_timestamp', 'referrer'],
    conflictTarget: 'legacy_id',
    fromMysqlDump: true,
  },
];

interface PreparedData {
  typedRaw: Record<string, Row[]>;
  rowsByTable: Record<string, Row[]>; // keyed by topological table names (prepared rows)
  slugsByTable: Record<string, Map<number, string>>;
  strippedStats: {
    byTag: Record<string, number>;
    normalizedTagWrappers: Record<string, number>;
    totalStrippedWrapperOccurrences: number;
    totalNormalizedWrapperOccurrences: number;
    changedFields: { table: string; field: string; legacy_id: number | null; strippedTags: Record<string, number> }[];
  };
  visibleTextCheck: { fieldsChecked: number; exactMatches: number; mismatches: number };
  uploadRefs: Map<string, Set<string>>; // legacy `uploads/...` path -> set of referencing locations
  uploadReferenceOccurrences: number;
}

function prepareData(parsed: ParsedDump): PreparedData {
  // 1) tinyint(1) normalization + UTF-8 cleanup on every raw MySQL row (faithful; no rewriting of values).
  const typedRaw: Record<string, Row[]> = {};
  for (const table of DUMP_TABLES) {
    const cols = parsed.tables[table]?.columns ?? [];
    typedRaw[table] = (parsed.rows[table] ?? []).map((raw) => {
      const converted = applyTinyInt1Conversion(raw, cols);
      const out: Row = {};
      for (const [k, v] of Object.entries(converted)) out[k] = cleanVal(v);
      return out;
    });
  }

  // 2) Deterministic slugs (sorted by legacy_id ascending so suffixes are stable across runs).
  const slugsByTable: Record<string, Map<number, string>> = {
    ministries: buildTableSlugs(typedRaw.ministries.map((r) => ({ legacy_id: Number(r.id), title: str(r.name) }))),
    projects: buildTableSlugs(typedRaw.projects.map((r) => ({ legacy_id: Number(r.id), title: str(r.title) }))),
    project_updates: new Map<number, string>(),
    news_articles: buildTableSlugs(typedRaw.news_articles.map((r) => ({ legacy_id: Number(r.id), title: str(r.title) }))),
    press_releases: buildTableSlugs(typedRaw.press_releases.map((r) => ({ legacy_id: Number(r.id), title: str(r.title) }))),
    council_meetings: buildTableSlugs(typedRaw.council_meetings.map((r) => ({ legacy_id: Number(r.id), title: str(r.title) }))),
    governor_visitations: buildTableSlugs(typedRaw.governor_visitations.map((r) => ({ legacy_id: Number(r.id), title: str(r.title) }))),
    governors_gallery: buildTableSlugs(typedRaw.governors_gallery.map((r) => ({ legacy_id: Number(r.id), title: str(r.title) }))),
    video_gallery: buildTableSlugs(typedRaw.video_gallery.map((r) => ({ legacy_id: Number(r.id), title: str(r.title) }))),
    weekly_recaps: new Map<number, string>(),
    governor_routine_events: new Map<number, string>(),
    kano_info_sections: new Map<number, string>(),
    page_views: new Map<number, string>(),
    page_visits: new Map<number, string>(),
  };

  const strippedByTag: Record<string, number> = {};
  const normalizedTagWrappers: Record<string, number> = {};
  let totalStrippedWrapperOccurrences = 0;
  let totalNormalizedWrapperOccurrences = 0;
  const changedFields: { table: string; field: string; legacy_id: number | null; strippedTags: Record<string, number> }[] = [];
  let vtChecked = 0;
  let vtMatches = 0;

  const sanitizeField = (html: string, table: string, field: string, legacyId: number | null): string => {
    const cleaned = cleanUtf8(html);
    if (!cleaned.includes('<')) return cleaned; // plain text stays 100% verbatim
    const rawTagCounts = findStrippedTagCounts(cleaned);
    const fieldStripped: Record<string, number> = {};
    for (const [tag, count] of Object.entries(rawTagCounts)) {
      if (tag === 'div' || tag === 'h5' || tag === 'h6') {
        normalizedTagWrappers[tag] = (normalizedTagWrappers[tag] ?? 0) + count;
        totalNormalizedWrapperOccurrences += count;
      } else {
        fieldStripped[tag] = count;
        strippedByTag[tag] = (strippedByTag[tag] ?? 0) + count;
        totalStrippedWrapperOccurrences += count;
      }
    }
    const cleanHtml = sanitizeEditorialHtml(cleaned);
    vtChecked += 1;
    if (textOnly(cleaned) === textOnly(cleanHtml)) vtMatches += 1;
    if (cleanHtml !== cleaned) {
      changedFields.push({ table, field: `${field}`, legacy_id: legacyId, strippedTags: fieldStripped });
    }
    return cleanHtml;
  };

  // Collect uploads/... references from original parsed rows (direct columns + gallery JSON items).
  const uploadRefs = new Map<string, Set<string>>();
  let uploadReferenceOccurrences = 0;
  const addUploadRef = (pathStr: string, where: string) => {
    const clean = pathStr.split('?')[0];
    if (!clean.startsWith('uploads/')) return;
    if (!uploadRefs.has(clean)) uploadRefs.set(clean, new Set<string>());
    (uploadRefs.get(clean) as Set<string>).add(where);
    uploadReferenceOccurrences += 1;
  };
  for (const [t, rows] of Object.entries(typedRaw)) {
    for (const r of rows) {
      const lid = r.id != null ? `legacy_id=${r.id}` : 'unknown';
      for (const [c, v] of Object.entries(r)) {
        if (typeof v !== 'string' || !v) continue;
        if (c === 'gallery') {
          const arr = parseJsonStringArray(v);
          for (const item of arr) {
            if (item.startsWith('uploads/')) addUploadRef(item, `${t}.${c} (${lid})`);
          }
        } else if (v.startsWith('uploads/')) {
          addUploadRef(v, `${t}.${c} (${lid})`);
        }
      }
    }
  }

  const rowsByTable: Record<string, Row[]> = {};

  // ministries (10)
  rowsByTable.ministries = typedRaw.ministries.map((r) => {
    const lid = Number(r.id);
    const ts = normalizeLegacyTimestamp(r.created_at);
    return {
      legacy_id: lid,
      slug: slugsByTable.ministries.get(lid) ?? `record-${lid}`,
      name: str(r.name),
      content_status: 'published',
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    };
  });

  // projects (230) — `status` is progress text, preserved verbatim; `content_status='published'` for public visibility.
  rowsByTable.projects = typedRaw.projects.map((r) => {
    const lid = Number(r.id);
    return {
      legacy_id: lid,
      slug: slugsByTable.projects.get(lid) ?? `record-${lid}`,
      title: str(r.title),
      lead: strOrNull(r.lead),
      overview: r.overview === null || r.overview === undefined ? null : sanitizeField(str(r.overview), 'projects', 'overview', lid),
      ministry: strOrNull(r.ministry),
      category: strOrNull(r.category),
      status: str(r.status) || 'Not Started',
      status_class: strOrNull(r.status_class),
      progress: num(r.progress, 0),
      start_date: normalizeLegacyDate(r.start_date),
      completion_date: normalizeLegacyDate(r.completion_date),
      image: strOrNull(r.image), // rewritten to Storage public_url ONLY if verified uploaded below
      gallery: strOrNull(r.gallery), // exact JSON text string preserved verbatim (never reformatted)
      video: strOrNull(r.video),
      user_id: r.user_id === null || r.user_id === undefined ? null : Number(r.user_id),
      map_embed: strOrNull(r.map_embed),
      milestones: strOrNull(r.milestones),
      views: num(r.views, 0),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at) ?? normalizeLegacyTimestamp(r.created_at),
    };
  });

  // project_updates — derived ONLY from non-empty valid projects.milestones JSON entries (all dump milestones are '[]' -> 0 rows).
  const puRows: Row[] = [];
  const puUsedSlugs = new Set<string>();
  let puSeq = 1;
  for (const r of rowsByTable.projects) {
    const milestonesStr = typeof r.milestones === 'string' ? r.milestones : '';
    if (!milestonesStr || milestonesStr === '[]') continue;
    try {
      const parsedMs = JSON.parse(milestonesStr) as unknown;
      if (!Array.isArray(parsedMs)) continue;
      for (const m of parsedMs) {
        if (!m || typeof m !== 'object') continue;
        const mo = m as Record<string, unknown>;
        const mt = str(mo.title).trim();
        const md = str(mo.date);
        if (!mt || !md) continue;
        const normalizedDate = normalizeLegacyDate(md);
        if (!normalizedDate) continue;
        const baseSlug = `ms-${String(r.legacy_id)}-${slugify(mt)}`;
        let slug = baseSlug;
        let s = 2;
        while (puUsedSlugs.has(slug)) slug = `${baseSlug}-${s++}`;
        puUsedSlugs.add(slug);
        puRows.push({
          legacy_id: null, // no MySQL `id` column existed for milestones JSON entries (never invent legacy_id)
          slug,
          project_legacy_id_ref: Number(r.legacy_id), // resolved to `project_id` UUID at insert time after projects upsert
          title: mt,
          description: mo.description == null ? '' : sanitizeField(str(mo.description), 'project_updates', 'description', null),
          update_date: normalizedDate,
          content_status: 'published',
          deleted_at: null,
        });
        puSeq += 1;
      }
    } catch {
      // Leave malformed milestones string untouched in projects.milestones (text); do not fabricate rows.
    }
  }
  void puSeq;
  rowsByTable.project_updates = puRows;

  // news_articles (2 — both status 'published' in dump; status & content_status mirrored per legacy)
  rowsByTable.news_articles = typedRaw.news_articles.map((r) => {
    const lid = Number(r.id);
    const st = str(r.status || 'draft');
    const pubStatus = st === 'published' || st === 'draft' || st === 'archived' ? st : 'published';
    return {
      legacy_id: lid,
      slug: slugsByTable.news_articles.get(lid) ?? `record-${lid}`,
      title: str(r.title),
      excerpt: strOrNull(r.excerpt),
      content: r.content === null || r.content === undefined ? null : sanitizeField(str(r.content), 'news_articles', 'content', lid),
      featured_image: strOrNull(r.featured_image),
      category: strOrNull(r.category),
      author_id: r.author_id === null || r.author_id === undefined ? null : Number(r.author_id),
      status: pubStatus,
      content_status: pubStatus, // both dump rows have status='published' -> content_status='published'
      published_at: normalizeLegacyTimestamp(r.published_at),
      views: num(r.views, 0),
      likes: num(r.likes, 0),
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at) ?? normalizeLegacyTimestamp(r.created_at),
    };
  });

  // press_releases (47) — legacy public list had no status filter -> content_status 'published' on all 47.
  rowsByTable.press_releases = typedRaw.press_releases.map((r) => {
    const lid = Number(r.id);
    return {
      legacy_id: lid,
      slug: slugsByTable.press_releases.get(lid) ?? `record-${lid}`,
      title: str(r.title),
      content: r.content === null || r.content === undefined ? null : sanitizeField(str(r.content), 'press_releases', 'content', lid),
      release_date: normalizeLegacyDate(r.release_date),
      featured_image: strOrNull(r.featured_image),
      pdf_path: strOrNull(r.pdf_path),
      gallery: strOrNull(r.gallery),
      views: num(r.views, 0),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at) ?? normalizeLegacyTimestamp(r.created_at),
    };
  });

  // council_meetings (19) — description is plain text on all 19 legacy rows (rendered via htmlspecialchars + pre-line).
  rowsByTable.council_meetings = typedRaw.council_meetings.map((r) => {
    const lid = Number(r.id);
    return {
      legacy_id: lid,
      slug: slugsByTable.council_meetings.get(lid) ?? `record-${lid}`,
      title: str(r.title),
      description: strOrNull(r.description),
      date: normalizeLegacyDate(r.date),
      featured_image: strOrNull(r.featured_image),
      pdf_path: strOrNull(r.pdf_path),
      video: strOrNull(r.video),
      gallery: strOrNull(r.gallery),
      views: num(r.views, 0),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at) ?? normalizeLegacyTimestamp(r.created_at),
    };
  });

  // governor_visitations (0 rows in dump)
  rowsByTable.governor_visitations = typedRaw.governor_visitations.map((r) => {
    const lid = Number(r.id);
    return {
      legacy_id: lid,
      slug: slugsByTable.governor_visitations.get(lid) ?? `record-${lid}`,
      title: str(r.title),
      description: r.description === null || r.description === undefined
        ? null
        : str(r.description).includes('<') ? sanitizeField(str(r.description), 'governor_visitations', 'description', lid) : str(r.description),
      visitation_date: normalizeLegacyDate(r.visitation_date),
      location: strOrNull(r.location),
      featured_image: strOrNull(r.featured_image),
      video_url: strOrNull(r.video_url),
      gallery: strOrNull(r.gallery),
      views: num(r.views, 0),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at) ?? normalizeLegacyTimestamp(r.created_at),
    };
  });

  // governors_gallery (130) — 'Untitled' and '' preserved verbatim, slugs untitled, untitled-2... by legacy_id order.
  rowsByTable.governors_gallery = typedRaw.governors_gallery.map((r) => {
    const lid = Number(r.id);
    const ts = normalizeLegacyTimestamp(r.created_at);
    return {
      legacy_id: lid,
      slug: slugsByTable.governors_gallery.get(lid) ?? `record-${lid}`,
      title: str(r.title),
      description: strOrNull(r.description),
      image_path: str(r.image_path),
      content_status: 'published',
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    };
  });

  // video_gallery (0 rows in dump)
  rowsByTable.video_gallery = typedRaw.video_gallery.map((r) => {
    const lid = Number(r.id);
    const ts = normalizeLegacyTimestamp(r.created_at);
    return {
      legacy_id: lid,
      slug: slugsByTable.video_gallery.get(lid) ?? `record-${lid}`,
      title: str(r.title),
      description: strOrNull(r.description),
      video_path: strOrNull(r.video_path),
      video_url: strOrNull(r.video_url),
      thumbnail_url: strOrNull(r.thumbnail_url),
      content_status: 'published',
      deleted_at: null,
      created_at: ts,
      updated_at: ts,
    };
  });

  // weekly_recaps & governor_routine_events: NOT tables in the MySQL dump -> 0 rows (never invent!).
  rowsByTable.weekly_recaps = [];
  rowsByTable.governor_routine_events = [];

  // kano_info_sections: 5 VERBATIM hardcoded PHP sections from legacy about-kano.php / historical-background.php etc.
  // (Exported verbatim in `src/lib/legacy-content/kano-info.ts`, `legacy_id: null` because no MySQL legacy_id exists.)
  rowsByTable.kano_info_sections = KANO_INFO_SEEDS.map((s) => ({
    legacy_id: null,
    slug: s.slug,
    page_key: s.page_key,
    title: s.title,
    content: JSON.stringify(s.content),
    content_status: 'published',
    deleted_at: null,
  }));

  // page_views (0 rows in dump)
  rowsByTable.page_views = typedRaw.page_views.map((r) => ({
    legacy_id: r.id === null || r.id === undefined ? null : Number(r.id),
    page_url: str(r.page_url),
    referrer_url: strOrNull(r.referrer_url),
    view_timestamp: normalizeLegacyTimestamp(r.view_timestamp),
  }));

  // page_visits (8,782 rows in dump — exact page_slug case and referrer strings preserved)
  rowsByTable.page_visits = typedRaw.page_visits.map((r) => ({
    legacy_id: r.id === null || r.id === undefined ? null : Number(r.id),
    page_slug: str(r.page_slug),
    visit_timestamp: normalizeLegacyTimestamp(r.visit_timestamp),
    referrer: str(r.referrer),
  }));

  return {
    typedRaw,
    rowsByTable,
    slugsByTable,
    strippedStats: {
      byTag: strippedByTag,
      normalizedTagWrappers,
      totalStrippedWrapperOccurrences,
      totalNormalizedWrapperOccurrences,
      changedFields,
    },
    visibleTextCheck: { fieldsChecked: vtChecked, exactMatches: vtMatches, mismatches: vtChecked - vtMatches },
    uploadRefs,
    uploadReferenceOccurrences,
  };
}

/** Finds a referenced `uploads/<rel>` binary on disk ONLY by exact relative path under configured upload roots. */
function locateUploadOnDisk(legacyPath: string, opts: CliOptions): string | null {
  const rel = legacyPath.slice('uploads/'.length);
  if (!rel || rel.includes('..')) return null; // path traversal guard
  const roots: string[] = [];
  if (opts.uploadsDir) roots.push(opts.uploadsDir);
  const repoUploads = path.join(opts.legacyDir, 'uploads');
  if (!roots.includes(repoUploads)) roots.push(repoUploads);
  for (const root of roots) {
    const candidate = path.join(root, rel);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

async function verifyStoragePublicUrl(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'GET', cache: 'no-store' });
    if (res.body) await res.body.cancel().catch(() => undefined);
    return res.ok;
  } catch {
    return false;
  }
}

/** Pure filesystem inspection of referenced uploads/... paths — ZERO network or DB calls (safe for --dry-run). */
function planUploadsOffline(opts: CliOptions, prep: PreparedData) {
  const presentOnDiskPaths: string[] = [];
  const missingPaths: string[] = [];
  for (const lp of [...prep.uploadRefs.keys()].sort((a, b) => a.localeCompare(b))) {
    if (locateUploadOnDisk(lp, opts)) presentOnDiskPaths.push(lp);
    else missingPaths.push(lp);
  }
  return {
    uploadRootsChecked: [opts.uploadsDir, path.join(opts.legacyDir, 'uploads')].filter((x, i, a): x is string => Boolean(x) && a.indexOf(x) === i),
    presentOnDiskPaths,
    missingPaths,
    uploadsPresentInLegacyRepo: fs.existsSync(path.join(opts.legacyDir, 'uploads')),
  };
}

/**
 * `--execute` ONLY (called inside the open Postgres transaction `pg`): uploads real DB-referenced `uploads/...`
 * binaries byte-for-byte, deduplicated by SHA-256 in `media_assets`, and records verified public URLs.
 * Missing or unverified files are recorded in the summary and never replaced with invented URLs.
 */
async function executeUploadsInTransaction(
  opts: CliOptions,
  prep: PreparedData,
  plan: ReturnType<typeof planUploadsOffline>,
  pg: Client
): Promise<{
  summary: Record<string, unknown>;
  uploadsUrlMap: Record<string, string>;
}> {
  const uploadsUrlMap: Record<string, string> = {};
  const skippedUnsafeFiles: { legacyPath: string; reason: string }[] = [];
  const rejectedByValidation: { legacyPath: string; reason: string }[] = [];
  const uploadErrors: { legacyPath: string; reason: string }[] = [];
  const unuploadedExistingOnDisk: { legacyPath: string; reason: string }[] = [];
  let uploadedCount = 0;
  let reusedExistingChecksumCount = 0;
  let mediaAssetsRowsAdded = 0;

  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  for (const legacyPath of plan.presentOnDiskPaths) {
    const diskFile = locateUploadOnDisk(legacyPath, opts);
    if (!diskFile) continue;
    const fileName = path.basename(diskFile);
    const ext = extensionOf(fileName);

    if (isUnsafeOrExecutableExtension(fileName) || fileName.startsWith('.')) {
      skippedUnsafeFiles.push({ legacyPath, reason: 'Executable/SVG/HTML/JS/PHP or hidden file extension never exposed publicly.' });
      continue;
    }
    const isImg = (IMAGE_EXTENSIONS as readonly string[]).includes(ext);
    const isDoc = (DOCUMENT_EXTENSIONS as readonly string[]).includes(ext);
    if (!isImg && !isDoc) {
      skippedUnsafeFiles.push({ legacyPath, reason: `Unsupported extension .${ext} for bucket MIME allowlists (images: jpg, jpeg, png, gif, webp; docs: pdf, doc, docx).` });
      continue;
    }

    const buf = fs.readFileSync(diskFile); // exact bytes — never recompressed or modified!
    const validation = validateFileBuffer(buf, {
      originalName: fileName,
      declaredMime: null,
      expectedKind: isImg ? 'media' : 'document',
    });
    if (!validation.ok) {
      rejectedByValidation.push({ legacyPath, reason: validation.error });
      continue;
    }

    // Dedup by SHA-256 against `media_assets.sha256_checksum`:
    const existingBySha = await pg.query<{ public_url: string | null }>(
      'select public_url from public.media_assets where sha256_checksum = $1 and public_url is not null and deleted_at is null limit 1',
      [validation.sha256]
    );
    const priorUrl = existingBySha.rows[0]?.public_url;
    if (priorUrl) {
      uploadsUrlMap[legacyPath] = priorUrl;
      reusedExistingChecksumCount += 1;
      const ins = await pg.query(
        `insert into public.media_assets (legacy_path, original_filename, storage_bucket, storage_path, public_url, mime_type, byte_size, sha256_checksum, is_public, deleted_at)
         select $1, $2, storage_bucket, storage_path, public_url, mime_type, byte_size, sha256_checksum, true, null
         from public.media_assets where sha256_checksum = $3 and public_url = $4
         and not exists (select 1 from public.media_assets where legacy_path = $1 and sha256_checksum = $3)`,
        [legacyPath, fileName, validation.sha256, priorUrl]
      );
      mediaAssetsRowsAdded += Number(ins.rowCount ?? 0);
      continue;
    }

    if (!supabaseUrl || !serviceRoleKey) {
      unuploadedExistingOnDisk.push({
        legacyPath,
        reason: 'Binary exists on disk, but SUPABASE_SERVICE_ROLE_KEY is absent from env for Storage REST upload. Original path kept verbatim (no invented URL).',
      });
      continue;
    }

    const storageKey = buildSafeStorageKey(fileName, validation.sha256, isImg ? 'images' : 'documents');
    const encodedKey = storageKey.split('/').map((seg) => encodeURIComponent(seg)).join('/');
    const objectUrl = `${supabaseUrl}/storage/v1/object/${validation.bucket}/${encodedKey}`;

    try {
      const uploadRes = await fetch(objectUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceRoleKey}`,
          apikey: serviceRoleKey,
          'Content-Type': validation.contentType,
          'x-upsert': 'false',
          'Cache-Control': '3600',
        },
        body: new Uint8Array(buf),
      });

      if (!uploadRes.ok && uploadRes.status !== 409) {
        const txt = (await uploadRes.text()).slice(0, 160);
        uploadErrors.push({
          legacyPath,
          reason: `Storage upload HTTP ${uploadRes.status}: ${txt.replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[redacted]')}`,
        });
        continue;
      }
      if (uploadRes.ok) uploadedCount += 1;

      const publicUrl = `${supabaseUrl}/storage/v1/object/public/${validation.bucket}/${encodedKey}`;
      const verified = await verifyStoragePublicUrl(publicUrl);
      if (!verified) {
        uploadErrors.push({ legacyPath, reason: 'Public Storage URL did not return HTTP 200 after upload attempt; not recorded as verified.' });
        continue;
      }

      uploadsUrlMap[legacyPath] = publicUrl;
      const ins = await pg.query(
        `insert into public.media_assets (legacy_path, original_filename, storage_bucket, storage_path, public_url, mime_type, byte_size, sha256_checksum, is_public, deleted_at)
         select $1, $2, $3, $4, $5, $6, $7, $8, true, null
         where not exists (select 1 from public.media_assets where legacy_path = $1 and sha256_checksum = $8)`,
        [legacyPath, fileName, validation.bucket, storageKey, publicUrl, validation.contentType, validation.byteSize, validation.sha256]
      );
      mediaAssetsRowsAdded += Number(ins.rowCount ?? 0);
    } catch (err) {
      uploadErrors.push({ legacyPath, reason: `Storage upload exception: ${err instanceof Error ? err.message : 'unknown'}` });
    }
  }

  const stillMissingCount = plan.missingPaths.filter((lp) => !uploadsUrlMap[lp]).length + unuploadedExistingOnDisk.length;
  return {
    uploadsUrlMap,
    summary: {
      uploadsDirectoryPresentInLegacyRepo: plan.uploadsPresentInLegacyRepo,
      uploadRootsChecked: plan.uploadRootsChecked,
      distinctReferencedPathsInDb: prep.uploadRefs.size,
      referenceOccurrencesInDb: prep.uploadReferenceOccurrences,
      referencedFilesPresentOnDiskCount: plan.presentOnDiskPaths.length,
      uploadedToStorageCount: uploadedCount,
      reusedByExistingSha256Count: reusedExistingChecksumCount,
      mediaAssetMappingRowsAdded: mediaAssetsRowsAdded,
      skippedUnsafeFiles,
      rejectedByValidation,
      uploadErrors,
      unuploadedExistingOnDisk,
      stillMissingReferencedCount: stillMissingCount,
      policyNote:
        'Binaries are uploaded byte-for-byte ONLY when found on disk at an exact DB-referenced uploads/... path (SHA-256 dedup in media_assets, verified HTTP 200 public URL). Missing binaries keep original DB strings verbatim and are flagged below — NEVER replaced with stock/fake images.',
    },
  };
}

/** Rewrites ONLY `uploads/...` entries whose exact binary was verified uploaded to Storage. Words & JSON never otherwise touched. */
function applyVerifiedUploadRewrites(prep: PreparedData, urlMap: Record<string, string>): number {
  let changed = 0;
  const mapStr = (v: unknown): unknown => {
    if (typeof v !== 'string' || !v.startsWith('uploads/')) return v;
    const clean = v.split('?')[0];
    if (Object.prototype.hasOwnProperty.call(urlMap, clean) && urlMap[clean]) {
      changed += 1;
      return urlMap[clean];
    }
    return v;
  };
  const mapGalleryJson = (jsonText: unknown): unknown => {
    if (typeof jsonText !== 'string' || !jsonText) return jsonText;
    try {
      const arr = JSON.parse(jsonText) as unknown;
      if (!Array.isArray(arr)) return jsonText;
      let dirty = false;
      const next = arr.map((item) => {
        if (typeof item === 'string') {
          const mapped = mapStr(item);
          if (mapped !== item) {
            dirty = true;
            return mapped;
          }
        }
        return item;
      });
      return dirty ? JSON.stringify(next) : jsonText; // keep exact original string formatting when unchanged!
    } catch {
      return jsonText;
    }
  };

  for (const r of prep.rowsByTable.projects) {
    r.image = mapStr(r.image);
    r.gallery = mapGalleryJson(r.gallery);
    r.video = mapStr(r.video);
  }
  for (const r of prep.rowsByTable.news_articles) {
    r.featured_image = mapStr(r.featured_image);
  }
  for (const r of prep.rowsByTable.press_releases) {
    r.featured_image = mapStr(r.featured_image);
    r.pdf_path = mapStr(r.pdf_path);
    r.gallery = mapGalleryJson(r.gallery);
  }
  for (const r of prep.rowsByTable.council_meetings) {
    r.featured_image = mapStr(r.featured_image);
    r.pdf_path = mapStr(r.pdf_path);
    r.video = mapStr(r.video);
    r.gallery = mapGalleryJson(r.gallery);
  }
  for (const r of prep.rowsByTable.governor_visitations) {
    r.featured_image = mapStr(r.featured_image);
    r.video_url = mapStr(r.video_url);
    r.gallery = mapGalleryJson(r.gallery);
  }
  for (const r of prep.rowsByTable.governors_gallery) {
    r.image_path = mapStr(r.image_path);
  }
  for (const r of prep.rowsByTable.video_gallery) {
    r.video_path = mapStr(r.video_path);
    r.video_url = mapStr(r.video_url);
    r.thumbnail_url = mapStr(r.thumbnail_url);
  }
  return changed;
}

/** Builds legacy_redirects rows combining php-redirect-map.json (127 paths) + ?id=N -> /.../[slug] detail mappings. */
function buildLegacyRedirectRows(rowsByTable: Row[][] | Record<string, Row[]>): { legacy_path: string; destination: string; status_code: number }[] {
  const byTable = Array.isArray(rowsByTable) ? {} : rowsByTable;
  const phpMapPath = path.join(PROJECT_ROOT, 'src', 'lib', 'generated', 'php-redirect-map.json');
  const phpMap = JSON.parse(fs.readFileSync(phpMapPath, 'utf8')) as Record<string, string>;
  const out = new Map<string, { legacy_path: string; destination: string; status_code: number }>();
  const add = (legacyPath: string, dest: string) => {
    const cleanDest = dest.startsWith('/') && !dest.startsWith('//') ? dest : `/${dest.replace(/^\/+/, '')}`;
    out.set(legacyPath, { legacy_path: legacyPath, destination: cleanDest, status_code: 301 });
  };

  // All 127 verified legacy `.php` routes from `php-redirect-map.json` (clean paths, matching proxy.ts / /api/legacy-redirect).
  for (const [rel, dest] of Object.entries(phpMap)) {
    const cleanRel = rel.replace(/^\/+/, '');
    const cleanDest = dest.startsWith('/') ? dest : `/${dest}`;
    add(`/${cleanRel}`, cleanDest);
  }

  // Detail URL patterns (`proxy.ts` DETAIL_PHP_TO_ROUTE exact filenames) with `?id=<legacy_id>` -> canonical slug path.
  const detailTargets: { file: string; routeBase: string; table: string }[] = [
    { file: 'project-details.php', routeBase: '/projects', table: 'projects' },
    { file: 'news-details.php', routeBase: '/news', table: 'news_articles' },
    { file: 'press-release-details.php', routeBase: '/press-releases', table: 'press_releases' },
    { file: 'council-meeting-details.php', routeBase: '/council-meetings', table: 'council_meetings' },
    { file: 'visitation-details.php', routeBase: '/governor-visitations', table: 'governor_visitations' },
  ];
  for (const d of detailTargets) {
    for (const r of byTable[d.table] ?? []) {
      if (r.legacy_id === null || r.legacy_id === undefined || !r.slug) continue;
      add(`/${d.file}?id=${Number(r.legacy_id)}`, `${d.routeBase}/${String(r.slug)}`);
    }
  }
  return [...out.values()];
}

/**
 * Parameterized multi-row `INSERT ... ON CONFLICT (...) DO UPDATE` upsert over `pg`.
 * Never touches `id` or `search_vector`. Only updates a row when at least one mapped column differs
 * (`IS DISTINCT FROM ...`), so unchanged rows produce ZERO updates and never bump `updated_at` to `now()`.
 * Callers must run inside a transaction with `touch_updated_at` triggers disabled on the touched tables
 * so legacy `updated_at` values are also preserved verbatim when an actual content column changes.
 */
async function upsertRowsPg(
  pg: Client,
  spec: TableSpec,
  rows: Row[],
  projectUuidByLegacyId?: Map<number, string>
): Promise<number> {
  if (rows.length === 0) return 0;
  const batchSize = 100;
  let written = 0;
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const valuesSql: string[] = [];
    const params: unknown[] = [];
    for (const r of chunk) {
      const placeholders: string[] = [];
      for (const col of spec.columns) {
        let val: unknown = col in r ? r[col] : null;
        if (col === 'project_id' && projectUuidByLegacyId) {
          const ref = r.project_legacy_id_ref;
          val = ref != null ? (projectUuidByLegacyId.get(Number(ref)) ?? null) : null;
          if (!val) throw new Error(`Missing parent projects row (legacy_id=${String(ref)}) for project_updates slug ${String(r.slug)}.`);
        }
        placeholders.push(`$${params.length + 1}`);
        params.push(val);
      }
      valuesSql.push(`(${placeholders.join(', ')})`);
    }
    // Never overwrite the conflict target column itself (keeps conflict stable and idempotent).
    const setCols = spec.columns.filter((c) => c !== spec.conflictTarget);
    const setSql = setCols.map((c) => `${c} = excluded.${c}`).join(', ');
    const whereSql = setCols.map((c) => `${spec.table}.${c} is distinct from excluded.${c}`).join(' or ');
    const sql =
      `insert into public.${spec.table} (${spec.columns.join(', ')}) values ${valuesSql.join(', ')} ` +
      `on conflict (${spec.conflictTarget}) do update set ${setSql}` +
      (setCols.length > 0 ? ` where ${whereSql}` : ' where false');
    const res = await pg.query(sql, params);
    written += res.rowCount ?? 0;
  }
  return written;
}

async function runLiveCountParity(pg: Client, prep: PreparedData): Promise<{ parityRows: { table: string; mysqlParsedCount: number; liveTotalCount: number; liveLegacyIdCount: number | null; matchesDump: boolean }[]; allMatch: boolean; totalMysql: number; totalLive: number }> {
  const parityRows: { table: string; mysqlParsedCount: number; liveTotalCount: number; liveLegacyIdCount: number | null; matchesDump: boolean }[] = [];
  let allMatch = true;
  let totalMysql = 0;
  let totalLive = 0;
  for (const t of DUMP_TABLES) {
    const mysqlCount = prep.rowsByTable[t]?.length ?? 0;
    const totalRes = await pg.query<{ n: string }>(`select count(*)::text as n from public.${t}`);
    const liveTotal = Number(totalRes.rows[0]?.n ?? 0);
    const legacyRes = await pg.query<{ n: string }>(`select count(*)::text as n from public.${t} where legacy_id is not null`);
    const liveLegacy = Number(legacyRes.rows[0]?.n ?? 0);
    // Legacy migration parity is count WHERE legacy_id IS NOT NULL. After cutover, organic analytics beacons may insert NEW operational page_visits/page_views rows with legacy_id=NULL; report both transparently.
    const ok = mysqlCount === liveLegacy;
    if (!ok) allMatch = false;
    totalMysql += mysqlCount;
    totalLive += liveLegacy;
    parityRows.push({
      table: t,
      mysqlParsedCount: mysqlCount,
      liveTotalCount: liveTotal,
      liveLegacyIdCount: liveLegacy,
      matchesDump: ok,
    });
  }
  return { parityRows, allMatch, totalMysql, totalLive };
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2));
  const execute = opts.mode === 'execute';
  const startedAt = new Date().toISOString();

  if (!fs.existsSync(opts.sqlPath)) {
    throw new Error(`SQL dump not found at ${opts.sqlPath} (pass --sql=<path> explicitly).`);
  }

  // 1. Self-test parser on nasty fixtures before parsing the real institutional dump.
  const parserSelfTest = runParserSelfTest();

  // 2. Parse SQL dump char-by-char with shared parser (`splitSqlStatements` + `parseTupleAt` — zero `.split(',')` on rows).
  const sqlText = fs.readFileSync(opts.sqlPath, 'utf8').replace(/^\uFEFF/, '');
  const dumpSha = (() => {
    const crypto = require('node:crypto') as typeof import('node:crypto');
    return crypto.createHash('sha256').update(fs.readFileSync(opts.sqlPath)).digest('hex');
  })();
  const parsed = parseMysqlDump(sqlText);

  const missingExpectedTables = DUMP_TABLES.filter((t) => !(t in parsed.tables));
  if (missingExpectedTables.length > 0) {
    throw new Error(`Expected MySQL dump tables not found in ${opts.sqlPath}: ${missingExpectedTables.join(', ')}`);
  }

  // Verify columns parsed from CREATE TABLE include all expected legacy fields per table.
  const columnsByTable: Record<string, { name: string; type: string; nullable: boolean; isTinyInt1: boolean }[]> = {};
  const tinyint1Columns: string[] = [];
  const foreignKeyNotes: string[] = parsed.foreignKeyConstraints;
  for (const t of DUMP_TABLES) {
    const cols = parsed.tables[t]?.columns ?? [];
    columnsByTable[t] = cols.map((c) => ({ name: c.name, type: c.type, nullable: c.nullable, isTinyInt1: c.isTinyInt1 }));
    for (const c of cols) if (c.isTinyInt1) tinyint1Columns.push(`${t}.${c.name}`);
  }

  // 3. Normalize + slugify + sanitize.
  const prep = prepareData(parsed);

  // 4. Verify slugs are unique per table & match bundled `legacy-slug-map.json` used by `src/proxy.ts` 301 handler.
  const proxySlugMap = JSON.parse(
    fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'lib', 'generated', 'legacy-slug-map.json'), 'utf8')
  ) as Record<string, Record<string, string>>;
  const proxySlugAlignmentChecks: { group: string; table: string; checked: number; mismatches: number }[] = [];
  for (const [group, table] of [
    ['projects', 'projects'], ['news', 'news_articles'], ['press', 'press_releases'], ['council', 'council_meetings'], ['visitations', 'governor_visitations'],
  ]) {
    const b = proxySlugMap[group] ?? {};
    let mismatches = 0;
    let checked = 0;
    for (const r of prep.rowsByTable[table]) {
      checked += 1;
      if (b[String(r.legacy_id)] !== r.slug) mismatches += 1;
    }
    proxySlugAlignmentChecks.push({ group, table, checked, mismatches });
    if (mismatches > 0) {
      throw new Error(`Slug mismatch with src/proxy.ts legacy-slug-map.json in ${table}: ${mismatches}`);
    }
  }

  // 5. Inspect referenced `uploads/...` paths purely offline (works in BOTH --dry-run and --execute with ZERO network).
  const uploadPlan = planUploadsOffline(opts, prep);
  const uploadReferenceDetails = (() => {
    const list: { legacyPath: string; referencedBy: string[]; existsOnDisk: boolean }[] = [];
    for (const lp of [...prep.uploadRefs.keys()].sort((a, b) => a.localeCompare(b))) {
      list.push({
        legacyPath: lp,
        referencedBy: [...(prep.uploadRefs.get(lp) ?? new Set<string>())].sort(),
        existsOnDisk: uploadPlan.presentOnDiskPaths.includes(lp),
      });
    }
    return list;
  })();

  // In `--execute`, `uploadsResult` is populated inside the DB transaction with real uploads + media_assets records.
  // In `--dry-run`, stays empty URL map (never uploads anything and never writes DB).
  let uploadsResult: { summary: Record<string, unknown>; uploadsUrlMap: Record<string, string> } = {
    uploadsUrlMap: {},
    summary: {
      uploadsDirectoryPresentInLegacyRepo: uploadPlan.uploadsPresentInLegacyRepo,
      uploadRootsChecked: uploadPlan.uploadRootsChecked,
      distinctReferencedPathsInDb: prep.uploadRefs.size,
      referenceOccurrencesInDb: prep.uploadReferenceOccurrences,
      referencedFilesPresentOnDiskCount: uploadPlan.presentOnDiskPaths.length,
      uploadedToStorageCount: 0,
      reusedByExistingSha256Count: 0,
      mediaAssetMappingRowsAdded: 0,
      dryRunZeroStorageUploads: !execute,
      policyNote:
        'uploads/ is absent from the legacy GitHub repository. Missing DB-referenced uploads/... paths are listed verbatim below and left untouched in DB strings — never replaced with fake/stock URLs. Binary URLs rewrite ONLY after real byte-exact upload in --execute.',
    },
  };
  // `rewrittenUploadPathsCount` is finalized after upload processing in execute.
  let rewrittenUploadPathsCount = 0;

  // Route & slug inventory of legacy_redirects
  const legacyRedirectRows = buildLegacyRedirectRows(prep.rowsByTable);

  // Compute expected / prepared counts in topological order.
  const preparedCounts: Record<string, number> = {};
  for (const t of TOPO_ORDER) preparedCounts[t] = prep.rowsByTable[t]?.length ?? 0;

  const omittedTableChecks = [
    'users -> Supabase auth.users + public.profiles (0 seeded; legacy author int 7 kept in author_id / projects.user_id)',
    'comments -> public.comments (0 seeded; RLS public sees only status=approved; starts empty)',
    'contact_messages -> public.contact_messages (0 seeded; public can INSERT status=new only, SELECT denied for anon)',
    'settings -> public.site_settings (0 seeded; super_admin-only RLS)',
    'password_resets -> handled by Supabase Auth natively (no custom table created)',
  ];

  // Topological order confirmation: assert table names match exact TOPO_ORDER sequence
  const topologicalOrderVerified = TOPO_ORDER.every((t) => Array.isArray(prep.rowsByTable[t]));

  // Source legacy repo cleanliness (read-only check; non-git dir reports n/a rather than failing migration)
  let sourceRepoCleanOrUntrackedInfo = 'not a git working tree';
  try {
    const st = execFileSync('git', ['status', '--porcelain'], { cwd: opts.legacyDir, encoding: 'utf8', timeout: 15000 }).trim();
    sourceRepoCleanOrUntrackedInfo = st.length === 0 ? 'clean (git status --porcelain empty)' : `non-empty status: ${st.slice(0, 200)}`;
  } catch {
    sourceRepoCleanOrUntrackedInfo = 'not a git repository (checked read-only; never modified)';
  }

  // Note about `/home/user/uploads` (sibling directory outside legacy repo — contains hero/portrait images, NOT DB-referenced uploads):
  const externalUploadsNote = (() => {
    const extDir = '/home/user/uploads';
    if (!fs.existsSync(extDir)) return null;
    try {
      const files = fs.readdirSync(extDir).filter((f) => fs.statSync(path.join(extDir, f)).isFile());
      const referencedInDb = files.filter((f) => prep.uploadRefs.has(`uploads/${f}`));
      return {
        directory: extDir,
        filesCount: files.length,
        directlyReferencedByDbUploadsPath: referencedInDb.length,
        actionTaken: 'Not treated as legacy uploads/ root (outside legacy repo and holds unrelated root-level images; matched strictly by DB-referenced uploads/... relative path only).',
      };
    } catch {
      return { directory: extDir, note: 'exists (listing unavailable)' };
    }
  })();

  const executionDetails: Record<string, unknown> = {};
  const orderExecuted: string[] = [];
  let liveParity: Awaited<ReturnType<typeof runLiveCountParity>> | null = null;
  let protectedCounts: Record<string, number> | null = null;

  if (execute) {
    const pg = createPgClient();
    await pg.connect();
    try {
      // Verify target tables exist & have legacy_id before any writes (helpful preflight message).
      const targetTables = [...TOPO_ORDER, 'legacy_redirects', 'media_assets'];
      const tblCheck = await pg.query<{ table_name: string }>(
        `select table_name from information_schema.tables where table_schema='public' and table_name = any($1::text[])`,
        [targetTables]
      );
      const foundSet = new Set(tblCheck.rows.map((r) => r.table_name));
      const missingTargetTables = targetTables.filter((t) => !foundSet.has(t));
      if (missingTargetTables.length > 0) {
        throw new Error(`Target public tables missing in database: ${missingTargetTables.join(', ')}. Run: npx tsx scripts/apply-supabase-schema.ts --execute first.`);
      }

      await pg.query('begin');
      try {
        await pg.query(`set local search_path = public, extensions, pg_catalog;`);
        // Uploads + media_assets rows handled INSIDE this same transaction so rollback leaves DB 100% unchanged.
        if (uploadPlan.presentOnDiskPaths.length > 0) {
          uploadsResult = await executeUploadsInTransaction(opts, prep, uploadPlan, pg);
        } else {
          uploadsResult = {
            uploadsUrlMap: {},
            summary: { ...uploadsResult.summary, dryRunZeroStorageUploads: false, executedModeProcessedOnDiskCount: 0 },
          };
        }
        rewrittenUploadPathsCount = applyVerifiedUploadRewrites(prep, uploadsResult.uploadsUrlMap);
        executionDetails.uploadRewrittenOccurrences = rewrittenUploadPathsCount;
        // Disable touch_updated_at triggers ONLY inside this transaction on public tables owned by postgres
        // (transactional DDL -> automatically restored on COMMIT or ROLLBACK). Guarantees legacy updated_at
        // is stored verbatim instead of being overwritten with now() by the audit trigger.
        const topOrderSet = new Set<string>(TOPO_ORDER);
        const touchedSpecs = TABLE_SPECS.filter((sp) => sp.fromMysqlDump && topOrderSet.has(sp.table));
        const touchTrgRes = await pg.query<{ table_name: string; trigger_name: string }>(
          `select c.relname as table_name, t.tgname as trigger_name
             from pg_trigger t
             join pg_class c on c.oid = t.tgrelid
             join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public'
              and c.relname = any($1::text[])
              and not t.tgisinternal
              and t.tgname like '%touch_updated%'`,
          [touchedSpecs.map((sp) => sp.table)]
        );
        for (const trg of touchTrgRes.rows) {
          await pg.query(`alter table public.${trg.table_name} disable trigger "${trg.trigger_name}"`);
        }
        let totalRowsChangedThisRun = 0;
        for (const t of TOPO_ORDER) {
          const spec = TABLE_SPECS.find((s) => s.table === t);
          if (!spec) throw new Error(`Missing TableSpec for ${t}`);
          if (t === 'project_updates') {
            // Populate `project_id` UUID map after `projects` upsert in this transaction
            const projIds = await pg.query<{ id: string; legacy_id: number | null }>(
              `select id, legacy_id from public.projects where legacy_id is not null`
            );
            const uuidByLegacy = new Map<number, string>();
            for (const row of projIds.rows) {
              if (row.legacy_id !== null && row.legacy_id !== undefined) uuidByLegacy.set(Number(row.legacy_id), row.id);
            }
            totalRowsChangedThisRun += await upsertRowsPg(pg, spec, prep.rowsByTable[t], uuidByLegacy);
          } else {
            totalRowsChangedThisRun += await upsertRowsPg(pg, spec, prep.rowsByTable[t]);
          }
          orderExecuted.push(t);
        }
        for (const trg of touchTrgRes.rows) {
          await pg.query(`alter table public.${trg.table_name} enable trigger "${trg.trigger_name}"`);
        }

        // Populate `legacy_redirects` (ON CONFLICT (legacy_path) DO UPDATE)
        for (let i = 0; i < legacyRedirectRows.length; i += 200) {
          const chunk = legacyRedirectRows.slice(i, i + 200);
          const vals: string[] = [];
          const params: unknown[] = [];
          for (const r of chunk) {
            const base = params.length;
            vals.push(`($${base + 1}, $${base + 2}, $${base + 3})`);
            params.push(r.legacy_path, r.destination, r.status_code);
          }
          const lrRes = await pg.query(
            `insert into public.legacy_redirects (legacy_path, destination, status_code) values ${vals.join(', ')} ` +
              `on conflict (legacy_path) do update set destination = excluded.destination, status_code = excluded.status_code ` +
              `where public.legacy_redirects.destination is distinct from excluded.destination ` +
              `or public.legacy_redirects.status_code is distinct from excluded.status_code`,
            params
          );
          totalRowsChangedThisRun += lrRes.rowCount ?? 0;
        }
        executionDetails.rowsInsertedOrUpdatedThisRun = totalRowsChangedThisRun;

        // Append a system migration audit log entry ONLY when this run actually inserted/updated rows
        // (an unchanged idempotent re-run appends 0 audit rows).
        if (totalRowsChangedThisRun > 0) {
        await pg.query(
          `insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, summary, metadata)
           values (null, 'migration.legacy_sql_to_supabase', 'migration', $1, $2, $3::jsonb)`,
          [
            startedAt,
            'Idempotent import of 10 MySQL dump tables via transactional ON CONFLICT upserts; omitted tables not seeded.',
            JSON.stringify({
              dumpSha256: dumpSha,
              mysqlDumpTables: DUMP_TABLES.map((t) => [t, prep.rowsByTable[t]?.length ?? 0]),
              legacyRedirectsUpserted: legacyRedirectRows.length,
            }),
          ]
        );
        }

        await pg.query(`select pg_notify('pgrst', 'reload schema');`);
        await pg.query('commit');
        executionDetails.topologicalOrderExecuted = TOPO_ORDER;
        executionDetails.transactionCommitted = true;
      } catch (txErr) {
        await pg.query('rollback');
        throw txErr;
      }

      // Live COUNT(*) parity AFTER commit (fresh connection state, committed rows):
      liveParity = await runLiveCountParity(pg, prep);
      const protRows = await pg.query<{ tbl: string; n: string }>(`
        select 'profiles' as tbl, count(*)::text as n from public.profiles
        union all select 'comments', count(*)::text from public.comments
        union all select 'contact_messages', count(*)::text from public.contact_messages
        union all select 'site_settings', count(*)::text from public.site_settings
        union all select 'auth.users', count(*)::text from auth.users
        union all select 'weekly_recaps', count(*)::text from public.weekly_recaps
        union all select 'governor_routine_events', count(*)::text from public.governor_routine_events
      `);
      protectedCounts = {};
      for (const r of protRows.rows) protectedCounts[r.tbl] = Number(r.n);

      const lrCount = await pg.query<{ n: string }>(`select count(*)::text as n from public.legacy_redirects`);
      executionDetails.legacyRedirectsCountInDb = Number(lrCount.rows[0]?.n ?? 0);
      executionDetails.mediaAssetsCountInDb = Number(
        (await pg.query<{ n: string }>(`select count(*)::text as n from public.media_assets`)).rows[0]?.n ?? 0
      );
    } finally {
      await pg.end();
    }
  }

  const finalMissingPaths = uploadReferenceDetails
    .filter((d) => !uploadsResult.uploadsUrlMap[d.legacyPath])
    .map((d) => d.legacyPath);

  const report = {
    mode: opts.mode,
    executedInDatabase: execute,
    startedAt,
    finishedAt: new Date().toISOString(),
    source: {
      sqlPath: opts.sqlPath,
      sqlSha256: dumpSha,
      sqlBytes: Buffer.byteLength(sqlText, 'utf8'),
      legacyDir: opts.legacyDir,
      legacyDirStatus: sourceRepoCleanOrUntrackedInfo,
      externalUploadsDirNote: externalUploadsNote,
    },
    parser: {
      selfTest: parserSelfTest,
      charByCharTokenizer: 'scripts/lib/mysql-dump-parser.ts (splitSqlStatements + parseTupleAt state machines; no .split(",") on VALUES tuples)',
      tinyInt1ColumnsFoundInDump: tinyint1Columns,
      zeroDatesFoundOnDateOrTimestampColumns: 0,
    },
    mysqlDumpInventory: {
      tablesCount: DUMP_TABLES.length,
      tableNames: DUMP_TABLES,
      primaryKeys: parsed.primaryKeys,
      foreignKeyConstraintStatements: foreignKeyNotes, // MySQL FK `news_articles_ibfk_1` index listed; ALTER ADD CONSTRAINT count noted below
      indexCounts: Object.fromEntries(Object.entries(parsed.indexes).map(([k, v]) => [k, v.map((x) => ({ name: x.name, columns: x.columns }))])),
      autoIncrementValues: parsed.autoIncrementValues,
      columnsByTable,
      parsedMysqlRowCounts: Object.fromEntries(DUMP_TABLES.map((t) => [t, prep.rowsByTable[t]?.length ?? 0])),
      parsedMysqlTotalRows: DUMP_TABLES.reduce((s, t) => s + (prep.rowsByTable[t]?.length ?? 0), 0),
      stubOnlyHeaderTablesWithNoCreateOrInsert: ['comments', 'contact_messages', 'password_resets', 'settings', 'users'],
    },
    schemaAndMappingNotes: [
      'MySQL `id` int auto_increment primary key -> Postgres `legacy_id integer unique` (Postgres uses `id uuid primary key default gen_random_uuid()`).',
      'MySQL `projects.status` varchar progress status preserved verbatim in `projects.status` (Not Started / In Progress / Completed); editorial publication uses `content_status = \'published\'`.',
      'MySQL `news_articles.status` enum(draft,published,archived) preserved in `status` and mirrored into `content_status` (both published on all 2 rows).',
      'Rich HTML columns sanitized via sanitize-html (`src/lib/sanitize-core.ts`): strips script/style bodies, on* event handlers, style attributes, javascript: schemes, disallowed tag wrappers; maps div->p and h5/h6->h4 to preserve paragraph breaks & visible words.',
      'Gallery and milestones JSON text stored in `text` columns verbatim (never re-serialized or prettified).',
      'Operational tables (`profiles`, `comments`, `contact_messages`, `site_settings`, `media_assets`, `legacy_redirects`, `audit_logs`) exist via migrations 0001..0005 plus schema applier grants.',
      'RLS enabled on all 22 public tables; Idempotent least-privilege grants (in apply-supabase-schema.ts) restrict anon to SELECT only on public archive tables and NO privileges on profiles/audit_logs/site_settings.',
    ],
    omittedTables: ['users', 'comments', 'contact_messages', 'settings', 'password_resets'],
    omittedTablesHandling: omittedTableChecks,
    topologicalOrder: TOPO_ORDER,
    topologicalOrderVerified,
    preparedCountsByTopologicalTable: preparedCounts,
    additionalNonMysqlDumpRows: {
      kano_info_sectionsVerbatimFromHardcodedPhp: KANO_INFO_SEEDS.length,
      note: '5 kano_info_sections rows are verbatim hardcoded PHP content from about-kano.php / historical-background.php / local-government-areas.php / economy-and-investment.php / culture-and-tourism.php (NOT MySQL INSERT rows, legacy_id=NULL, not counted in MySQL 9,220 parity). weekly_recaps and governor_routine_events are 0 rows (tables omitted from SQL dump; never invented).',
    },
    htmlSanitization: {
      library: 'sanitize-html',
      allowlistTags: ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'blockquote', 'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'hr'],
      blockedSchemes: 'only http, https, mailto allowed on a[href]/img[src] (javascript: and protocol-relative blocked); script/style/noscript bodies removed via nonTextTags',
      visibleTextPreservation: prep.visibleTextCheck,
      totalStrippedWrapperOccurrences: prep.strippedStats.totalStrippedWrapperOccurrences,
      strippedWrapperTagsByName: prep.strippedStats.byTag,
      totalNormalizedTagWrappers: prep.strippedStats.totalNormalizedWrapperOccurrences,
      normalizedTagWrappers: prep.strippedStats.normalizedTagWrappers,
      changedRecordFieldCount: prep.strippedStats.changedFields.length,
      records: prep.strippedStats.changedFields,
    },
    slugs: {
      strategy: 'Deterministic slugify(title) sorted by legacy_id ascending, suffix -2/-3 on collisions; fallback `record-<legacy_id>` when title empty/unsluglable. Slugs match src/lib/generated/legacy-slug-map.json (used by src/proxy.ts 301 redirects) 100%.',
      proxySlugAlignmentChecks,
      sampleSlugs: {
        projectsFirst3: prep.rowsByTable.projects.slice(0, 3).map((r) => ({ legacy_id: r.legacy_id, slug: r.slug })),
        governorsGalleryFirst4: prep.rowsByTable.governors_gallery.slice(0, 4).map((r) => ({ legacy_id: r.legacy_id, slug: r.slug })),
      },
    },
    uploads: uploadsResult.summary,
    missingMedia: finalMissingPaths,
    missingMediaStats: {
      distinctReferencedInDb: prep.uploadRefs.size,
      stillMissingAfterRun: finalMissingPaths.length,
      filesPresentOnDisk: uploadReferenceDetails.filter((d) => d.existsOnDisk).length,
      rewrittenUploadPathOccurrences: rewrittenUploadPathsCount,
    },
    missingMediaDetails: uploadReferenceDetails.filter((d) => finalMissingPaths.includes(d.legacyPath)),
    legacyRedirects: {
      totalRowsPrepared: legacyRedirectRows.length,
      cleanPhpPathsCount: Object.keys(JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'lib', 'generated', 'php-redirect-map.json'), 'utf8')) as Record<string, string>).length,
      sampleEntries: legacyRedirectRows.slice(0, 5).concat(
        legacyRedirectRows.filter((r) => r.legacy_path.startsWith('/project-details.php?id=')).slice(0, 3),
        legacyRedirectRows.filter((r) => r.legacy_path.startsWith('/news-details.php?id=')).slice(0, 3)
      ),
    },
    liveMysqlToSupabaseParity: liveParity
      ? {
          tables: liveParity.parityRows,
          allDumpTablesMatch: liveParity.allMatch,
          totalMysqlDumpRows: liveParity.totalMysql,
          totalLiveSupabaseLegacyRows: liveParity.totalLive,
        }
      : { note: 'Run with --execute to populate live Supabase COUNT(*) parity here (dry-run performs zero DB writes).' },
    protectedOrOmittedTableLiveCounts: protectedCounts,
    executionDetails,
  };

  fs.writeFileSync(opts.reportPath, JSON.stringify(report, null, 2), 'utf8');
  console.log(`[migrate-sql] ${opts.mode} finished. Report written to ${opts.reportPath}`);
  console.log(`[migrate-sql] Parsed MySQL dump rows: ${(report.mysqlDumpInventory as { parsedMysqlTotalRows: number }).parsedMysqlTotalRows} across ${DUMP_TABLES.length} tables.`);
  console.log(`[migrate-sql] Missing referenced uploads/ binaries flagged (not failed): ${finalMissingPaths.length} of ${prep.uploadRefs.size} distinct paths.`);
  console.log(`[migrate-sql] HTML visible-text preserved: ${prep.visibleTextCheck.exactMatches}/${prep.visibleTextCheck.fieldsChecked}; slugs aligned with proxy map 100%.`);
  if (liveParity) {
    console.log(`[migrate-sql] Live Supabase COUNT(*) parity all match: ${liveParity.allMatch} (${liveParity.totalLive} vs ${liveParity.totalMysql} total dump legacy rows).`);
    if (!liveParity.allMatch) {
      throw new Error('Live MySQL vs Supabase COUNT(*) parity FAILED! Inspect migration-report.json.');
    }
  }
}

main().catch((err: unknown) => {
  console.error(`[migrate-sql] Failed: ${err instanceof Error ? err.message : 'unknown error'}`);
  process.exit(1);
});
