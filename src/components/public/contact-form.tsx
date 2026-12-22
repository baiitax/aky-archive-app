'use client';

import { useState } from 'react';
import { z } from 'zod';
import { toast } from 'sonner';
import { LuSend, LuCircleCheck, LuCircleAlert, LuCopy, LuRotateCcw } from 'react-icons/lu';
import { CONTACT_CONTENT } from '@/lib/legacy-content/site';

const SUBJECTS = [
  'General Enquiry',
  'Projects & Infrastructure',
  'Press & Media',
  'Council Meetings & Documents',
  'Feedback & Suggestions',
] as const;

const schema = z.object({
  name: z.string().trim().min(1, 'Please enter your full name.').max(150, 'Name must be 150 characters or fewer.'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .max(200, 'Email must be 200 characters or fewer.')
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Please enter a valid email address.'),
  subject: z.string().trim().min(1, 'Please choose a subject.').max(255, 'Subject must be 255 characters or fewer.'),
  message: z.string().trim().min(1, 'Please write your message.').max(5000, 'Message must be 5,000 characters or fewer.'),
});

type FormValues = z.infer<typeof schema>;

export function ContactForm() {
  const [values, setValues] = useState<FormValues>({ name: '', email: '', subject: SUBJECTS[0], message: '' });
  const [website, setWebsite] = useState(''); // honeypot
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ ref: string; whenIso: string; subject: string; email: string } | null>(null);

  const validateField = (key: keyof FormValues, val: string) => {
    const partial = schema.shape[key].safeParse(val);
    setErrors((prev) => ({ ...prev, [key]: partial.success ? undefined : partial.error.issues[0]?.message }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerError(null);
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<keyof FormValues, string>> = {};
      for (const issue of parsed.error.issues) {
        const k = issue.path[0] as keyof FormValues;
        if (!next[k]) next[k] = issue.message;
      }
      setErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...parsed.data, website }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;

      if (res.ok && json?.ok === true) {
        const nowIso = new Date().toISOString();
        const compact = nowIso.replace(/[-:T]/g, '').slice(0, 12);
        const suffix = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
        const ref = `AKY-${compact}-${suffix}`;
        setReceipt({ ref, whenIso: nowIso, subject: parsed.data.subject, email: parsed.data.email });
        setValues({ name: '', email: '', subject: SUBJECTS[0], message: '' });
        setErrors({});
        toast.success(CONTACT_CONTENT.sentText);
      } else {
        setBannerError(json?.message || CONTACT_CONTENT.serverError);
      }
    } catch {
      setBannerError(CONTACT_CONTENT.serverError);
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    const d = new Date(receipt.whenIso);
    const readable = d.toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Lagos' });

    const copyReceipt = async () => {
      try {
        await navigator.clipboard.writeText(
          `AKY Archive Message Receipt\nReference: ${receipt.ref}\nSubmitted: ${readable}\nSubject: ${receipt.subject}\nEmail: ${receipt.email}`
        );
        toast.success('Receipt copied to clipboard');
      } catch {
        toast.error('Unable to access clipboard');
      }
    };

    return (
      <div className="rounded-2xl border border-[#0B4D32]/30 bg-surface p-7 sm:p-10" role="status" aria-live="polite">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-tint text-brand">
          <LuCircleCheck className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brand">Submission Confirmed</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-ink">Success Receipt</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{CONTACT_CONTENT.sentText}</p>

        <dl className="mt-8 divide-y divide-line rounded-xl border border-line bg-surface-muted px-5">
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="font-mono text-xs text-muted">Receipt Reference</dt>
            <dd className="font-mono text-sm font-semibold text-ink">{receipt.ref}</dd>
          </div>
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="font-mono text-xs text-muted">Submitted</dt>
            <dd className="text-sm font-medium text-ink">{readable}</dd>
          </div>
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="font-mono text-xs text-muted">Subject</dt>
            <dd className="text-sm font-semibold text-ink">{receipt.subject}</dd>
          </div>
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="font-mono text-xs text-muted">Confirmation email on</dt>
            <dd className="font-mono text-xs text-ink break-all">{receipt.email}</dd>
          </div>
        </dl>

        <p className="mt-4 text-xs text-muted">
          Save this reference for your records — it identifies this browser submission and timestamp.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={copyReceipt} className="btn-primary text-xs">
            <LuCopy className="h-4 w-4" /> Copy Receipt
          </button>
          <button type="button" onClick={() => setReceipt(null)} className="btn-secondary text-xs">
            <LuRotateCcw className="h-4 w-4" /> Send Another Message
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5" aria-label="Contact form">
      {bannerError ? (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-[#991B1B] dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <LuCircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Message not sent</p>
            <p className="mt-0.5">{bannerError}</p>
          </div>
        </div>
      ) : null}

      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" type="text" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">Full Name <span className="text-[#B91C1C]">*</span></label>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
            onBlur={() => validateField('name', values.name)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'err-contact-name' : undefined}
            placeholder={CONTACT_CONTENT.placeholders.name}
            className="field-input"
          />
          {errors.name ? <p id="err-contact-name" className="mt-1.5 text-xs font-medium text-[#B91C1C]">{errors.name}</p> : null}
        </div>

        <div>
          <label htmlFor="contact-email" className="field-label">Email Address <span className="text-[#B91C1C]">*</span></label>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
            onBlur={() => validateField('email', values.email)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'err-contact-email' : undefined}
            placeholder={CONTACT_CONTENT.placeholders.email}
            className="field-input"
          />
          {errors.email ? <p id="err-contact-email" className="mt-1.5 text-xs font-medium text-[#B91C1C]">{errors.email}</p> : null}
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="field-label">Subject <span className="text-[#B91C1C]">*</span></label>
        <select
          id="contact-subject"
          value={values.subject}
          onChange={(e) => setValues((v) => ({ ...v, subject: e.target.value }))}
          onBlur={() => validateField('subject', values.subject)}
          className="field-input"
        >
          {SUBJECTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        {errors.subject ? <p className="mt-1.5 text-xs font-medium text-[#B91C1C]">{errors.subject}</p> : null}
      </div>

      <div>
        <label htmlFor="contact-message" className="field-label">Message <span className="text-[#B91C1C]">*</span></label>
        <textarea
          id="contact-message"
          rows={6}
          maxLength={5000}
          value={values.message}
          onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
          onBlur={() => validateField('message', values.message)}
          aria-invalid={Boolean(errors.message)}
          placeholder={CONTACT_CONTENT.placeholders.message}
          className="field-input"
        />
        <div className="mt-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-[#B91C1C]">{errors.message || ''}</span>
          <span className="font-mono text-muted tabular">{values.message.length}/5000</span>
        </div>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
        <LuSend className="h-4 w-4" /> {submitting ? CONTACT_CONTENT.loadingText + '…' : CONTACT_CONTENT.submitText}
      </button>
    </form>
  );
}
