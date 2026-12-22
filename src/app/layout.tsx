import Script from 'next/script';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import './globals.css';
import { AppProviders } from '@/components/providers/app-providers';
import {
  BRAND_LOGO_PATH,
  DEFAULT_OG_IMAGE,
  OG_IMAGE_ALT,
  SITE_APPLICATION_NAME,
  SITE_DEFAULT_TITLE,
  SITE_KEYWORDS,
  SITE_META_ATTRIBUTION,
  SITE_META_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  SOCIAL_OG_DESCRIPTION,
  SOCIAL_OG_TITLE,
} from '@/lib/seo/site-config';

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
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_DEFAULT_TITLE,
    template: '%s | AKY Archive',
  },
  description: SITE_META_DESCRIPTION,
  applicationName: SITE_APPLICATION_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_META_ATTRIBUTION }],
  creator: SITE_META_ATTRIBUTION,
  publisher: SITE_META_ATTRIBUTION,
  icons: {
    icon: [{ url: BRAND_LOGO_PATH, sizes: '556x560', type: 'image/webp' }],
    apple: [{ url: BRAND_LOGO_PATH, sizes: '556x560', type: 'image/webp' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    siteName: SITE_NAME,
    title: SOCIAL_OG_TITLE,
    description: SOCIAL_OG_DESCRIPTION,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: OG_IMAGE_ALT,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SOCIAL_OG_TITLE,
    description: SOCIAL_OG_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0B4D32' },
    { media: '(prefers-color-scheme: dark)', color: '#062417' },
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
