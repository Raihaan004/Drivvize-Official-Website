'use client';

import React from 'react';

interface AdminPageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}

/**
 * Shared architectural page header used across Drivvize Admin Portal views.
 * Keeps actions single-line and prevents cramped multi-line button wrapping.
 */
export function AdminPageHeader({
  eyebrow,
  title,
  description,
  meta,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)] sm:px-6 sm:py-5 lg:flex-row lg:items-center">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-brand">
            <span className="h-1.5 w-1.5 rounded-full bg-signal" />
            {eyebrow}
          </span>
          {meta}
        </div>
        <h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
          {title}
        </h1>
        {description && (
          <p className="max-w-2xl text-xs leading-relaxed text-ink/60 sm:text-[13px]">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
          {actions}
        </div>
      )}
    </div>
  );
}

