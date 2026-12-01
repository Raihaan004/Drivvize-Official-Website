'use client';

import React, { useEffect } from 'react';
import type { PublicPastEvent } from '@/lib/eventQueries';
import { longDate } from './events-data';
import { Hosts, KindBadge, ShareEventButton } from './EventUiParts';

export function PastEventModal({
  event,
  onClose,
}: {
  event: PublicPastEvent;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dateText = event.start
    ? longDate({ start: event.start, end: event.end })
    : event.year
    ? String(event.year)
    : 'Archived';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={event.title}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white text-ink shadow-2xl"
      >
        <div className="relative aspect-[16/8] w-full overflow-hidden bg-ink">
          <img src={event.image} alt={event.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-ink/70 text-lg text-white backdrop-blur hover:bg-ink"
          >
            &times;
          </button>
          <div className="absolute right-6 bottom-5 left-6 flex flex-wrap items-center gap-2.5 text-white">
            <KindBadge kind={event.kind} dark />
            {event.format && (
              <span className="rounded-full border border-white/30 bg-ink/40 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] backdrop-blur">
                {event.format}
              </span>
            )}
            <span className="rounded-full border border-white/30 bg-ink/40 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] backdrop-blur">
              {event.role}
              {event.year ? ` · ${event.year}` : ''}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <h2 className="text-2xl font-light tracking-tight text-ink sm:text-3xl">
            {event.title}
          </h2>

          {event.about && (
            <p className="mt-4 text-[16px] leading-[1.75] text-ink/75">{event.about}</p>
          )}

          <dl className="mt-6 grid gap-5 border-y border-ink/10 py-5 sm:grid-cols-3">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink/45">
                Date / Year
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ink">{dateText}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink/45">
                Time
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                {event.time || 'Completed session'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink/45">
                Where
              </dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                {event.location || 'Past event venue'}
              </dd>
            </div>
          </dl>

          {event.agenda && event.agenda.length > 0 && (
            <div className="mt-6">
              <p className="eyebrow mb-3 !text-[11px] text-brand">Topics covered</p>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {event.agenda.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm text-ink/75">
                    <i className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rotate-45 bg-brand" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {event.tags && event.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {event.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-ink/15 bg-paper px-3 py-1 text-[11px] font-semibold text-ink/70"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-6">
            {event.hosts && event.hosts.length > 0 ? (
              <Hosts names={event.hosts} />
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
              <ShareEventButton slug={event.id} title={event.title} />
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full bg-ink px-6 py-3 text-[13px] font-bold text-white hover:bg-deep"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

