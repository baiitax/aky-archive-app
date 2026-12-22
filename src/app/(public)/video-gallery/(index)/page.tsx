import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { LuFilm, LuSearch, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { getVideosData } from '@/lib/data/public';
import { formatShortDate, getYoutubeEmbedUrl, plainTextSnippet } from '@/lib/text';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { EmptyArchiveState } from '@/components/ui/display';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Official Video Archive',
  description: 'Official video records of state ceremonies, executive engagements, and public addresses of Kano State Government under Governor Abba Kabir Yusuf.',
  path: '/video-gallery',
});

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
    <div>
      <TrackPageVisit slug="video-gallery" />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Video Archive', path: '/video-gallery' }])} />

      <ExecutivePageHeader
        eyebrow="Media · Official Video Archive"
        title="Official Video Archive"
        description="Official filmed addresses, ceremonies, and public engagements from the Kano State archive. Video playback is enabled only for verified video files — placeholder footage is never substituted."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Official Video Archive' }]}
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
            className="field-input"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#0B4D32] px-4 text-xs font-bold text-white hover:bg-[#083A25]"
          >
            <LuSearch className="h-4 w-4" /> Search
          </button>
        </form>

        {/* Programme strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-muted">
          <span className="uppercase tracking-[0.16em] text-brand">Official Video Programme</span>
          <span className="tabular">{filtered.length} {filtered.length === 1 ? 'film' : 'films'} in catalogue</span>
        </div>

        {items.length === 0 ? (
          <div className="mt-10">
            <EmptyArchiveState
              icon={<LuFilm className="h-6 w-6" />}
              title={all.length > 0 ? 'No videos match your search' : 'No videos published yet'}
              description={
                all.length > 0
                  ? 'Try clearing your search term to view all published videos in the archive.'
                  : 'There are currently 0 published video records in the official archive. Verified video records will appear here once published by the archive team.'
              }
              action={
                all.length > 0 && q ? (
                  <Link href="/video-gallery" className="btn-primary">Clear search</Link>
                ) : (
                  <Link href="/governors-gallery" className="btn-secondary">Visit the Photography Gallery</Link>
                )
              }
            />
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

      </div>
    </div>
  );
}
