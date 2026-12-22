'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import {
  LuSearch, LuFolderKanban, LuNewspaper, LuMegaphone, LuLandmark, LuMapPin, LuCalendarClock,
  LuImages, LuVideo, LuBookOpen, LuMail, LuLayoutDashboard, LuFilePlus2, LuUsers, LuHistory,
  LuShieldCheck, LuSettings, LuPlus, LuBuilding2, LuInfo, LuIdCard, LuChartBar, LuUserRound, LuCornerDownLeft, LuArrowRight, LuLoader, LuClock, LuGlobe, LuArrowUpRight,
} from 'react-icons/lu';
import { paletteSearchAction } from '@/app/actions/search-actions';
import type { ArchiveSearchHit } from '@/lib/data/search';

const RECENT_KEY = 'aky-recent-searches';

export function readRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string').slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function pushRecentSearch(q: string) {
  const clean = q.trim();
  if (!clean || typeof window === 'undefined') return;
  try {
    const next = [clean, ...readRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage failures
  }
}

interface PaletteContextValue {
  isOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;
  setOpen: (open: boolean) => void;
}

const PaletteContext = createContext<PaletteContextValue>({
  isOpen: false,
  openPalette: () => undefined,
  closePalette: () => undefined,
  setOpen: () => undefined,
});

export function useCommandPalette() {
  return useContext(PaletteContext);
}

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const openPalette = useCallback(() => setOpen(true), []);
  const closePalette = useCallback(() => setOpen(false), []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const t = e.target as HTMLElement | null;
        const tag = t?.tagName;
        const editable = t?.isContentEditable;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || editable) return;
        const anyDialogOpen = Boolean(document.querySelector('[data-state="open"][role="dialog"]'));
        if (anyDialogOpen) return;
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    window.addEventListener('aky:open-command', openPalette);
    return () => window.removeEventListener('aky:open-command', openPalette);
  }, [openPalette]);

  const value = useMemo(() => ({ isOpen, openPalette, closePalette, setOpen }), [isOpen, openPalette, closePalette]);
  return (
    <PaletteContext.Provider value={value}>
      {children}
      <CommandPaletteDialog />
    </PaletteContext.Provider>
  );
}

interface NavEntry {
  label: string;
  href: string;
  group: string;
  icon: ReactNode;
  keywords?: string;
}

const PUBLIC_NAV: NavEntry[] = [
  { label: 'Projects Tracker', href: '/projects', group: 'Explore Archive', icon: <LuFolderKanban className="h-4 w-4" />, keywords: 'projects works ministries' },
  { label: 'News & Articles', href: '/news', group: 'Explore Archive', icon: <LuNewspaper className="h-4 w-4" />, keywords: 'news articles stories' },
  { label: 'Press Releases', href: '/press-releases', group: 'Explore Archive', icon: <LuMegaphone className="h-4 w-4" />, keywords: 'press media statements official' },
  { label: 'Council Meetings', href: '/council-meetings', group: 'Governance', icon: <LuLandmark className="h-4 w-4" />, keywords: 'exco executive council meetings' },
  { label: 'Governor Visitations', href: '/governor-visitations', group: 'Governance', icon: <LuMapPin className="h-4 w-4" />, keywords: 'visits inspections visits' },
  { label: "Governor's Daily Routine", href: '/governors-routine', group: 'Governance', icon: <LuCalendarClock className="h-4 w-4" />, keywords: 'routine calendar schedule' },
  { label: 'Weekly Recap', href: '/weekly-recap', group: 'Governance', icon: <LuBookOpen className="h-4 w-4" />, keywords: 'weekly summary recap briefing' },
  { label: 'Photo Gallery', href: '/governors-gallery', group: 'Media & Kano', icon: <LuImages className="h-4 w-4" />, keywords: 'photos pictures gallery' },
  { label: 'Video Gallery', href: '/video-gallery', group: 'Media & Kano', icon: <LuVideo className="h-4 w-4" />, keywords: 'videos films recordings' },
  { label: 'Discover Kano', href: '/kano', group: 'Media & Kano', icon: <LuGlobe className="h-4 w-4" />, keywords: 'history economy culture tourism lgas about kano' },
  { label: 'Meet The Governor', href: '/meet-the-governor', group: 'Media & Kano', icon: <LuLandmark className="h-4 w-4" />, keywords: 'abba kabir yusuf biography governor' },
  { label: 'Contact Archive Office', href: '/contact', group: 'Media & Kano', icon: <LuMail className="h-4 w-4" />, keywords: 'feedback contact email message' },
  { label: 'Advanced Search', href: '/search', group: 'Governance', icon: <LuSearch className="h-4 w-4" />, keywords: 'search find query' },
];

const ADMIN_NAV: NavEntry[] = [
  { label: 'Dashboard Overview', href: '/admin', group: 'Modules', icon: <LuLayoutDashboard className="h-4 w-4" /> },
  { label: 'Projects', href: '/admin/projects', group: 'Modules', icon: <LuFolderKanban className="h-4 w-4" /> },
  { label: 'Project Updates', href: '/admin/project-updates', group: 'Modules', icon: <LuHistory className="h-4 w-4" /> },
  { label: 'News Articles', href: '/admin/news', group: 'Modules', icon: <LuNewspaper className="h-4 w-4" /> },
  { label: 'Press Releases', href: '/admin/press-releases', group: 'Modules', icon: <LuMegaphone className="h-4 w-4" /> },
  { label: 'Council Meetings', href: '/admin/council-meetings', group: 'Modules', icon: <LuLandmark className="h-4 w-4" /> },
  { label: 'Governor Visitations', href: '/admin/governor-visitations', group: 'Modules', icon: <LuMapPin className="h-4 w-4" /> },
  { label: 'Governor’s Gallery', href: '/admin/governors-gallery', group: 'Modules', icon: <LuImages className="h-4 w-4" /> },
  { label: 'Video Gallery', href: '/admin/video-gallery', group: 'Modules', icon: <LuVideo className="h-4 w-4" /> },
  { label: 'Daily Routine', href: '/admin/routine', group: 'Modules', icon: <LuCalendarClock className="h-4 w-4" /> },
  { label: 'Weekly Recap', href: '/admin/weekly-recap', group: 'Modules', icon: <LuBookOpen className="h-4 w-4" /> },
  { label: 'Comments Moderation', href: '/admin/comments', group: 'Citizen Desk', icon: <LuShieldCheck className="h-4 w-4" /> },
  { label: 'Contact Messages', href: '/admin/contact-messages', group: 'Citizen Desk', icon: <LuMail className="h-4 w-4" /> },
  { label: 'Users & Roles', href: '/admin/users', group: 'System & Settings', icon: <LuUsers className="h-4 w-4" /> },
  { label: 'Audit Logs', href: '/admin/audit-logs', group: 'System & Settings', icon: <LuHistory className="h-4 w-4" /> },
  { label: 'Site Settings', href: '/admin/settings', group: 'System & Settings', icon: <LuSettings className="h-4 w-4" /> },
  { label: 'Analytics Reports', href: '/admin/analytics', group: 'Modules', icon: <LuChartBar className="h-4 w-4" /> },
  { label: 'Ministries & MDAs', href: '/admin/ministries', group: 'Modules', icon: <LuBuilding2 className="h-4 w-4" /> },
  { label: 'Kano Info Sections', href: '/admin/kano-info', group: 'Modules', icon: <LuInfo className="h-4 w-4" /> },
  { label: 'Governor Profile', href: '/admin/governor-profile', group: 'Modules', icon: <LuIdCard className="h-4 w-4" /> },
  { label: 'My Profile', href: '/admin/profile', group: 'Modules', icon: <LuUserRound className="h-4 w-4" /> },
];

const ADMIN_CREATE: NavEntry[] = [
  { label: '+ New Project', href: '/admin/projects/new', group: 'Quick Create', icon: <LuPlus className="h-4 w-4" />, keywords: 'create add project new' },
  { label: '+ New News Article', href: '/admin/news/new', group: 'Quick Create', icon: <LuFilePlus2 className="h-4 w-4" />, keywords: 'create write add article news new' },
  { label: '+ New Press Release', href: '/admin/press-releases/new', group: 'Quick Create', icon: <LuPlus className="h-4 w-4" />, keywords: 'create add press release new' },
  { label: '+ New Council Meeting', href: '/admin/council-meetings/new', group: 'Quick Create', icon: <LuPlus className="h-4 w-4" />, keywords: 'create add meeting council new' },
  { label: '+ New Gallery Upload', href: '/admin/governors-gallery/new', group: 'Quick Create', icon: <LuImages className="h-4 w-4" />, keywords: 'upload images gallery photos new' },
];

function CommandPaletteDialog() {
  const { isOpen, setOpen } = useCommandPalette();
  const pathname = usePathname();
  const router = useRouter();
  const isAdminScope = Boolean(
    pathname && pathname.startsWith('/admin') &&
      !pathname.startsWith('/admin/login') &&
      !pathname.startsWith('/admin/forgot-password') &&
      !pathname.startsWith('/admin/reset-password')
  );

  const [query, setQuery] = useState('');
  const [searchState, setSearchState] = useState<{ q: string; items: ArchiveSearchHit[] }>({ q: '', items: [] });
  const [recent, setRecent] = useState<string[]>([]);
  const seqRef = useRef(0);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setQuery('');
      setSearchState({ q: '', items: [] });
      setRecent(readRecentSearches());
    }
  }

  const trimmedQ = isAdminScope ? '' : query.trim();

  useEffect(() => {
    if (!trimmedQ) return;
    const seq = ++seqRef.current;
    const timer = setTimeout(async () => {
      try {
        const hits = await paletteSearchAction(trimmedQ);
        if (seq === seqRef.current) setSearchState({ q: trimmedQ, items: hits });
      } catch {
        if (seq === seqRef.current) setSearchState({ q: trimmedQ, items: [] });
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [trimmedQ]);

  const results: ArchiveSearchHit[] = trimmedQ && searchState.q === trimmedQ ? searchState.items : [];
  const loading = Boolean(trimmedQ) && searchState.q !== trimmedQ;

  const navigate = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router, setOpen]
  );

  const submitSearch = useCallback(
    (term: string) => {
      const q = term.trim();
      pushRecentSearch(q);
      setOpen(false);
      router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    },
    [router, setOpen]
  );

  const navPool = isAdminScope ? [...ADMIN_CREATE, ...ADMIN_NAV] : PUBLIC_NAV;
  const ql = query.trim().toLowerCase();
  const filteredNav = ql
    ? navPool.filter((n) => `${n.label} ${n.keywords || ''} ${n.group}`.toLowerCase().includes(ql))
    : navPool;

  const groupedNav = useMemo(() => {
    const groups = new Map<string, NavEntry[]>();
    for (const item of filteredNav) {
      const list = groups.get(item.group) ?? [];
      list.push(item);
      groups.set(item.group, list);
    }
    return [...groups.entries()];
  }, [filteredNav]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-[#0F172A]/50 data-[state=open]:animate-in" />
        <Dialog.Content
          className="fixed top-[8vh] sm:top-[12vh] left-1/2 z-[120] w-[calc(100vw-1.5rem)] max-w-2xl -translate-x-1/2 overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-2xl focus:outline-none"
          aria-describedby={undefined}
        >
          <Dialog.Title className="sr-only">
            {isAdminScope ? 'Admin Command Menu' : 'Search the AKY Archive'}
          </Dialog.Title>
          <Command label="Command palette" shouldFilter={false} loop className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-line px-4 sm:px-5 py-3.5">
              {loading ? (
                <LuLoader className="h-5 w-5 shrink-0 animate-spin text-brand" aria-hidden="true" />
              ) : (
                <LuSearch className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              )}
              <Command.Input
                value={query}
                onValueChange={setQuery}
                autoFocus
                placeholder={isAdminScope ? 'Jump to a module or type “new” to create…' : 'Search projects, news, press, council records…'}
                aria-label={isAdminScope ? 'Admin navigation command input' : 'Archive search input'}
                className="h-10 w-full min-w-0 bg-transparent text-[15px] text-ink placeholder:text-muted-strong focus:outline-none"
              />
              <kbd className="hidden sm:inline-flex items-center rounded-md border border-line-strong bg-surface-muted px-2 py-1 font-mono text-[10px] text-muted-strong">
                ESC
              </kbd>
              <Dialog.Close className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-ink" aria-label="Close command menu">
                ✕
              </Dialog.Close>
            </div>

            <Command.List className="max-h-[min(58vh,480px)] overflow-y-auto overscroll-contain p-2.5">
              <Command.Empty className="px-4 py-12 text-center">
                <p className="font-serif text-lg text-ink">
                  {ql ? `No results found for “${query.trim()}”` : 'Start typing to search the archive.'}
                </p>
                <p className="mt-1.5 text-xs text-muted">
                  {ql ? 'Try a sector name like Infrastructure, Education, or Health.' : 'Suggestions appear below.'}
                </p>
              </Command.Empty>

              {groupedNav.map(([group, entries]) => (
                <Command.Group
                  key={group}
                  heading={<span className="px-3 pt-3 pb-1.5 block font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-muted-strong">{group}</span>}
                  className="mb-1"
                >
                  {entries.slice(0, ql ? 6 : group === 'Quick Create' ? 5 : 8).map((item) => (
                    <Command.Item
                      key={`${item.group}-${item.href}`}
                      value={`${item.label} ${item.href}`}
                      onSelect={() => navigate(item.href)}
                      className="cmdk-item flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-ink aria-selected:bg-brand-tint"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-brand">{item.icon}</span>
                        <span className="truncate font-medium">{item.label}</span>
                      </span>
                      <LuArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}

              {!isAdminScope && query.trim() ? (
                <Command.Group
                  heading={
                    <span className="px-3 pt-3 pb-1.5 block font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-muted-strong">
                      Archive Records {results.length > 0 ? `(${results.length})` : ''}
                    </span>
                  }
                  className="mb-1"
                >
                  {results.map((r) => (
                    <Command.Item
                      key={`${r.moduleKey}-${r.id}`}
                      value={`result-${r.id}`}
                      onSelect={() => navigate(r.href)}
                      className="cmdk-item flex min-h-[52px] cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 aria-selected:bg-brand-tint"
                    >
                      <span className="mt-0.5 shrink-0 rounded-md bg-brand-tint px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand">
                        {r.entityType}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block line-clamp-1 text-sm font-medium text-ink">{r.title}</span>
                        {r.snippet ? <span className="mt-0.5 block line-clamp-1 text-xs text-muted">{r.snippet}</span> : null}
                      </span>
                    </Command.Item>
                  ))}
                  <Command.Item
                    value={`see-all-results-${query.trim()}`}
                    onSelect={() => submitSearch(query)}
                    className="cmdk-item flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-lg bg-surface-muted/70 px-3 py-2 text-sm font-semibold text-brand aria-selected:bg-brand-tint"
                  >
                    <span className="truncate">See all results for “{query.trim()}”</span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted">Search page <LuCornerDownLeft className="h-3.5 w-3.5" /></span>
                  </Command.Item>
                </Command.Group>
              ) : null}

              {!isAdminScope && !query.trim() && recent.length > 0 ? (
                <Command.Group
                  heading={<span className="px-3 pt-3 pb-1.5 block font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-muted-strong">Recent Searches</span>}
                >
                  {recent.map((term) => (
                    <Command.Item
                      key={`recent-${term}`}
                      value={`recent-item-${term}`}
                      onSelect={() => submitSearch(term)}
                      className="cmdk-item flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted aria-selected:bg-brand-tint aria-selected:text-ink"
                    >
                      <LuClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{term}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              ) : null}
            </Command.List>

            <div className="flex items-center justify-between gap-3 border-t border-line bg-surface-muted px-4 py-2.5 text-[11px] text-muted-strong">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1"><kbd className="font-mono">↑↓</kbd> navigate</span>
                <span className="inline-flex items-center gap-1"><kbd className="font-mono">↵</kbd> select</span>
                <span className="inline-flex items-center gap-1"><kbd className="font-mono">esc</kbd> close</span>
              </div>
              {isAdminScope ? (
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 font-semibold text-brand hover:bg-brand-tint"
                >
                  View Live Site <LuArrowUpRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => submitSearch(query)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 font-semibold text-brand hover:bg-brand-tint"
                >
                  Open Search Page <LuArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
