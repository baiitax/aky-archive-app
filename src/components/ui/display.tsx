import type { ReactNode } from 'react';
import { BRAND, isPortraitImage } from '@/lib/brand';

export type PillTone = 'completed' | 'progress' | 'neutral' | 'danger' | 'brass';

const TONE_CLASSES: Record<PillTone, string> = {
  completed: 'bg-status-completed-bg text-status-completed',
  progress: 'bg-status-progress-bg text-status-progress',
  neutral: 'bg-status-notstarted-bg text-status-notstarted',
  danger: 'bg-status-danger-bg text-status-danger',
  brass: 'bg-brass-tint text-brass-ink',
};

const DOT_CLASSES: Record<PillTone, string> = {
  completed: 'bg-status-completed',
  progress: 'bg-status-progress',
  neutral: 'bg-status-notstarted',
  danger: 'bg-status-danger',
  brass: 'bg-brass',
};

export function toneForStatus(status: string | null | undefined): PillTone {
  const s = (status || '').toLowerCase();
  if (s === 'completed' || s === 'published' || s === 'approved' || s === 'active' || s === 'replied') return 'completed';
  if (s === 'in progress' || s === 'ongoing' || s === 'in-progress' || s === 'pending' || s === 'read' || s === 'new') return 'progress';
  if (s === 'archived' || s === 'archiving') return 'brass';
  if (s === 'rejected' || s === 'spam' || s === 'suspended') return 'danger';
  return 'neutral';
}

export function StatusPill({
  label,
  tone,
  dot = true,
  className = '',
}: {
  label: string;
  tone?: PillTone;
  dot?: boolean;
  className?: string;
}) {
  const resolved = tone ?? toneForStatus(label);
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none whitespace-nowrap ${TONE_CLASSES[resolved]} ${className}`}
    >
      {dot ? <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASSES[resolved]}`} aria-hidden="true" /> : null}
      <span className="truncate">{label}</span>
    </span>
  );
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p className={`flex items-center gap-2.5 font-mono text-[11px] font-medium tracking-[0.16em] uppercase text-brand ${className}`}>
      <span className="h-px w-5 shrink-0 bg-brass" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function VerifiedDocBadge({ label = 'Verified PDF' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-brass/35 bg-brass-tint px-2.5 py-1 text-xs font-semibold text-brass-ink">
      <span className="h-1.5 w-1.5 rounded-full bg-brass" aria-hidden="true" />
      {label}
    </span>
  );
}

/**
 * Only ever rendered when a REAL SHA-256 hex checksum from DB or real file bytes is supplied.
 * Never called with fabricated hashes.
 */
export function Sha256Badge({ sha256, compact = false }: { sha256?: string | null; compact?: boolean }) {
  if (!sha256 || !/^[0-9a-f]{64}$/i.test(sha256)) return null;
  return (
    <span
      title={`SHA-256: ${sha256}`}
      className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-surface-muted px-2 py-1 font-mono text-[11px] text-muted-strong"
    >
      <span className="font-semibold text-brass-ink">SHA-256</span>
      <code className="truncate">{compact ? `${sha256.slice(0, 8)}…${sha256.slice(-4)}` : sha256}</code>
    </span>
  );
}

interface ArchiveVisualProps {
  src?: string | null;
  width?: number | null;
  height?: number | null;
  alt: string;
  category?: string | null;
  ministry?: string | null;
  reference?: string | null;
  aspectClass?: string;
  className?: string;
  portraitMode?: 'top' | 'cover' | 'contain';
  priority?: boolean;
}

/**
 * Renders a real verified `<img>` when `src` exists, otherwise a refined typographic archive plate
 * (no broken image icon, no stock photo). Plates show category/title monogram, real record reference,
 * and a faint watermark of the official coat of arms (`logo.webp` — real transparent asset).
 */
export function ArchiveVisual({
  src,
  width,
  height,
  alt,
  category,
  ministry,
  reference,
  aspectClass = 'aspect-[16/10]',
  className = '',
  portraitMode = 'contain',
  priority = false,
}: ArchiveVisualProps) {
  const portrait = isPortraitImage(width, height);
  const fitClass = portraitMode === 'contain'
    ? 'object-contain'
    : portrait || portraitMode === 'top'
      ? 'object-top'
      : 'object-cover';

  if (src) {
    return (
      <div className={`relative w-full overflow-hidden bg-surface-muted ${aspectClass} ${className}`}>
        <img
          src={src}
          alt={alt}
          width={width || 800}
          height={height || 500}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={`h-full w-full ${fitClass} transition-transform duration-700 ease-out group-hover:scale-[1.025]`}
          style={{ ...(portrait && fitClass === 'object-cover' ? { objectPosition: 'center 18%' } : {}) }}
        />
      </div>
    );
  }

  const initials = (category || ministry || 'AKY')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`relative flex w-full flex-col justify-between overflow-hidden bg-surface-muted p-5 ${aspectClass} ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.06] pointer-events-none select-none" aria-hidden="true">
        {/* Official coat of arms — real transparent webp */}
        <img src={BRAND.crest} alt="" width={220} height={222} loading="lazy" className="h-40 w-40 object-contain" />
      </div>
      <div className="relative flex items-start justify-between gap-3">
        <span className="inline-flex items-center rounded-md border border-line-strong bg-surface/90 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.14em] uppercase text-muted">
          {category || 'Official Record'}
        </span>
        {initials ? (
          <span className="font-serif text-2xl font-semibold text-brand/40 select-none" aria-hidden="true">
            {initials}
          </span>
        ) : null}
      </div>
      <div className="relative mt-4">
        <p className="line-clamp-2 font-serif text-lg leading-snug font-medium text-ink/85 sm:text-xl">{alt}</p>
        {reference ? (
          <p className="mt-2 font-mono text-[11px] tracking-wider text-muted-strong">REF · {reference}</p>
        ) : null}
      </div>
    </div>
  );
}

export function EmptyArchiveState({
  icon,
  title,
  description,
  action,
  className = '',
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center ${className}`}>
      {icon ? (
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-tint text-brand" aria-hidden="true">
          {icon}
        </div>
      ) : null}
      <h3 className="max-w-md font-serif text-2xl font-medium text-ink">{title}</h3>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-7 flex flex-wrap items-center justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function ProgressMeter({ value, label }: { value: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className="w-full" aria-label={label || `Reported progress ${pct}%`}>
      <div className="flex items-center justify-between text-xs text-muted mb-1.5">
        <span>{label || 'Reported progress'}</span>
        <span className="font-mono tabular text-ink">{pct}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
