'use client';

import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';

const TOPICS = [
  'All events',
  'Internal trainings',
  'External conferences',
] as const;

export function EventSubscribeForm({
  compact = false,
  onSuccess,
}: {
  compact?: boolean;
  onSuccess?: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('All events');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/events/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, topic }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.success) {
        setError(data.error || 'Could not subscribe.');
        return;
      }
      setSuccessMsg(data.message || 'Subscribed to event notifications.');
      onSuccess?.();
    } catch {
      setError('Network error while subscribing.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successMsg) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-left text-emerald-900">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div className="text-sm">
          <p className="font-bold">Event Alerts Enabled</p>
          <p className="mt-0.5 text-emerald-800/85">{successMsg}</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {error}
        </p>
      )}
      <div className={`grid gap-3 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink/65">
            Email *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="engineer@company.com"
            className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ink/65">
            Name (Optional)
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink/65">
          Notify Me About
        </label>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                topic === t
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-paper text-ink/70 hover:border-ink/30'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-signal px-6 py-3 text-xs font-bold text-ink transition-transform hover:-translate-y-0.5 hover:bg-yellow-400 disabled:opacity-60"
      >
        <Bell className="h-3.5 w-3.5" />
        <span>{submitting ? 'Subscribing...' : 'Notify me of new events'}</span>
      </button>
    </form>
  );
}

export function EventNotifyModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
        aria-label="Subscribe to Drivvize Event Notifications"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-white text-ink shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line bg-ink px-6 py-5 text-white">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-signal">
              Event Notifications
            </p>
            <h3 className="mt-1 text-lg font-semibold leading-snug">
              Get notified about upcoming trainings &amp; talks
            </h3>
            <p className="mt-1 text-xs text-white/65">
              Receive an email alert when Drivvize schedules new ISO 26262, SOTIF, or ISO/SAE 21434 sessions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification modal"
            className="cursor-pointer rounded-full px-2.5 py-1 text-lg text-white/60 hover:bg-white/10 hover:text-white"
          >
            &times;
          </button>
        </div>

        <div className="p-6">
          <EventSubscribeForm />
        </div>
      </div>
    </div>
  );
}

