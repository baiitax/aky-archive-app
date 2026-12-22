'use client';

import { Fragment, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  LuLayoutDashboard, LuChartBar, LuUserRound, LuFolderKanban, LuLandmark, LuNewspaper, LuMegaphone,
  LuMapPin, LuImages, LuVideo, LuBuilding2, LuHistory, LuBookOpen, LuCalendarClock, LuInfo,
  LuIdCard, LuMessageSquare, LuMessagesSquare, LuUsers, LuSettings, LuScrollText, LuLogOut,
  LuMenu, LuPanelLeftClose, LuPanelLeftOpen, LuX, LuExternalLink, LuSearch, LuSun, LuMoon, LuChevronRight,
} from 'react-icons/lu';
import type { AppRole } from '@/lib/models';
import { roleHasPermission } from '@/lib/auth/permissions';
import { BRAND } from '@/lib/brand';
import { useCommandPalette } from '@/components/command/command-palette';
import { useTheme } from '@/components/providers/theme-provider';

type IconType = ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;

interface SidebarItem {
  label: string;
  href: string;
  Icon: IconType;
  exact?: boolean;
}

interface SidebarGroup {
  label: string;
  items: SidebarItem[];
}

const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  editor: 'Editor',
  moderator: 'Moderator',
  viewer: 'Viewer',
};

function groupsForRole(role: AppRole): SidebarGroup[] {
  const groups: SidebarGroup[] = [];
  const overview: SidebarItem[] = [{ label: 'Dashboard', href: '/admin', Icon: LuLayoutDashboard, exact: true }];
  if (roleHasPermission(role, 'admin.analytics.view')) {
    overview.push({ label: 'Analytics', href: '/admin/analytics', Icon: LuChartBar });
  }
  overview.push({ label: 'My Profile', href: '/admin/profile', Icon: LuUserRound });
  groups.push({ label: 'Overview', items: overview });

  if (roleHasPermission(role, 'content.read')) {
    groups.push({
      label: 'Content',
      items: [
        { label: 'Projects', href: '/admin/projects', Icon: LuFolderKanban },
        { label: 'Project Updates', href: '/admin/project-updates', Icon: LuHistory },
        { label: 'News', href: '/admin/news', Icon: LuNewspaper },
        { label: 'Press Releases', href: '/admin/press-releases', Icon: LuMegaphone },
        { label: 'Council Meetings', href: '/admin/council-meetings', Icon: LuLandmark },
        { label: "Governor's Visitations", href: '/admin/governor-visitations', Icon: LuMapPin },
        { label: "Governor's Gallery", href: '/admin/governors-gallery', Icon: LuImages },
        { label: 'Video Gallery', href: '/admin/video-gallery', Icon: LuVideo },
        { label: 'Ministries', href: '/admin/ministries', Icon: LuBuilding2 },
        { label: 'Weekly Recap', href: '/admin/weekly-recap', Icon: LuBookOpen },
        { label: 'Routine', href: '/admin/routine', Icon: LuCalendarClock },
        { label: 'Kano Info', href: '/admin/kano-info', Icon: LuInfo },
        { label: 'Governor Profile', href: '/admin/governor-profile', Icon: LuIdCard },
      ],
    });
  }

  const citizen: SidebarItem[] = [];
  if (roleHasPermission(role, 'messages.moderate')) {
    citizen.push({ label: 'Citizen Desk', href: '/admin/contact-messages', Icon: LuMessageSquare });
  }
  if (roleHasPermission(role, 'comments.moderate')) {
    citizen.push({ label: 'Comments', href: '/admin/comments', Icon: LuMessagesSquare });
  }
  if (citizen.length > 0) groups.push({ label: 'Citizen Desk', items: citizen });

  const system: SidebarItem[] = [];
  if (roleHasPermission(role, 'users.manage')) {
    system.push({ label: 'Users & Roles', href: '/admin/users', Icon: LuUsers });
    system.push({ label: 'Settings', href: '/admin/settings', Icon: LuSettings });
  }
  if (roleHasPermission(role, 'audit.read')) {
    system.push({ label: 'Audit Logs', href: '/admin/audit-logs', Icon: LuScrollText });
  }
  if (system.length > 0) groups.push({ label: 'Administration', items: system });

  return groups;
}

function isItemActive(pathname: string, item: SidebarItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminShell({
  role,
  fullName,
  username,
  profileImageUrl,
  logoutAction,
  children,
}: {
  role: AppRole;
  fullName: string;
  username: string;
  profileImageUrl: string | null;
  logoutAction: (formData: FormData) => Promise<void>;
  children: ReactNode;
}) {
  const pathname = usePathname() || '/admin';
  const { setOpen: setPaletteOpen } = useCommandPalette();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const groups = useMemo(() => groupsForRole(role), [role]);
  const initialLetter = (fullName.trim()[0] || username.trim()[0] || 'A').toUpperCase();
  const roleLabel = ROLE_LABELS[role] ?? role;

  const currentSection = useMemo(() => {
    for (const g of groups) {
      for (const it of g.items) {
        if (isItemActive(pathname, it)) return it.label;
      }
    }
    if (pathname.startsWith('/admin/forgot-password')) return 'Password Recovery';
    return 'Workbench';
  }, [groups, pathname]);

  const renderNav = (onNavigate?: () => void) => (
    <nav aria-label="Workbench navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--wb-muted)] group-data-[collapsed=true]:hidden">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isItemActive(pathname, item);
              const Icon = item.Icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[40px] items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium transition-colors group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:px-0 ${
                      active
                        ? 'bg-[#0B4D32] text-white shadow-xs'
                        : 'text-[var(--wb-ink-soft)] hover:bg-[var(--wb-surface-muted)] hover:text-[var(--wb-ink)]'
                    }`}
                  >
                    <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-white' : 'text-[#0B4D32] dark:text-emerald-300'}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate group-data-[collapsed=true]:hidden">{item.label}</span>
                    {active ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C49B47] group-data-[collapsed=true]:hidden" aria-hidden="true" /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brandBlock = (
    <Link
      href="/admin"
      onClick={() => setDrawerOpen(false)}
      className="flex min-h-[64px] items-center gap-3 border-b border-[var(--wb-line)] px-4"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-xs ring-1 ring-black/5">
        <img src={BRAND.crest} alt="Kano State coat of arms" width={32} height={32} className="h-8 w-8 object-contain" />
      </span>
      <span className="min-w-0 truncate group-data-[collapsed=true]:hidden">
        <span className="block truncate font-serif text-[17px] font-semibold leading-tight tracking-tight text-[var(--wb-ink)]">the AKY ARCHIVE</span>
        <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--wb-muted)]">Workbench</span>
      </span>
    </Link>
  );

  const railFooter = (onNavigate?: () => void) => (
    <div className="border-t border-[var(--wb-line)] p-3">
      <div className="flex items-center gap-3 rounded-xl bg-[var(--wb-surface-muted)] p-2.5 group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:bg-transparent group-data-[collapsed=true]:p-0">
        {profileImageUrl ? (
          <img src={profileImageUrl} alt={fullName} className="h-9 w-9 shrink-0 rounded-full object-cover" width={36} height={36} />
        ) : (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B4D32] font-semibold text-white text-sm" aria-hidden="true">
            {initialLetter}
          </span>
        )}
        <div className="min-w-0 flex-1 group-data-[collapsed=true]:hidden">
          <p className="truncate text-xs font-semibold text-[var(--wb-ink)]">{fullName}</p>
          <p className="truncate font-mono text-[10px] uppercase tracking-wide text-[var(--wb-muted)]">{roleLabel}</p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 group-data-[collapsed=true]:hidden">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--wb-line)] px-2 text-xs font-medium text-[var(--wb-ink-soft)] hover:border-[#0B4D32]"
        >
          <LuExternalLink className="h-3.5 w-3.5" /> Public site
        </Link>
        <form action={logoutAction} className="flex-1">
          <button
            type="submit"
            className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--wb-line)] px-2 text-xs font-medium text-[#B91C1C] hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30"
          >
            <LuLogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="admin-workbench min-h-dvh w-full max-w-full">
      {/* Desktop Rail */}
      <aside
        data-collapsed={collapsed ? 'true' : 'false'}
        className={`group fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-[var(--wb-line)] bg-[var(--wb-surface)] transition-all duration-200 lg:flex ${
          collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        {brandBlock}
        {renderNav()}
        {railFooter()}
      </aside>

      {/* Mobile Drawer */}
      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[110] bg-[#090D16]/60 backdrop-blur-[2px] lg:hidden" />
          <Dialog.Content
            className="admin-workbench fixed inset-y-0 left-0 z-[120] flex w-[min(86vw,300px)] flex-col bg-[var(--wb-surface)] shadow-2xl focus:outline-none lg:hidden"
            aria-describedby={undefined}
          >
            <Dialog.Title className="sr-only">Admin Workbench Navigation</Dialog.Title>
            <div className="flex items-center justify-between border-b border-[var(--wb-line)] pr-3">
              <div className="min-w-0 flex-1">{brandBlock}</div>
              <Dialog.Close className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--wb-muted)] hover:bg-[var(--wb-surface-muted)]" aria-label="Close navigation">
                <LuX className="h-5 w-5" />
              </Dialog.Close>
            </div>
            {renderNav(() => setDrawerOpen(false))}
            {railFooter(() => setDrawerOpen(false))}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Main work area */}
      <div className={`flex min-h-dvh min-w-0 max-w-full flex-col transition-all duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]'}`}>
        {/* Topbar 64px */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--wb-line)] bg-[var(--wb-surface)]/92 px-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--wb-ink-soft)] hover:bg-[var(--wb-surface-muted)] lg:hidden"
              aria-label="Open navigation menu"
            >
              <LuMenu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden h-10 w-10 items-center justify-center rounded-lg text-[var(--wb-muted)] hover:bg-[var(--wb-surface-muted)] hover:text-[var(--wb-ink)] lg:flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <LuPanelLeftOpen className="h-5 w-5" /> : <LuPanelLeftClose className="h-5 w-5" />}
            </button>
            <div className="min-w-0">
              <nav className="hidden items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--wb-muted)] sm:flex" aria-label="Breadcrumb">
                <Link href="/admin" className="hover:text-[#0B4D32]">Workbench</Link>
                {pathname !== '/admin' ? (
                  <>
                    <LuChevronRight className="h-3 w-3" />
                    <span className="max-w-[180px] truncate text-[var(--wb-ink)]">{currentSection}</span>
                  </>
                ) : null}
              </nav>
              <p className="truncate font-serif text-lg font-semibold text-[var(--wb-ink)] sm:text-xl">{currentSection}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex h-10 items-center gap-2 rounded-xl border border-[var(--wb-line)] bg-[var(--wb-surface-soft)] px-3 text-xs text-[var(--wb-muted)] hover:border-[#0B4D32]"
              aria-label="Open command menu (Command K)"
            >
              <LuSearch className="h-4 w-4 text-[#0B4D32] dark:text-emerald-300" />
              <span className="hidden md:inline">Jump to…</span>
              <kbd className="hidden rounded border border-[var(--wb-line)] bg-[var(--wb-surface)] px-1.5 py-0.5 font-mono text-[10px] md:inline">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--wb-line)] bg-[var(--wb-surface-soft)] text-[var(--wb-ink-soft)] hover:border-[#0B4D32]"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <LuSun className="h-4 w-4" /> : <LuMoon className="h-4 w-4" />}
            </button>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="flex h-10 items-center gap-2 rounded-xl border border-[var(--wb-line)] bg-[var(--wb-surface-soft)] px-1.5 pr-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4D32]"
                  aria-label="Account menu"
                >
                  {profileImageUrl ? (
                    <img src={profileImageUrl} alt="" className="h-7 w-7 rounded-lg object-cover" width={28} height={28} />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B4D32] text-xs font-bold text-white" aria-hidden="true">
                      {initialLetter}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate text-xs font-semibold text-[var(--wb-ink)] sm:inline">{roleLabel}</span>
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="admin-workbench z-[130] w-56 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-2 shadow-xl"
                >
                  <div className="border-b border-[var(--wb-line)] px-3 py-2.5">
                    <p className="truncate text-xs font-semibold text-[var(--wb-ink)]">{fullName}</p>
                    <p className="truncate text-[11px] text-[var(--wb-muted)]">{username ? `@${username}` : roleLabel}</p>
                  </div>
                  <DropdownMenu.Item asChild className="mt-1">
                    <Link href="/admin/profile" className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg px-3 text-xs font-medium text-[var(--wb-ink-soft)] outline-none data-[highlighted]:bg-[var(--wb-surface-muted)]">
                      <LuUserRound className="h-4 w-4 text-[#0B4D32] dark:text-emerald-300" /> My Profile
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item asChild>
                    <Link href="/admin/profile/edit" className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg px-3 text-xs font-medium text-[var(--wb-ink-soft)] outline-none data-[highlighted]:bg-[var(--wb-surface-muted)]">
                      <LuSettings className="h-4 w-4 text-[#0B4D32] dark:text-emerald-300" /> Account Settings
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator className="my-1.5 h-px bg-[var(--wb-line)]" />
                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="flex min-h-[38px] w-full items-center gap-2 rounded-lg px-3 text-left text-xs font-semibold text-[#B91C1C] hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30"
                    >
                      <LuLogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </form>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-7 sm:pb-24 lg:px-8 lg:pb-7">
          <div className="mx-auto w-full max-w-[1440px] min-w-0">{children}</div>
        </main>
      </div>

      {/* Phone / Tablet Bottom Navigation (visible below lg breakpoint) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--wb-line)] bg-[var(--wb-surface)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-stretch">
          <Link
            href="/admin"
            aria-current={pathname === '/admin' ? 'page' : undefined}
            className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium transition-colors ${
              pathname === '/admin'
                ? 'text-[#0B4D32] dark:text-emerald-300'
                : 'text-[var(--wb-muted)] hover:text-[var(--wb-ink)]'
            }`}
          >
            {pathname === '/admin' ? (
              <span className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-[#C49B47]" aria-hidden="true" />
            ) : null}
            <LuLayoutDashboard className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">Home</span>
          </Link>

          {roleHasPermission(role, 'content.read') ? (
            <Link
              href="/admin/projects"
              aria-current={pathname === '/admin/projects' || pathname.startsWith('/admin/projects/') ? 'page' : undefined}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium transition-colors ${
                pathname === '/admin/projects' || pathname.startsWith('/admin/projects/')
                  ? 'text-[#0B4D32] dark:text-emerald-300'
                  : 'text-[var(--wb-muted)] hover:text-[var(--wb-ink)]'
              }`}
            >
              {pathname === '/admin/projects' || pathname.startsWith('/admin/projects/') ? (
                <span className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-[#C49B47]" aria-hidden="true" />
              ) : null}
              <LuFolderKanban className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">Projects</span>
            </Link>
          ) : (
            <Link
              href="/admin/profile"
              aria-current={pathname.startsWith('/admin/profile') ? 'page' : undefined}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium transition-colors ${
                pathname.startsWith('/admin/profile')
                  ? 'text-[#0B4D32] dark:text-emerald-300'
                  : 'text-[var(--wb-muted)] hover:text-[var(--wb-ink)]'
              }`}
            >
              {pathname.startsWith('/admin/profile') ? (
                <span className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-[#C49B47]" aria-hidden="true" />
              ) : null}
              <LuUserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">Profile</span>
            </Link>
          )}

          {roleHasPermission(role, 'content.read') ? (
            <Link
              href="/admin/news"
              aria-current={pathname === '/admin/news' || pathname.startsWith('/admin/news/') ? 'page' : undefined}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium transition-colors ${
                pathname === '/admin/news' || pathname.startsWith('/admin/news/')
                  ? 'text-[#0B4D32] dark:text-emerald-300'
                  : 'text-[var(--wb-muted)] hover:text-[var(--wb-ink)]'
              }`}
            >
              {pathname === '/admin/news' || pathname.startsWith('/admin/news/') ? (
                <span className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-[#C49B47]" aria-hidden="true" />
              ) : null}
              <LuNewspaper className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">News</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium text-[var(--wb-muted)] transition-colors hover:text-[var(--wb-ink)]"
              aria-label="Search admin workbench"
            >
              <LuSearch className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">Search</span>
            </button>
          )}

          {roleHasPermission(role, 'messages.moderate') ? (
            <Link
              href="/admin/contact-messages"
              aria-current={pathname.startsWith('/admin/contact-messages') ? 'page' : undefined}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium transition-colors ${
                pathname.startsWith('/admin/contact-messages')
                  ? 'text-[#0B4D32] dark:text-emerald-300'
                  : 'text-[var(--wb-muted)] hover:text-[var(--wb-ink)]'
              }`}
            >
              {pathname.startsWith('/admin/contact-messages') ? (
                <span className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-[#C49B47]" aria-hidden="true" />
              ) : null}
              <LuMessageSquare className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">Inbox</span>
            </Link>
          ) : (
            <Link
              href="/admin/profile"
              aria-current={pathname.startsWith('/admin/profile') ? 'page' : undefined}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium transition-colors ${
                pathname.startsWith('/admin/profile')
                  ? 'text-[#0B4D32] dark:text-emerald-300'
                  : 'text-[var(--wb-muted)] hover:text-[var(--wb-ink)]'
              }`}
            >
              {pathname.startsWith('/admin/profile') ? (
                <span className="absolute top-0 h-[2.5px] w-8 rounded-b-full bg-[#C49B47]" aria-hidden="true" />
              ) : null}
              <LuUserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate">Profile</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[10.5px] font-medium transition-colors ${
              drawerOpen
                ? 'text-[#0B4D32] dark:text-emerald-300'
                : 'text-[var(--wb-muted)] hover:text-[var(--wb-ink)]'
            }`}
            aria-label="Open all admin sections"
          >
            <LuMenu className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="truncate">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
