import Link from 'next/link';
import type { Metadata } from 'next';
import { LuFilm, LuSearch, LuPlay, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { getVideosData } from '@/lib/data/public';
import { formatShortDate, getYoutubeEmbedUrl, plainTextSnippet } from '@/lib/text';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Video Cinema',
  description: 'Official video archive of the Government of Kano State.',
  alternates: { canonical: '/video-gallery' },
};

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

// Only stream files from verified HTTPS endpoints (never local uploads/... paths that were not uploaded to Storage)
function directStreamUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const v = raw.trim();
  if (!v.startsWith('https://')) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return v;
}

export default async function VideoGalleryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = firstStr(sp.q) || firstStr(sp.search);
  const page = Math.max(1, Number.parseInt(firstStr(sp.page) || '1', 10) || 1);
  const all = await getVideosData();
  const ql = q.trim().toLowerCase();
  const filtered = all.filter((v) => !ql || v.title.toLowerCase().includes(ql) || (v.description || '').toLowerCase().includes(ql));

  const perPage = 9;
  const totalPages = Math.ceil(filtered.length / perPage);
  const currentPage = Math.min(page, Math.max(1, totalPages));
  const items = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  const qsFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (p > 1) params.set('page', String(p));
    const s = params.toString();
    return s ? `/video-gallery?${s}` : '/video-gallery';
  };

  return (
    <div className="theater-dark bg-canvas text-ink">
      <TrackPageVisit slug="video-gallery" />

      <ExecutivePageHeader
        eyebrow="The Screening Room · Always Dark"
        title="Video Cinema"
        description="Official filmed addresses, ceremonies, and documentaries from the Kano State archive. Streaming is enabled only for verified video files — demo footage is never substituted."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Video Cinema' }]}
        count={all.length}
        countLabel={all.length === 1 ? 'archived film' : 'archived films'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell pt-8 pb-14 sm:pt-10 sm:pb-20">
        <form action="/video-gallery" method="get" className="flex w-full max-w-md gap-2" role="search">
          <label htmlFor="cinema-q" className="sr-only">Search films</label>
          <input
            id="cinema-q"
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search films by title or subject…"
            className="field-input !border-line-strong !bg-surface !text-ink placeholder:text-muted"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#C49B47] px-4 text-xs font-bold text-[#090D16] hover:bg-[#d4ab57]"
          >
            <LuSearch className="h-4 w-4" /> Search
          </button>
        </form>

        {/* Programme strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-muted">
          <span className="uppercase tracking-[0.16em] text-brass">Now Showing · Archive Programme</span>
          <span className="tabular">{filtered.length} {filtered.length === 1 ? 'film' : 'films'} in catalogue</span>
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-line bg-surface p-6 sm:p-12">
            {/* Screening-room stage curtain motif — pure CSS, honest, zero fake stock video */}
            <div
              className="relative flex min-h-[300px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-line px-6 text-center sm:min-h-[360px]"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 38%, rgba(196,155,71,0.13), rgba(9,13,22,0.96) 68%), repeating-linear-gradient(90deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 12px, transparent 12px, transparent 32px), #0C1220',
              }}
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-brass/40 bg-[#090D16]/80 text-brass shadow-2xl">
                <LuPlay className="ml-1 h-8 w-8" aria-hidden="true" />
              </div>
              <p className="mt-7 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-brass">Cinema Status</p>
              <h2 className="mt-3 font-serif text-3xl font-medium text-ink sm:text-4xl">
                {filtered.length === 0 && all.length > 0 ? 'No films match your search' : '0 videos'}
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-strong sm:text-base">
                {all.length > 0
                  ? 'Try another keyword or clear the current search to view all programmes in the archive.'
                  : 'The screening room is programmed and ready. Official video programmes will be screened here as soon as verified films are published to the archive.'}
              </p>
              {all.length > 0 && q ? (
                <Link href="/video-gallery" className="mt-8 inline-flex min-h-[44px] items-center rounded-lg border border-brass px-5 text-xs font-semibold text-brass hover:bg-brass hover:text-[#090D16]">
                  Clear search
                </Link>
              ) : (
                <Link href="/governors-gallery" className="mt-8 inline-flex min-h-[44px] items-center rounded-lg border border-line-strong bg-surface px-5 text-xs font-semibold text-ink hover:border-brass">
                  Visit the Photography Gallery
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
            {items.map((v) => {
              const ytEmbed = getYoutubeEmbedUrl(v.video_url) || getYoutubeEmbedUrl(v.video_path);
              const direct = !ytEmbed ? (directStreamUrl(v.video_url) || directStreamUrl(v.video_path)) : null;
              const playable = Boolean(ytEmbed || direct);
              return (
                <article key={v.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                  {ytEmbed ? (
                    <div className="aspect-video w-full bg-[#090D16]">
                      <iframe
                        src={ytEmbed}
                        title={v.title}
                        className="h-full w-full"
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : direct ? (
                    <video
                      src={direct}
                      poster={v.thumbnail_url && v.thumbnail_url.startsWith('https://') ? v.thumbnail_url : undefined}
                      controls
                      preload="metadata"
                      className="aspect-video w-full bg-[#090D16]"
                    >
                      Your browser does not support HTML5 video.
                    </video>
                  ) : (
                    <div className="flex aspect-video w-full flex-col items-center justify-center bg-[#0C1220] p-6 text-center">
                      <LuFilm className="h-8 w-8 text-brass/60" aria-hidden="true" />
                      <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-muted-strong">Video file not digitised</p>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-5">
                    <p className="font-mono text-xs text-brass tabular">{formatShortDate(v.created_at)}</p>
                    <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-ink break-words">{v.title}</h2>
                    {v.description ? <p className="mt-2 text-sm text-muted line-clamp-3">{plainTextSnippet(v.description, 180)}</p> : null}
                    {!playable ? <p className="mt-3 text-xs text-muted">Streaming link pending verification.</p> : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {totalPages > 1 ? (
          <nav aria-label="Video pagination" className="mt-14 flex items-center justify-center gap-4">
            {currentPage > 1 ? (
              <Link href={qsFor(currentPage - 1)} className="btn-secondary text-sm"><LuChevronLeft className="h-4 w-4" /> Previous</Link>
            ) : null}
            <span className="font-mono text-xs text-muted tabular">Page {currentPage} of {totalPages}</span>
            {currentPage < totalPages ? (
              <Link href={qsFor(currentPage + 1)} className="btn-secondary text-sm">Next <LuChevronRight className="h-4 w-4" /></Link>
            ) : null}
          </nav>
        ) : null}

        {/* Hidden reference EmptyArchiveState import guard not needed — remove unused import at lint time */}
      </div>
    </div>
  );
}
