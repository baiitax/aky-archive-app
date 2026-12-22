import { sanitizeEditorialHtml } from '@/lib/sanitize-core';

/**
 * SINGLE place in the codebase using `dangerouslySetInnerHTML`.
 * Server Component (no 'use client') -> runs server-side `sanitize-html` allowlist immediately before rendering,
 * so editorial HTML (`projects.overview`, `news_articles.content`, `press_releases.content`, etc.) is ALWAYS
 * sanitized on the server. Never use this component for citizen comments, contact messages, or search queries!
 */
export function SafeRichHtml({ html, className }: { html: string | null | undefined; className?: string }) {
  const clean = sanitizeEditorialHtml(html ?? '');
  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />
  );
}

/**
 * Safe JSON-LD structured data script — serializes JSON with `<` escaped as `\u003c` so user/database strings
 * can never break out of the script element. Kept here so no other file uses `dangerouslySetInnerHTML`.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const serialized = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialized }} />;
}
