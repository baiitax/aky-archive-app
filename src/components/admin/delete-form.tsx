'use client';

import type { ReactNode } from 'react';

export function DeleteForm({
  action,
  id,
  confirmMessage,
  label = 'Delete',
  className = 'btn btn-sm btn-danger',
  hiddenFields,
  title,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  confirmMessage: string;
  label?: ReactNode;
  className?: string;
  hiddenFields?: Record<string, string>;
  title?: string;
}) {
  return (
    <form action={action} className="d-inline" style={{ marginLeft: 4 }}>
      <input type="hidden" name="id" value={id} />
      {hiddenFields
        ? Object.entries(hiddenFields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)
        : null}
      <button
        type="submit"
        title={title}
        className={className}
        onClick={(e) => {
          if (!window.confirm(confirmMessage)) {
            e.preventDefault();
          }
        }}
      >
        {label}
      </button>
    </form>
  );
}
