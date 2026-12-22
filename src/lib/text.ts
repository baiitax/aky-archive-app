/**
 * Pure text/date/URL helpers (Server Component & shared safe — no server-only needed).
 */

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function parseToDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const s = String(value).trim();
  if (!s || s.startsWith('0000-00-00')) return null;
  const d = s.includes('T') ? new Date(s) : new Date(`${s.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatShortDate(value: string | null | undefined): string {
  const d = parseToDate(value);
  if (!d) return '—';
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')}, ${d.getUTCFullYear()}`;
}

export function formatMDay(value: string | null | undefined): string {
  const d = parseToDate(value);
  if (!d) return '—';
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function formatLongDate(value: string | null | undefined): string {
  const d = parseToDate(value);
  if (!d) return '—';
  return `${MONTHS_FULL[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function formatFullDayDate(value: string | null | undefined): string {
  const d = parseToDate(value);
  if (!d) return '—';
  return `${DAYS_FULL[d.getUTCDay()]}, ${MONTHS_FULL[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function ordinalSuffix(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  switch (day % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
}

/** Matches PHP `date('l, F jS, Y', ...)` from weekly-recap.php */
export function formatOrdinalLongDate(value: string | null | undefined): string {
  const d = parseToDate(value);
  if (!d) return '—';
  const day = d.getUTCDate();
  return `${DAYS_FULL[d.getUTCDay()]}, ${MONTHS_FULL[d.getUTCMonth()]} ${day}${ordinalSuffix(day)}, ${d.getUTCFullYear()}`;
}

/** Matches PHP `date('M j, Y, g:i a', ...)` in admin lists */
export function formatAdminDateTime(value: string | null | undefined): string {
  const d = parseToDate(value);
  if (!d) return '—';
  const hours24 = d.getUTCHours();
  const ampm = hours24 >= 12 ? 'pm' : 'am';
  const h12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const mins = String(d.getUTCMinutes()).padStart(2, '0');
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}, ${h12}:${mins} ${ampm}`;
}

/** Matches PHP `date('M d, Y H:i', ...)` */
export function formatAdminDateTime24(value: string | null | undefined): string {
  const d = parseToDate(value);
  if (!d) return '—';
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, '0')}, ${d.getUTCFullYear()} ${hh}:${mm}`;
}

export function isoDateOnly(value: string | null | undefined): string {
  if (!value) return '';
  return String(value).slice(0, 10);
}

export function formatInputDatetimeLocal(value: string | null | undefined): string {
  if (!value) return '';
  const d = parseToDate(value);
  if (!d) return '';
  return d.toISOString().slice(0, 16);
}

/** Time string 'HH:MM:SS' or 'HH:MM' -> 'g:i A' e.g. `6:30 AM` */
export function formatTime12h(timeStr: string | null | undefined): string {
  if (!timeStr) return '';
  const parts = String(timeStr).split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1] ?? 0);
  if (!Number.isFinite(h)) return String(timeStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(Number.isFinite(m) ? m : 0).padStart(2, '0')} ${ampm}`;
}

export function todayIsoUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Legacy week range (`last sunday` / `next saturday` PHP strtotime strict semantics — documented in audit). */
export function getLegacyWeekRange(dateParam: string | null | undefined): { start: string; end: string; selected: string } {
  const selected = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayIsoUtc();
  const base = new Date(`${selected}T00:00:00Z`);
  const dow = base.getUTCDay(); // 0 Sunday..6 Saturday
  const backDays = dow === 0 ? 7 : dow; // PHP 'last sunday' strict previous Sunday
  const forwardDays = dow === 6 ? 7 : 6 - dow; // PHP 'next saturday'
  const s = new Date(base.getTime() - backDays * 86400000);
  const e = new Date(base.getTime() + forwardDays * 86400000);
  return { start: s.toISOString().slice(0, 10), end: e.toISOString().slice(0, 10), selected };
}

export function addDaysToIso(iso: string, days: number): string {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** PHP `strip_tags` equivalent: removes complete `<...>` and trailing unclosed `<...` tag remnants. */
export function stripLegacyTags(input: string | null | undefined): string {
  if (!input) return '';
  return input.replace(/<[^>]*>/g, '').replace(/<[^>]*$/g, '');
}

/** Decode common HTML entities found in legacy DB/PHP text so React JSX renders clean characters (never raw HTML). */
export function decodeBasicEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&rsquo;/gi, '’')
    .replace(/&lsquo;/gi, '‘')
    .replace(/&rdquo;/gi, '”')
    .replace(/&ldquo;/gi, '“')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 ? String.fromCodePoint(n) : _;
    });
}

export function plainTextSnippet(input: string | null | undefined, maxLen: number): string {
  return decodeBasicEntities(stripLegacyTags(input)).slice(0, maxLen);
}

/** Extracts YouTube embed URL from watch, youtu.be or embed links (fixes legacy `basename(path)` bug). */
export function getYoutubeEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '0') return null;
  const patterns = [
    /(?:youtube\.com\/(?:embed|shorts|v)\/)([a-zA-Z0-9_-]{6,20})/i,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{6,20})/i,
    /[?&]v=([a-zA-Z0-9_-]{6,20})/i,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1]) return `https://www.youtube.com/embed/${m[1]}`;
  }
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) return `https://www.youtube.com/embed/${v}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function isExternalHttpUrl(s: string | null | undefined): s is string {
  return Boolean(s && (s.startsWith('https://') || s.startsWith('http://')));
}

/** Extracts ONLY safe Google Maps embed `src` URL from legacy `map_embed` field — never renders raw HTML. */
export function safeMapEmbedSrc(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  let candidate = trimmed;
  const m = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
  if (m?.[1]) candidate = m[1];
  try {
    const u = new URL(candidate);
    if (u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase();
    if (host === 'www.google.com' || host === 'maps.google.com' || host === 'www.google.co.uk' || host === 'www.google.com.ng') {
      return u.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/** Verbatim `time_ago` strings from `admin/App/index.php` & `includes/contact_widget.php`. */
export function legacyTimeAgo(timestamp: string | null | undefined): string {
  if (!timestamp) return '';
  const t = parseToDate(timestamp);
  if (!t) return '';
  const timeAgo = Math.floor(t.getTime() / 1000);
  const currentTime = Math.floor(Date.now() / 1000);
  const timeDifference = currentTime - timeAgo;
  const seconds = timeDifference;
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(seconds / 3600);
  const days = Math.round(seconds / 86400);
  const weeks = Math.round(seconds / 604800);
  const months = Math.round(seconds / 2629440);
  const years = Math.round(seconds / 31553280);

  if (seconds <= 60) return 'Just Now';
  else if (minutes <= 60) return minutes === 1 ? 'one minute ago' : `${minutes} minutes ago`;
  else if (hours <= 24) return hours === 1 ? 'an hour ago' : `${hours} hrs ago`;
  else if (days <= 7) return days === 1 ? 'yesterday' : `${days} days ago`;
  else if (weeks <= 4.3) return weeks === 1 ? 'a week ago' : `${weeks} weeks ago`;
  else if (months <= 12) return months === 1 ? 'a month ago' : `${months} months ago`;
  else return years === 1 ? 'one year ago' : `${years} years ago`;
}

/** Maps legacy project progress status -> Bootstrap badge/progress color class (mirrors project_actions.php map). */
export function progressStatusBadgeClass(status: string | null | undefined): string {
  switch (status) {
    case 'Completed': return 'bg-success';
    case 'In Progress':
    case 'Ongoing': return 'bg-primary';
    case 'On Hold': return 'bg-warning';
    default: return 'bg-secondary';
  }
}

export function parseJsonStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
    return [];
  } catch {
    return [];
  }
}

export interface MilestoneShape {
  title: string;
  date: string;
  description: string;
}

export function parseMilestonesJson(raw: string | null | undefined): MilestoneShape[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: MilestoneShape[] = [];
    for (const item of parsed) {
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        out.push({
          title: obj.title == null ? '' : String(obj.title),
          date: obj.date == null ? '' : String(obj.date),
          description: obj.description == null ? '' : String(obj.description),
        });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function computeNowMs(): number {
  return Date.now();
}
