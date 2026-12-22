'use client';

import { useState } from 'react';

export function ReplyMailForm({ recipientEmail, defaultSubject }: { recipientEmail: string; defaultSubject: string }) {
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState('');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const cleanEmail = recipientEmail.replace(/["\s<>]/g, '');
        const url = `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        window.location.href = url;
      }}
    >
      <div className="mb-3">
        <label htmlFor="reply_subject" className="form-label">
          Subject
        </label>
        <input
          type="text"
          className="form-control"
          id="reply_subject"
          name="reply_subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
        />
      </div>
      <div className="mb-3">
        <label htmlFor="reply_message" className="form-label">
          Message
        </label>
        <textarea
          className="form-control"
          id="reply_message"
          name="reply_message"
          rows={10}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        ></textarea>
      </div>
      <div className="text-center">
        <button type="submit" className="btn btn-primary">
          Send Reply
        </button>
      </div>
    </form>
  );
}
