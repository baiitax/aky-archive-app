'use client';

import type { CSSProperties, ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { ThemeProvider } from './theme-provider';
import { CommandPaletteProvider } from '@/components/command/command-palette';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <CommandPaletteProvider>
          {children}
          <Toaster
            position="bottom-right"
            closeButton
            gap={8}
            style={
              {
                '--normal-bg': 'var(--surface)',
                '--normal-text': 'var(--ink)',
                '--normal-border': 'var(--line-strong)',
                '--success-bg': 'var(--brand-tint)',
                '--success-text': 'var(--brand)',
                '--success-border': 'var(--brand-tint-line)',
                '--error-bg': 'var(--status-danger-bg)',
                '--error-text': 'var(--status-danger)',
                '--error-border': 'var(--status-danger)',
              } as CSSProperties
            }
          />
        </CommandPaletteProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
