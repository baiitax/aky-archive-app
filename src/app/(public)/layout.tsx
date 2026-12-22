import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/public/site-header';
import { SiteFooter } from '@/components/public/site-footer';
import { PreloaderT1 } from '@/components/public/preloader-t1';
import { RouteProgressT2 } from '@/components/public/route-progress-t2';
import { BackToTop } from '@/components/public/back-to-top';
import { WhatsAppButton } from '@/components/public/whatsapp-button';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <PreloaderT1 />
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <RouteProgressT2 />
      <WhatsAppButton />
      <BackToTop />
    </div>
  );
}
