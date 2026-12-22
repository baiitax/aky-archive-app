import Link from 'next/link';
import { LuArrowUpRight, LuMapPin, LuMail, LuPhone, LuClock, LuShieldCheck } from 'react-icons/lu';
import { BRAND, KANO_CHAPTERS } from '@/lib/brand';
import { FOOTER_CONTENT, CONTACT_CONTENT, SITE_META } from '@/lib/legacy-content/site';
import { GOVERNOR_PROFILE_DATA } from '@/lib/legacy-content/governor';

export function SiteFooter() {
  const exploreLinks = [
    { label: 'Projects', href: '/projects' },
    { label: 'News', href: '/news' },
    { label: 'Press Releases', href: '/press-releases' },
    { label: 'Council Meetings', href: '/council-meetings' },
    { label: 'Weekly Recap', href: '/weekly-recap' },
    { label: 'Photo Gallery', href: '/governors-gallery' },
    { label: 'Video Archive', href: '/video-gallery' },
  ];

  const govLinks = [
    { label: 'Meet The Governor', href: '/meet-the-governor' },
    { label: 'Governor Visitations', href: '/governor-visitations' },
    { label: "Governor's Daily Routine", href: '/governors-routine' },
    { label: 'At a Glance', href: '/#at-a-glance' },
    { label: 'Search Archive', href: '/search' },
  ];

  const handleLabels = ['X (Twitter)', 'Facebook', 'Instagram'];

  return (
    <footer className="border-t-4 border-[#0B4D32] bg-[#090D16] text-[#F4F1EA] no-print" aria-label="Site footer">
      <div className="shell py-14 sm:py-20">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Col 1 — Official brand */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-3.5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white p-1">
                <img src={BRAND.crest} alt="Kano State Government Coat of Arms" width={56} height={56} className="h-full w-full object-contain" />
              </span>
              <span>
                <span className="block font-serif text-xl font-semibold tracking-tight text-white">the AKY ARCHIVE</span>
                <span className="mt-1 block font-mono text-[10px] tracking-[0.14em] uppercase text-[#C49B47]">
                  Governor Abba K. Yusuf
                </span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-slate-300">{SITE_META.description}</p>
            <div className="mt-6">
              <p className="font-mono text-[11px] font-semibold tracking-[0.12em] uppercase text-[#C49B47]">
                {GOVERNOR_PROFILE_DATA.handlesLabel}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {GOVERNOR_PROFILE_DATA.handles.map((h, idx) => (
                  <a
                    key={h.href}
                    href={h.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-medium text-white transition-colors hover:bg-white/10"
                  >
                    {handleLabels[idx] || h.href}
                    <LuArrowUpRight className="h-3.5 w-3.5 text-[#C49B47]" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Col 2 — Explore */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-white">Archive</h3>
            <ul className="mt-4 space-y-0.5 text-sm text-slate-300">
              {exploreLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3 — Governance & Kano */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-white">Governance & Kano</h3>
            <ul className="mt-4 space-y-0.5 text-sm text-slate-300">
              {govLinks.map((l) => (
                <li key={`${l.href}-${l.label}`}>
                  <Link href={l.href} className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
              {KANO_CHAPTERS.map((c) => (
                <li key={c.key}>
                  <Link href={c.href} className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4 — Official contact */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-xs font-semibold tracking-[0.14em] uppercase text-white">Contact</h3>
            <ul className="mt-4 space-y-3.5 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <LuMapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C49B47]" aria-hidden="true" />
                <span>
                  {FOOTER_CONTENT.addressLine1}
                  <br />
                  {FOOTER_CONTENT.addressLine2}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <LuPhone className="mt-0.5 h-4 w-4 shrink-0 text-[#C49B47]" aria-hidden="true" />
                <span>
                  {FOOTER_CONTENT.phoneLabel}{' '}
                  <a href={`tel:${FOOTER_CONTENT.phone.replace(/\s+/g, '')}`} className="inline-flex min-h-[44px] items-center text-white hover:underline">
                    {FOOTER_CONTENT.phone}
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <LuMail className="mt-0.5 h-4 w-4 shrink-0 text-[#C49B47]" aria-hidden="true" />
                <span>
                  {FOOTER_CONTENT.emailLabel}{' '}
                  <a href={`mailto:${FOOTER_CONTENT.email}`} className="inline-flex min-h-[44px] items-center text-white hover:underline">
                    {FOOTER_CONTENT.email}
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <LuClock className="mt-0.5 h-4 w-4 shrink-0 text-[#C49B47]" aria-hidden="true" />
                <span>
                  <span className="block font-semibold text-white">{CONTACT_CONTENT.cards[3].title}</span>
                  {CONTACT_CONTENT.cards[3].text}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Verbatim legacy attribution bar */}
        <div className="mt-12 border-t border-white/10 pt-7 text-xs text-slate-300">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{FOOTER_CONTENT.copyrightLead}</span>
              <strong className="font-semibold text-white">{FOOTER_CONTENT.copyrightStrong}</strong>
              <span>{FOOTER_CONTENT.copyrightTail}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <p className="flex flex-wrap items-center gap-x-2">
                <span className="text-slate-400">{FOOTER_CONTENT.headings[0]}</span>
                <span className="font-semibold text-white">{FOOTER_CONTENT.headings[1]}</span>
                <span className="font-mono text-[10px] tracking-wider text-[#C49B47]">{FOOTER_CONTENT.headings[2]}</span>
              </p>
              <p>
                <span className="text-slate-400">{FOOTER_CONTENT.designedBy}</span>
                <a
                  href={FOOTER_CONTENT.designerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-white underline-offset-4 hover:underline"
                >
                  {FOOTER_CONTENT.designerName}
                </a>
              </p>
              <Link
                href="/admin/login"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-[#C49B47]/60 hover:text-white"
              >
                <LuShieldCheck className="h-3.5 w-3.5 text-[#C49B47]" aria-hidden="true" />
                <span>Admin Login</span>
                <LuArrowUpRight className="h-3 w-3 text-[#C49B47]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
