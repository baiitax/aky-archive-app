'use client';

import { useState } from 'react';
import Image from 'next/image';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';

export interface GalleryBrowserItem {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null; // only verified URLs (never null-broken <img>)
  width: number;
  height: number;
}

/**
 * Governor's Gallery with 8 initial items and "Load More" (`/api/gallery?offset=...&limit=8`),
 * using `yet-another-react-lightbox` (replacement for GLightbox).
 * Items whose original `uploads/` binaries were not in the repo (`imageUrl === null`) render their
 * verbatim title/description inside a clean non-image card (no broken `<img>` and no fake image!).
 */
export function GalleryBrowser({ initialItems, totalImages }: { initialItems: GalleryBrowserItem[]; totalImages: number }) {
  const [items, setItems] = useState<GalleryBrowserItem[]>(initialItems);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number>(-1);

  const realImageItems = items.filter((it) => it.imageUrl);
  const lightboxSlides = realImageItems.map((it) => ({ src: it.imageUrl as string, title: it.title, description: it.description ?? undefined }));

  const hasMore = items.length < totalImages;

  async function loadMore() {
    setLoading(true);
    setErrorState(false);
    try {
      const res = await fetch(`/api/gallery?offset=${items.length}&limit=8`, { cache: 'no-store' });
      const json = (await res.json().catch(() => null)) as { success?: boolean; images?: Array<Record<string, unknown>> } | null;
      if (json && json.success && Array.isArray(json.images) && json.images.length > 0) {
        const nextItems: GalleryBrowserItem[] = json.images.map((r) => ({
          id: String(r.id ?? ''),
          title: String(r.title ?? ''),
          description: r.description == null ? null : String(r.description),
          imageUrl: r.resolved_image_url ? String(r.resolved_image_url) : null,
          width: Number(r.width ?? 800),
          height: Number(r.height ?? 600),
        }));
        setItems((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          return [...prev, ...nextItems.filter((n) => !existingIds.has(n.id))];
        });
      } else if (json && !json.success) {
        setErrorState(true);
      }
    } catch {
      setErrorState(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="row gy-4 justify-content-center">
        {items.length > 0 ? (
          items.map((image) =>
            image.imageUrl ? (
              <div key={image.id} className="col-xl-3 col-lg-4 col-md-6">
                <div className="gallery-item">
                  <a
                    href={image.imageUrl}
                    className="gallery-lightbox"
                    title={image.title}
                    onClick={(e) => {
                      e.preventDefault();
                      const idx = realImageItems.findIndex((r) => r.id === image.id);
                      setLightboxIndex(idx >= 0 ? idx : 0);
                    }}
                  >
                    <Image src={image.imageUrl} width={image.width} height={image.height} className="img-fluid" alt={image.title} unoptimized />
                    <div className="gallery-info">
                      <h4>{image.title}</h4>
                      {image.description ? <p>{image.description}</p> : null}
                    </div>
                  </a>
                </div>
              </div>
            ) : (
              // Non-image card for rows whose git-ignored upload binary is absent (title 'Untitled' verbatim!)
              <div key={image.id} className="col-xl-3 col-lg-4 col-md-6">
                <div className="gallery-item p-3">
                  <div className="text-white">
                    <h4 className="mb-1" style={{ fontSize: '1.1rem', fontWeight: 600 }}>{image.title}</h4>
                    {image.description ? <p className="mb-0 small text-white-50">{image.description}</p> : null}
                  </div>
                </div>
              </div>
            )
          )
        ) : (
          <div className="col-12 text-center">
            <p>The gallery is currently empty.</p>
          </div>
        )}
      </div>

      {hasMore || errorState ? (
        <div className="text-center mb-5" id="load-more-container">
          <button type="button" id="load-more-btn" className="btn btn-outline-success" onClick={loadMore} disabled={loading}>
            {loading ? ' Loading... ' : errorState ? 'Error. Try Again.' : 'Load More'}
          </button>
        </div>
      ) : null}

      <Lightbox
        open={lightboxIndex >= 0}
        close={() => setLightboxIndex(-1)}
        index={Math.max(0, lightboxIndex)}
        slides={lightboxSlides}
      />
    </>
  );
}
