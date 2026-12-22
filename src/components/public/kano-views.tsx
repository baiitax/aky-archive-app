import Link from 'next/link';
import type { ReactNode } from 'react';
import { LuChevronRight, LuSprout, LuStore, LuFactory, LuCpu, LuLandmark, LuMapPin, LuBookOpen, LuArrowRight, LuUtensils, LuPalette } from 'react-icons/lu';
import { KANO_CHAPTERS, REPO_PHOTOS } from '@/lib/brand';
import { getLocalLegacyImage } from '@/lib/legacy-assets';
import { getKanoInfoContent } from '@/lib/data/public';
import {
  ABOUT_KANO, HISTORICAL_BACKGROUND, LGAS_CONTENT, ECONOMY_INVESTMENT, CULTURE_TOURISM,
} from '@/lib/legacy-content/kano-info';
import { LgaFilterGrid } from '@/components/public/lga-filter';
import { Eyebrow } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';



type ChapterKey = (typeof KANO_CHAPTERS)[number]['key'];

interface KanoBullet { label: string; value: string }
interface KanoSection { h3: string; paragraphs: string[] }
interface KanoSector { title: string; text: string }
interface KanoHighlight { number: string; label: string }
interface KanoCultureCard { title: string; items: string[] }

function pickBullets(v: unknown, fb: readonly { label: string; value: string }[]): KanoBullet[] {
  if (!Array.isArray(v)) return [...fb];
  const mapped = v
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({ label: String(x.label ?? ''), value: String(x.value ?? '') }))
    .filter((b) => b.label || b.value);
  return mapped.length > 0 ? mapped : [...fb];
}

function pickSections(v: unknown): KanoSection[] {
  if (!Array.isArray(v)) return HISTORICAL_BACKGROUND.sections.map((s) => ({ h3: s.h3, paragraphs: [...s.paragraphs] }));
  return v
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({
      h3: String(x.h3 ?? ''),
      paragraphs: Array.isArray(x.paragraphs) ? x.paragraphs.map(String) : [],
    }));
}

function pickSectors(v: unknown): KanoSector[] {
  if (!Array.isArray(v)) return [...ECONOMY_INVESTMENT.sectors];
  return v
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({ title: String(x.title ?? ''), text: String(x.text ?? '') }));
}

function pickHighlights(v: unknown): KanoHighlight[] {
  if (!Array.isArray(v)) return [...CULTURE_TOURISM.highlights];
  return v
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({ number: String(x.number ?? ''), label: String(x.label ?? '') }));
}

function pickCultureCards(v: unknown): KanoCultureCard[] {
  const fb: KanoCultureCard[] = CULTURE_TOURISM.cards.map((c) => ({ title: c.title, items: [...c.items] }));
  if (!Array.isArray(v)) return fb;
  return v
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object')
    .map((x) => ({ title: String(x.title ?? ''), items: Array.isArray(x.items) ? x.items.map(String) : [] }));
}

function fieldStr(d: Record<string, unknown>, key: string, fallback: string): string {
  return typeof d[key] === 'string' && (d[key] as string).length > 0 ? (d[key] as string) : fallback;
}


function pickStrings(v: unknown, fallback: readonly string[]): string[] {
  if (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string')) return v as string[];
  return [...fallback];
}

function resolveImg(path: unknown, width = 800, height = 500, alt = 'Kano heritage', fallbackSrc?: string, fallbackAlt?: string) {
  const found = typeof path === 'string' ? getLocalLegacyImage(path) : null;
  if (found) return { url: found.url, width: found.width, height: found.height, alt };
  if (fallbackSrc) return { url: fallbackSrc, width, height, alt: fallbackAlt || alt };
  return null;
}

function ChapterNav({ activeKey }: { activeKey?: string }) {
  return (
    <nav aria-label="Kano chapters" className="no-print lg:sticky lg:top-24">
      <div className="lg:rounded-2xl lg:border lg:border-line lg:bg-surface lg:p-4">
        <p className="mb-3 hidden font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-brand lg:block">
          Discover Kano · Chapters
        </p>
        <ul className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 lg:flex-col lg:items-stretch lg:gap-1 lg:overflow-visible lg:pb-0">
          {KANO_CHAPTERS.map((ch, idx) => {
            const active = ch.key === activeKey;
            return (
              <li key={ch.key} className="shrink-0 lg:shrink">
                <Link
                  href={ch.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition-colors lg:w-full lg:px-3 lg:text-sm lg:whitespace-normal ${
                    active
                      ? 'bg-[#0B4D32] text-white'
                      : 'border border-line bg-surface text-muted hover:border-brand hover:text-brand lg:border-transparent lg:bg-transparent lg:text-muted'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={`font-mono text-[11px] tabular ${active ? 'text-white/85' : 'text-brass-ink'}`}>0{idx + 1}</span>
                    <span>{ch.shortLabel}</span>
                  </span>
                  {active ? <LuChevronRight className="hidden h-3.5 w-3.5 lg:block" aria-hidden="true" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 hidden border-t border-line pt-2 lg:block">
          <Link href="/kano" className="inline-flex min-h-[44px] w-full items-center text-xs font-semibold text-brand hover:underline">
            Kano Chapter Index
          </Link>
        </div>
      </div>
    </nav>
  );
}

function ChapterBreadcrumb({ label }: { label: string }) {
  return (
    <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
      <Link href="/" className="hover:text-brand">Home</Link>
      <LuChevronRight className="h-3 w-3" />
      <Link href="/kano" className="hover:text-brand">Discover Kano</Link>
      <LuChevronRight className="h-3 w-3" />
      <span className="font-medium text-ink">{label}</span>
    </nav>
  );
}

function PullQuote({ children, cite }: { children: ReactNode; cite: string }) {
  return (
    <figure className="my-10 border-l-2 border-brass py-1 pl-6 sm:pl-8">
      <blockquote className="font-serif text-2xl italic leading-snug text-ink sm:text-3xl">“{children}”</blockquote>
      <figcaption className="mt-3 font-mono text-xs uppercase tracking-wider text-muted">— {cite}</figcaption>
    </figure>
  );
}

function NextChapter({ currentSlug }: { currentSlug: ChapterKey }) {
  const idx = KANO_CHAPTERS.findIndex((c) => c.key === currentSlug);
  const next = KANO_CHAPTERS[(idx + 1) % KANO_CHAPTERS.length];
  return (
    <div className="mt-20 border-t border-line pt-10 no-print">
      <Link href={next.href} className="group flex items-center justify-between gap-6 rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-brand sm:p-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">Next Chapter</p>
          <p className="mt-2 font-serif text-2xl font-semibold text-ink group-hover:text-brand sm:text-3xl">{next.label}</p>
          <p className="mt-1 text-sm text-muted">{next.strapline}</p>
        </div>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand transition-transform group-hover:translate-x-1">
          <LuArrowRight className="h-5 w-5" />
        </span>
      </Link>
    </div>
  );
}

export async function KanoHubView() {
  const about = (await getKanoInfoContent('about-kano')).data as Record<string, unknown>;
  const aboutParagraphs = pickStrings(about.paragraphs, ABOUT_KANO.paragraphs);

  return (
    <div>
      <TrackPageVisit slug="kano-hub" />
      <ExecutivePageHeader
        eyebrow="Heritage · People · Commerce"
        title="Discover Kano"
        description={aboutParagraphs[0]}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Discover Kano' }]}
        count={KANO_CHAPTERS.length}
        countLabel={KANO_CHAPTERS.length === 1 ? 'chapter' : 'chapters'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell py-12 sm:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <ChapterNav activeKey="kano-hub" />
          </div>
          <div className="min-w-0 lg:col-span-8">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
              {KANO_CHAPTERS.map((ch, i) => (
                <Link
                  key={ch.key}
                  href={ch.href}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-surface-muted">
                    <img
                      src={ch.photo.src}
                      alt={ch.photo.alt}
                      width={ch.photo.width}
                      height={ch.photo.height}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="font-mono text-xs font-semibold text-brand tabular">Chapter 0{i + 1}</p>
                    <h2 className="mt-2 font-serif text-xl font-semibold text-ink group-hover:text-brand sm:text-2xl">{ch.label}</h2>
                    <p className="mt-2 text-sm leading-[1.7] text-muted">{ch.strapline}</p>
                    <span className="mt-auto inline-flex min-h-[44px] items-center gap-2 pt-4 text-xs font-semibold text-brand">
                      Read chapter <LuArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-16 rounded-3xl bg-[#0B4D32] p-8 text-white sm:p-12">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#C49B47]">From the Archive</p>
          <blockquote className="mt-4 max-w-4xl font-serif text-2xl italic leading-snug sm:text-4xl">
            “{HISTORICAL_BACKGROUND.h2}”
          </blockquote>
          <p className="mt-6 text-sm leading-[1.7] text-white/85 sm:text-base">{HISTORICAL_BACKGROUND.introParagraph}</p>
          <Link href="/kano/historical-background" className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-5 text-xs font-semibold text-[#0B4D32] hover:bg-[#FAF9F6]">
            Explore the Historical Background <LuArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 01 About Kano ---------------- */

export async function AboutKanoView() {
  const { data } = await getKanoInfoContent('about-kano');
  const d: Record<string, unknown> = data;
  const paragraphs = pickStrings(d.paragraphs, ABOUT_KANO.paragraphs);
  const heading = fieldStr(d, 'heading', ABOUT_KANO.heading);
  const bullets = pickBullets(d.bullets, ABOUT_KANO.bullets);
  const closing = fieldStr(d, 'closingParagraph', ABOUT_KANO.closingParagraph);
  const img = resolveImg(d.image, 700, 495, ABOUT_KANO.imageAlt, REPO_PHOTOS.kanoMap.src, REPO_PHOTOS.kanoMap.alt);

  return (
    <div className="shell py-10 sm:py-14">
      <TrackPageVisit slug={ABOUT_KANO.visitSlug} />
      <ChapterBreadcrumb label={ABOUT_KANO.h1} />

      <div className="mt-10 grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <ChapterNav activeKey="about-kano" />
        </div>

        <div className="min-w-0 lg:col-span-8">
          <Eyebrow>Chapter 01 · Kano State</Eyebrow>
          <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-ink sm:text-6xl">{ABOUT_KANO.h1}</h1>
          <p className="mt-5 font-serif text-xl italic text-muted sm:text-2xl">{heading}</p>

          {img ? (
            <figure className="mt-9 overflow-hidden rounded-2xl border border-line bg-surface p-4 sm:p-6">
              <img src={img.url} alt={img.alt} width={img.width} height={img.height} className="mx-auto max-h-[520px] w-auto rounded-lg object-contain" />
              <figcaption className="mt-4 text-center font-mono text-xs text-muted">{ABOUT_KANO.imageCaption}</figcaption>
            </figure>
          ) : null}

          <div className="mt-10 max-w-[67ch] space-y-5 text-base leading-[1.7] text-ink">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <PullQuote cite={ABOUT_KANO.h1}>{paragraphs[1] || paragraphs[0]}</PullQuote>

          <p className="max-w-[67ch] text-base leading-[1.7] text-ink">{closing}</p>

          <div className="mt-10 rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <h2 className="font-serif text-xl font-semibold text-ink">At a Glance</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {bullets.map((b, i) => (
                <div key={i} className="rounded-xl bg-surface-muted p-4">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">{String(b.label || '').replace(/:$/, '')}</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-ink">{b.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <NextChapter currentSlug="about-kano" />
    </div>
  );
}

/* ---------------- 02 Historical Background ---------------- */

export async function HistoricalBackgroundView() {
  const { data } = await getKanoInfoContent('historical-background');
  const d: Record<string, unknown> = data;
  const h2 = fieldStr(d, 'h2', HISTORICAL_BACKGROUND.h2);
  const intro = fieldStr(d, 'introParagraph', HISTORICAL_BACKGROUND.introParagraph);
  const sections = pickSections(d.sections);
  const periods = pickStrings(d.sidebarPeriods, HISTORICAL_BACKGROUND.sidebarPeriods);
  const chronicle = resolveImg(d.figureImage, 555, 465, HISTORICAL_BACKGROUND.figureAlt, REPO_PHOTOS.kanoChronicle.src, REPO_PHOTOS.kanoChronicle.alt);

  return (
    <div>
      <TrackPageVisit slug={HISTORICAL_BACKGROUND.visitSlug} />

      {/* Dark heritage chapter opener */}
      <section className="relative overflow-hidden bg-[#090D16] text-[#F4F1EA]">
        <img
          src={REPO_PHOTOS.dalaHill.src}
          alt={REPO_PHOTOS.dalaHill.alt}
          width={REPO_PHOTOS.dalaHill.width}
          height={REPO_PHOTOS.dalaHill.height}
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090D16] via-[#090D16]/85 to-[#090D16]/45" aria-hidden="true" />
        <div className="shell relative py-16 sm:py-24">
          <nav className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-slate-300" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-white">Home</Link>
            <LuChevronRight className="h-3 w-3" />
            <Link href="/kano" className="hover:text-white">Discover Kano</Link>
            <LuChevronRight className="h-3 w-3" />
            <span className="text-white">{HISTORICAL_BACKGROUND.h1}</span>
          </nav>
          <p className="mt-12 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#C49B47]">Chapter 02 · Heritage Archive</p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl font-medium leading-[1.05] sm:text-6xl">{HISTORICAL_BACKGROUND.h1}</h1>
          <p className="mt-5 max-w-2xl font-serif text-xl italic text-[#F4F1EA]/90 sm:text-2xl">{h2}</p>
        </div>
      </section>

      <div className="shell py-12 sm:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <ChapterNav activeKey="historical-background" />
          </div>
          <div className="min-w-0 lg:col-span-8">
            <p className="max-w-[67ch] text-lg leading-[1.7] text-ink">{intro}</p>
            <PullQuote cite="The Kano Chronicle, on the founding of Kano">
              According to the Kano Chronicle, the first King of Kano, Bagauda, a grandson of the mythical hero Bayajidda, established his rule in the year 999 AD, marking the beginning of the Hausa Kingdom of Kano.
            </PullQuote>

            <div className="space-y-12">
              {sections.map((sec, i) => (
                <section key={i} className="border-t border-line pt-8">
                  <p className="font-mono text-xs font-semibold text-brand tabular">Period 0{i + 1}</p>
                  <h2 className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-3xl">{sec.h3}</h2>
                  <div className="mt-4 max-w-[67ch] space-y-4 text-base leading-[1.7] text-ink">
                    {(sec.paragraphs || []).map((p: string, j: number) => (
                      <p key={j}>{p}</p>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-12 grid grid-cols-1 items-start gap-6 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-surface p-6">
                <div className="flex items-center gap-2 text-brand">
                  <LuBookOpen className="h-4 w-4" />
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider">{HISTORICAL_BACKGROUND.sidebarPeriodsHeading}</h2>
                </div>
                <ol className="mt-5 space-y-0">
                  {periods.map((p, i) => (
                    <li key={p} className="relative flex gap-3 pb-5 last:pb-0">
                      {i < periods.length - 1 ? <span className="absolute left-[5px] top-3 bottom-0 w-px bg-line-strong" aria-hidden="true" /> : null}
                      <span className="relative mt-1.5 h-3 w-3 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                      <span className="text-xs font-semibold leading-snug text-ink">{p}</span>
                    </li>
                  ))}
                </ol>
              </div>
              {chronicle ? (
                <figure className="rounded-2xl border border-line bg-surface p-5">
                  <img src={chronicle.url} alt={chronicle.alt} width={chronicle.width} height={chronicle.height} className="w-full rounded-lg object-contain" />
                  <figcaption className="mt-3 text-xs text-muted">{HISTORICAL_BACKGROUND.figureCaption}</figcaption>
                </figure>
              ) : null}
            </div>
          </div>
        </div>

        {/* Landmarks */}
        <section className="mt-16 border-t border-line pt-12" aria-labelledby="landmarks-h">
          <h2 id="landmarks-h" className="font-serif text-3xl font-semibold text-ink">{HISTORICAL_BACKGROUND.sidebarLandmarksHeading}</h2>
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
            {HISTORICAL_BACKGROUND.landmarks.map((l, idx) => {
              const photo = idx === 0 ? REPO_PHOTOS.cityWalls : REPO_PHOTOS.dyePits;
              return (
                <figure key={l.title} className="overflow-hidden rounded-2xl border border-line bg-surface">
                  <img src={photo.src} alt={l.alt} width={photo.width} height={photo.height} className="aspect-[16/10] w-full bg-surface-muted object-contain" />
                  <figcaption className="p-6">
                    <p className="flex items-center gap-1.5 font-mono text-xs text-brand"><LuLandmark className="h-3.5 w-3.5" /> Heritage Landmark</p>
                    <h3 className="mt-2 font-serif text-2xl font-semibold text-ink">{l.title}</h3>
                    <p className="mt-2 text-sm text-muted">{l.text}</p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>

        <NextChapter currentSlug="historical-background" />
      </div>
    </div>
  );
}

/* ---------------- 03 Local Government Areas ---------------- */

export async function LgasView() {
  const { data } = await getKanoInfoContent('local-government-areas');
  const d: Record<string, unknown> = data;
  const lgas: readonly string[] = Array.isArray(d.lgas) && d.lgas.length > 0 ? (d.lgas as string[]) : LGAS_CONTENT.lgas;
  const headerH2 = fieldStr(d, 'headerH2', LGAS_CONTENT.headerH2);
  const headerP = fieldStr(d, 'headerP', LGAS_CONTENT.headerP);
  const sideParas = pickStrings(d.sidebarParagraphs, LGAS_CONTENT.sidebarParagraphs);
  const mapImg = resolveImg(d.image, 700, 495, LGAS_CONTENT.imageAlt, REPO_PHOTOS.kanoMap.src, REPO_PHOTOS.kanoMap.alt);

  return (
    <div className="shell py-10 sm:py-14">
      <TrackPageVisit slug={LGAS_CONTENT.visitSlug} />
      <ChapterBreadcrumb label={LGAS_CONTENT.h1} />

      <div className="mt-10 grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <ChapterNav activeKey="local-government-areas" />
        </div>

        <div className="min-w-0 lg:col-span-8">
          <Eyebrow>Chapter 03 · Administration</Eyebrow>
          <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-ink sm:text-5xl">{LGAS_CONTENT.h1}</h1>
          <h2 className="mt-8 font-serif text-2xl font-semibold text-ink">{headerH2}</h2>
          <p className="mt-3 max-w-[67ch] text-sm leading-[1.7] text-muted sm:text-base">{headerP}</p>

          <div className="mt-8">
            <LgaFilterGrid lgas={lgas} />
          </div>

          <PullQuote cite={LGAS_CONTENT.h1}>{sideParas[0] || LGAS_CONTENT.sidebarParagraphs[0]}</PullQuote>

          <div className="mt-6 grid grid-cols-1 items-start gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">{LGAS_CONTENT.sidebarHeading}</h2>
              {sideParas.map((p, i) => (
                <p key={i} className="mt-3 text-sm leading-[1.7] text-muted">{p}</p>
              ))}
            </div>
            {mapImg ? (
              <figure className="rounded-2xl border border-line bg-surface p-5">
                <img src={mapImg.url} alt={LGAS_CONTENT.imageAlt} width={mapImg.width} height={mapImg.height} className="w-full rounded-lg object-contain" />
                <figcaption className="mt-3 flex items-center gap-1.5 font-mono text-xs text-muted"><LuMapPin className="h-3.5 w-3.5 text-brand" aria-hidden="true" /> 44 Local Government Areas</figcaption>
              </figure>
            ) : null}
          </div>
        </div>
      </div>

      <NextChapter currentSlug="local-government-areas" />
    </div>
  );
}

/* ---------------- 04 Economy & Investment ---------------- */

const SECTOR_ICONS = [LuSprout, LuStore, LuFactory, LuCpu];

export async function EconomyInvestmentView() {
  const { data } = await getKanoInfoContent('economy-and-investment');
  const d: Record<string, unknown> = data;
  const heading = fieldStr(d, 'heading', ECONOMY_INVESTMENT.heading);
  const paragraphs = pickStrings(d.paragraphs, ECONOMY_INVESTMENT.paragraphs);
  const sectors = pickSectors(d.sectors);
  const headerH2 = fieldStr(d, 'sectorsHeaderH2', ECONOMY_INVESTMENT.sectorsHeaderH2);
  const headerP = fieldStr(d, 'sectorsHeaderP', ECONOMY_INVESTMENT.sectorsHeaderP);

  return (
    <div>
      <TrackPageVisit slug={ECONOMY_INVESTMENT.visitSlug} />

      <section className="border-b border-line bg-surface">
        <div className="shell pt-10 pb-14 sm:pt-14 sm:pb-20">
          <ChapterBreadcrumb label={ECONOMY_INVESTMENT.h1} />
          <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Eyebrow>Chapter 04 · Trade &amp; Industry</Eyebrow>
              <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-ink sm:text-5xl">{ECONOMY_INVESTMENT.h1}</h1>
              <p className="mt-5 font-serif text-xl italic leading-snug text-muted sm:text-2xl">{heading}</p>
              <p className="mt-5 text-sm leading-relaxed text-ink/85 sm:text-base">{paragraphs[0]}</p>
            </div>
            <figure className="overflow-hidden rounded-2xl border border-line bg-surface-muted lg:col-span-5">
              <img
                src={REPO_PHOTOS.kurmiMarket.src}
                alt={REPO_PHOTOS.kurmiMarket.alt}
                width={REPO_PHOTOS.kurmiMarket.width}
                height={REPO_PHOTOS.kurmiMarket.height}
                className="aspect-[16/10] w-full bg-surface-muted object-contain"
              />
              <figcaption className="bg-surface px-5 py-3 font-mono text-xs text-muted">{ECONOMY_INVESTMENT.imageCaption}</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <div className="shell py-12 sm:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <ChapterNav activeKey="economy-and-investment" />
          </div>
          <div className="min-w-0 lg:col-span-8">
            <p className="max-w-[67ch] text-base leading-[1.7] text-ink sm:text-lg">{paragraphs[1] || ECONOMY_INVESTMENT.paragraphs[1]}</p>
            <PullQuote cite={ECONOMY_INVESTMENT.h1}>{ECONOMY_INVESTMENT.paragraphs[0]}</PullQuote>

            <section className="mt-10" aria-labelledby="sectors-h">
              <h2 id="sectors-h" className="font-serif text-3xl font-semibold text-ink sm:text-4xl">{headerH2}</h2>
              <p className="mt-2 text-sm leading-[1.7] text-muted sm:text-base">{headerP}</p>

              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {sectors.map((sec, idx) => {
                  const Icon = SECTOR_ICONS[idx % SECTOR_ICONS.length];
                  return (
                    <div key={idx} className="rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-brand sm:p-7">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <h3 className="mt-5 font-serif text-xl font-semibold text-ink sm:text-2xl">{sec.title}</h3>
                      <p className="mt-3 text-sm leading-[1.7] text-muted">{sec.text}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        <NextChapter currentSlug="economy-and-investment" />
      </div>
    </div>
  );
}

/* ---------------- 05 Culture & Tourism ---------------- */

export async function CultureTourismView() {
  const { data } = await getKanoInfoContent('culture-and-tourism');
  const d: Record<string, unknown> = data;
  const heroH1 = fieldStr(d, 'heroH1', CULTURE_TOURISM.heroH1);
  const heroLead = fieldStr(d, 'heroLead', CULTURE_TOURISM.heroLead);
  const badge = fieldStr(d, 'badge', CULTURE_TOURISM.badge);
  const highlights = pickHighlights(d.highlights);
  const cards = pickCultureCards(d.cards);

  const cardPhotos = [REPO_PHOTOS.gidanMakama, REPO_PHOTOS.durbar, REPO_PHOTOS.dyePits];

  return (
    <div>
      <TrackPageVisit slug={CULTURE_TOURISM.visitSlug} />

      {/* Always-dark Cultural Theater */}
      <section className="theater-dark bg-canvas text-ink">
        <div className="shell pt-10 pb-16 sm:pt-14 sm:pb-20">
          <nav className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-brass">Home</Link>
            <LuChevronRight className="h-3 w-3" />
            <Link href="/kano" className="hover:text-brass">Discover Kano</Link>
            <LuChevronRight className="h-3 w-3" />
            <span className="text-ink">{CULTURE_TOURISM.h1}</span>
          </nav>

          <div className="mt-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="inline-flex items-center gap-2 rounded-full border border-brass/40 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brass">
                <LuLandmark className="h-3.5 w-3.5" /> {badge}
              </p>
              <h1 className="mt-6 font-serif text-4xl font-medium leading-[1.06] tracking-tight text-ink sm:text-6xl">{heroH1}</h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-strong sm:text-lg">{heroLead}</p>

              {/* Verbatim legacy heritage copy — explicitly labelled as heritage copy */}
              <div className="mt-10 border-t border-line pt-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brass">Heritage Copy · Verbatim from Legacy Archive</p>
                <div className="mt-4 grid grid-cols-3 gap-4">
                  {highlights.map((h, i) => (
                    <div key={i}>
                      <p className="font-serif text-2xl font-semibold text-ink sm:text-4xl">{h.number}</p>
                      <p className="mt-1 text-xs text-muted">{h.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <figure className="overflow-hidden rounded-2xl border border-line bg-surface p-3">
                <img
                  src={REPO_PHOTOS.emirPalace.src}
                  alt={REPO_PHOTOS.emirPalace.alt}
                  width={REPO_PHOTOS.emirPalace.width}
                  height={REPO_PHOTOS.emirPalace.height}
                  className="aspect-[4/3] w-full rounded-xl bg-surface-muted object-contain"
                />
                <figcaption className="flex items-center justify-between px-2 pt-3 pb-1 font-mono text-xs text-muted">
                  <span>{badge}</span>
                  <span className="text-brass">Hausa Architecture</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      <div className="shell py-12 sm:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <ChapterNav activeKey="culture-and-tourism" />
          </div>
          <div className="min-w-0 lg:col-span-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {cards.map((card, idx) => {
            const p = cardPhotos[idx % cardPhotos.length];
            return (
              <article key={idx} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                <img src={p.src} alt={p.alt} width={p.width} height={p.height} className="aspect-[16/10] w-full bg-surface-muted object-contain" />
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="font-serif text-2xl font-semibold text-ink">{card.title}</h2>
                  <ul className="mt-4 space-y-2.5">
                    {(Array.isArray(card.items) ? card.items : []).map((item: string) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-muted">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brass" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>

        {/* Durbar feature — verbatim copy, portrait-aware photo, NO fake video link */}
        <section className="mt-16 overflow-hidden rounded-3xl bg-[#0B4D32] text-white" aria-labelledby="durbar-h">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="p-8 sm:p-12 lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#C49B47]">Hawan Sallah</p>
              <h2 id="durbar-h" className="mt-3 font-serif text-3xl font-medium sm:text-4xl">{CULTURE_TOURISM.durbarH2}</h2>
              <p className="mt-4 text-sm leading-relaxed text-white/90 sm:text-base">{CULTURE_TOURISM.durbarP}</p>

              <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {CULTURE_TOURISM.durbarFeatures.map((f) => (
                  <li key={f.title} className="rounded-xl border border-white/15 bg-white/5 p-4">
                    <p className="font-serif text-base font-semibold">{f.title}</p>
                    <p className="mt-1 text-xs text-white/80">{f.text}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-[#090D16] p-6 sm:p-8 lg:col-span-5 lg:flex lg:flex-col lg:justify-center">
              <img
                src={REPO_PHOTOS.durbar.src}
                alt={REPO_PHOTOS.durbar.alt}
                width={REPO_PHOTOS.durbar.width}
                height={REPO_PHOTOS.durbar.height}
                className="mx-auto max-h-[500px] w-auto rounded-xl object-contain"
              />
              <p className="mt-4 text-center font-mono text-xs text-[#F4F1EA]/80">Durbar royal procession photography — archive repository</p>
            </div>
          </div>
        </section>

        {/* Cultural Highlights — real slides from verbatim content */}
        <section className="mt-16" aria-labelledby="cult-high-h">
          <h2 id="cult-high-h" className="font-serif text-3xl font-semibold text-ink">{CULTURE_TOURISM.carouselH2}</h2>
          <p className="mt-2 text-sm text-muted">{CULTURE_TOURISM.carouselP}</p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {CULTURE_TOURISM.slides.map((s, i) => {
              const imgs = [REPO_PHOTOS.emirPalace, REPO_PHOTOS.dalaHill, REPO_PHOTOS.kurmiMarket, REPO_PHOTOS.cityWalls];
              const ph = imgs[i % imgs.length];
              return (
                <figure key={s.title} className="overflow-hidden rounded-2xl border border-line bg-surface">
                  <img src={ph.src} alt={s.alt} width={ph.width} height={ph.height} className="aspect-[4/3] w-full bg-surface-muted object-contain" />
                  <figcaption className="p-5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand">{s.tag}</p>
                    <h3 className="mt-1.5 font-serif text-xl font-semibold text-ink">{s.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{s.text}</p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>

        {/* Arts and Cuisine */}
        <section className="mt-16 grid grid-cols-1 gap-8 rounded-3xl border border-line bg-surface p-8 sm:p-10 lg:grid-cols-2" aria-labelledby="arts-cuisine-h">
          <div>
            <div className="flex items-center gap-2.5 text-brand">
              <LuUtensils className="h-5 w-5" />
              <h3 className="font-serif text-2xl font-semibold text-ink">{CULTURE_TOURISM.cuisineH3}</h3>
            </div>
            <p className="mt-3 text-sm text-muted">{CULTURE_TOURISM.cuisineIntro}</p>
            <ul className="mt-5 space-y-3">
              {CULTURE_TOURISM.cuisineItems.map((c) => (
                <li key={c.label} className="text-sm leading-relaxed text-muted">
                  <strong className="font-semibold text-ink">{c.label}</strong> {c.text}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="flex items-center gap-2.5 text-brand">
              <LuPalette className="h-5 w-5" />
              <h3 className="font-serif text-2xl font-semibold text-ink">{CULTURE_TOURISM.artH3}</h3>
            </div>
            <p className="mt-3 text-sm text-muted">{CULTURE_TOURISM.artIntro}</p>
            <ul className="mt-5 space-y-3">
              {CULTURE_TOURISM.artItems.map((c) => (
                <li key={c.label} className="text-sm leading-relaxed text-muted">
                  <strong className="font-semibold text-ink">{c.label}</strong> {c.text}
                </li>
              ))}
            </ul>
          </div>
        </section>

            <PullQuote cite={CULTURE_TOURISM.h1}>{heroLead || CULTURE_TOURISM.heroLead}</PullQuote>
          </div>
        </div>

        <NextChapter currentSlug="culture-and-tourism" />
      </div>
    </div>
  );
}
