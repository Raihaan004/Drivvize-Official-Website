'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, ExternalLink } from 'lucide-react';
import type { PublicUpcomingEvent } from '@/lib/eventQueries';
import { googleCalendarUrlFor, longDate } from './events-data';
import { downloadIcs } from './EventUiParts';

export function RegistrationModal({
  event,
  onClose,
}: {
  event: PublicUpcomingEvent;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/events/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.dbId ?? null,
          eventSlug: event.id,
          eventTitle: event.title,
          name,
          email,
          phone,
          company,
          notes,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not complete registration.');
        return;
      }
      setSuccessMsg(data.message || 'Registration confirmed.');
    } catch {
      setError('Network error while submitting registration.');
    } finally {
      setSubmitting(false);
    }
  };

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
        aria-label={`Register for ${event.title}`}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-white text-ink shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line bg-ink px-6 py-5 text-white">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-signal">
              {event.start ? 'Event Registration' : 'Notify Me When Dates Open'}
            </p>
            <h3 className="mt-1 text-lg font-semibold leading-snug">{event.title}</h3>
            <p className="mt-1 text-xs text-white/65">
              {longDate(event)}
              {event.time ? ` · ${event.time}` : ''} · {event.format}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="cursor-pointer rounded-full px-2.5 py-1 text-lg text-white/60 hover:bg-white/10 hover:text-white"
          >
            &times;
          </button>
        </div>

        <div className="p-6">
          {successMsg ? (
            <div className="space-y-5 py-3 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-base font-bold text-ink">{successMsg}</p>

              {event.start && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <a
                    href={googleCalendarUrlFor(event)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-bold text-ink hover:bg-paper"
                  >
                    <Calendar className="h-3.5 w-3.5 text-brand" />
                    <span>Add to Google Calendar</span>
                    <ExternalLink className="h-3 w-3 text-ink/45" />
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadIcs(event)}
                    className="cursor-pointer rounded-full border border-line px-4 py-2 text-xs font-bold text-ink hover:bg-paper"
                  >
                    Download .ics
                  </button>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full bg-ink px-7 py-2.5 text-xs font-bold text-white hover:bg-deep"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                    Company / OEM
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Organization"
                    className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                  Questions or Topics of Interest (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any specific standard or topic you'd like covered..."
                  className="w-full rounded-xl border border-line bg-paper p-3 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full border border-line px-5 py-2.5 text-xs font-bold text-ink hover:bg-paper"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-full bg-signal px-6 py-2.5 text-xs font-bold text-ink hover:bg-yellow-400 disabled:opacity-60"
                >
                  {submitting
                    ? 'Submitting...'
                    : event.start
                    ? 'Confirm Registration'
                    : 'Notify Me'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

