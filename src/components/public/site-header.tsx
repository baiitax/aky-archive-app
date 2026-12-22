'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LuSearch, LuSun, LuMoon, LuMenu, LuX, LuChevronDown, LuChevronRight,
  LuFolderKanban, LuNewspaper, LuMegaphone, LuLandmark, LuMapPin, LuCalendarClock,
  LuBookOpen, LuImages, LuVideo, LuGlobe, LuArrowUpRight,
} from 'react-icons/lu';
import { useTheme } from '@/components/providers/theme-provider';
import { useCommandPalette } from '@/components/command/command-palette';
import { BRAND, KANO_CHAPTERS } from '@/lib/brand';

interface DropdownItem {
  label: string;
  href: string;
  desc?: string;
  icon?: ReactNode;
}
import type { ReactNode } from 'react';

function DropdownLinkItem({ item }: { item: DropdownItem }) {
  const isMega = Boolean(item.desc);
  return (
    <DropdownMenu.Item asChild>
      <Link
        href={item.href}
        className={`flex items-start gap-3 rounded-lg px-3 py-2.5 outline-none transition-colors focus:bg-brand-tint focus:text-brand cursor-pointer ${
          isMega ? '' : 'items-center'
        }`}
      >
        {item.icon ? (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand">
            {item.icon}
          </span>
        ) : null}
        <span className="min-w-0">
          <span className={`block font-medium text-ink ${isMega ? 'text-sm' : 'text-sm'}`}>{item.label}</span>
          {item.desc ? <span className="mt-0.5 block text-xs leading-relaxed text-muted">{item.desc}</span> : null}
        </span>
      </Link>
    </DropdownMenu.Item>
  );
}

const NEWS_PRESS_ITEMS: DropdownItem[] = [
  { label: 'News & Articles', href: '/news', icon: <LuNewspaper className="h-4 w-4" /> },
  { label: 'Press Releases', href: '/press-releases', icon: <LuMegaphone className="h-4 w-4" /> },
];

const GOV_ITEMS: DropdownItem[] = [
  { label: 'Council Meetings', href: '/council-meetings', desc: 'Executive Council records & proceedings', icon: <LuLandmark className="h-4 w-4" /> },
  { label: 'Visitations', href: '/governor-visitations', desc: 'Official inspections across Kano State', icon: <LuMapPin className="h-4 w-4" /> },
  { label: 'Routine', href: '/governors-routine', desc: "Governor's scheduled official calendar", icon: <LuCalendarClock className="h-4 w-4" /> },
  { label: 'Weekly Recap', href: '/weekly-recap', desc: 'Weekly briefings & published activities', icon: <LuBookOpen className="h-4 w-4" /> },
];

const MEDIA_ITEMS: DropdownItem[] = [
  { label: 'Photos', href: '/governors-gallery', desc: 'Governor’s photographic catalogue', icon: <LuImages className="h-4 w-4" /> },
  { label: 'Videos', href: '/video-gallery', desc: 'Cinematic video theater', icon: <LuVideo className="h-4 w-4" /> },
];

const ABOUT_KANO_ITEMS: DropdownItem[] = [
  { label: 'Discover Kano Overview', href: '/kano', icon: <LuGlobe className="h-4 w-4" /> },
  ...KANO_CHAPTERS.map((c) => ({ label: c.label, href: c.href })),
  { label: 'Meet The Governor', href: '/meet-the-governor', icon: <LuLandmark className="h-4 w-4" /> },
];

export function SiteHeader() {
  const pathname = usePathname() || '/';
  const { theme, toggleTheme } = useTheme();
  const { openPalette } = useCommandPalette();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>('governance');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  const groupActive = (paths: string[]) => paths.some((p) => isActive(p));

  const openSearchFromMobile = () => {
    setMobileOpen(false);
    setTimeout(() => openPalette(), 120);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 motion-reduce:transition-none ${
        scrolled ? 'bg-[var(--glass-bg)] backdrop-blur-md shadow-[0_6px_28px_-20px_rgba(11,77,50,0.3)]' : 'bg-[var(--glass-bg)] backdrop-blur-md'
      } border-b border-line`}
    >
      <div className="h-[3px] w-full bg-[#0B4D32]" aria-hidden="true">
        <div className="h-full w-24 bg-brass" />
      </div>

      <div className="shell">
        <div
          className={`flex items-center justify-between gap-2 transition-all duration-300 sm:gap-4 ${
            scrolled ? 'py-2' : 'py-2.5 sm:py-3.5'
          }`}
        >
          {/* Official brand lockup */}
          <Link
            href="/"
            className="group flex min-w-0 items-center gap-2.5 rounded-lg py-1 focus-visible:outline-offset-4 sm:gap-3"
            aria-label="AKY Archive — Home"
          >
            <span
              className={`flex shrink-0 items-center justify-center rounded-full bg-white shadow-xs ring-1 ring-line transition-all duration-300 ${
                scrolled ? 'h-9 w-9 p-0.5' : 'h-11 w-11 p-0.5 sm:h-12 sm:w-12'
              }`}
            >
              <img
                src={BRAND.crest}
                alt=""
                width={BRAND.crestW}
                height={BRAND.crestH}
                className="h-full w-full object-contain"
              />
            </span>
            <span className="flex min-w-0 flex-col leading-none">
              <span className="truncate font-serif text-[15px] font-semibold tracking-tight text-ink sm:text-xl">
                the <span className="text-[#0B4D32] dark:text-[#6EE7B7]">AKY</span> ARCHIVE
              </span>
              <span className="mt-1 hidden truncate font-mono text-[10px] tracking-[0.08em] uppercase text-muted-strong sm:block">
                Governor Abba K. Yusuf
              </span>
            </span>
          </Link>

          {/* Desktop nav (xl and up so 1024px never crowds or overflows) */}
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Primary">
            <Link
              href="/projects"
              className={`relative rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                isActive('/projects') ? 'text-brand' : 'text-ink hover:text-brand'
              }`}
            >
              Projects
              {isActive('/projects') ? (
                <motion.span
                  layoutId="public-nav-underline"
                  className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-brass"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              ) : null}
            </Link>

            {[
              {
                label: 'News & Press',
                items: NEWS_PRESS_ITEMS,
                active: groupActive(['/news', '/press-releases']),
                mega: false,
              },
              {
                label: 'Governance',
                items: GOV_ITEMS,
                active: groupActive(['/council-meetings', '/governor-visitations', '/governors-routine', '/weekly-recap']),
                mega: true,
              },
              {
                label: 'Media',
                items: MEDIA_ITEMS,
                active: groupActive(['/governors-gallery', '/video-gallery']),
                mega: false,
              },
              {
                label: 'About Kano',
                items: ABOUT_KANO_ITEMS,
                active: groupActive(['/kano', '/meet-the-governor', '/about-kano', '/historical-background', '/local-government-areas', '/economy-and-investment', '/culture-and-tourism']),
                mega: false,
              },
            ].map((group) => (
              <DropdownMenu.Root key={group.label}>
                <DropdownMenu.Trigger
                  className={`relative inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
                    group.active ? 'text-brand' : 'text-ink hover:text-brand'
                  }`}
                >
                  {group.label}
                  <LuChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                  {group.active ? (
                    <motion.span
                      layoutId="public-nav-underline"
                      className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-brass"
                    />
                  ) : null}
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="start"
                    sideOffset={14}
                    className={`z-[90] rounded-2xl border border-line bg-surface p-2.5 shadow-xl ${
                      group.mega ? 'w-[480px] max-w-[calc(100vw-2rem)]' : 'w-64'
                    }`}
                  >
                    <div className={group.mega ? 'grid grid-cols-2 gap-1' : 'grid grid-cols-1 gap-0.5'}>
                      {group.items.map((item) => (
                        <DropdownLinkItem key={`${item.href}-${item.label}`} item={item} />
                      ))}
                    </div>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            ))}
          </nav>

          {/* Action controls */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => openPalette()}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-2.5 text-sm font-medium text-muted transition-colors hover:border-brand hover:text-brand sm:px-3.5 sm:pr-2.5"
              aria-label="Search archive (Command K or slash)"
            >
              <LuSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden text-xs font-medium sm:inline">Search</span>
              <kbd className="hidden rounded border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-strong md:inline">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-muted hover:text-ink"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <LuSun className="h-[18px] w-[18px]" /> : <LuMoon className="h-[18px] w-[18px]" />}
            </button>

            <Link
              href="/contact"
              className={`hidden items-center justify-center rounded-lg bg-[#0B4D32] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#083A25] xl:inline-flex ${
                scrolled ? 'h-9' : 'h-10'
              }`}
            >
              Contact
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink transition-colors hover:bg-surface-muted xl:hidden"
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
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
              <div className="flex items-center gap-3">
                <img src={BRAND.crest} alt="" width={44} height={44} className="h-10 w-10 rounded-full object-contain" />
                <Dialog.Title className="font-serif text-lg font-semibold text-ink">AKY Archive</Dialog.Title>
              </div>
              <Dialog.Close
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-surface-muted"
                aria-label="Close navigation menu"
              >
                <LuX className="h-5 w-5" />
              </Dialog.Close>
            </div>

            <Dialog.Description className="sr-only">
              Primary navigation links for the AKY Archive — projects, news, governance, media, and Kano heritage.
            </Dialog.Description>

            <div className="border-b border-line px-4 py-3">
              <button
                type="button"
                onClick={openSearchFromMobile}
                className="flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl bg-brand-tint px-4 text-sm font-semibold text-brand"
              >
                <span className="flex items-center gap-2.5">
                  <LuSearch className="h-4 w-4" /> Search the Archive
                </span>
                <span className="font-mono text-[11px]">⌘K</span>
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-3" aria-label="Mobile primary">
              <Link
                href="/projects"
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[48px] items-center justify-between rounded-xl px-4 text-[15px] font-semibold ${
                  isActive('/projects') ? 'bg-brand-tint text-brand' : 'text-ink hover:bg-surface-muted'
                }`}
              >
                Projects <LuFolderKanban className="h-4 w-4 opacity-70" />
              </Link>

              {[
                { id: 'news', label: 'News & Press', items: NEWS_PRESS_ITEMS },
                { id: 'governance', label: 'Governance', items: GOV_ITEMS },
                { id: 'media', label: 'Media', items: MEDIA_ITEMS },
                { id: 'kano', label: 'About Kano', items: ABOUT_KANO_ITEMS },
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
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="mt-3 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0B4D32] px-4 text-sm font-semibold text-white hover:bg-[#083A25]"
              >
                Contact Archive Office <LuArrowUpRight className="h-4 w-4" />
              </Link>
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
