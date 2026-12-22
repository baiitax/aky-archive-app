'use client';

import { useState } from 'react';
import { submitCommentAction } from '@/app/(public)/news/actions';

/**
 * Moderated comment form on `news/[slug]`.
 * All feedback strings are rendered via plain JSX `{message}` — zero `dangerouslySetInnerHTML`!
 */
export function CommentForm({ articleId }: { articleId: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const r = await submitCommentAction({ article_id: articleId, name, email, comment, website });
      setResult(r);
      if (r.ok) {
        setName('');
        setEmail('');
        setComment('');
      }
    } catch {
      setResult({ ok: false, message: 'Something went wrong. Please try again later.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="reply-form" onSubmit={onSubmit}>
      <h4 className="mb-3">Comments</h4>
      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor={`hp-${articleId}`}>Website</label>
        <input id={`hp-${articleId}`} type="text" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
      </div>

      {result ? (
        <div className={result.ok ? 'alert alert-success' : 'alert alert-danger'} role="alert">
          {result.message}
        </div>
      ) : null}

      <div className="mb-3">
        <label htmlFor={`comment-name-${articleId}`} className="form-label">Name</label>
        <input
          id={`comment-name-${articleId}`}
          name="name"
          type="text"
          className="form-control"
          placeholder="Your Name"
          required
          maxLength={200}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="mb-3">
        <label htmlFor={`comment-email-${articleId}`} className="form-label">Email</label>
        <input
          id={`comment-email-${articleId}`}
          name="email"
          type="email"
          className="form-control"
          placeholder="Your Email"
          required
          maxLength={320}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="mb-3">
        <label htmlFor={`comment-text-${articleId}`} className="form-label">Message</label>
        <textarea
          id={`comment-text-${articleId}`}
          name="comment"
          rows={4}
          className="form-control"
          placeholder="Message"
          required
          maxLength={5000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? 'Loading' : 'Send Message'}
      </button>
    </form>
  );
}
