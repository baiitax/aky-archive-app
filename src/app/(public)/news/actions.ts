'use server';

import { z } from 'zod';
import { headers } from 'next/headers';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import { getClientIpFromHeaders, hashIpAddress } from '@/lib/security/ip-hash';
import { SlidingWindowRateLimiter } from '@/lib/security/rate-limit';

const commentLimiter = new SlidingWindowRateLimiter({ windowMs: 10 * 60 * 1000, maxHits: 5 });

const commentSchema = z.object({
  article_id: z.string().uuid(),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().min(1).max(320).refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)),
  comment: z.string().trim().min(1).max(5000),
  website: z.string().max(0).optional(), // honeypot
});

export interface PublicCommentActionResult {
  ok: boolean;
  message: string;
}

export async function submitCommentAction(input: {
  article_id: string;
  name: string;
  email: string;
  comment: string;
  website?: string;
}): Promise<PublicCommentActionResult> {
  // Honeypot silently ignored as success-like (never inserts)
  if (input.website && input.website.trim().length > 0) {
    return { ok: true, message: 'Your message has been sent. Thank you!' };
  }

  const hdrs = await headers();
  const ipHash = hashIpAddress(getClientIpFromHeaders(hdrs)) ?? 'anon';
  if (!commentLimiter.hit(`comment:${ipHash}`).success) {
    return { ok: false, message: 'Too many submissions. Please try again later.' };
  }

  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: 'Please fill all fields correctly.' }; // exact `forms/contact.php` string
  }

  const supabase = await getServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: 'Something went wrong. Please try again later.' };
  }

  // Ensure target article is published & not deleted (RLS also enforces)
  const { data: art } = await supabase
    .from('news_articles')
    .select('id')
    .eq('id', parsed.data.article_id)
    .eq('content_status', 'published')
    .is('deleted_at', null)
    .maybeSingle();
  if (!art) {
    return { ok: false, message: 'News Article Not Found.' }; // exact legacy string
  }

  // Insert with `status: 'pending'` (forced by RLS too) — moderation required before showing publicly!
  const { error } = await supabase.from('comments').insert({
    article_id: parsed.data.article_id,
    name: parsed.data.name, // plain text — rendered via JSX `{name}` ONLY, never HTML!
    email: parsed.data.email,
    comment: parsed.data.comment, // plain text — rendered via JSX `{comment}` ONLY!
    status: 'pending',
    ip_hash: ipHash,
  });

  if (error) {
    return { ok: false, message: 'Something went wrong. Please try again later.' };
  }

  // Exact legacy contact success string (`Your message has been sent. Thank you!` from Contact.php)
  return { ok: true, message: 'Your message has been sent. Thank you!' };
}
