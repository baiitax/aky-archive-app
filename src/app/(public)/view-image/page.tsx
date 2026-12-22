import Link from 'next/link';
import type { Metadata } from 'next';
import { LuArrowLeft, LuDownload, LuImageOff } from 'react-icons/lu';
import { resolveSingleImage } from '@/lib/data/public';
import { Eyebrow, EmptyArchiveState } from '@/components/ui/display';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'View Image',
};

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function ViewImagePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const rawPathInput = firstStr(sp.path) || firstStr(sp.img);
  const titleInput = firstStr(sp.title) || 'View Image';

  const cleanCandidate = rawPathInput.replace(/^\.\//, '').replace(/^\/+/, '').replace(/^kanoarchieve\//, '');
  const hasBadSegments = cleanCandidate.split('/').some((seg) => seg === '..' || seg === '');
  const isAllowedPrefix = cleanCandidate.startsWith('uploads/') || cleanCandidate.startsWith('assets/img/');

  const image = !hasBadSegments && isAllowedPrefix ? await resolveSingleImage(cleanCandidate) : null;

  if (!image) {
    return (
      <div className="shell py-16 sm:py-24">
        <EmptyArchiveState
          icon={<LuImageOff className="h-6 w-6" />}
          title="Image not found or access denied."
          description="Only verified image files from the repository are displayed here."
          action={<Link href="/governors-gallery" className="btn-primary">Go Back</Link>}
        />
      </div>
    );
  }

  return (
    <div className="shell py-10 sm:py-14">
      <Eyebrow>Image Viewer</Eyebrow>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl break-words">{titleInput}</h1>

      <figure className="mt-8 rounded-2xl border border-line bg-surface p-4 sm:p-8">
        <div className="flex items-center justify-center bg-surface-muted rounded-xl p-4">
          <img
            src={image.url}
            width={image.width}
            height={image.height}
            alt={titleInput}
            className="h-auto max-h-[80vh] max-w-full rounded-lg object-contain"
          />
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3 no-print">
          <a href={image.url} className="btn-primary" download>
            <LuDownload className="h-4 w-4" /> Download Image
          </a>
          <Link href="/governors-gallery" className="btn-secondary">
            <LuArrowLeft className="h-4 w-4" /> Go Back
          </Link>
        </div>
      </figure>
    </div>
  );
}
