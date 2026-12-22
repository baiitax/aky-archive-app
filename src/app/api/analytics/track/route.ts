import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import { getClientIpFromHeaders, hashIpAddress } from '@/lib/security/ip-hash';
import { isBotUserAgent } from '@/lib/security/bots';
import { SlidingWindowRateLimiter } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const limiter = new SlidingWindowRateLimiter({ windowMs: 60_000, maxHits: 60 });

const schema = z
  .object({
    page_slug: z.string().min(1).max(200).optional(),
    page: z.string().min(1).max(200).optional(),
    referrer: z.string().max(2000).optional().nullable(),
    page_url: z.string().max(2000).optional().nullable(),
  })
  .refine((v) => Boolean(v.page_slug || v.page));

export async function POST(request: Request) {
  try {
    const ua = request.headers.get('user-agent');
    if (isBotUserAgent(ua)) {
      return NextResponse.json({ ok: true, skipped: 'bot' });
    }

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const ip = getClientIpFromHeaders(request.headers);
    const ipHash = hashIpAddress(ip);
    const rl = limiter.hit(ipHash ?? 'anon-beacon');
    if (!rl.success) {
      return NextResponse.json({ ok: true, throttled: true });
    }

    const supabase = await getServerSupabaseClient();
    if (supabase) {
      const slug = (parsed.data.page_slug ?? parsed.data.page ?? '').slice(0, 200);
      const ref = (parsed.data.referrer ?? '').slice(0, 500);
      await supabase
        .from('page_visits')
        .insert({
          page_slug: slug,
          referrer: ref,
          ip_hash: ipHash,
        })
        .then(
          () => undefined,
          () => undefined
        );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
