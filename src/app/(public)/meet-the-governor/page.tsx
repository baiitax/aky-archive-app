import Link from 'next/link';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { JsonLd as SeoJsonLd } from '@/components/seo/JsonLd';
import { LuArrowUpRight, LuCheck, LuCalendarDays, LuFolderKanban, LuImages } from 'react-icons/lu';
import { getGovernorProfileViewData } from '@/lib/data/public';
import { GOVERNOR_PROFILE_DATA, GOVERNOR_PRIORITIES } from '@/lib/legacy-content/governor';
import { REPO_PHOTOS } from '@/lib/brand';
import { Eyebrow } from '@/components/ui/display';
import { SafeRichHtml, JsonLd } from '@/components/public/safe-rich-html';
import { TrackPageVisit } from '@/components/public/track-visit';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Meet the Governor',
  description: 'Official biography, mandate, and key development priorities of His Excellency Abba Kabir Yusuf, Executive Governor of Kano State.',
  path: '/meet-the-governor',
});

function handleLabel(className: string, href: string): string {
  const c = className.toLowerCase();
  if (c.includes('twitter')) return 'X (Twitter)';
  if (c.includes('facebook')) return 'Facebook';
  if (c.includes('instagram')) return 'Instagram';
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch {
    return 'Official Page';
  }
}

export default async function MeetTheGovernorPage() {
  const profile = await getGovernorProfileViewData();
  const portrait = profile.profileImageUrl;

  const ldJson: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.title,
    worksFor: { '@type': 'GovernmentOrganization', name: 'Government of Kano State' },
  };

  return (
    <div>
      <SeoJsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Meet the Governor', path: '/meet-the-governor' }])} />
      <JsonLd data={ldJson} />
      <TrackPageVisit slug="meet-the-governor" />

      {/* Portrait editorial hero */}
      <section className="border-b border-line bg-surface">
        <div className="shell pt-10 pb-16 sm:pt-14 sm:pb-20">
          <Eyebrow>Office of the Governor</Eyebrow>
          <div className="mt-8 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <h1 className="font-serif text-4xl font-medium leading-[1.05] tracking-tight text-ink sm:text-6xl">
                {GOVERNOR_PROFILE_DATA.pageH1}
              </h1>
              <p className="mt-5 font-serif text-2xl italic text-muted sm:text-3xl">{profile.name}</p>
              <p className="mt-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand">{profile.title}</p>
              <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted sm:text-base">{GOVERNOR_PROFILE_DATA.pageIntro}</p>

              <div className="mt-8">
                <p className="font-mono text-xs uppercase tracking-wider text-muted">{GOVERNOR_PROFILE_DATA.handlesLabel}</p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {GOVERNOR_PROFILE_DATA.handles.map((h) => (
                    <a
                      key={h.href}
                      href={h.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                    >
                      {handleLabel(h.className, h.href)}
                      <LuArrowUpRight className="h-3.5 w-3.5 text-brand" />
                    </a>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/governors-routine" className="btn-primary text-xs">
                  <LuCalendarDays className="h-4 w-4" /> Governor’s Routine
                </Link>
                <Link href="/projects" className="btn-secondary text-xs">
                  <LuFolderKanban className="h-4 w-4 text-brand" /> Projects Tracker
                </Link>
              </div>
            </div>

            <figure className="lg:col-span-5">
              <div className="mx-auto max-w-[460px] overflow-hidden rounded-3xl border border-line bg-surface-muted shadow-sm">
                {portrait ? (
                  <img
                    src={portrait}
                    alt={REPO_PHOTOS.governorPortrait.alt}
                    width={profile.imageWidth}
                    height={profile.imageHeight}
                    className="aspect-[918/980] w-full bg-surface-muted object-contain"
                  />
                ) : (
                  <div className="flex aspect-square items-center justify-center p-8 text-center font-serif text-2xl text-muted">
                    {profile.name}
                  </div>
                )}
              </div>
              <figcaption className="mt-3 text-center font-mono text-xs text-muted">
                {profile.name} · {profile.title}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <div className="shell py-12 sm:py-16">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section aria-labelledby="bio-h">
              <h2 id="bio-h" className="font-serif text-3xl font-semibold text-ink sm:text-4xl">{GOVERNOR_PROFILE_DATA.biographyHeading}</h2>
              <div className="mt-6">
                <SafeRichHtml html={profile.biographyHtml || GOVERNOR_PROFILE_DATA.biographyHtml} className="editorial-body measure" />
              </div>
            </section>

            <section className="mt-14 border-t border-line pt-12" aria-labelledby="prio-h">
              <h2 id="prio-h" className="font-serif text-3xl font-semibold text-ink sm:text-4xl">{GOVERNOR_PROFILE_DATA.prioritiesHeading}</h2>
              {profile.prioritiesHtml ? (
                <SafeRichHtml html={profile.prioritiesHtml} className="editorial-body mt-6" />
              ) : (
                <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {GOVERNOR_PRIORITIES.map((p) => (
                    <li key={p} className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
                        <LuCheck className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-sm leading-relaxed text-ink">{p}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <figure className="overflow-hidden rounded-2xl border border-line bg-surface-muted">
              <img
                src={REPO_PHOTOS.governorParade.src}
                alt={REPO_PHOTOS.governorParade.alt}
                width={REPO_PHOTOS.governorParade.width}
                height={REPO_PHOTOS.governorParade.height}
                className="aspect-[4/3] w-full bg-surface-muted object-contain"
              />
              <figcaption className="bg-surface px-5 py-4 text-xs leading-relaxed text-muted">
                {REPO_PHOTOS.governorParade.caption}
              </figcaption>
            </figure>

            <div className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">From the Archive</h2>
              <div className="mt-4 space-y-2">
                <Link href="/governors-gallery" className="flex min-h-[44px] items-center justify-between rounded-lg px-2 text-sm text-muted hover:bg-surface-muted hover:text-brand">
                  <span className="flex items-center gap-2"><LuImages className="h-4 w-4 text-brand" /> Governor’s Gallery</span>
                  <LuArrowUpRight className="h-4 w-4" />
                </Link>
                <Link href="/council-meetings" className="flex min-h-[44px] items-center justify-between rounded-lg px-2 text-sm text-muted hover:bg-surface-muted hover:text-brand">
                  <span className="flex items-center gap-2"><LuFolderKanban className="h-4 w-4 text-brand" /> Council Meetings</span>
                  <LuArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
