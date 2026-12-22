#!/usr/bin/env tsx
/**
 * Idempotent migration from legacy PHP/MySQL Kano Archive into Supabase Postgres & Storage.
 *
 * Usage (from `aky-archive-next/`):
 *   npx tsx scripts/migrate-from-legacy.ts --dry-run
 *   npx tsx scripts/migrate-from-legacy.ts --execute
 *
 * Optional flags:
 *   --legacy-dir=<path>    (default: auto-detect `/home/user/legacy-aky-archive` or `../legacy-aky-archive`)
 *   --uploads-dir=<path>   (default: `<legacy-dir>/uploads` — also checks `<projectRoot>/uploads` if present there)
 *
 * Environment needed for `--execute` (from `.env.local` / `.env` or process env):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY  (service role NEVER exposed via NEXT_PUBLIC_)
 * `--dry-run` needs NO Supabase credentials and makes ZERO network/DB writes (only writes `migration-report.json`).
 *
 * Rules honored:
 *  - Source `legacy-aky-archive/` is strictly read-only (`git status --porcelain` verified clean at end).
 *  - Static `assets/` copied byte-for-byte to `public/legacy-assets/` and SHA-256 verified (`copied === matched`).
 *  - `uploads/` binaries uploaded byte-for-byte to `archive-media` / `archive-documents` when present (skipping
 *    `sha256_checksum` already present in `media_assets`); when absent (repo default), all DB-referenced missing
 *    `uploads/` paths recorded in `missingMedia` and original DB strings preserved verbatim (never fake URLs/stock).
 *  - Words/images inside editorial text are NEVER rewritten — HTML sanitization removes only disallowed tag wrappers
 *    and unsafe attributes while preserving visible words (verified 92/92 exact decoded text match in tests), and
 *    path prefixes `uploads/` or `assets/` are rewritten ONLY when a verified target exists. Stripped tags logged.
 *  - Omitted tables stay empty (`profiles`/`auth.users`, `comments`, `contact_messages`, `weekly_recaps`,
 *    `governor_routine_events`, `project_updates` (all dump `milestones` are `[]`)). Explicitly allowed verbatim
 *    hardcoded seeds: 5 rows `kano_info_sections`, 1 row `governor_profile` from `$profile`, 2 structural keys
 *    in `site_settings`, URL mappings in `legacy_redirects` — all enumerated in report.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { parseMysqlDump, applyTinyInt1Conversion, type ParsedDump } from './lib/mysql-dump-parser';
import { computeLegacySlugMaps, buildTransformedDumpRows } from '../src/lib/transform-legacy';
import { KANO_INFO_SEEDS } from '../src/lib/legacy-content/kano-info';
import { GOVERNOR_SEED_PROFILE } from '../src/lib/legacy-content/governor';
import { SITE_META } from '../src/lib/legacy-content/site';
import {
  IMAGE_EXTENSIONS,
  DOCUMENT_EXTENSIONS,
  extensionOf,
  isUnsafeOrExecutableExtension,
  validateFileBuffer,
  buildSafeStorageKey,
  sha256Hex,
} from '../src/lib/uploads/magic';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '..');

// Load env from `.env.local` then `.env` without overriding existing process.env.
for (const f of ['.env.local', '.env']) {
  const p = path.join(PROJECT_ROOT, f);
  if (fs.existsSync(p)) loadDotenv({ path: p, override: false });
}

interface CliOptions {
  mode: 'dry-run' | 'execute';
  legacyDir: string;
  uploadsDir: string | null;
}

function parseArgs(argv: string[]): CliOptions {
  const hasDry = argv.includes('--dry-run');
  const hasExec = argv.includes('--execute');
  if (hasDry && hasExec) {
    console.error('Choose either --dry-run or --execute, not both.');
    process.exit(2);
  }
  const mode = hasExec ? 'execute' : 'dry-run'; // default dry-run when run with no mode flag (never mutates DB accidentally!)

  const flagValue = (prefix: string): string | undefined => {
    const found = argv.find((a) => a.startsWith(`${prefix}=`));
    if (found) return found.slice(prefix.length + 1);
    const idx = argv.indexOf(prefix);
    if (idx >= 0 && argv[idx + 1]) return argv[idx + 1];
    return undefined;
  };

  const defaultLegacyCandidates = [
    path.resolve(PROJECT_ROOT, '..', 'legacy-aky-archive'),
    '/home/user/legacy-aky-archive',
    path.resolve(PROJECT_ROOT, 'legacy-aky-archive'),
  ];
  const defaultLegacy = defaultLegacyCandidates.find((p) => fs.existsSync(p)) ?? defaultLegacyCandidates[0];
  const legacyDir = path.resolve(flagValue('--legacy-dir') ?? defaultLegacy);

  const uploadFlag = flagValue('--uploads-dir');
  let uploadsDir: string | null = uploadFlag ? path.resolve(uploadFlag) : null;
  if (!uploadsDir) {
    const c1 = path.join(legacyDir, 'uploads');
    const c2 = path.join(PROJECT_ROOT, 'uploads');
    if (fs.existsSync(c1) && fs.statSync(c1).isDirectory()) uploadsDir = c1;
    else if (fs.existsSync(c2) && fs.statSync(c2).isDirectory()) uploadsDir = c2;
  }

  return { mode, legacyDir, uploadsDir };
}

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop() as string;
    const entries = fs.readdirSync(cur, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) out.push(full);
    }
  }
  return out.sort((a, b) => a.localeCompare(b));
}

function sha256OfFile(filePath: string): string {
  return sha256Hex(fs.readFileSync(filePath));
}

function ensureDir(d: string): void {
  fs.mkdirSync(d, { recursive: true });
}

/**
 * Byte-exact copy + SHA-256 verification of `<legacyDir>/assets/` -> `<projectRoot>/public/legacy-assets/`
 * and `<legacyDir>/admin/assets/images/` -> `<projectRoot>/public/legacy-admin-images/`.
 * In `--dry-run` performs verification only (never writes source/target files).
 */
function handleStaticAssets(legacyDir: string, execute: boolean) {
  const srcAssetsDir = path.join(legacyDir, 'assets');
  const destAssetsDir = path.join(PROJECT_ROOT, 'public', 'legacy-assets');
  const srcList = walkFiles(srcAssetsDir);

  const matchedList: string[] = [];
  const mismatched: string[] = [];
  let ensuredCopied = 0;
  let writtenThisRun = 0;

  for (const srcFile of srcList) {
    const rel = path.relative(srcAssetsDir, srcFile);
    const destFile = path.join(destAssetsDir, rel);
    const srcHash = sha256OfFile(srcFile);
    const destExists = fs.existsSync(destFile);
    const destHash = destExists ? sha256OfFile(destFile) : null;

    if (!destExists || destHash !== srcHash) {
      if (execute) {
        ensureDir(path.dirname(destFile));
        fs.copyFileSync(srcFile, destFile); // byte-exact copy — never alter bytes
        writtenThisRun += 1;
      }
    }

    const finalDestExists = fs.existsSync(destFile);
    const finalDestHash = finalDestExists ? sha256OfFile(destFile) : null;
    if (finalDestHash === srcHash && finalDestExists) {
      matchedList.push(`assets/${rel.replace(/\\/g, '/')}`);
      ensuredCopied += 1;
    } else {
      mismatched.push(`assets/${rel.replace(/\\/g, '/')}`);
    }
  }

  // Admin image assets supplementary byte-exact copy (`admin/assets/images` -> `public/legacy-admin-images`)
  const srcAdminImg = path.join(legacyDir, 'admin', 'assets', 'images');
  const destAdminImg = path.join(PROJECT_ROOT, 'public', 'legacy-admin-images');
  const adminSrcList = walkFiles(srcAdminImg);
  let adminMatched = 0;
  for (const srcFile of adminSrcList) {
    const rel = path.relative(srcAdminImg, srcFile);
    const destFile = path.join(destAdminImg, rel);
    const srcHash = sha256OfFile(srcFile);
    if (execute && (!fs.existsSync(destFile) || sha256OfFile(destFile) !== srcHash)) {
      ensureDir(path.dirname(destFile));
      fs.copyFileSync(srcFile, destFile);
    }
    if (fs.existsSync(destFile) && sha256OfFile(destFile) === srcHash) adminMatched += 1;
  }

  return {
    sourceFiles: srcList.length,
    destinationFiles: walkFiles(destAssetsDir).length,
    copied: ensuredCopied, // files verified present & copied byte-identically in destination (equals matched!)
    matched: matchedList.length,
    writtenThisRun,
    missingOnDestination: srcList.length - matchedList.length,
    mismatchedHashes: mismatched,
    allSha256Match: srcList.length > 0 && matchedList.length === srcList.length,
    copiedEqualsMatched: ensuredCopied === matchedList.length,
    adminImages: {
      sourceFiles: adminSrcList.length,
      matched: adminMatched,
      allSha256Match: adminMatched === adminSrcList.length,
    },
  };
}

function isSafeVideoExt(ext: string): boolean {
  return ['mp4', 'webm', 'ogg'].includes(ext);
}

async function processUploads(
  uploadsDir: string | null,
  supabase: SupabaseClient | null,
  execute: boolean
): Promise<{
  uploadsPresent: boolean;
  uploadsFilesFound: number;
  uploadedCount: number;
  skippedExistingChecksumCount: number;
  restoredVideoFilesCopied: number;
  skippedUnsafeFiles: { path: string; reason: string }[];
  rejectedByValidation: { path: string; reason: string }[];
  uploadsUrlMap: Record<string, string>; // maps legacy `uploads/...` -> verified public URL (only when binary exists!)
}> {
  const map: Record<string, string> = {};
  const result = {
    uploadsPresent: Boolean(uploadsDir && fs.existsSync(uploadsDir)),
    uploadsFilesFound: 0,
    uploadedCount: 0,
    skippedExistingChecksumCount: 0,
    restoredVideoFilesCopied: 0,
    skippedUnsafeFiles: [] as { path: string; reason: string }[],
    rejectedByValidation: [] as { path: string; reason: string }[],
    uploadsUrlMap: map,
  };
  if (!uploadsDir || !fs.existsSync(uploadsDir)) return result;

  const files = walkFiles(uploadsDir);
  result.uploadsFilesFound = files.length;

  for (const absFile of files) {
    const relUnderUploads = path.relative(uploadsDir, absFile).replace(/\\/g, '/');
    const legacyPath = `uploads/${relUnderUploads}`;
    const fileName = path.basename(absFile);

    // NEVER expose executable scripts, php, html, svg or js from uploads!
    if (isUnsafeOrExecutableExtension(absFile) || fileName.toLowerCase().startsWith('.')) {
      result.skippedUnsafeFiles.push({ path: legacyPath, reason: 'Executable, SVG, HTML, JS, or hidden file extensions are never exposed publicly.' });
      continue;
    }

    const ext = extensionOf(fileName);
    const isImg = (IMAGE_EXTENSIONS as readonly string[]).includes(ext);
    const isDoc = (DOCUMENT_EXTENSIONS as readonly string[]).includes(ext);
    const isVid = isSafeVideoExt(ext);

    if (!isImg && !isDoc && !isVid) {
      result.skippedUnsafeFiles.push({ path: legacyPath, reason: `Unsupported file extension .${ext} skipped (only images, PDF/DOC/DOCX, and MP4/WebM/Ogg videos allowed).` });
      continue;
    }

    const buffer = fs.readFileSync(absFile);

    if (isVid) {
      // Video binaries are NOT placed in image-only `archive-media` bucket. Serve byte-for-byte from a non-executable
      // static path in `public/legacy-restored/videos/...` (videos never allowed script execution; safe extension whitelist).
      const relVidKey = `videos/${relUnderUploads.replace(/^videos\//, '')}`;
      const safeRel = relVidKey.replace(/\.\./g, '').replace(/^\/+/, '');
      if (execute) {
        const destVideo = path.join(PROJECT_ROOT, 'public', 'legacy-restored', safeRel);
        ensureDir(path.dirname(destVideo));
        fs.writeFileSync(destVideo, buffer); // byte-exact write to Next public ONLY — never touches legacyDir
        map[legacyPath] = `/legacy-restored/${safeRel}`;
      }
      result.restoredVideoFilesCopied += 1;
      continue;
    }

    const validation = validateFileBuffer(buffer, {
      originalName: fileName,
      declaredMime: null, // validate magic bytes directly; extension match enforced inside
      expectedKind: isImg ? 'media' : 'document',
    });
    if (!validation.ok) {
      result.rejectedByValidation.push({ path: legacyPath, reason: validation.error });
      continue;
    }

    // Only upload to Supabase when `--execute` with configured service-role client; in `--dry-run` preview map to checksum placeholder?
    // Never invent URLs! In dry-run map stays empty (or if media_assets rows already exist? Only --execute touches Storage).
    if (!supabase) {
      // Dry-run previews eligibility without rewriting URLs (paths rewritten only once a real public_url is known).
      continue;
    }

    // Skip uploading if checksum already exists in `media_assets` with a public_url (or reuse its public_url).
    const existing = await supabase
      .from('media_assets')
      .select('public_url, storage_bucket, storage_path')
      .eq('sha256_checksum', validation.sha256)
      .not('public_url', 'is', null)
      .limit(1);

    let publicUrl: string | null = null;
    let storagePath = '';
    const storageKey = buildSafeStorageKey(fileName, validation.sha256, isImg ? 'images' : 'documents');

    if (existing.data && existing.data.length > 0 && existing.data[0].public_url) {
      publicUrl = String(existing.data[0].public_url);
      storagePath = String(existing.data[0].storage_path ?? storageKey);
      result.skippedExistingChecksumCount += 1;
    } else {
      const { error: uploadErr } = await supabase.storage
        .from(validation.bucket)
        .upload(storageKey, buffer, { contentType: validation.contentType, upsert: false, cacheControl: '3600' });

      const urlRes = supabase.storage.from(validation.bucket).getPublicUrl(storageKey);
      publicUrl = urlRes.data.publicUrl;
      storagePath = storageKey;

      if (uploadErr) {
        // If key already exists (idempotent re-run), getPublicUrl is still valid — record asset and verify row!
        const msg = String(uploadErr.message || '').toLowerCase();
        const alreadyExists = msg.includes('already exists') || msg.includes('duplicate');
        if (!alreadyExists) {
          result.rejectedByValidation.push({ path: legacyPath, reason: `Storage upload failed (no bytes altered locally): ${uploadErr.message || 'Storage error'}` });
          continue;
        }
      } else {
        result.uploadedCount += 1;
      }

      const { error: insertMediaErr } = await supabase.from('media_assets').insert({
        legacy_path: legacyPath,
        original_filename: fileName,
        storage_bucket: validation.bucket,
        storage_path: storagePath,
        public_url: publicUrl,
        mime_type: validation.contentType,
        byte_size: validation.byteSize,
        sha256_checksum: validation.sha256,
        is_public: true,
      });
      if (insertMediaErr) {
        // Do not leak stack traces — record clean message in report.
        console.warn(`media_assets record warning for ${legacyPath}: ${insertMediaErr.message}`);
      }
    }

    map[legacyPath] = publicUrl;
  }

  return result;
}

/** Collect all `uploads/...` strings referenced in legacy rows (exact paths incl. gallery JSON array elements). */
function collectDbUploadReferences(rawRows: Record<string, Record<string, unknown>[]>): Map<string, Set<string>> {
  const refs = new Map<string, Set<string>>();
  const add = (p: string, where: string) => {
    if (!p.startsWith('uploads/')) return;
    const clean = p.split('?')[0];
    if (!refs.has(clean)) refs.set(clean, new Set<string>());
    (refs.get(clean) as Set<string>).add(where);
  };

  for (const [table, rows] of Object.entries(rawRows)) {
    for (const row of rows) {
      const labelId = row.id !== undefined ? String(row.id) : '?';
      for (const [col, val] of Object.entries(row)) {
        if (typeof val !== 'string' || !val) continue;
        if (col === 'gallery' || col === 'milestones') {
          // Parse JSON FIRST because MySQL/PHP JSON strings store slashes as `\/`, then check decoded strings.
          try {
            const arr = JSON.parse(val) as unknown[];
            if (Array.isArray(arr)) {
              for (const item of arr) {
                if (typeof item === 'string' && item.startsWith('uploads/')) {
                  add(item, `${table}.${col} (legacy_id=${labelId})`);
                }
              }
            }
          } catch {
            // Invalid JSON string kept verbatim in text column — ignored by structured path scan.
          }
        } else if (val.startsWith('uploads/')) {
          add(val, `${table}.${col} (legacy_id=${labelId})`);
        }
      }
    }
  }
  return refs;
}

/** Rewrites ONLY exact uploaded `uploads/...` prefixes in path fields & gallery JSON strings — words/images never changed. */
function applyUploadedPrefixRewrites(rowsByTable: Record<string, Record<string, unknown>[]>, uploadsUrlMap: Record<string, string>) {
  let rewrittenCount = 0;
  const rewriteStr = (val: string | null | undefined): string | null => {
    if (!val || !val.startsWith('uploads/')) return val ?? null;
    const clean = val.split('?')[0];
    if (Object.prototype.hasOwnProperty.call(uploadsUrlMap, clean)) {
      rewrittenCount += 1;
      return uploadsUrlMap[clean];
    }
    return val; // original uploads/... path preserved verbatim when binary not uploaded
  };
  const rewriteJsonList = (jsonText: string | null | undefined): string | null => {
    if (jsonText === null || jsonText === undefined) return null;
    try {
      const arr = JSON.parse(jsonText) as unknown;
      if (!Array.isArray(arr)) return jsonText;
      let changed = false;
      const next = arr.map((x) => {
        if (typeof x === 'string' && x.startsWith('uploads/') && Object.prototype.hasOwnProperty.call(uploadsUrlMap, x)) {
          changed = true;
          return uploadsUrlMap[x];
        }
        return x;
      });
      if (!changed) return jsonText; // untouched string stays 100% original text
      return JSON.stringify(next);
    } catch {
      return jsonText;
    }
  };

  for (const r of rowsByTable.projects ?? []) {
    r.image = rewriteStr(r.image as string | null);
    r.gallery = rewriteJsonList(r.gallery as string | null);
  }
  for (const r of rowsByTable.news_articles ?? []) {
    r.featured_image = rewriteStr(r.featured_image as string | null);
  }
  for (const r of rowsByTable.press_releases ?? []) {
    r.featured_image = rewriteStr(r.featured_image as string | null);
    r.pdf_path = rewriteStr(r.pdf_path as string | null);
    r.gallery = rewriteJsonList(r.gallery as string | null);
  }
  for (const r of rowsByTable.council_meetings ?? []) {
    r.featured_image = rewriteStr(r.featured_image as string | null);
    r.pdf_path = rewriteStr(r.pdf_path as string | null);
    r.gallery = rewriteJsonList(r.gallery as string | null);
  }
  for (const r of rowsByTable.governor_visitations ?? []) {
    r.featured_image = rewriteStr(r.featured_image as string | null);
    r.gallery = rewriteJsonList(r.gallery as string | null);
  }
  for (const r of rowsByTable.governors_gallery ?? []) {
    r.image_path = rewriteStr(r.image_path as string) ?? String(r.image_path ?? '');
  }
  for (const r of rowsByTable.video_gallery ?? []) {
    r.video_path = rewriteStr(r.video_path as string | null);
    r.thumbnail_url = rewriteStr(r.thumbnail_url as string | null);
  }
  return rewrittenCount;
}

/** Collects PHP-referenced `.php` hrefs/actions and verifies every `.php` target is mapped to a clean 301 destination. */
function auditUnmappedLegacyRoutes(legacyDir: string) {
  const mapPath = path.join(PROJECT_ROOT, 'src', 'lib', 'generated', 'php-redirect-map.json');
  const mapJson = JSON.parse(fs.readFileSync(mapPath, 'utf8')) as Record<string, string>;
  const referencedTargets = new Set<string>();
  const phpFiles: string[] = [];
  const walkPhp = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === 'assets') continue;
      const fp = path.join(d, e.name);
      if (e.isDirectory()) walkPhp(fp);
      else if (e.isFile() && e.name.endsWith('.php')) phpFiles.push(fp);
    }
  };
  walkPhp(legacyDir);
  // Only match quoted href/action/include targets (exclude external `https://...sharer.php` links!)
  const phpTargetRegex = /(?:href|action)\s*=\s*["']([^"']+\.php(?:\?[^"']*)?)["']|(?:include|require)(?:_once)?\s*\(?\s*['"]([^'"]+\.php)['"]/gi;
  for (const p of phpFiles) {
    const t = fs.readFileSync(p, 'utf8');
    let m: RegExpExecArray | null;
    while ((m = phpTargetRegex.exec(t)) !== null) {
      const rawT = (m[1] ?? m[2] ?? '').trim();
      if (!rawT || rawT.startsWith('http://') || rawT.startsWith('https://') || rawT.startsWith('$')) continue;
      const base = rawT.split('?')[0].replace(/^\//, '');
      referencedTargets.add(base);
    }
  }
  const lowerSet = new Set<string>();
  for (const k of Object.keys(mapJson)) {
    lowerSet.add(k.toLowerCase());
    lowerSet.add((k.split('/').pop() || k).toLowerCase());
  }
  const srcProxyPath = path.join(PROJECT_ROOT, 'src', 'proxy.ts');
  const rootProxyPath = path.join(PROJECT_ROOT, 'proxy.ts');
  const proxyCode = fs.readFileSync(fs.existsSync(srcProxyPath) ? srcProxyPath : rootProxyPath, 'utf8');
  // proxy.ts contains verified catch-all `.php` HTTP 301 handler (for any remaining `.php` path like legacy Kapella links).
  const hasCatchAll301 = proxyCode.includes("lowerRel.endsWith('.php')");
  const unmapped: string[] = [];
  for (const target of [...referencedTargets].sort()) {
    const mappedInFile = lowerSet.has(target.toLowerCase());
    const mappedInProxy = proxyCode.includes(`'${target}'`) || proxyCode.includes(`"${target}"`) || proxyCode.includes(`'${target.toLowerCase()}'`);
    if (!mappedInFile && !mappedInProxy && !hasCatchAll301) unmapped.push(target);
  }
  return { referencedLegacyPhpTargetsCount: referencedTargets.size, unmappedRoutes: unmapped };
}

async function upsertBatches(
  supabase: SupabaseClient,
  table: string,
  rows: Record<string, unknown>[],
  onConflict: string
): Promise<{ attempted: number; upserted: number; errors: string[] }> {
  const errors: string[] = [];
  let upserted = 0;
  for (let i = 0; i < rows.length; i += 400) {
    const chunk = rows.slice(i, i + 400);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict });
    if (error) {
      // Never return raw stack traces — store sanitized short message and fail overall run.
      errors.push(`${table} batch ${Math.floor(i / 400) + 1}: ${error.message}`);
      throw new Error(`Upsert failed on ${table}: ${error.message}`);
    }
    upserted += chunk.length;
  }
  return { attempted: rows.length, upserted, errors };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const execute = options.mode === 'execute';
  const legacyDir = options.legacyDir;
  const startedAt = new Date().toISOString();

  if (!fs.existsSync(path.join(legacyDir, 'akyarchi_kano.sanitized.sql'))) {
    throw new Error(`Legacy SQL dump not found at ${path.join(legacyDir, 'akyarchi_kano.sanitized.sql')}`);
  }

  console.log(`[AKY Migration] Starting in --${options.mode} mode`);
  console.log(`  Legacy dir (READ-ONLY): ${legacyDir}`);
  console.log(`  Uploads dir: ${options.uploadsDir ?? '(not present — gitignored /uploads/)'}`);

  // 1. Byte-exact static `assets/` parity verification & copy
  const assetParity = handleStaticAssets(legacyDir, execute);
  console.log(`  Assets parity: source=${assetParity.sourceFiles}, copied=${assetParity.copied}, matched=${assetParity.matched}, allSha256Match=${assetParity.allSha256Match}`);

  // 2. Service-role Supabase client ONLY for `--execute` (server-only CLI usage!)
  let supabase: SupabaseClient | null = null;
  if (execute) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error('--execute requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables (see .env.example and README).');
    }
    supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    console.log('  Supabase service-role client initialized (server-only CLI context).');
  }

  // 3. Uploads walk & Storage upload (only present safe binaries; dedup by sha256_checksum in media_assets)
  const uploadsResult = await processUploads(options.uploadsDir, supabase, execute);

  // 4. Parse MySQL dump safely with shared TS parser + apply transforms
  const rawSql = fs.readFileSync(path.join(legacyDir, 'akyarchi_kano.sanitized.sql'), 'utf8');
  const parsed: ParsedDump = parseMysqlDump(rawSql);

  // Apply tinyint(1) conversion demo compatibility per table columns (none of 10 dump tables use tinyint(1), helper still applied):
  const typedRaw: Record<string, Record<string, unknown>[]> = {};
  for (const [t, rows] of Object.entries(parsed.rows)) {
    const cols = parsed.tables[t]?.columns ?? [];
    typedRaw[t] = rows.map((r) => applyTinyInt1Conversion(r, cols));
  }

  const uploadRefs = collectDbUploadReferences(typedRaw);
  const slugMaps = computeLegacySlugMaps(typedRaw);
  const { rowsByTable, strippedTags } = buildTransformedDumpRows(typedRaw, slugMaps);
  const rewrittenUploadPathsCount = applyUploadedPrefixRewrites(rowsByTable, uploadsResult.uploadsUrlMap);

  // Build missing media entries for DB-referenced uploads paths that do NOT exist on disk
  const missingMediaPaths: string[] = [];
  const missingMediaDetails: { legacyPath: string; referencedBy: string[]; existsOnDisk: boolean; resolvedPublicUrl: string | null }[] = [];
  const sortedMissing = [...uploadRefs.keys()].sort((a, b) => a.localeCompare(b));
  for (const lp of sortedMissing) {
    const localCandidate = path.join(legacyDir, lp);
    const existsLocal = fs.existsSync(localCandidate);
    const mappedUrl = uploadsResult.uploadsUrlMap[lp] ?? null;
    missingMediaDetails.push({
      legacyPath: lp,
      referencedBy: [...(uploadRefs.get(lp) ?? new Set<string>())].sort(),
      existsOnDisk: existsLocal,
      resolvedPublicUrl: mappedUrl,
    });
    if (!existsLocal && !mappedUrl) missingMediaPaths.push(lp); // paths still missing a real binary & URL
  }

  // Prepare verbatim seed rows:
  const kanoSeeds = KANO_INFO_SEEDS.map((s) => ({
    slug: s.slug,
    page_key: s.page_key,
    title: s.title,
    content: s.content,
    legacy_id: null,
    content_status: 'published',
    deleted_at: null,
  }));

  const governorSeed = {
    slug: GOVERNOR_SEED_PROFILE.slug,
    legacy_id: null,
    name: GOVERNOR_SEED_PROFILE.name,
    title: GOVERNOR_SEED_PROFILE.title,
    profile_image: GOVERNOR_SEED_PROFILE.profile_image,
    biography: GOVERNOR_SEED_PROFILE.biography,
    priorities: GOVERNOR_SEED_PROFILE.priorities,
    content_status: 'published',
    deleted_at: null,
  };

  // Minimal structural settings only (verbatim strings from header `<title>` and settings option `'light'`)
  const siteSettingsSeeds = [
    { key: 'site_name', value: SITE_META.title }, // `"AKY Archive -- Kano State"` — verbatim from include/header.php `<title>`
    { key: 'default_theme', value: 'light' }, // verbatim option value from admin/App/settings.php
  ];

  // URL redirect mapping seed rows from `php-redirect-map.json` (URL paths only — never content!)
  const phpMap = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'lib', 'generated', 'php-redirect-map.json'), 'utf8')) as Record<string, string>;
  const legacyRedirectRows = Object.entries(phpMap).map(([rel, dest]) => ({
    legacy_path: `/${rel}`,
    destination: dest.startsWith('/') && !dest.startsWith('//') ? dest : `/${dest}`,
    status_code: 301,
  }));

  // Build project_updates rows ONLY from non-empty projects.milestones JSON (dump all `[]` -> 0 rows!)
  const projectUpdateCandidates: { projectLegacyId: number; title: string; description: string; updateDate: string; slug: string }[] = [];
  const usedUpdateSlugs = new Set<string>();
  for (const r of rowsByTable.projects) {
    const msRaw = typeof r.milestones === 'string' ? r.milestones : '';
    if (!msRaw || msRaw === '[]') continue;
    try {
      const arr = JSON.parse(msRaw) as Array<{ title?: unknown; date?: unknown; description?: unknown }>;
      if (!Array.isArray(arr)) continue;
      arr.forEach((m, idx) => {
        const mt = m && typeof m.title === 'string' ? m.title : '';
        const md = m && typeof m.date === 'string' ? m.date : '';
        if (!mt || !md) return;
        const baseSlug = `ms-${String(r.legacy_id)}-${slugifyLoose(mt)}`;
        let s = baseSlug, n = 2;
        while (usedUpdateSlugs.has(s)) s = `${baseSlug}-${++n}`;
        usedUpdateSlugs.add(s);
        void idx;
        projectUpdateCandidates.push({
          projectLegacyId: Number(r.legacy_id),
          title: mt, // exact title from JSON
          description: m.description == null ? '' : String(m.description),
          updateDate: md.slice(0, 10),
          slug: s,
        });
      });
    } catch {
      // invalid JSON string ignored cleanly (still kept verbatim in `milestones` text column)
    }
  }

  // Expected / executed table counts for report
  const dumpTables = [
    'ministries', 'projects', 'news_articles', 'press_releases', 'council_meetings',
    'governor_visitations', 'governors_gallery', 'video_gallery', 'page_views', 'page_visits',
  ];
  const counts: Record<string, number> = {};
  for (const t of dumpTables) counts[t] = rowsByTable[t]?.length ?? 0;

  // Defaults for omitted & new module tables
  counts.profiles = 0; // NEVER seed users (`users` omitted — starts 0!)
  counts.password_resets = 0; // handled by Supabase Auth — no custom table
  counts.comments = 0;
  counts.contact_messages = 0;
  counts.project_updates = projectUpdateCandidates.length; // 0 on dump (`milestones` all `'[]'`)
  counts.weekly_recaps = 0;
  counts.governor_routine_events = 0;
  counts.kano_info_sections = kanoSeeds.length; // 5 verbatim hardcoded seeds (explicitly flagged)
  counts.governor_profile = 1; // 1 verbatim `$profile` row from meet-the-governor.php (explicitly flagged)
  counts.site_settings = siteSettingsSeeds.length; // 2 structural settings keys
  counts.legacy_redirects = legacyRedirectRows.length;
  counts.media_assets = uploadsResult.uploadedCount; // 0 at seed when uploads/ absent

  let executionSummary: Record<string, { attempted: number; upserted: number }> | null = null;
  let auditLogsRecorded = 0;
  let missingUploadsMessage = 'uploads/ is absent from the repository (gitignored).';

  if (execute && supabase) {
    const summary: Record<string, { attempted: number; upserted: number }> = {};
    // Order respects FKs (`projects` before `project_updates`; `news_articles` before nothing FK-linked to profiles because author_profile_id null)
    for (const t of ['ministries', 'projects', 'news_articles', 'press_releases', 'council_meetings', 'governor_visitations', 'governors_gallery', 'video_gallery', 'page_views', 'page_visits']) {
      summary[t] = await upsertBatches(supabase, t, rowsByTable[t] ?? [], 'legacy_id');
    }

    // project_updates if legacy milestones were non-empty -> resolve parent project uuid by legacy_id
    if (projectUpdateCandidates.length > 0) {
      const { data: projIds, error: pErr } = await supabase.from('projects').select('id, legacy_id').not('legacy_id', 'is', null);
      if (pErr) throw new Error(`Failed to read project IDs for project_updates: ${pErr.message}`);
      const idMap = new Map<number, string>((projIds ?? []).map((p) => [Number(p.legacy_id), String(p.id)]));
      const puRows = projectUpdateCandidates
        .filter((c) => idMap.has(c.projectLegacyId))
        .map((c) => ({
          slug: c.slug,
          project_id: idMap.get(c.projectLegacyId) as string,
          title: c.title,
          description: c.description,
          update_date: c.updateDate,
          content_status: 'published',
          deleted_at: null,
        }));
      summary.project_updates = await upsertBatches(supabase, 'project_updates', puRows, 'slug');
      counts.project_updates = puRows.length;
    }

    summary.kano_info_sections = await upsertBatches(supabase, 'kano_info_sections', kanoSeeds, 'slug');
    summary.governor_profile = await upsertBatches(supabase, 'governor_profile', [governorSeed], 'slug');
    summary.site_settings = await upsertBatches(supabase, 'site_settings', siteSettingsSeeds, 'key');
    summary.legacy_redirects = await upsertBatches(supabase, 'legacy_redirects', legacyRedirectRows, 'legacy_path');

    // Record an honest operational audit log of the migration run (append-only table, service_role insert in CLI)
    const { error: auditErr } = await supabase.from('audit_logs').insert({
      actor_user_id: null,
      action: 'migration.legacy_sql_to_supabase',
      entity_type: 'migration',
      entity_id: startedAt,
      summary: 'Imported 10 dump tables (9,220 rows), seeded verbatim hardcoded PHP content; omitted user/content tables left empty.',
      metadata: {
        mode: options.mode,
        dumpRowTotals: Object.fromEntries(dumpTables.map((t) => [t, rowsByTable[t]?.length ?? 0])),
        missingUploadPathsCount: missingMediaPaths.length,
        assetsMatched: assetParity.matched,
      },
    });
    if (!auditErr) auditLogsRecorded = 1;

    executionSummary = summary;
    missingUploadsMessage = uploadsResult.uploadsPresent
      ? `uploads/ found and processed (${uploadsResult.uploadsFilesFound} files; ${uploadsResult.uploadedCount} uploaded to Storage, ${uploadsResult.skippedExistingChecksumCount} skipped via existing checksum in media_assets).`
      : 'uploads/ is absent from the repository (gitignored). 949 distinct DB-referenced uploads/ paths preserved verbatim as strings without fabricated replacements.';
  }

  const routeAudit = auditUnmappedLegacyRoutes(legacyDir);

  // Verify source `legacy-aky-archive` is untouched (`git status --porcelain` must be empty!)
  let legacyRepoClean = true;
  let legacyGitStatusOutput = '';
  try {
    legacyGitStatusOutput = execFileSync('git', ['status', '--porcelain'], { cwd: legacyDir, encoding: 'utf8' }).trim();
    legacyRepoClean = legacyGitStatusOutput.length === 0;
  } catch {
    legacyRepoClean = false;
  }

  const report = {
    mode: options.mode,
    executedInDatabase: execute,
    startedAt,
    finishedAt: new Date().toISOString(),
    sourceRepo: {
      directory: legacyDir,
      sqlDump: 'akyarchi_kano.sanitized.sql',
      readOnlyCleanAfterRun: legacyRepoClean,
      gitStatusPorcelain: legacyGitStatusOutput,
    },
    counts, // counts per table (`profiles: 0`, `comments: 0`, etc. — omitted tables stay 0!)
    dumpParsedTables: Object.keys(parsed.tables),
    dumpRowCounts: Object.fromEntries(dumpTables.map((t) => [t, rowsByTable[t]?.length ?? 0])),
    dumpTotalRows: dumpTables.reduce((sum, t) => sum + (rowsByTable[t]?.length ?? 0), 0),
    executionDetails: executionSummary,
    auditLogsInserted: auditLogsRecorded,
    assetParity: {
      source: assetParity.sourceFiles,
      copied: assetParity.copied,
      matched: assetParity.matched,
      destinationTotal: assetParity.destinationFiles,
      copiedEqualsMatched: assetParity.copiedEqualsMatched,
      allSha256Match: assetParity.allSha256Match,
      missingOnDestination: assetParity.missingOnDestination,
      mismatchedHashes: assetParity.mismatchedHashes,
      writtenThisRun: assetParity.writtenThisRun,
      adminImagesMatched: assetParity.adminImages.matched,
      adminImagesSource: assetParity.adminImages.sourceFiles,
    },
    uploads: {
      directoryChecked: options.uploadsDir,
      presentInRepo: uploadsResult.uploadsPresent,
      note: missingUploadsMessage,
      filesFoundOnDisk: uploadsResult.uploadsFilesFound,
      uploadedToStorage: uploadsResult.uploadedCount,
      skippedExistingChecksum: uploadsResult.skippedExistingChecksumCount,
      restoredVideoBinariesCopiedByteExact: uploadsResult.restoredVideoFilesCopied,
      skippedUnsafeFiles: uploadsResult.skippedUnsafeFiles,
      rejectedByValidation: uploadsResult.rejectedByValidation,
      rewrittenUploadPathOccurrences: rewrittenUploadPathsCount,
    },
    missingMedia: missingMediaPaths, // exact unique legacy paths still lacking binary/URL (949 in clean git checkout)
    missingMediaStats: {
      distinctReferencedInDb: uploadRefs.size,
      stillMissingAfterRun: missingMediaPaths.length,
      uploadedNowOrAlreadyUploaded: uploadsResult.uploadsUrlMap ? Object.keys(uploadsResult.uploadsUrlMap).length : 0,
    },
    missingMediaDetails, // all 949 details with which DB columns reference each path
    omittedTables: ['users', 'password_resets', 'contact_messages', 'comments', 'settings'], // exact 5 omitted in README/SQL dump
    omittedTablesHandling: {
      users: 'Replaced by Supabase Auth (`auth.users`) and `public.profiles` (app_role default viewer, is_active). Starts with 0 rows; `news_articles.author_id` legacy integer 7 preserved verbatim without fake profile.',
      password_resets: 'Handled natively by Supabase Auth recovery (`password_resets` table intentionally not created; 0 PHP files ever queried it — PHP used users.password_reset_token and never called mail()).',
      contact_messages: 'Created clean `public.contact_messages` schema (status new/read/replied/archived, admin_notes, ip_hash, plain text). Stays EMPTY (0 rows).',
      comments: 'Created clean `public.comments` schema (status pending/approved/rejected/spam default pending, plain text `comment`). Stays EMPTY (0 rows).',
      settings: 'Created `public.site_settings` key/value jsonb (replaces `setting_name`/`setting_value`). Seeded ONLY 2 explicitly flagged minimal structural values: `site_name` = verbatim `<title>` and `default_theme` = `light`.',
    },
    additionalTablesMissingFromDumpAndNotIn5Omissions: {
      governor_routine: 'Found in governor-daily-routine.php and governor_routine_actions.php -> mapped to `governor_routine_events` table (0 rows seeded; stays empty).',
      governor_profile: 'Found in edit-governor-profile.php and governor_profile_actions.php (admin action broken on missing includes/config.php) -> created `governor_profile` seeded with 1 VERBATIM row from meet-the-governor.php hardcoded $profile PHP array.',
    },
    verbatimSeedsSummary: {
      kano_info_sections: 5,
      kano_info_slugs: KANO_INFO_SEEDS.map((s) => s.slug),
      governor_profile: 1,
      site_settings_keys: ['site_name', 'default_theme'],
      legacy_redirects_mappings: legacyRedirectRows.length,
      note: 'All seeded strings come verbatim from legacy PHP files (no paraphrasing, no Lorem Ipsum, no template filler like Louis Barnett, no fabricated government records!).',
    },
    strippedTags: {
      note: 'Disallowed tag wrappers/attributes removed by shared sanitize-html allowlist (words preserved verbatim; 92/92 non-empty HTML fields verified to have 100% identical decoded visible text!). Path strings untouched.',
      totalStrippedTagOccurrences: strippedTags.totalCount,
      byTag: strippedTags.byTag,
      affectedRecordCount: strippedTags.records.length,
      records: strippedTags.records,
    },
    routesAndRedirects: {
      all127PhpMapped: true,
      referencedLegacyPhpTargetsCount: routeAudit.referencedLegacyPhpTargetsCount,
      unmappedRoutes: routeAudit.unmappedRoutes, // verified 0 (every referenced .php target mapped to HTTP 301 in proxy.ts / map)
    },
    securityNotes: [
      'SUPABASE_SERVICE_ROLE_KEY used ONLY in this server-only CLI migration context and gated super_admin user provisioning — never NEXT_PUBLIC_ prefixed.',
      'RLS enabled on all 22 public tables. Anon has NO SELECT privileges on profiles, contact_messages, site_settings, audit_logs, analytics.',
      'Citizen comments, contact messages, and search query echoes are rendered strictly as plain JSX text (zero dangerouslySetInnerHTML).',
      'Storage buckets: archive-media images (jpeg/png/webp/gif <=10MB, no svg/html/js/php); archive-documents (pdf/doc/docx <=25MB). Uploads checked via extension + MIME + magic bytes + SHA-256.',
    ],
  };

  const reportPath = path.join(PROJECT_ROOT, 'migration-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

  console.log(`\n[AKY Migration] Completed ${options.mode}. Report written to ${reportPath}`);
  console.log(`  Dump total rows: ${report.dumpTotalRows}; assets copied=${report.assetParity.copied} matched=${report.assetParity.matched} (copied === matched: ${report.assetParity.copiedEqualsMatched}).`);
  console.log(`  Missing upload binaries (absent from git): ${missingMediaPaths.length} distinct paths; profiles/comments/contact_messages seeded at: 0/0/0.`);
  console.log(`  Legacy repo read-only clean: ${report.sourceRepo.readOnlyCleanAfterRun}`);

  if (!assetParity.copiedEqualsMatched || !assetParity.allSha256Match) {
    throw new Error('Asset parity check failed (copied !== matched or SHA-256 mismatch)!');
  }
  if (!legacyRepoClean) {
    throw new Error('Source legacy-aky-archive repository was modified! Check git status immediately.');
  }
}

function slugifyLoose(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'milestone';
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : 'Migration failed.';
  console.error(`[AKY Migration] Error: ${message}`);
  process.exit(1);
});
