import Script from 'next/script';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import './globals.css';
import { AppProviders } from '@/components/providers/app-providers';

const editorialSerif = localFont({
  src: [
    { path: '../fonts/newsreader-latin.woff2', style: 'normal' },
    { path: '../fonts/newsreader-italic-latin.woff2', style: 'italic' },
  ],
  variable: '--font-editorial',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
});

const uiSans = localFont({
  src: [{ path: '../fonts/plus-jakarta-latin.woff2', style: 'normal' }],
  variable: '--font-ui',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

const monoCode = localFont({
  src: [{ path: '../fonts/jetbrains-mono-latin.woff2', style: 'normal' }],
  variable: '--font-mono-code',
  display: 'swap',
  fallback: ['ui-monospace', 'monospace'],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'AKY Archive -- Kano State',
    template: '%s · AKY Archive',
  },
  description:
    'A digital archive of the projects, activities, and achievements of the Kano State Government under Governor Abba K. Yusuf.',
  keywords: 'Kano State, Abba Kabir Yusuf, Projects, News, Archive, Government',
  applicationName: 'the AKY ARCHIVE',
  icons: {
    icon: '/legacy-assets/img/logo.jpg',
    apple: '/legacy-assets/img/logo.jpg',
  },
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    siteName: 'the AKY ARCHIVE — Kano State',
    title: 'AKY Archive -- Kano State',
    description:
      'A digital archive of the projects, activities, and achievements of the Kano State Government under Governor Abba K. Yusuf.',
    images: [
      {
        url: '/images/hero/slide-1-aky-archive.jpg',
        width: 1280,
        height: 800,
        alt: 'Aerial view of Kano cityscape',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AKY Archive -- Kano State',
    description:
      'A digital archive of the projects, activities, and achievements of the Kano State Government under Governor Abba K. Yusuf.',
    images: ['/images/hero/slide-1-aky-archive.jpg'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1.0,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF9F6' },
    { media: '(prefers-color-scheme: dark)', color: '#090D16' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${editorialSerif.variable} ${uiSans.variable} ${monoCode.variable}`}
    >
      <head>
        {/* Synchronous external script sets `.dark` before first paint without dangerouslySetInnerHTML. */}
        <Script id="theme-init" src="/theme-init.js" strategy="beforeInteractive" />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
