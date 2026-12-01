'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, ExternalLink, Share2 } from 'lucide-react';
import {
  googleCalendarUrlFor,
  icsFor,
  type DrivvizeEvent,
  type EventKind,
} from './events-data';

export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg width="18" height="10" viewBox="0 0 18 10" className={className} aria-hidden="true">
      <path d="M0 5h16M12 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function KindBadge({ kind, dark = false }: { kind: EventKind; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] ${
        kind === 'internal'
          ? dark
            ? 'bg-white text-ink'
            : 'bg-ink text-white'
          : 'bg-signal text-ink'
      }`}
    >
      <i className="h-1.5 w-1.5 rotate-45 bg-current" />
      {kind === 'internal' ? 'Internal event' : 'External event'}
    </span>
  );
}

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function Hosts({ names, dark = false }: { names: string[]; dark?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex -space-x-2">
        {names.map((n) => (
          <span
            key={n}
            title={n}
            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-[11px] font-bold ${
              dark ? 'border-ink bg-white text-ink' : 'border-white bg-deep text-white'
            }`}
          >
            {initials(n)}
          </span>
        ))}
      </div>
      <p className={`text-sm font-semibold leading-tight ${dark ? 'text-white' : 'text-ink'}`}>
        <span
          className={`block text-[10px] font-bold uppercase tracking-[0.16em] ${
            dark ? 'text-white/50' : 'text-ink/40'
          }`}
        >
          Conducted by
        </span>
        {names.join(' & ')}
      </p>
    </div>
  );
}

export function downloadIcs(e: DrivvizeEvent) {
  const ics = icsFor(e);
  if (!ics) return;
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${e.id}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function CalendarMenu({
  event,
  dark = false,
  compact = false,
}: {
  event: DrivvizeEvent;
  dark?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (ev: MouseEvent) => {
      if (ref.current && !ref.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  if (!event.start) return null;

  const googleUrl = googleCalendarUrlFor(event);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border font-semibold transition-colors ${
          compact ? 'px-5 py-3 text-[13px]' : 'px-6 py-3.5 text-[13px]'
        } ${
          dark
            ? 'border-white/40 text-white hover:bg-white hover:text-ink'
            : 'border-ink/25 text-ink hover:bg-ink hover:text-white'
        }`}
      >
        <Calendar className="h-3.5 w-3.5" />
        <span>Add to calendar</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 z-30 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white p-1.5 text-ink shadow-xl"
        >
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-bold text-ink transition-colors hover:bg-paper"
          >
            <span>Google Calendar</span>
            <ExternalLink className="h-3.5 w-3.5 text-ink/45" />
          </a>
          <button
            type="button"
            onClick={() => {
              downloadIcs(event);
              setOpen(false);
            }}
            className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-bold text-ink transition-colors hover:bg-paper"
          >
            <span>Download .ics (Apple / Outlook)</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function ShareEventButton({
  slug,
  title,
  dark = false,
}: {
  slug: string;
  title: string;
  dark?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = `${window.location.origin}/events#${slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Fall through to clipboard copy if dismissed or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      title="Copy event link"
      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-3 text-[13px] font-semibold transition-colors ${
        dark
          ? 'border-white/25 text-white/80 hover:border-white hover:text-white'
          : 'border-ink/15 text-ink/70 hover:border-ink hover:text-ink'
      }`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          <span>Link copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}

