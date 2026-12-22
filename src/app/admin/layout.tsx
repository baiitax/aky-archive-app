import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './admin-workbench.css';

export const metadata: Metadata = {
  title: 'Administration',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  // Modernize/Tabler/bootstrap CSS links are intentionally REMOVED here (Phase 4 workbench redesign).
  // Styling comes from Tailwind tokens in globals.css plus scoped `.admin-workbench` styles in admin-workbench.css.
  return <>{children}</>;
}
