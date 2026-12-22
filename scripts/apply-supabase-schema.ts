#!/usr/bin/env tsx
/**
 * Apply supabase/migrations/0001..0005.sql idempotently over direct Postgres (`pg`),
 * without wiping or deleting any data (`TRUNCATE`/`DELETE` are NEVER executed).
 *
 * Usage (from app root):
 *   npx tsx scripts/apply-supabase-schema.ts --dry-run
 *   npx tsx scripts/apply-supabase-schema.ts --execute
 *
 * Uses discrete `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` env vars (or gitignored `.env.local`).
 * Never prints or writes secrets to stdout or report files.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createPgClient, PROJECT_ROOT } from './lib/pg-client';

const MIGRATION_FILES = [
  '0001_initial_schema.sql',
  '0002_full_text_search.sql',
  '0003_rls_policies.sql',
  '0004_storage_buckets.sql',
  '0005_audit_triggers.sql',
];
// Idempotent least-privilege table grants (counteracts Supabase default privileges granting ALL/TRUNCATE on new public tables to anon).
const TIGHTEN_PUBLIC_GRANTS_SQL = "-- ============================================================================\n-- 0006_tighten_public_grants.sql\n-- Idempotent least-privilege table-level grants for `anon` and `authenticated`.\n--\n-- Why this file exists:\n-- Supabase sets `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role`.\n-- Therefore tables created by `postgres` automatically received `SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER`\n-- for `anon` and `authenticated`. RLS still restricts rows, EXCEPT `TRUNCATE` (which RLS never gates!), and Step 5 expects\n-- `anon` SELECT on `profiles`, `contact_messages`, and `audit_logs` to be denied by privileges (SQLSTATE 42501), not just filtered to [].\n--\n-- Never touches `service_role` (needed for server-only admin/migration operations).\n-- Every statement is GRANT/REVOKE on specific public tables \u2014 safe to re-run, never touches data rows.\n-- ============================================================================\n\n-- Reset table privileges for `anon` on our 22 application tables, then grant the exact minimal set.\nrevoke all on\n  public.profiles, public.site_settings, public.ministries, public.projects, public.project_updates,\n  public.news_articles, public.press_releases, public.council_meetings, public.governor_visitations,\n  public.governors_gallery, public.video_gallery, public.page_views, public.page_visits,\n  public.comments, public.contact_messages, public.governor_routine_events, public.weekly_recaps,\n  public.kano_info_sections, public.governor_profile, public.media_assets, public.legacy_redirects,\n  public.audit_logs\nfrom anon;\n\n-- Reset table privileges for `authenticated` on those same 22 tables (RLS + policies enforce roles per row).\nrevoke all on\n  public.profiles, public.site_settings, public.ministries, public.projects, public.project_updates,\n  public.news_articles, public.press_releases, public.council_meetings, public.governor_visitations,\n  public.governors_gallery, public.video_gallery, public.page_views, public.page_visits,\n  public.comments, public.contact_messages, public.governor_routine_events, public.weekly_recaps,\n  public.kano_info_sections, public.governor_profile, public.media_assets, public.legacy_redirects,\n  public.audit_logs\nfrom authenticated;\n\n-- Also ensure PUBLIC pseudo-role has no direct privileges on these tables (grants go to explicit roles).\nrevoke all on\n  public.profiles, public.site_settings, public.ministries, public.projects, public.project_updates,\n  public.news_articles, public.press_releases, public.council_meetings, public.governor_visitations,\n  public.governors_gallery, public.video_gallery, public.page_views, public.page_visits,\n  public.comments, public.contact_messages, public.governor_routine_events, public.weekly_recaps,\n  public.kano_info_sections, public.governor_profile, public.media_assets, public.legacy_redirects,\n  public.audit_logs\nfrom public;\n\n-- 1. Public archive entities: `anon` has SELECT ONLY (RLS restricts to content_status='published' and deleted_at is null,\n--    plus status='published' on news_articles). NO insert/update/delete/truncate for `anon` at all.\ngrant select on\n  public.ministries, public.projects, public.project_updates, public.news_articles, public.press_releases,\n  public.council_meetings, public.governor_visitations, public.governors_gallery, public.video_gallery,\n  public.governor_routine_events, public.weekly_recaps, public.kano_info_sections, public.governor_profile\nto anon;\n\ngrant select, insert, update, delete on\n  public.ministries, public.projects, public.project_updates, public.news_articles, public.press_releases,\n  public.council_meetings, public.governor_visitations, public.governors_gallery, public.video_gallery,\n  public.governor_routine_events, public.weekly_recaps, public.kano_info_sections, public.governor_profile\nto authenticated;\n\n-- 2. Citizen comments: approved rows publicly readable (RLS `status='approved'`); public insert forced to `pending` by RLS.\n--    Starts with 0 rows (never seeded from omitted legacy `comments`).\ngrant select, insert on public.comments to anon;\ngrant select, insert, update, delete on public.comments to authenticated;\n\n-- 3. Contact messages: public can ONLY submit (INSERT with RLS `status='new'`). `anon` CANNOT SELECT (42501 denied).\ngrant insert on public.contact_messages to anon;\ngrant select, insert, update, delete on public.contact_messages to authenticated;\n\n-- 4. Analytics (`page_views`, `page_visits`): beacon INSERT only for `anon`; SELECT denied for `anon` (staff-only via RLS).\ngrant insert on public.page_views, public.page_visits to anon;\ngrant select, insert on public.page_views, public.page_visits to authenticated;\n\n-- 5. Public media registry & legacy redirect URL mappings (only non-private public URLs / path pairs; SELECT only).\ngrant select on public.media_assets, public.legacy_redirects to anon;\ngrant select, insert, update, delete on public.media_assets, public.legacy_redirects to authenticated;\n\n-- 6. Strictly protected from `anon` (NO table privileges at all -> SQLSTATE 42501 permission denied):\n--    `public.profiles`, `public.audit_logs`, `public.site_settings`.\ngrant select, insert, update on public.profiles to authenticated;\ngrant select, insert on public.audit_logs to authenticated;\ngrant select, insert, update on public.site_settings to authenticated;\n\n-- Prevent anonymous or signed-in non-staff access to `search_vector` raw maintenance or table mutations outside RLS.\n-- Ensure future tables created by migrations also do not accidentally grant `anon` mutation privileges.\nalter default privileges for role postgres in schema public revoke all on tables from anon;\n\nselect pg_notify('pgrst', 'reload schema');\n";


/** Extract policy definitions so re-running migrations drops+recreates only policy metadata (never table rows). */
function extractPolicies(sql: string): { name: string; table: string }[] {
  const out: { name: string; table: string }[] = [];
  const re = /\bcreate\s+policy\s+("[^"]+"|[a-zA-Z_][a-zA-Z0-9_]*)\s+on\s+((?:public|storage)\.[a-zA-Z_][a-zA-Z0-9_]*)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sql)) !== null) {
    out.push({ name: m[1], table: m[2] });
  }
  return out;
}

async function main(): Promise<void> {
  const execute = process.argv.slice(2).includes('--execute');
  const dryRunFlag = process.argv.slice(2).includes('--dry-run');
  if (execute && dryRunFlag) {
    console.error('Choose either --dry-run or --execute, not both.');
    process.exit(2);
  }
  const mode = execute ? 'execute' : 'dry-run';

  const sqlByFile: { file: string; sql: string; policies: { name: string; table: string }[] }[] = [];
  for (const f of MIGRATION_FILES) {
    const full = path.join(PROJECT_ROOT, 'supabase', 'migrations', f);
    const sql = fs.readFileSync(full, 'utf8');
    // Never allow destructive statements in idempotent apply helper (ignore `--` comments when checking):
    const withoutLineComments = sql.replace(/--[^\n]*/g, '');
    if (/\btruncate\s+(?:table\s+)?[a-z_"]|\bdrop\s+table\b|\bdelete\s+from\b/i.test(withoutLineComments)) {
      throw new Error(`Refusing to run ${f}: contains destructive TRUNCATE/DROP TABLE/DELETE FROM statement.`);
    }
    // On hosted Supabase, storage.objects already has relrowsecurity=true and is owned by supabase_storage_admin,
    // so `alter table storage.objects enable row level security` is redundant and raises "must be owner of table".
    // Keep RLS verification as a post-check below; leave all policies, buckets, and grants intact.
    const executableSql =
      f === '0004_storage_buckets.sql'
        ? sql.replace(/alter\s+table\s+storage\.objects\s+enable\s+row\s+level\s+security\s*;/i, '-- storage.objects RLS already enabled on Supabase (verified below)')
        : sql;
    sqlByFile.push({ file: f, sql: executableSql, policies: extractPolicies(sql) });
  }

  console.log(`[schema] Mode: --${mode}; migrations: ${MIGRATION_FILES.join(', ')}`);
  if (!execute) {
    console.log(`[schema] Dry-run only: ${sqlByFile.reduce((s, x) => s + x.policies.length, 0)} policy definitions will be idempotently refreshed on --execute. Zero DB changes made.`);
    return;
  }

  const client = createPgClient();
  await client.connect();
  try {
    await client.query('begin');
    try {
      await client.query('set local search_path = public, extensions, pg_catalog;');
      // Pre-create trgm/pgcrypto inside `extensions` schema (Supabase convention) so search_path resolution finds gin_trgm_ops.
      await client.query('create extension if not exists pgcrypto with schema extensions;');
      await client.query('create extension if not exists pg_trgm with schema extensions;');

      for (const item of sqlByFile) {
        for (const p of item.policies) {
          await client.query(`drop policy if exists ${p.name} on ${p.table};`);
        }
        await client.query(item.sql);
        console.log(`  Applied ${item.file} (with ${item.policies.length} idempotent policies).`);
      }

      await client.query(TIGHTEN_PUBLIC_GRANTS_SQL);
      console.log('  Applied least-privilege table grants for anon/authenticated.');

      await client.query(`select pg_notify('pgrst', 'reload schema');`);
      await client.query('commit');
    } catch (err) {
      await client.query('rollback');
      throw err;
    }

    // Verification (read-only after commit)
    const ver = await client.query<{ version: string }>(`select current_setting('server_version') as version`);
    const tables = await client.query<{ table_name: string; rls: boolean; legacy_col: boolean }>(`
      select c.relname as table_name, c.relrowsecurity as rls,
             exists (select 1 from information_schema.columns col where col.table_schema='public' and col.table_name=c.relname and col.column_name='legacy_id') as legacy_col
      from pg_class c
      where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
      order by c.relname
    `);
    const buckets = await client.query<{ id: string; public: boolean; allowed: string[] | null }>(
      'select id, public, allowed_mime_types as allowed from storage.buckets order by id'
    );
    const rlsPolicies = await client.query<{ n: string }>(
      `select count(*)::text as n from pg_policies where schemaname = 'public'`
    );
    const ftsTables = await client.query<{ n: string }>(
      `select count(*)::text as n from information_schema.columns where table_schema='public' and column_name='search_vector'`
    );

    console.log(`\n[schema] Applied OK on PostgreSQL ${ver.rows[0]?.version}.`);
    console.log(`[schema] public tables: ${tables.rows.length}; every public table has RLS enabled: ${tables.rows.every((t) => t.rls)}`);
    console.log(`[schema] public RLS policies: ${Number(rlsPolicies.rows[0]?.n ?? 0)}; tables with search_vector: ${Number(ftsTables.rows[0]?.n ?? 0)}`);
    console.log(`[schema] storage buckets: ${JSON.stringify(buckets.rows.map((b) => ({ id: b.id, public: b.public, mimeCount: b.allowed?.length ?? 0 })))}`);
    const nonRls = tables.rows.filter((t) => !t.rls).map((t) => t.table_name);
    if (nonRls.length > 0) {
      throw new Error(`Tables in public without RLS enabled: ${nonRls.join(', ')}`);
    }
    const storRls = await client.query<{ objects_rls: boolean }>(
      `select c.relrowsecurity as objects_rls from pg_class c where c.oid = 'storage.objects'::regclass`
    );
    if (!storRls.rows[0]?.objects_rls) {
      throw new Error('RLS is not enabled on storage.objects.');
    }
    console.log('[schema] storage.objects RLS enabled verified: true.');
  } finally {
    await client.end();
  }
}

main().catch((err: unknown) => {
  console.error(`[schema] Failed: ${err instanceof Error ? err.message : 'unknown error'}`);
  process.exit(1);
});
