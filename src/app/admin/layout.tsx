import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './admin-workbench.css';

export const metadata: Metadata = {
  title: {
    default: 'Workbench — the AKY ARCHIVE',
    template: '%s — AKY Archive Workbench',
  },
  description: 'Internal editorial and moderation workbench for the AKY Archive.',
  icons: {
    icon: '/legacy-assets/img/logo.webp',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  // Modernize/Tabler/bootstrap CSS links are intentionally REMOVED here (Phase 4 workbench redesign).
  // Styling comes from Tailwind tokens in globals.css plus scoped `.admin-workbench` styles in admin-workbench.css.
  return <>{children}</>;
}
