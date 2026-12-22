'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { LuDownload, LuFileText, LuX, LuCopy, LuCheck, LuEye } from 'react-icons/lu';
import { toast } from 'sonner';
import type { VerifiedPdfMeta } from '@/lib/data/documents';
import { formatFileSize } from '@/lib/brand';
import { Sha256Badge, VerifiedDocBadge } from '@/components/ui/display';
import { formatLongDate } from '@/lib/text';

export function PdfPreviewButton({
  documentId,
  title,
  dateIso,
  meta,
  kind = 'council',
  label = 'Preview PDF',
  buttonClass = '',
  allowDownload = true,
}: {
  documentId: string;
  title: string;
  dateIso?: string;
  meta: VerifiedPdfMeta;
  kind?: 'council' | 'press';
  label?: string;
  buttonClass?: string;
  allowDownload?: boolean;
}) {
  const [open, setOpen] = useState(false);

  // Hard guard: never render a PDF trigger without verified PDF bytes
  if (!meta?.hasPdf) return null;

  const base = `/api/documents/${encodeURIComponent(documentId)}${kind === 'press' ? '?kind=press' : ''}`;
  const dlHref = base;
  const inlineSrc = kind === 'press' ? `/api/documents/${encodeURIComponent(documentId)}?kind=press&inline=1` : `${base}?inline=1`;
  const sizeLabel = formatFileSize(meta.byteSize);
  const dateLabel = dateIso ? formatLongDate(dateIso) : '';

  const copyCitation = async () => {
    const cite = `the AKY ARCHIVE (Kano State Government). (${dateLabel || 'n.d.'}). ${title}${kind === 'press' ? ' [Press Release]' : ' [Council Meeting Record]'}${meta.sha256 ? `. SHA-256: ${meta.sha256}` : ''}.`;
    try {
      await navigator.clipboard.writeText(cite);
      toast.success('Document citation copied');
    } catch {
      toast.error('Could not access clipboard');
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className={
            buttonClass ||
            'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand no-print'
          }
        >
          <LuEye className="h-4 w-4 text-brand" aria-hidden="true" />
          {label}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-[#090D16]/60 no-print" />
        <Dialog.Content
          className="fixed inset-y-0 right-0 z-[115] flex h-dvh w-[min(100vw,860px)] flex-col border-l border-line-strong bg-surface shadow-2xl focus:outline-none"
          aria-describedby={undefined}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-7">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <VerifiedDocBadge label={kind === 'press' ? 'Official Press PDF' : 'Verified PDF Record'} />
                {sizeLabel ? <span className="font-mono text-xs text-muted tabular">{sizeLabel}</span> : null}
                {meta.downloadCount > 0 ? (
                  <span className="font-mono text-xs text-muted tabular">{meta.downloadCount.toLocaleString('en-NG')} downloads</span>
                ) : null}
              </div>
              <Dialog.Title className="mt-2 font-serif text-lg font-semibold leading-snug text-ink sm:text-2xl">
                {title}
              </Dialog.Title>
            </div>
            <Dialog.Close
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-ink"
              aria-label="Close PDF preview"
            >
              <LuX className="h-5 w-5" />
            </Dialog.Close>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 border-b border-line bg-surface-muted px-5 py-3 sm:px-7 no-print">
            {allowDownload ? (
              <a href={dlHref} className="btn-primary !min-h-[40px] !py-2 text-xs" download>
                <LuDownload className="h-4 w-4" /> Download Original
              </a>
            ) : null}
            <button type="button" onClick={copyCitation} className="btn-secondary !min-h-[40px] !py-2 text-xs">
              <LuCopy className="h-3.5 w-3.5" /> Copy Citation
            </button>
            {meta.sha256 ? (
              <span className="max-w-full break-all font-mono text-[11px] text-muted-strong">SHA-256 · {meta.sha256}</span>
            ) : null}
          </div>

          <div className="relative min-h-0 flex-1 bg-surface-muted">
            <iframe
              src={inlineSrc}
              title={`PDF preview — ${title}`}
              className="h-full w-full border-0 bg-white"
              loading="lazy"
            />
          </div>

          <div className="flex items-center justify-between border-t border-line px-5 py-2.5 text-[11px] text-muted-strong sm:px-7 no-print">
            <span className="inline-flex items-center gap-1.5">
              <LuFileText className="h-3.5 w-3.5" /> Served from verified archive storage · watermarks never added
            </span>
            <LuCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function InlinePdfCard({
  documentId,
  title,
  dateIso,
  meta,
  kind = 'press',
}: {
  documentId: string;
  title: string;
  dateIso: string;
  meta: VerifiedPdfMeta;
  kind?: 'council' | 'press';
}) {
  const [previewing, setPreviewing] = useState(false);
  if (!meta?.hasPdf) return null;
  const dl = kind === 'press' ? `/api/documents/${encodeURIComponent(documentId)}?kind=press` : `/api/documents/${encodeURIComponent(documentId)}`;
  const inlineSrc = kind === 'press' ? `${dl}&inline=1` : `${dl}?inline=1`;
  const size = formatFileSize(meta.byteSize);
  const cite = `the AKY ARCHIVE (Kano State Government). (${formatLongDate(dateIso)}). ${title}. Official PDF${size ? ` (${size})` : ''}${meta.sha256 ? ` SHA-256 ${meta.sha256}` : ''}. URL: ${typeof window !== 'undefined' ? '' : ''}`;

  const copyCite = async () => {
    const fullUrl = typeof window !== 'undefined' ? window.location.href : '';
    const text = `the AKY ARCHIVE (Kano State Government). (${formatLongDate(dateIso)}). ${title}. [Official PDF${size ? `, ${size}` : ''}]${meta.sha256 ? ` SHA-256: ${meta.sha256}.` : ''} ${fullUrl}`.trim();
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Citation copied');
    } catch {
      toast.error('Clipboard unavailable');
    }
  };
  void cite;

  return (
    <aside className="my-10 rounded-2xl border border-line-strong bg-surface p-6 shadow-xs no-print print-avoid-break print:!border-black" aria-label="Official PDF document">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand">
            <LuFileText className="h-6 w-6" />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-brand">Official Document</p>
            <h3 className="font-serif text-xl font-semibold text-ink">Official PDF</h3>
          </div>
        </div>
        <VerifiedDocBadge />
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        {size ? (
          <div className="rounded-lg bg-surface-muted px-3 py-2.5">
            <dt className="text-xs text-muted">File size</dt>
            <dd className="mt-0.5 font-mono font-semibold text-ink tabular">{size}</dd>
          </div>
        ) : null}
        <div className="rounded-lg bg-surface-muted px-3 py-2.5">
          <dt className="text-xs text-muted">Downloads</dt>
          <dd className="mt-0.5 font-mono font-semibold text-ink tabular">{meta.downloadCount.toLocaleString('en-NG')}</dd>
        </div>
        <div className="rounded-lg bg-surface-muted px-3 py-2.5">
          <dt className="text-xs text-muted">Format</dt>
          <dd className="mt-0.5 font-mono font-semibold text-ink">PDF</dd>
        </div>
      </dl>
      {meta.sha256 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Sha256Badge sha256={meta.sha256} />
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2.5">
        <button type="button" onClick={() => setPreviewing((v) => !v)} className="btn-secondary text-xs" aria-expanded={previewing}>
          <LuEye className="h-4 w-4" /> {previewing ? 'Hide Preview' : 'Preview PDF'}
        </button>
        <a href={dl} download className="btn-primary text-xs">
          <LuDownload className="h-4 w-4" /> Download PDF
        </a>
        <button type="button" onClick={copyCite} className="btn-ghost text-xs">
          <LuCopy className="h-3.5 w-3.5" /> Copy Citation
        </button>
      </div>

      {previewing ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
          <iframe src={inlineSrc} title={`Official PDF preview — ${title}`} className="h-[540px] w-full border-0" />
        </div>
      ) : null}
    </aside>
  );
}
