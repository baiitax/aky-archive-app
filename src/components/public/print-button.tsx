'use client';

import { LuPrinter } from 'react-icons/lu';

export function PrintButton({ label = 'Print Official Copy', className = 'btn-primary' }: { label?: string; className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={`no-print ${className}`}>
      <LuPrinter className="h-4 w-4" /> {label}
    </button>
  );
}
