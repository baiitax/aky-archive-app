import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import { getClientIpFromHeaders, hashIpAddress } from '@/lib/security/ip-hash';
import { SlidingWindowRateLimiter } from '@/lib/security/rate-limit';
import { CONTACT_CONTENT } from '@/lib/legacy-content/site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const rateLimiter = new SlidingWindowRateLimiter({ windowMs: 10 * 60 * 1000, maxHits: 5 });

const contactSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: z.string().trim().min(1).max(200).refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)),
  subject: z.string().trim().min(1).max(255),
  message: z.string().trim().min(1).max(5000),
});

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ ok: false, message: CONTACT_CONTENT.validationError }, { status: 400 });
  }

  // Honeypot field (hidden from humans) — silently accept bots without storing spam
  const honeypot = typeof body.website === 'string' ? body.website : '';
  if (honeypot.trim() !== '') {
    return NextResponse.json({ ok: true });
  }

  const ipHash = hashIpAddress(getClientIpFromHeaders(request.headers)) ?? 'unknown-ip';
  const rl = rateLimiter.hit(`contact:${ipHash}`);
  if (!rl.success) {
    return NextResponse.json({ ok: false, message: CONTACT_CONTENT.serverError }, { status: 429 });
  }

  // Optional Cloudflare Turnstile verification when `TURNSTILE_SECRET_KEY` is configured
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret && turnstileSecret.trim() !== '') {
    const token = typeof body.turnstileToken === 'string' ? body.turnstileToken : '';
    if (!token) {
      return NextResponse.json({ ok: false, message: CONTACT_CONTENT.validationError }, { status: 400 });
    }
    try {
      const verifyRes = await fetch('https://challenges.cloudflare.com/api/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret: turnstileSecret, response: token }).toString(),
        signal: AbortSignal.timeout(5000),
      });
      const json = (await verifyRes.json().catch(() => null)) as { success?: boolean } | null;
      if (!json || json.success !== true) {
        return NextResponse.json({ ok: false, message: CONTACT_CONTENT.validationError }, { status: 400 });
      }
    } catch {
      return NextResponse.json({ ok: false, message: CONTACT_CONTENT.serverError }, { status: 503 });
    }
  }

  const parsed = contactSchema.safeParse({
    name: body.name,
    email: body.email,
    subject: body.subject,
    message: body.message,
  });
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: CONTACT_CONTENT.validationError }, { status: 400 });
  }

  const supabase = await getServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, message: CONTACT_CONTENT.serverError }, { status: 503 });
  }

  // RLS policy `contact_messages_public_insert_new` forces `status = 'new'`; NO service role used!
  // Insert only (anon deliberately has NO SELECT privilege on contact_messages — see 0003_rls_policies.sql)
  const { error } = await supabase.from('contact_messages').insert({
    name: parsed.data.name,
    email: parsed.data.email,
    subject: parsed.data.subject,
    message: parsed.data.message, // plain text column; rendered later via JSX plain text ONLY
    status: 'new',
    ip_hash: ipHash,
  });

  if (error) {
    return NextResponse.json({ ok: false, message: CONTACT_CONTENT.serverError }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
