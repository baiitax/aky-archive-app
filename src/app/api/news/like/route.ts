import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const schema = z.object({
  article_id: z.string().uuid(),
});

export async function POST(request: Request) {
  let articleId = '';
  try {
    const ct = request.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const body = (await request.json().catch(() => null)) as { article_id?: string } | null;
      articleId = body?.article_id ?? '';
    } else {
      const form = await request.formData().catch(() => null);
      articleId = String(form?.get('article_id') ?? '');
    }
  } catch {
    articleId = '';
  }

  const parsed = schema.safeParse({ article_id: articleId });
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: 'Invalid Request' }); // exact string from legacy `like_article.php`
  }

  const sb = await getServerSupabaseClient();
  if (!sb) {
    return NextResponse.json({ success: false, message: 'Invalid Request' });
  }

  const cookieStore = await cookies();
  const cookieName = `aky_liked_${parsed.data.article_id}`;
  const alreadyLiked = cookieStore.get(cookieName)?.value === '1';
  let likesCount = 0;

  if (!alreadyLiked) {
    const { data } = await sb.rpc('increment_news_like', { target_id: parsed.data.article_id });
    likesCount = Number(data ?? 0);
    cookieStore.set(cookieName, '1', { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
  } else {
    const { data } = await sb
      .from('news_articles')
      .select('likes')
      .eq('id', parsed.data.article_id)
      .eq('content_status', 'published')
      .is('deleted_at', null)
      .maybeSingle();
    likesCount = Number((data as { likes?: number } | null)?.likes ?? 0);
  }

  return NextResponse.json({ success: true, likes: likesCount });
}
