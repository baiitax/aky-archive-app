import { NextResponse } from 'next/server';
import { getGalleryApiPage } from '@/lib/data/public';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawOffsetParam = searchParams.get('offset');
    const rawLimitParam = searchParams.get('limit');
    const parsedOffset = Number.parseInt(rawOffsetParam ?? '0', 10);
    const parsedLimit = Number.parseInt(rawLimitParam ?? '8', 10);
    // Exact legacy validation from `load-more-gallery.php`
    if (
      (rawOffsetParam !== null && (!Number.isFinite(parsedOffset) || parsedOffset < 0)) ||
      (rawLimitParam !== null && (!Number.isFinite(parsedLimit) || parsedLimit <= 0))
    ) {
      return NextResponse.json({ success: false, message: 'Invalid parameters.' });
    }
    const offset = parsedOffset;
    const limit = Math.min(parsedLimit, 48);

    const images = await getGalleryApiPage(offset, limit);
    return NextResponse.json(
      { success: true, images },
      { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } }
    );
  } catch {
    // Exact legacy error message string from `load-more-gallery.php` (without leaking stacks)
    return NextResponse.json({ success: false, message: 'Database query failed.' });
  }
}
