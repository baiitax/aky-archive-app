import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { JsonLd } from '@/components/seo/JsonLd';
import { organizationSchema, websiteSchema } from '@/lib/seo/structured-data';
import { SITE_DEFAULT_TITLE, SITE_META_DESCRIPTION, SOCIAL_OG_DESCRIPTION, SOCIAL_OG_TITLE } from '@/lib/seo/site-config';
import { LuArrowRight, LuArrowUpRight, LuFileText, LuLandmark, LuRoute, LuHeartPulse, LuGraduationCap, LuBanknote, LuWheat, LuLeaf, LuFolderKanban } from 'react-icons/lu';
import {
  getAllPublishedProjects,
  getAllPublishedNews,
  getAllPublishedPress,
  getAllPublishedCouncil,
  getMinistries,
  getGalleryPageData,
  resolveImages,
} from '@/lib/data/public';
import { getCouncilPdfMetaMap } from '@/lib/data/documents';
import { HOME_CONTENT } from '@/lib/legacy-content/site';
import { HISTORICAL_BACKGROUND, ECONOMY_INVESTMENT, CULTURE_TOURISM } from '@/lib/legacy-content/kano-info';
import { GOVERNOR_PROFILE_DATA } from '@/lib/legacy-content/governor';
import { REPO_PHOTOS, KANO_CHAPTERS } from '@/lib/brand';
import { plainTextSnippet, formatShortDate, formatLongDate } from '@/lib/text';
import { Eyebrow, StatusPill, ArchiveVisual } from '@/components/ui/display';
import { CountUp } from '@/components/public/motion-primitives';
import { HomeTrackerPreview, HomeMediaTheater } from '@/components/public/home-bands';
import { PdfPreviewButton } from '@/components/public/pdf-preview';
import { TrackPageVisit } from '@/components/public/track-visit';
import HeroSlider from '@/components/public/home/HeroSlider';
import { SECTOR_MEDIA_LIST, getSectorHref } from '@/lib/archive/sector-media';
import { existingPublicImage } from '@/lib/server/asset-presence';

export const dynamic = 'force-dynamic';

const SECTOR_ICON_MAP: Record<string, typeof LuRoute> = {
  infrastructure: LuRoute,
  health: LuHeartPulse,
  education: LuGraduationCap,
  economy: LuBanknote,
  agriculture: LuWheat,
  environment: LuLeaf,
};

export const metadata: Metadata = buildPageMetadata({
  title: SITE_DEFAULT_TITLE,
  socialTitle: SOCIAL_OG_TITLE,
  socialDescription: SOCIAL_OG_DESCRIPTION,
  description: SITE_META_DESCRIPTION,
  path: '/',
  absoluteTitle: true,
});

export default async function HomePage() {
  const [projects, news, press, council, ministries, gallery] = await Promise.all([
    getAllPublishedProjects(),
    getAllPublishedNews(),
    getAllPublishedPress(),
    getAllPublishedCouncil(),
    getMinistries(),
    getGalleryPageData(),
  ]);

  const sortedNews = [...news].sort((a, b) => String(b.published_at || b.created_at).localeCompare(String(a.published_at || a.created_at)));
  const sortedPress = [...press].sort((a, b) => b.release_date.localeCompare(a.release_date));
  const sortedCouncil = [...council].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const inProgress = projects.filter((p) => p.status === 'In Progress').length;
  const completed = projects.filter((p) => p.status === 'Completed').length;

  // Featured project: prefer real published projects with substantive overview text so bento lead has real prose.
  const overviewCandidates = projects.filter((p) => plainTextSnippet(p.overview, 600).length >= 120 && p.ministry);
  const featuredPool = overviewCandidates.length > 0 ? overviewCandidates : projects;
  const featuredProject = featuredPool[0] ?? null;
  const leadNews = sortedNews[0] ?? null;
  const leadPress = sortedPress[0] ?? null;
  const leadMeeting = sortedCouncil[0] ?? null;

  const resolved = await resolveImages([
    featuredProject?.image ?? '',
    leadNews?.featured_image ?? '',
    leadPress?.featured_image ?? '',
  ]);
  const councilPdfMap = await getCouncilPdfMetaMap(leadMeeting ? [leadMeeting.id] : []);

  const trackerItems = [...projects]
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
    .slice(0, 60)
    .map((p) => ({ slug: p.slug, title: p.title, category: p.category, ministry: p.ministry, status: p.status, progress: p.progress }));

  const pulseTiles = [
    { label: 'Published Projects', value: projects.length, href: '/projects', note: 'in public catalogue' },
    { label: 'In Progress', value: inProgress, href: '/projects?status=In%20Progress', note: 'active status' },
    { label: 'Completed', value: completed, href: '/projects?status=Completed', note: 'completed status' },
    { label: 'Council Meetings', value: council.length, href: '/council-meetings', note: 'archived sessions' },
    { label: 'Press Releases', value: press.length, href: '/press-releases', note: 'official releases' },
    { label: 'Ministries', value: ministries.length, href: '/projects', note: 'listed ministries' },
  ];

  const discoverCards = [
    {
      title: 'History',
      href: '/kano/historical-background',
      image: REPO_PHOTOS.dalaHill,
      excerpt: plainTextSnippet(HISTORICAL_BACKGROUND.introParagraph, 165),
      tag: 'Heritage',
    },
    {
      title: 'Economy',
      href: '/kano/economy-and-investment',
      image: REPO_PHOTOS.kurmiMarket,
      excerpt: plainTextSnippet(ECONOMY_INVESTMENT.paragraphs[0], 165),
      tag: 'Commerce',
    },
    {
      title: 'Culture',
      href: '/kano/culture-and-tourism',
      image: REPO_PHOTOS.dyePits,
      excerpt: plainTextSnippet(CULTURE_TOURISM.heroLead, 165),
      tag: CULTURE_TOURISM.badge,
    },
    {
      title: 'Tourism',
      href: '/kano/culture-and-tourism',
      image: REPO_PHOTOS.emirPalace,
      excerpt: `Discover ${CULTURE_TOURISM.cards[0].items.slice(0, 3).join(', ')} and ${CULTURE_TOURISM.cards[0].items[3]}.`,
      tag: 'Landmarks',
    },
  ];

  return (
    <div>
      <JsonLd data={organizationSchema()} />
      <JsonLd data={websiteSchema()} />
      <TrackPageVisit slug="Homepage" />

      {/* ================= OFFICIAL 16:9 HERO SLIDER (UNCROPPED ARTWORK + DOCKED BAR) ================= */}
      <HeroSlider />

      {/* ================= PULSE STRIP (REAL DB/SNAPSHOT COUNTS ONLY) ================= */}
      <section aria-label="Archive record counts" className="border-y border-line bg-line">
        <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 lg:grid-cols-6">
          {pulseTiles.map((tile) => (
            <div key={tile.label} className="bg-surface p-5 sm:p-6">
              <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted sm:text-[11px]">{tile.label}</dt>
              <dd className="mt-2.5">
                <Link href={tile.href} className="block group">
                  <span className="block font-serif text-3xl font-semibold text-ink transition-colors group-hover:text-brand sm:text-4xl">
                    <CountUp value={tile.value} />
                  </span>
                  <span className="mt-1 block text-xs text-muted">{tile.note}</span>
                </Link>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ================= ASYMMETRIC BENTO SHOWCASE ================= */}
      <section className="shell py-16 sm:py-24" aria-labelledby="bento-heading">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <Eyebrow>Official Repository</Eyebrow>
            <h2 id="bento-heading" className="mt-3 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl lg:text-5xl">
              From the Record
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted">{HOME_CONTENT.glanceSubtitle}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Featured project large cell */}
          {featuredProject ? (
            <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:col-span-7 lg:row-span-2">
              <div className="border-b border-line">
                <ArchiveVisual
                  src={resolved[0]?.url ?? null}
                  width={resolved[0]?.width}
                  height={resolved[0]?.height}
                  alt={featuredProject.title}
                  category={featuredProject.category}
                  reference={featuredProject.legacy_id ? `PRJ-${featuredProject.legacy_id}` : undefined}
                  aspectClass="aspect-[16/8]"
                />
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusPill label={featuredProject.status} />
                  {featuredProject.category ? (
                    <span className="font-mono text-xs uppercase tracking-wider text-muted">{featuredProject.category}</span>
                  ) : null}
                </div>
                <Link href={`/projects/${featuredProject.slug}`} className="mt-4 block">
                  <h3 className="font-serif text-2xl font-medium leading-tight text-ink transition-colors group-hover:text-brand sm:text-4xl break-words [overflow-wrap:anywhere]">
                    {featuredProject.title}
                  </h3>
                </Link>
                {featuredProject.overview ? (
                  <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base line-clamp-4">
                    {plainTextSnippet(featuredProject.overview, 300)}
                  </p>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-7">
                  {featuredProject.ministry ? (
                    <span className="max-w-full text-xs font-medium text-muted break-words">{featuredProject.ministry}</span>
                  ) : <span />}
                  <Link href={`/projects/${featuredProject.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                    View Project Details <LuArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          ) : null}

          {/* Lead news */}
          <article className="flex flex-col rounded-2xl border border-line bg-surface p-6 sm:p-7 lg:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">Latest News</span>
              <Link href="/news" className="text-xs font-semibold text-muted hover:text-brand">All News →</Link>
            </div>
            {leadNews ? (
              <>
                <div className="mt-5 overflow-hidden rounded-xl border border-line">
                  <ArchiveVisual
                    src={resolved[1]?.url ?? null}
                    width={resolved[1]?.width}
                    height={resolved[1]?.height}
                    alt={leadNews.title}
                    category={leadNews.category || 'News'}
                    aspectClass="aspect-[16/7]"
                  />
                </div>
                <Link href={`/news/${leadNews.slug}`} className="mt-5 block group">
                  <h3 className="font-serif text-xl font-semibold leading-snug text-ink group-hover:text-brand sm:text-2xl break-words [overflow-wrap:anywhere] line-clamp-3">
                    {leadNews.title}
                  </h3>
                </Link>
                <div className="mt-auto pt-5 flex items-center justify-between text-xs text-muted">
                  <time dateTime={leadNews.published_at || leadNews.created_at} className="font-mono tabular">
                    {formatShortDate(leadNews.published_at || leadNews.created_at)}
                  </time>
                  <Link href={`/news/${leadNews.slug}`} className="font-semibold text-brand">Read Story →</Link>
                </div>
              </>
            ) : (
              <p className="mt-4 text-sm text-muted">No published news articles are currently available.</p>
            )}
          </article>

          {/* Two half-width official document cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-5 lg:col-start-8">
            {/* Recent council meeting */}
            <article className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <div>
                <div className="flex items-center gap-2 text-brand">
                  <LuLandmark className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">Council</span>
                </div>
                {leadMeeting ? (
                  <>
                    <Link href={`/council-meetings/${leadMeeting.slug}`}>
                      <h3 className="mt-3 font-serif text-lg font-semibold leading-snug text-ink hover:text-brand break-words [overflow-wrap:anywhere] line-clamp-4">
                        {leadMeeting.title}
                      </h3>
                    </Link>
                    <p className="mt-2 font-mono text-xs text-muted tabular">{formatLongDate(leadMeeting.date)}</p>
                  </>
                ) : (
                  <p className="mt-3 text-xs text-muted">No meeting records yet.</p>
                )}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {leadMeeting ? (
                  <>
                    <Link href={`/council-meetings/${leadMeeting.slug}`} className="text-xs font-semibold text-brand hover:underline">Details</Link>
                    {councilPdfMap[leadMeeting.id]?.hasPdf ? (
                      <PdfPreviewButton
                        documentId={leadMeeting.id}
                        title={leadMeeting.title}
                        dateIso={leadMeeting.date}
                        meta={councilPdfMap[leadMeeting.id]}
                        buttonClass="text-xs font-semibold text-brand hover:underline"
                      />
                    ) : null}
                  </>
                ) : null}
              </div>
            </article>

            {/* Latest press */}
            <article className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <div>
                <div className="flex items-center gap-2 text-brand">
                  <LuFileText className="h-4 w-4" aria-hidden="true" />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">Press</span>
                </div>
                {leadPress ? (
                  <>
                    <Link href={`/press-releases/${leadPress.slug}`}>
                      <h3 className="mt-3 font-serif text-lg font-semibold leading-snug text-ink hover:text-brand break-words [overflow-wrap:anywhere] line-clamp-4">
                        {leadPress.title}
                      </h3>
                    </Link>
                    <p className="mt-2 font-mono text-xs text-muted tabular">{formatLongDate(leadPress.release_date)}</p>
                  </>
                ) : (
                  <p className="mt-3 text-xs text-muted">No press releases yet.</p>
                )}
              </div>
              {leadPress ? (
                <div className="mt-5">
                  <Link href={`/press-releases/${leadPress.slug}`} className="text-xs font-semibold text-brand hover:underline">Read Release →</Link>
                </div>
              ) : null}
            </article>
          </div>
        </div>
      </section>

      {/* ================= SECTOR EXPLORER BAND (6 CORE SECTORS, LIVE COUNTS) ================= */}
      <section className="border-y border-line bg-surface-muted/60 py-16 sm:py-20" aria-labelledby="sector-explorer-heading">
        <div className="shell">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <Eyebrow>Sector Explorer</Eyebrow>
              <h2 id="sector-explorer-heading" className="mt-3 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
                Explore Projects by Development Sector
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Browse verified public projects across Kano State’s core development sectors — every figure is counted live from the published project register.
              </p>
            </div>
            <Link href="/projects-by-category" className="text-sm font-semibold text-brand hover:underline">
              Browse All Categories →
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SECTOR_MEDIA_LIST.map((sector, idx) => {
              const art = existingPublicImage(sector.bannerImage);
              const sectorCount = projects.filter(
                (p) => (p.category || '').trim().toLowerCase() === sector.label.toLowerCase(),
              ).length;
              const SectorIcon = SECTOR_ICON_MAP[sector.slug] ?? LuFolderKanban;
              return (
                <Link
                  key={sector.slug}
                  href={getSectorHref(sector)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C49B47] hover:shadow-[0_20px_44px_-28px_rgba(6,36,23,0.45)]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#062417]">
                    {art ? (
                      <Image
                        src={art}
                        alt={`${sector.label} sector artwork`}
                        fill
                        unoptimized
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className={`relative h-full w-full overflow-hidden bg-gradient-to-br ${sector.accentClass}`}>
                        <svg
                          viewBox="0 0 480 300"
                          fill="none"
                          aria-hidden="true"
                          className="absolute inset-0 h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                        >
                          <circle cx="380" cy="150" r="160" stroke="#C49B47" strokeOpacity="0.22" />
                          <circle cx="380" cy="150" r="118" stroke="#C49B47" strokeOpacity="0.3" strokeDasharray="3 6" />
                          <circle cx="380" cy="150" r="82" stroke="#C49B47" strokeOpacity="0.4" />
                          <path
                            d="M260 30 L420 150 L260 270 M500 30 L340 150 L500 270 M380 10 V290 M220 150 H540"
                            stroke="#C49B47"
                            strokeOpacity="0.18"
                          />
                        </svg>
                        <div className="relative flex h-full items-end justify-between px-7 pb-7">
                          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#C49B47]/45 bg-[#062417]/60 text-[#C49B47] shadow-sm transition-transform duration-500 group-hover:scale-105">
                            <SectorIcon className="h-7 w-7" />
                          </span>
                          <span className="font-serif text-6xl font-semibold leading-none text-[#C49B47]/25 tabular-nums">
                            0{idx + 1}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <h3 className="font-serif text-2xl font-semibold text-ink transition-colors group-hover:text-brand">
                        {sector.label}
                      </h3>
                      <span className="inline-flex shrink-0 items-center rounded-full border border-[#C49B47]/35 bg-[#C49B47]/10 px-3 py-1 font-mono text-xs font-semibold tabular-nums text-brand">
                        {sectorCount} {sectorCount === 1 ? 'project' : 'projects'}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{sector.tagline}</p>
                    <span className="mt-auto inline-flex items-center gap-2 pt-6 text-xs font-semibold text-brand">
                      Explore Sector
                      <LuArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= PROJECT TRACKER PREVIEW ================= */}
      <section className="shell py-16 sm:py-24" aria-labelledby="tracker-heading">
        <div className="mb-10 max-w-2xl">
          <Eyebrow>Project Tracker</Eyebrow>
          <h2 id="tracker-heading" className="mt-3 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Delivery Across Sectors
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Statuses are read directly from the public project register — Completed, In Progress, and Not Started.
          </p>
        </div>
        <HomeTrackerPreview projects={trackerItems} totalPublished={projects.length} />
      </section>

      {/* ================= GOVERNOR'S MANDATE & PROFILE BAND ================= */}
      <section
        className="border-y border-[#C49B47]/25 bg-gradient-to-br from-[#0B4D32] via-[#093A26] to-[#062417] py-16 text-white sm:py-20"
        aria-labelledby="mandate-heading"
      >
        <div className="shell grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="mx-auto w-full max-w-sm lg:col-span-4 lg:max-w-none">
            <div className="border border-[#C49B47]/65 bg-[#062417] p-2.5 shadow-[0_28px_60px_-28px_rgba(0,0,0,0.75)]">
              <div className="relative aspect-[4/5] w-full overflow-hidden border border-[#C49B47]/35 bg-[#062417]">
                <Image
                  src="/images/portraits/governor-official-seated.jpg"
                  alt="Official seated portrait of Governor Abba Kabir Yusuf, Executive Governor of Kano State"
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 90vw, 33vw"
                  className="object-cover object-top"
                />
              </div>
            </div>
            <div className="mt-5 border-l-2 border-[#C49B47] pl-4">
              <p className="font-serif text-xl font-semibold text-white">{GOVERNOR_PROFILE_DATA.name}</p>
              <p className="mt-1 text-xs text-[#E7C77E] sm:text-sm">{GOVERNOR_PROFILE_DATA.title}</p>
            </div>
          </div>

          <div className="lg:col-span-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#C49B47]">Governor’s Mandate · Public Service</p>
            <h2 id="mandate-heading" className="mt-3 font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.15]">
              Transparency, Accountability &amp; Inclusive Development
            </h2>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
              {GOVERNOR_PROFILE_DATA.biographyParagraphs[0]}
            </p>

            <p className="mt-8 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#C49B47]">
              {GOVERNOR_PROFILE_DATA.prioritiesHeading}
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">
              {GOVERNOR_PROFILE_DATA.priorities.map((priority) => (
                <li key={priority} className="flex items-start gap-3 text-sm leading-relaxed text-white/90">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-[#C49B47]" aria-hidden="true" />
                  <span>{priority}</span>
                </li>
              ))}
            </ul>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/council-meetings"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-sm bg-[#C49B47] px-5 py-3 text-sm font-semibold text-[#062417] transition-colors hover:bg-[#D7B163]"
              >
                Browse Executive Council Vault
                <LuArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/governor-visitations"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-sm border border-[#C49B47]/65 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Explore Governor Visitations
                <LuArrowRight className="h-4 w-4 text-[#C49B47]" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-[#E7C77E]">
              <Link href="/meet-the-governor" className="inline-flex items-center gap-1 hover:underline">
                Meet the Governor <LuArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href="/weekly-recap" className="inline-flex items-center gap-1 hover:underline">
                Open Weekly Recap <LuArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href="/governors-routine" className="inline-flex items-center gap-1 hover:underline">
                Governor’s Daily Routine <LuArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= DARK MEDIA BAND (ALWAYS DARK THEATER) ================= */}
      <HomeMediaTheater
        photos={[REPO_PHOTOS.governorParade, REPO_PHOTOS.emirPalace, REPO_PHOTOS.kurmiMarket, REPO_PHOTOS.kanoAerial]}
        galleryCount={gallery.totalImages}
      />

      {/* ================= DISCOVER KANO ================= */}
      <section className="shell py-16 sm:py-24" aria-labelledby="kano-discover-heading">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <Eyebrow>Discover Kano</Eyebrow>
            <h2 id="kano-discover-heading" className="mt-3 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl lg:text-5xl">
              The History, Commerce & Culture of Kano
            </h2>
          </div>
          <Link href="/kano" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            Open Kano Monograph <LuArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {discoverCards.map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-surface-muted">
                <img
                  src={c.image.src}
                  alt={c.image.alt}
                  width={c.image.width}
                  height={c.image.height}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none"
                />
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-brass-ink">{c.tag}</span>
                <h3 className="mt-2 font-serif text-2xl font-semibold text-ink group-hover:text-brand">{c.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted line-clamp-4">{c.excerpt}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-semibold text-brand">
                  Read Chapter <LuArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Chapter links row */}
        <div className="mt-10 flex flex-wrap gap-2">
          {KANO_CHAPTERS.map((ch) => (
            <Link
              key={ch.key}
              href={ch.href}
              className="inline-flex min-h-[40px] items-center rounded-full border border-line bg-surface px-4 text-xs font-medium text-muted transition-colors hover:border-brand hover:text-brand"
            >
              {ch.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
