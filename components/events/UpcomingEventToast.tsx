'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { dayRange, month, type DrivvizeEvent } from './events-data';

type ToastEvent = DrivvizeEvent & {
  isFeatured?: boolean;
  registrationUrl?: string | null;
};

interface EventsApiResponse {
  success?: boolean;
  upcoming?: ToastEvent[];
}

const DISMISSED_KEY = 'drivvize_dismissed_event_slugs';

function readDismissedSlugs(): string[] {
  try {
    const raw = sessionStorage.getItem(DISMISSED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveDismissedSlug(slug: string) {
  try {
    const current = readDismissedSlugs();
    if (!current.includes(slug)) {
      sessionStorage.setItem(DISMISSED_KEY, JSON.stringify([...current, slug]));
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

function getRelativeBadge(startIso?: string): string {
  if (!startIso) return 'Coming soon';
  const diffMs = new Date(startIso).getTime() - Date.now();
  if (Number.isNaN(diffMs)) return 'Upcoming';
  if (diffMs <= 0) return 'Live / Starting';
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  if (days >= 1) return `In ${days}d ${hours}h`;
  return `In ${Math.max(1, hours)}h`;
}

export default function UpcomingEventToast() {
  const [visible, setVisible] = useState(false);
  const [eventsList, setEventsList] = useState<ToastEvent[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let active = true;
    let showTimer: number | undefined;

    fetch('/api/events', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: EventsApiResponse | null) => {
        if (!active || !data?.success || !Array.isArray(data.upcoming)) {
          return;
        }
        const dismissed = new Set(readDismissedSlugs());
        const eligible = data.upcoming.filter((ev) => !dismissed.has(ev.id));
        if (eligible.length === 0) {
          setEventsList([]);
          return;
        }

        // Prioritize featured with date, then featured, then soonest dated
        const sorted = [...eligible].sort((a, b) => {
          if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) {
            return a.isFeatured ? -1 : 1;
          }
          if (a.start && b.start) {
            return new Date(a.start).getTime() - new Date(b.start).getTime();
          }
          if (a.start) return -1;
          if (b.start) return 1;
          return 0;
        });

        setEventsList(sorted);
        setActiveIndex(0);
        showTimer = window.setTimeout(() => {
          if (active) setVisible(true);
        }, 900);
      })
      .catch(() => {
        // Silent fail — never render fallback demo data
      });

    return () => {
      active = false;
      if (showTimer !== undefined) window.clearTimeout(showTimer);
    };
  }, []);

  if (eventsList.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % eventsList.length;
  const currentEvent = eventsList[safeIndex];

  const handleDismiss = () => {
    saveDismissedSlug(currentEvent.id);
    const remaining = eventsList.filter((ev) => ev.id !== currentEvent.id);
    if (remaining.length === 0) {
      setVisible(false);
      window.setTimeout(() => setEventsList([]), 350);
    } else {
      setEventsList(remaining);
      setActiveIndex(0);
    }
  };

  return (
    <aside
      aria-label="Upcoming Event Notification"
      className={`fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 sm:w-[390px] max-w-[390px] sm:ml-auto z-50 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        visible
          ? 'translate-y-0 opacity-100 scale-100 pointer-events-auto'
          : 'translate-y-8 opacity-0 scale-95 pointer-events-none'
      }`}
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#0a1018]/95 p-5 text-white shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-signal to-transparent" />

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-signal" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-signal">
              Upcoming Event
            </span>
            <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/85">
              {currentEvent.format}
            </span>
            <span className="rounded-full bg-brand/25 px-2 py-0.5 text-[10px] font-bold text-sky">
              {getRelativeBadge(currentEvent.start)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {eventsList.length > 1 && (
              <div className="mr-1 flex items-center gap-0.5 rounded-full border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-bold text-white/75">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + eventsList.length) % eventsList.length)
                  }
                  aria-label="Previous upcoming event"
                  className="cursor-pointer rounded-full p-0.5 hover:text-white"
                >
                  <ChevronLeft className="h-3 w-3" />
                </button>
                <span className="tabular-nums px-0.5">
                  {safeIndex + 1}/{eventsList.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % eventsList.length)}
                  aria-label="Next upcoming event"
                  className="cursor-pointer rounded-full p-0.5 hover:text-white"
                >
                  <ChevronRight className="h-3 w-3" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss event notification"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3">
          <h4 className="text-[15px] font-semibold leading-snug tracking-tight text-white transition-colors hover:text-signal">
            <Link href={`/events#${currentEvent.id}`}>{currentEvent.title}</Link>
          </h4>

          <div className="mt-2.5 flex items-center gap-2 text-[12.5px] text-white/75">
            <Calendar className="h-4 w-4 shrink-0 text-signal" />
            <span className="font-semibold text-white">
              {currentEvent.start
                ? `${month(currentEvent.start)} ${dayRange(currentEvent)}`
                : 'Date to be announced'}
            </span>
            {currentEvent.time && (
              <>
                <span className="text-white/30">•</span>
                <span className="truncate text-white/60">{currentEvent.time.split(',')[0]}</span>
              </>
            )}
          </div>

          <div className="mt-1 flex items-center gap-2 text-[12px] text-white/55">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-white/40" />
            <span className="truncate">{currentEvent.location}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
          <div className="flex items-center gap-2">
            {currentEvent.registrationUrl ? (
              <a
                href={currentEvent.registrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-center gap-1.5 rounded-full bg-signal px-4 py-2 text-xs font-bold text-ink shadow-sm transition-all hover:scale-[1.02] hover:bg-signal/90"
              >
                <span>{currentEvent.start ? 'Register' : 'Notify me'}</span>
              </a>
            ) : (
              <Link
                href={`/events?register=${encodeURIComponent(currentEvent.id)}#${currentEvent.id}`}
                className="group inline-flex items-center justify-center gap-1.5 rounded-full bg-signal px-4 py-2 text-xs font-bold text-ink shadow-sm transition-all hover:scale-[1.02] hover:bg-signal/90"
              >
                <span>{currentEvent.start ? 'Register' : 'Notify me'}</span>
              </Link>
            )}

            <Link
              href={`/events#${currentEvent.id}`}
              className="rounded-full border border-white/20 px-3.5 py-2 text-xs font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white"
            >
              Details
            </Link>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            className="cursor-pointer text-[11.5px] font-medium text-white/45 transition-colors hover:text-white"
          >
            Dismiss
          </button>
        </div>
      </div>
    </aside>
  );
}
