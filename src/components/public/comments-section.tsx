'use client';

import { useState } from 'react';
import { LuMessageSquare, LuSend, LuShieldCheck } from 'react-icons/lu';
import { submitCommentAction } from '@/app/(public)/news/actions';
import type { CommentView } from '@/lib/models';
import { formatShortDate } from '@/lib/text';

/**
 * Moderated comments — citizen name & comment rendered ONLY as plain JSX text (auto-escaped by React).
 * Never dangerouslySetInnerHTML.
 */
export function CommentsSection({
  articleId,
  initialComments,
}: {
  articleId: string;
  initialComments: CommentView[];
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState(''); // honeypot — humans never fill
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 1) nextErrors.name = 'Please enter your name.';
    else if (name.trim().length > 150) nextErrors.name = 'Name must be 150 characters or fewer.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Please enter a valid email address.';
    if (comment.trim().length < 1) nextErrors.comment = 'Please write a comment.';
    else if (comment.trim().length > 5000) nextErrors.comment = 'Comment must be 5,000 characters or fewer.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await submitCommentAction({ article_id: articleId, name, email, comment, website });
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok) {
        setName('');
        setEmail('');
        setComment('');
      }
    } catch {
      setFeedback({ ok: false, text: 'Something went wrong. Please try again later.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="measure mt-14 border-t border-line pt-10 no-print" aria-labelledby="comments-heading">
      <div className="flex items-center gap-3">
        <LuMessageSquare className="h-5 w-5 text-brand" aria-hidden="true" />
        <h2 id="comments-heading" className="font-serif text-2xl font-semibold text-ink">
          Comments <span className="font-mono text-base font-normal text-muted tabular">({initialComments.length})</span>
        </h2>
      </div>

      <div className="mt-6 space-y-4">
        {initialComments.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface px-5 py-6 text-sm text-muted">
            No approved comments yet. Approved contributions from readers will appear here.
          </p>
        ) : (
          initialComments.map((c) => (
            <article key={c.id} className="rounded-xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-ink">{c.name}</p>
                <time dateTime={c.created_at} className="font-mono text-xs text-muted tabular">
                  {formatShortDate(c.created_at)}
                </time>
              </div>
              {/* Strictly escaped JSX plain text */}
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">{c.comment}</p>
            </article>
          ))
        )}
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-8 rounded-2xl border border-line bg-surface p-6 sm:p-7" aria-label="Post a comment">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-serif text-xl font-semibold text-ink">Leave a Comment</h3>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <LuShieldCheck className="h-3.5 w-3.5 text-brand" /> Moderated
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`cm-name-${articleId}`} className="field-label">Name</label>
            <input
              id={`cm-name-${articleId}`}
              type="text"
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={150}
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `cm-name-err-${articleId}` : undefined}
              autoComplete="name"
            />
            {errors.name ? <p id={`cm-name-err-${articleId}`} className="mt-1 text-xs font-medium text-status-danger">{errors.name}</p> : null}
          </div>
          <div>
            <label htmlFor={`cm-email-${articleId}`} className="field-label">Email</label>
            <input
              id={`cm-email-${articleId}`}
              type="email"
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={200}
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `cm-email-err-${articleId}` : undefined}
              autoComplete="email"
            />
            {errors.email ? <p id={`cm-email-err-${articleId}`} className="mt-1 text-xs font-medium text-status-danger">{errors.email}</p> : null}
          </div>
        </div>

        {/* Honeypot field */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor={`cm-web-${articleId}`}>Website</label>
          <input id={`cm-web-${articleId}`} name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>

        <div className="mt-4">
          <label htmlFor={`cm-body-${articleId}`} className="field-label">Comment</label>
          <textarea
            id={`cm-body-${articleId}`}
            rows={5}
            className="field-input"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={5000}
            required
            aria-invalid={Boolean(errors.comment)}
            aria-describedby={errors.comment ? `cm-body-err-${articleId}` : undefined}
          />
          {errors.comment ? <p id={`cm-body-err-${articleId}`} className="mt-1 text-xs font-medium text-status-danger">{errors.comment}</p> : null}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="submit" disabled={submitting} className="btn-primary">
            <LuSend className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Submitting…' : 'Submit Comment'}
          </button>
          <p className="text-xs text-muted">All comments are reviewed before publication.</p>
        </div>

        {feedback ? (
          <p
            role="status"
            aria-live="polite"
            className={`mt-4 rounded-lg px-4 py-3 text-sm font-medium ${
              feedback.ok ? 'bg-brand-tint text-brand' : 'bg-status-danger-bg text-status-danger'
            }`}
          >
            {feedback.text}
          </p>
        ) : null}
      </form>
    </section>
  );
}
