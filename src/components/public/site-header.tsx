'use client';

import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LuSearch, LuSun, LuMoon, LuMenu, LuX, LuChevronDown, LuChevronRight,
  LuFolderKanban, LuLandmark, LuMapPin, LuCalendarClock, LuBookOpen,
  LuImages, LuVideo, LuGlobe, LuMail, LuArrowUpRight,
} from 'react-icons/lu';
import { useTheme } from '@/components/providers/theme-provider';
import { useCommandPalette } from '@/components/command/command-palette';
import { BRAND } from '@/lib/brand';

interface NavChildItem {
  label: string;
  href: string;
  desc?: string;
  icon?: ReactNode;
}

function DesktopDropdownItem({ item }: { item: NavChildItem }) {
  const hasDesc = Boolean(item.desc);
  return (
    <DropdownMenu.Item asChild>
      <Link
        href={item.href}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink outline-none transition-colors hover:bg-brand-tint hover:text-brand focus:bg-brand-tint focus:text-brand ${hasDesc ? 'py-2.5' : 'min-h-[44px]'}`}
      >
        {item.icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
            {item.icon}
          </span>
        ) : null}
        <span className="min-w-0">
          <span className="block font-medium text-ink">{item.label}</span>
          {item.desc ? <span className="mt-0.5 block text-xs leading-snug text-muted">{item.desc}</span> : null}
        </span>
      </Link>
    </DropdownMenu.Item>
  );
}

const GOVERNANCE_ITEMS: NavChildItem[] = [
  { label: 'Council', href: '/council-meetings', desc: 'Executive Council meeting records & proceedings', icon: <LuLandmark className="h-4 w-4" /> },
  { label: 'Visitations', href: '/governor-visitations', desc: 'Official inspections & field engagements', icon: <LuMapPin className="h-4 w-4" /> },
  { label: 'Routine', href: '/governors-routine', desc: "Governor's scheduled official calendar", icon: <LuCalendarClock className="h-4 w-4" /> },
  { label: 'Weekly Recap', href: '/weekly-recap', desc: 'Weekly briefings & published activities', icon: <LuBookOpen className="h-4 w-4" /> },
];

const MEDIA_ITEMS: NavChildItem[] = [
  { label: 'Photo Gallery', href: '/governors-gallery', desc: 'Governor’s photographic catalogue', icon: <LuImages className="h-4 w-4" /> },
  { label: 'Video Archive', href: '/video-gallery', desc: 'Official video cinema & recordings', icon: <LuVideo className="h-4 w-4" /> },
];

const KANO_DRAWER_ITEMS: NavChildItem[] = [
  { label: 'About Kano State', href: '/kano/about-kano' },
  { label: 'Historical Background', href: '/kano/historical-background' },
  { label: 'Local Government Areas', href: '/kano/local-government-areas' },
  { label: 'Economy & Investment', href: '/kano/economy-and-investment' },
  { label: 'Culture & Tourism', href: '/kano/culture-and-tourism' },
];

export function SiteHeader() {
  const pathname = usePathname() || '/';
  const { theme, toggleTheme } = useTheme();
  const { openPalette } = useCommandPalette();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>('governance');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const groupActive = (paths: string[]) => paths.some((p) => isActive(p));

  const navLinkClass = (active: boolean) =>
    `relative inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
      active ? 'text-brand' : 'text-ink hover:text-brand'
    }`;

  const openSearchFromMobile = () => {
    setMobileOpen(false);
    window.setTimeout(() => openPalette(), 80);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b border-line transition-all duration-300 motion-reduce:transition-none ${
        scrolled
          ? 'bg-[var(--glass-bg)] shadow-[0_8px_24px_-20px_rgba(11,77,50,0.35)] backdrop-blur-md supports-[backdrop-filter]:bg-[var(--glass-bg)]'
          : 'bg-[var(--glass-bg)]/85 backdrop-blur-sm'
      }`}
    >
      <div className="shell">
        <div
          className={`flex items-center justify-between gap-2 transition-all duration-300 motion-reduce:transition-none ${
            scrolled ? 'py-1.5' : 'py-2.5'
          }`}
        >
          {/* Brand lockup — crest uncropped in white circular badge */}
          <Link
            href="/"
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-lg py-1 focus-visible:outline-offset-4 sm:gap-3"
            aria-label="AKY Archive — Home"
          >
            <span
              className={`flex shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-line transition-all duration-300 motion-reduce:transition-none ${
                scrolled ? 'h-9 w-9 p-0.5' : 'h-10 w-10 p-0.5 sm:h-11 sm:w-11'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={BRAND.crest}
                alt=""
                width={BRAND.crestW}
                height={BRAND.crestH}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate font-serif text-[14px] font-semibold tracking-tight text-ink min-[380px]:text-[15px] sm:text-lg">
                the <span className="text-[#0B4D32] dark:text-[#6EE7B7]">AKY</span> ARCHIVE
              </span>
              <span className="mt-0.5 hidden truncate font-mono text-[10px] tracking-[0.06em] uppercase text-muted-strong min-[420px]:block">
                Governor Abba K. Yusuf
              </span>
            </span>
          </Link>

          {/* Desktop navigation — exact Spec A order */}
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Primary">
            <Link href="/" className={navLinkClass(pathname === '/')}>
              Home
            </Link>
            <Link href="/projects" className={navLinkClass(isActive('/projects'))}>
              Projects
            </Link>
            <Link href="/news" className={navLinkClass(groupActive(['/news', '/press-releases']))}>
              News &amp; Press
            </Link>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger
                className={`relative inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
                  groupActive(['/council-meetings', '/governor-visitations', '/governors-routine', '/weekly-recap'])
                    ? 'text-brand'
                    : 'text-ink hover:text-brand'
                }`}
              >
                Governance
                <LuChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
              </DropdownMenu.Trigger>
              <DropdownMenu.Content
                align="start"
                sideOffset={10}
                className="z-[90] w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface p-2 shadow-xl outline-none"
              >
                {GOVERNANCE_ITEMS.map((item) => (
                  <DesktopDropdownItem key={item.href} item={item} />
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Root>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger
                className={`relative inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
                  groupActive(['/governors-gallery', '/video-gallery']) ? 'text-brand' : 'text-ink hover:text-brand'
                }`}
              >
                Media
                <LuChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
              </DropdownMenu.Trigger>
              <DropdownMenu.Content
                align="start"
                sideOffset={10}
                className="z-[90] w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface p-2 shadow-xl outline-none"
              >
                {MEDIA_ITEMS.map((item) => (
                  <DesktopDropdownItem key={item.href} item={item} />
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Root>

            <Link href="/kano" className={navLinkClass(isActive('/kano'))}>
              Discover Kano
            </Link>

            <Link
              href="/contact"
              className="ml-1.5 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0B4D32] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#083A25]"
            >
              Contact
            </Link>
          </nav>

          {/* Action controls — all >= 44px touch targets */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => openPalette()}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-3 text-sm font-medium text-muted transition-colors hover:border-brand hover:text-brand sm:px-3.5"
              aria-label="Search ⌘K"
            >
              <LuSearch className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <span className="hidden text-xs font-medium sm:inline">Search</span>
              <kbd className="hidden rounded border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-strong sm:inline">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-ink"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <LuSun className="h-[18px] w-[18px]" /> : <LuMoon className="h-[18px] w-[18px]" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ink transition-colors hover:bg-surface-muted xl:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <LuMenu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & tablet full-height slide-over drawer */}
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[100] bg-[#0F172A]/55 xl:hidden" />
          <Dialog.Content
            className="fixed inset-y-0 right-0 z-[105] flex h-dvh w-[min(92vw,420px)] flex-col border-l border-line bg-surface shadow-2xl focus:outline-none xl:hidden"
            aria-describedby={undefined}
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={BRAND.crest} alt="" width={44} height={44} className="h-10 w-10 rounded-full bg-white object-contain" />
                <Dialog.Title className="font-serif text-lg font-semibold text-ink">AKY Archive</Dialog.Title>
              </div>
              <Dialog.Close
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-surface-muted"
                aria-label="Close navigation menu"
              >
                <LuX className="h-5 w-5" />
              </Dialog.Close>
            </div>

            <div className="border-b border-line px-4 py-3">
              <button
                type="button"
                onClick={openSearchFromMobile}
                className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl bg-brand-tint px-4 text-sm font-semibold text-brand"
              >
                <span className="flex items-center gap-2.5">
                  <LuSearch className="h-4 w-4" aria-hidden="true" /> Search ⌘K
                </span>
                <span className="font-mono text-[11px]">⌘K</span>
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-3" aria-label="Mobile primary">
              {[
                { href: '/', label: 'Home', exact: true },
                { href: '/projects', label: 'Projects', exact: false },
                { href: '/news', label: 'News & Press', exact: false },
                { href: '/press-releases', label: 'Press Releases', exact: false },
              ].map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[48px] items-center justify-between rounded-xl px-4 text-[15px] font-semibold ${
                    (link.exact ? pathname === link.href : isActive(link.href)) ? 'bg-brand-tint text-brand' : 'text-ink hover:bg-surface-muted'
                  }`}
                >
                  {link.label}
                  <LuChevronRight className="h-4 w-4 opacity-60" aria-hidden="true" />
                </Link>
              ))}

              {/* Governance accordion */}
              {[
                { id: 'governance', label: 'Governance', items: GOVERNANCE_ITEMS },
                { id: 'media', label: 'Media', items: MEDIA_ITEMS },
                { id: 'kano', label: 'Kano Chapters', items: KANO_DRAWER_ITEMS },
              ].map((section) => {
                const open = openAccordion === section.id;
                return (
                  <div key={section.id} className="mt-1">
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(open ? null : section.id)}
                      aria-expanded={open}
                      className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 text-[15px] font-semibold text-ink hover:bg-surface-muted"
                    >
                      {section.label}
                      <LuChevronDown
                        className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {open ? (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="ml-3 space-y-0.5 border-l border-line py-1 pl-3">
                            {section.items.map((it) => (
                              <Link
                                key={`${section.id}-${it.href}-${it.label}`}
                                href={it.href}
                                onClick={() => setMobileOpen(false)}
                                className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
                                  pathname === it.href ? 'font-semibold text-brand' : 'font-medium text-muted hover:text-ink'
                                }`}
                              >
                                <span>{it.label}</span>
                                <LuChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                              </Link>
                            ))}
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              })}

              <Link
                href="/kano"
                onClick={() => setMobileOpen(false)}
                className={`mt-1 flex min-h-[48px] items-center justify-between rounded-xl px-4 text-[15px] font-semibold ${
                  pathname === '/kano' ? 'bg-brand-tint text-brand' : 'text-ink hover:bg-surface-muted'
                }`}
              >
                <span className="flex items-center gap-2">
                  <LuGlobe className="h-4 w-4 text-brand" aria-hidden="true" /> Discover Kano
                </span>
                <LuChevronRight className="h-4 w-4 opacity-60" aria-hidden="true" />
              </Link>

              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="mt-3 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B4D32] px-4 text-sm font-semibold text-white hover:bg-[#083A25]"
              >
                <LuMail className="h-4 w-4" aria-hidden="true" /> Contact <LuArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <p className="mt-3 flex items-center gap-1.5 px-4 font-mono text-[11px] text-muted">
                <LuFolderKanban className="h-3.5 w-3.5 text-brand" aria-hidden="true" /> Official Digital Archive of Kano State
              </p>
            </nav>

            <div className="border-t border-line bg-surface-muted px-4 py-3 text-xs text-muted">
              <p className="font-semibold text-ink">{BRAND.authority}</p>
              <p className="mt-0.5">Kano State Government House, Kano, Nigeria</p>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
