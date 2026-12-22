'use client';

import { LuShare2, LuCopy, LuPrinter } from 'react-icons/lu';
import { toast } from 'sonner';
import { formatLongDate } from '@/lib/text';

export function RecordActions({
  title,
  dateIso,
  publisher = 'the AKY ARCHIVE — Kano State Government',
  layout = 'row',
}: {
  title: string;
  dateIso?: string | null;
  publisher?: string;
  layout?: 'row' | 'stack';
}) {
  const citeText = () => {
    const url = window.location.href;
    const d = dateIso ? formatLongDate(dateIso) : 'n.d.';
    const accessed = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    return `${publisher}. (${d}). ${title}. Retrieved ${accessed}, from ${url}`;
  };

  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citeText());
      toast.success('Citation copied to clipboard');
    } catch {
      toast.error('Clipboard unavailable');
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: window.location.href });
        return;
      } catch {
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Unable to copy link');
    }
  };

  const cls = layout === 'stack' ? 'w-full' : '';

  return (
    <div className={`flex flex-wrap gap-2 no-print ${layout === 'stack' ? 'flex-col' : ''}`}>
      <button type="button" onClick={share} className={`btn-secondary text-xs ${cls}`}>
        <LuShare2 className="h-4 w-4 text-brand" /> Share
      </button>
      <button type="button" onClick={copyCitation} className={`btn-secondary text-xs ${cls}`}>
        <LuCopy className="h-4 w-4 text-brand" /> Copy Citation
      </button>
      <button type="button" onClick={() => window.print()} className={`btn-secondary text-xs ${cls}`}>
        <LuPrinter className="h-4 w-4 text-brand" /> Print Official Copy
      </button>
    </div>
  );
}
