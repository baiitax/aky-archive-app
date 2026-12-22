import sanitizeHtml from 'sanitize-html';

/**
 * Shared editorial HTML sanitizer (Node-only module — runs on server and in `tsx` migration script).
 * Pure wrapper around sanitize-html — no server-only imports here so migration scripts can import it.
 * Allowlist follows prompt exactly:
 * p, h2-h4, ul, ol, li, strong, em, blockquote, a[href/rel/target], img[src/alt],
 * table, thead, tbody, tr, th, td, br, hr (plus tags mapped into them such as div->p, h5/h6->h4 so paragraph breaks and words stay intact).
 */

export const EDITORIAL_ALLOWED_TAGS = [
  'p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'blockquote', 'a', 'img',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'hr',
];

const ALLOWED_SET = new Set(EDITORIAL_ALLOWED_TAGS);

export function sanitizeEditorialHtml(input: string | null | undefined): string {
  if (!input) return input ?? '';
  // Map legacy layout wrapper tags onto allowed semantic tags first (only the tag wrapper — attributes on them still stripped below!).
  const prepared = input
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(\/?)div(?=[\s>])[^>]*>/gi, '<$1p>')
    .replace(/<(\/?)h5(?=[\s>])[^>]*>/gi, '<$1h4>')
    .replace(/<(\/?)h6(?=[\s>])[^>]*>/gi, '<$1h4>');

  return sanitizeHtml(prepared, {
    allowedTags: EDITORIAL_ALLOWED_TAGS,
    allowedAttributes: {
      a: ['href', 'rel', 'target'],
      img: ['src', 'alt'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    allowedSchemesAppliedToAttributes: ['href', 'src'],
    nonTextTags: ['script', 'style', 'noscript', 'textarea', 'option'],
    disallowedTagsMode: 'discard', // discards disallowed tag wrappers while keeping inner text words!
    transformTags: {
      a: (tagName, attribs) => {
        const out: Record<string, string> = {};
        if (attribs.href) out.href = attribs.href;
        if (attribs.rel) out.rel = attribs.rel;
        if (attribs.target) out.target = attribs.target;
        if (out.target === '_blank') {
          out.rel = out.rel ? `${out.rel} noopener noreferrer` : 'noopener noreferrer';
        }
        return { tagName: 'a', attribs: out };
      },
    },
    exclusiveFilter: (frame) => {
      if (frame.tag === 'img') {
        const src = frame.attribs?.src;
        if (!src || typeof src !== 'string') return true;
        const ok = src.startsWith('https://') || src.startsWith('http://') || (src.startsWith('/') && !src.startsWith('//'));
        if (!ok) return true;
      }
      return false;
    },
  });
}

/** Returns map of disallowed HTML tag names stripped from input (never removes any human text words). */
export function findStrippedTagCounts(original: string | null | undefined): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!original) return counts;
  const regex = /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(original)) !== null) {
    const tag = m[2].toLowerCase();
    if (!ALLOWED_SET.has(tag)) {
      counts[tag] = (counts[tag] ?? 0) + 1;
    }
  }
  return counts;
}
