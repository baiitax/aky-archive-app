'use client';

import type { ReactElement } from 'react';
import Lightbox, { addToolbarButton, useLightboxState, type PluginProps } from 'yet-another-react-lightbox';
import Captions from 'yet-another-react-lightbox/plugins/captions';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import Download from 'yet-another-react-lightbox/plugins/download';
import { toast } from 'sonner';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/captions.css';
import 'yet-another-react-lightbox/plugins/counter.css';

export interface AkyLightboxSlide {
  src: string;
  alt?: string;
  title?: string;
  description?: string;
  download?: string;
}

function ShareGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 8 5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

function AlwaysAvailableShareButton({ pageShare = true }: { pageShare?: boolean }): ReactElement {
  const { currentSlide } = useLightboxState();

  const onShare = async () => {
    const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const imgSrc = currentSlide && 'src' in currentSlide && typeof currentSlide.src === 'string' ? currentSlide.src : '';
    const shareUrl = imgSrc
      ? (/^https?:\/\//i.test(imgSrc) ? imgSrc : origin ? `${origin}${imgSrc.startsWith('/') ? '' : '/'}${imgSrc}` : imgSrc)
      : pageUrl;
    const slideTitle =
      currentSlide && 'title' in currentSlide && typeof currentSlide.title === 'string'
        ? currentSlide.title
        : 'AKY Archive — Kano State Digital Archive';

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: slideTitle, text: slideTitle, url: shareUrl });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        // fall through to clipboard copy on unsupported share payloads
      }
    }

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied to clipboard');
        return;
      }
    } catch {
      // ignore clipboard error and show explicit info below
    }
    toast.error('Sharing is not available in this browser — use Download instead.');
  };

  return (
    <button
      type="button"
      onClick={() => void onShare()}
      aria-label="Share photo"
      title="Share"
      className="ml-1 inline-flex min-h-[44px] items-center gap-1.5 self-center rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
    >
      <ShareGlyph />
      <span>Share</span>
    </button>
  );
}

function AkySharePlugin({ augment }: PluginProps): void {
  augment(({ toolbar, ...rest }) => ({
    toolbar: addToolbarButton(toolbar, 'aky-share', <AlwaysAvailableShareButton />),
    ...rest,
  }));
}

export function AkyLightbox({
  slides,
  index,
  onClose,
  onIndexChange,
}: {
  slides: AkyLightboxSlide[];
  index: number; // -1 = closed
  onClose: () => void;
  onIndexChange?: (next: number) => void;
}) {
  return (
    <Lightbox
      open={index >= 0 && slides.length > 0}
      close={onClose}
      index={Math.max(0, index)}
      slides={slides}
      plugins={[Captions, Counter, Download, AkySharePlugin]}
      carousel={{ imageFit: 'contain' }}
      captions={{ descriptionTextAlign: 'center' }}
      labels={{ Close: 'Close gallery', Previous: 'Previous photo', Next: 'Next photo', Download: 'Download photo' }}
      on={{ view: onIndexChange ? ({ index: next }) => onIndexChange(next) : undefined }}
      styles={{
        container: { backgroundColor: 'rgba(9, 13, 22, 0.97)' },
      }}
    />
  );
}
