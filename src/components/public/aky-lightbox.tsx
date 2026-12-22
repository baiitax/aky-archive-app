'use client';

import Lightbox from 'yet-another-react-lightbox';
import Captions from 'yet-another-react-lightbox/plugins/captions';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import Download from 'yet-another-react-lightbox/plugins/download';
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
      plugins={[Captions, Counter, Download]}
      captions={{ descriptionTextAlign: 'center' }}
      on={{ view: onIndexChange ? ({ index: next }) => onIndexChange(next) : undefined }}
      styles={{
        container: { backgroundColor: 'rgba(9, 13, 22, 0.96)' },
      }}
    />
  );
}
