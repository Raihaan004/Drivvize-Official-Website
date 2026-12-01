'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Bell, Search, X } from 'lucide-react';
import Nav from '@/components/premium-home/Nav';
import Footer from '@/components/premium-home/Footer';
import { Reveal } from '@/components/premium-home/hooks';
import type { PublicPastEvent, PublicUpcomingEvent } from '@/lib/eventQueries';
import { dayRange, longDate, month, weekday, type EventKind } from './events-data';
import {
  Arrow,
  CalendarMenu,
  Hosts,
  KindBadge,
  ShareEventButton,
} from './EventUiParts';
import { RegistrationModal } from './RegistrationModal';
import { EventNotifyModal, EventSubscribeForm } from './EventNotifyModal';
import { PastEventModal } from './PastEventModal';

type KindFilter = 'all' | EventKind;

function useCountdown(iso?: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const initTimer = window.setTimeout(() => setNow(Date.now()), 0);
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(t);
    };
  }, []);
  if (!iso || now === null) return null;
  const ms = Math.max(0, new Date(iso).getTime() - now);
  return {
    d: Math.floor(ms / 864e5),
    h: Math.floor(ms / 36e5) % 24,
    m: Math.floor(ms / 6e4) % 60,
    s: Math.floor(ms / 1e3) % 60,
    over: ms === 0,
  };
}

function Featured({
  e,
  onRegister,
}: {
  e: PublicUpcomingEvent;
  onRegister: (event: PublicUpcomingEvent) => void;
}) {
  const c = useCountdown(e.start);
  return (
    <Reveal className="mb-20">
      <div id={e.id} className="relative isolate overflow-hidden bg-ink text-white scroll-mt-28">
        <img
          src={e.image}
          alt={e.title}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,16,24,0.95),rgba(10,16,24,0.72)_55%,rgba(10,16,24,0.52))]" />
        <div className="grid gap-12 p-8 sm:p-12 lg:grid-cols-12 lg:p-16">
          <div className="lg:col-span-7">
            <div className="mb-8 flex flex-wrap items-center gap-3">
              <span className="eyebrow !text-[11px] text-signal">Next up</span>
              <KindBadge kind={e.kind} dark />
              <span className="rounded-full border border-white/30 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]">
                {e.format}
              </span>
            </div>
            <h2 className="title text-white text-[clamp(2rem,4.2vw,3.8rem)]">{e.title}</h2>
            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-white/75">{e.about}</p>

            {e.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {e.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/20 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/80"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <dl className="mt-10 grid gap-6 sm:grid-cols-3">
              {[
                ['Date', longDate(e)],
                ['Time', e.time ?? 'To be announced'],
                ['Where', e.location],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">
                    {k}
                  </dt>
                  <dd className="mt-1.5 text-[15px] font-medium">{v}</dd>
                </div>
              ))}
            </dl>

            {e.agenda && e.agenda.length > 0 && (
              <ul className="mt-8 grid gap-2.5 sm:grid-cols-2">
                {e.agenda.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm text-white/75">
                    <i className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rotate-45 bg-signal" />
                    {item}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-10">
              <Hosts names={e.hosts} dark />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-10 lg:col-span-5">
            {c && (
              <div className="grid grid-cols-4 gap-3" aria-label="Countdown to event">
                {(
                  [
                    ['Days', c.d],
                    ['Hours', c.h],
                    ['Mins', c.m],
                    ['Secs', c.s],
                  ] as const
                ).map(([l, n]) => (
                  <div
                    key={l}
                    className="border border-white/15 bg-white/[0.04] py-5 text-center backdrop-blur"
                  >
                    <div className="title text-white text-[clamp(2rem,3.4vw,3.2rem)] !font-extralight tabular-nums leading-none">
                      {String(n).padStart(2, '0')}
                    </div>
                    <div className="mt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">
                      {l}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {e.registrationUrl ? (
                <a
                  href={e.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-3 rounded-full bg-signal px-7 py-4 text-[14px] font-bold text-ink transition-transform hover:-translate-y-0.5"
                >
                  {e.start ? 'Register' : 'Notify me'}
                  <Arrow className="transition-transform group-hover:translate-x-1.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onRegister(e)}
                  className="group inline-flex cursor-pointer items-center gap-3 rounded-full bg-signal px-7 py-4 text-[14px] font-bold text-ink transition-transform hover:-translate-y-0.5"
                >
                  {e.start ? 'Register' : 'Notify me'}
                  <Arrow className="transition-transform group-hover:translate-x-1.5" />
                </button>
              )}
              <CalendarMenu event={e} dark />
              <ShareEventButton slug={e.id} title={e.title} dark />
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}

function EventRow({
  e,
  open,
  toggle,
  onRegister,
  i,
}: {
  e: PublicUpcomingEvent;
  open: boolean;
  toggle: () => void;
  onRegister: (event: PublicUpcomingEvent) => void;
  i: number;
}) {
  return (
    <Reveal delay={(i % 3) * 70}>
      <article id={e.id} className="border-t border-ink/10 scroll-mt-28">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className="group grid w-full cursor-pointer grid-cols-[4.5rem_1fr] items-center gap-5 py-8 text-left sm:grid-cols-[7rem_1fr_auto] sm:gap-10"
        >
          <div className="text-center sm:text-left">
            {e.start ? (
              <>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                  {month(e.start)}
                </p>
                <p className="title text-[clamp(2.2rem,4vw,3.6rem)] !font-extralight leading-none">
                  {dayRange(e)}
                </p>
                <p className="mt-1 hidden text-xs font-semibold text-ink/45 sm:block">
                  {weekday(e.start)}
                </p>
              </>
            ) : (
              <p className="title text-4xl !font-extralight text-ink/40">TBA</p>
            )}
          </div>

          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <KindBadge kind={e.kind} />
              <span className="rounded-full border border-ink/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-ink/60">
                {e.format}
              </span>
              {e.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink/60"
                >
                  {tag}
                </span>
              ))}
            </div>
            <h3 className="text-[clamp(1.35rem,2.3vw,2rem)] font-light leading-tight tracking-tight transition-colors group-hover:text-deep">
              {e.title}
            </h3>
            <p className="mt-2 text-sm font-medium text-ink/55">
              {e.time ? `${e.time} · ` : ''}
              {e.location}
            </p>
          </div>

          <span
            className={`col-span-2 flex items-center gap-3 text-[13px] font-bold sm:col-span-1 ${
              open ? 'text-deep' : ''
            }`}
          >
            {open ? 'Hide details' : 'Details'}
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full border border-ink/20 transition-all duration-500 group-hover:border-signal group-hover:bg-signal ${
                open ? 'rotate-45 bg-signal !border-signal' : ''
              }`}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </span>
          </span>
        </button>

        <div
          className={`grid transition-all duration-700 ease-out ${
            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="grid gap-10 pb-12 sm:pl-[9rem] lg:grid-cols-12">
              <div className="relative aspect-[4/3] overflow-hidden bg-deep lg:col-span-4">
                <img
                  src={e.image}
                  alt={e.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="lg:col-span-8">
                <p className="eyebrow mb-4 !text-[11px] text-brand">About this event</p>
                <p className="max-w-2xl text-[17px] leading-[1.75] text-ink/70">{e.about}</p>

                <dl className="mt-8 grid gap-6 border-y border-ink/10 py-6 sm:grid-cols-3">
                  {[
                    ['Date', longDate(e)],
                    ['Time', e.time ?? 'To be announced'],
                    ['Where', e.location],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink/40">
                        {k}
                      </dt>
                      <dd className="mt-1.5 text-[15px] font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>

                {e.agenda && e.agenda.length > 0 && (
                  <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                    {e.agenda.map((a) => (
                      <li key={a} className="flex gap-3 text-[15px] text-ink/75">
                        <i className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rotate-45 bg-brand" />
                        {a}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
                  <Hosts names={e.hosts} />
                  <div className="flex flex-wrap items-center gap-3">
                    {e.registrationUrl ? (
                      <a
                        href={e.registrationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/b inline-flex items-center gap-3 rounded-full bg-signal px-6 py-3.5 text-[13px] font-bold transition-transform hover:-translate-y-0.5"
                      >
                        {e.start ? 'Register' : 'Notify me'}
                        <Arrow className="transition-transform group-hover/b:translate-x-1.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRegister(e)}
                        className="group/b inline-flex cursor-pointer items-center gap-3 rounded-full bg-signal px-6 py-3.5 text-[13px] font-bold transition-transform hover:-translate-y-0.5"
                      >
                        {e.start ? 'Register' : 'Notify me'}
                        <Arrow className="transition-transform group-hover/b:translate-x-1.5" />
                      </button>
                    )}
                    <CalendarMenu event={e} compact />
                    <ShareEventButton slug={e.id} title={e.title} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export function EventsClient({
  initialUpcoming = [],
  initialPast = [],
}: {
  initialUpcoming?: PublicUpcomingEvent[];
  initialPast?: PublicPastEvent[];
}) {
  const searchParams = useSearchParams();
  const [kind, setKind] = useState<KindFilter>('all');
  const [scope, setScope] = useState<'upcoming' | 'past'>(() =>
    searchParams.get('scope') === 'past' ? 'past' : 'upcoming',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [registerEvent, setRegisterEvent] = useState<PublicUpcomingEvent | null>(null);
  const [selectedPast, setSelectedPast] = useState<PublicPastEvent | null>(null);
  const [notifyModalOpen, setNotifyModalOpen] = useState(false);

  // Sync deep-link URL hash (#slug) & ?register=<slug>
  useEffect(() => {
    const syncFromUrl = () => {
      const registerSlug = searchParams.get('register')?.trim();
      const rawHash = window.location.hash.replace(/^#/, '').trim();
      const targetSlug = registerSlug || rawHash;
      if (!targetSlug) return;

      const upcomingMatch = initialUpcoming.find((e) => e.id === targetSlug);
      if (upcomingMatch) {
        setScope('upcoming');
        setKind('all');
        setSearchQuery('');
        setOpen(upcomingMatch.id);
        if (registerSlug && !upcomingMatch.registrationUrl) {
          setRegisterEvent(upcomingMatch);
        }
        window.setTimeout(() => {
          document.getElementById(upcomingMatch.id)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
        return;
      }

      const pastMatch = initialPast.find((e) => e.id === targetSlug);
      if (pastMatch) {
        setScope('past');
        setKind('all');
        setSearchQuery('');
        setSelectedPast(pastMatch);
      }
    };

    syncFromUrl();
    window.addEventListener('hashchange', syncFromUrl);
    return () => window.removeEventListener('hashchange', syncFromUrl);
  }, [initialUpcoming, initialPast, searchParams]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const up = useMemo(
    () =>
      initialUpcoming.filter((e) => {
        if (kind !== 'all' && e.kind !== kind) return false;
        if (!normalizedQuery) return true;
        return (
          e.title.toLowerCase().includes(normalizedQuery) ||
          e.location.toLowerCase().includes(normalizedQuery) ||
          e.about.toLowerCase().includes(normalizedQuery) ||
          e.hosts.some((h) => h.toLowerCase().includes(normalizedQuery)) ||
          e.tags.some((t) => t.toLowerCase().includes(normalizedQuery))
        );
      }),
    [initialUpcoming, kind, normalizedQuery],
  );

  const featured = useMemo(
    () =>
      !normalizedQuery
        ? up.find((e) => e.isFeatured && e.start) ??
          up.find((e) => e.start) ??
          up.find((e) => e.isFeatured) ??
          up[0]
        : undefined,
    [up, normalizedQuery],
  );

  const rest = useMemo(() => up.filter((e) => e !== featured), [up, featured]);

  const past = useMemo(
    () =>
      initialPast.filter((e) => {
        if (kind !== 'all' && e.kind !== kind) return false;
        if (!normalizedQuery) return true;
        return (
          e.title.toLowerCase().includes(normalizedQuery) ||
          (e.about ?? '').toLowerCase().includes(normalizedQuery) ||
          (e.location ?? '').toLowerCase().includes(normalizedQuery) ||
          e.role.toLowerCase().includes(normalizedQuery) ||
          (e.hosts ?? []).some((h) => h.toLowerCase().includes(normalizedQuery)) ||
          (e.tags ?? []).some((t) => t.toLowerCase().includes(normalizedQuery))
        );
      }),
    [initialPast, kind, normalizedQuery],
  );

  return (
    <div className="bg-white text-ink selection:bg-signal selection:text-ink">
      <Nav />
      <main id="main-content">
        <section className="relative isolate flex min-h-[58svh] items-end overflow-hidden bg-ink text-white">
          <img
            src="/images/learn_img/events_img/event-banner.jpg"
            alt="Drivvize engineering events and conferences"
            className="kenburns absolute inset-0 -z-20 h-full w-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(10,16,24,0.88),rgba(10,16,24,0.35)),linear-gradient(0deg,rgba(10,16,24,0.7),transparent_50%)]" />
          <div className="mx-auto w-full max-w-[1320px] px-6 pb-20 pt-40 lg:px-10 lg:pb-24">
            <p className="eyebrow fade-up mb-6 text-signal">Events</p>
            <h1 className="title text-white max-w-4xl text-[clamp(2.8rem,7vw,6.2rem)]">
              {['Meet', 'us', 'in', 'person,', 'or', 'online.'].map((w, i) => (
                <span key={w} className="word mr-[0.22em]">
                  <span
                    className={
                      i === 0 || i === 3 ? 'font-semibold text-white' : 'text-white/80'
                    }
                    style={{ animationDelay: `${150 + i * 90}ms` }}
                  >
                    {w}
                  </span>
                </span>
              ))}
            </h1>
            <div
              className="fade-up mt-8 flex flex-wrap items-center justify-between gap-6"
              style={{ animationDelay: '0.9s' }}
            >
              <p className="max-w-lg text-[17px] leading-relaxed text-white/75">
                Our own trainings and workshops, and the industry conferences where we speak.
              </p>
              <button
                type="button"
                onClick={() => setNotifyModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/30 bg-white/10 px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white backdrop-blur transition-colors hover:border-signal hover:bg-signal hover:text-ink"
              >
                <Bell className="h-4 w-4" />
                <span>Get Event Alerts</span>
              </button>
            </div>
          </div>
        </section>

        <section className="py-20 lg:py-28">
          <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
            {/* Controls */}
            <div className="mb-14 flex flex-col gap-5 border-b border-ink/10 pb-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex gap-8" role="tablist" aria-label="Upcoming or past">
                {(
                  [
                    ['upcoming', `Upcoming (${initialUpcoming.length})`],
                    ['past', `Past (${initialPast.length})`],
                  ] as const
                ).map(([s, label]) => (
                  <button
                    key={s}
                    type="button"
                    role="tab"
                    aria-selected={scope === s}
                    onClick={() => setScope(s)}
                    className={`relative cursor-pointer pb-3 text-[13px] font-bold uppercase tracking-[0.14em] transition-colors ${
                      scope === s ? 'text-ink' : 'text-ink/40 hover:text-ink/70'
                    }`}
                  >
                    {label}
                    <span
                      className={`absolute inset-x-0 -bottom-[25px] h-[3px] origin-left bg-signal transition-transform duration-500 ${
                        scope === s ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative min-w-[230px]">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-ink/40" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search events, speakers, topics..."
                    aria-label="Search events"
                    className="w-full rounded-full border border-ink/15 bg-paper py-2 pr-8 pl-9 text-xs font-medium text-ink placeholder:text-ink/40 focus:border-brand focus:bg-white focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-ink/40 hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Event type">
                  {(
                    [
                      ['all', 'All events'],
                      ['internal', 'Internal'],
                      ['external', 'External'],
                    ] as const
                  ).map(([k, l]) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={kind === k}
                      onClick={() => setKind(k)}
                      className={`cursor-pointer rounded-full px-4 py-2 text-[12.5px] font-bold transition-colors ${
                        kind === k
                          ? 'bg-ink text-white'
                          : 'text-ink/55 hover:bg-paper hover:text-ink'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {scope === 'upcoming' ? (
              <div key={`u-${kind}-${normalizedQuery}`}>
                {featured && <Featured e={featured} onRegister={setRegisterEvent} />}
                {rest.length > 0 && (
                  <div>
                    {featured && (
                      <Reveal className="mb-6 flex items-center gap-4">
                        <p className="eyebrow text-ink/50">Also coming up</p>
                        <span className="h-px flex-1 bg-ink/10" />
                      </Reveal>
                    )}
                    {rest.map((e, i) => (
                      <EventRow
                        key={e.id}
                        e={e}
                        i={i}
                        open={open === e.id}
                        toggle={() => setOpen(open === e.id ? null : e.id)}
                        onRegister={setRegisterEvent}
                      />
                    ))}
                    <div className="border-t border-ink/10" />
                  </div>
                )}

                {up.length === 0 && (
                  <div className="mx-auto max-w-2xl rounded-3xl border border-ink/10 bg-paper p-8 text-center sm:p-12">
                    {initialUpcoming.length > 0 ? (
                      <>
                        <p className="text-lg font-medium text-ink">
                          No upcoming events match your current filter or search.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setKind('all');
                            setSearchQuery('');
                          }}
                          className="mt-5 cursor-pointer rounded-full bg-ink px-6 py-2.5 text-xs font-bold text-white hover:bg-deep"
                        >
                          Clear filters
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="eyebrow mb-3 text-brand">Stay Updated</p>
                        <h2 className="text-2xl font-light tracking-tight text-ink sm:text-3xl">
                          No upcoming events scheduled right now.
                        </h2>
                        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink/65">
                          Subscribe to get an email notification as soon as our next ISO 26262,
                          SOTIF, or ISO/SAE 21434 workshop or conference session is announced.
                        </p>
                        <div className="mx-auto mt-7 max-w-lg rounded-2xl border border-line bg-white p-5 shadow-xs">
                          <EventSubscribeForm compact />
                        </div>
                        {initialPast.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setScope('past')}
                            className="mt-6 cursor-pointer text-xs font-bold uppercase tracking-wider text-deep underline underline-offset-4 hover:text-ink"
                          >
                            Browse {initialPast.length} past event(s) &rarr;
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div
                key={`p-${kind}-${normalizedQuery}`}
                className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
              >
                {past.map((e, i) => (
                  <Reveal key={e.id} delay={(i % 3) * 100}>
                    <article id={e.id} className="group scroll-mt-28">
                      <button
                        type="button"
                        onClick={() => setSelectedPast(e)}
                        className="block w-full cursor-pointer text-left"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-deep">
                          <img
                            src={e.image}
                            alt={e.title}
                            loading="lazy"
                            className="h-full w-full object-cover grayscale transition-all duration-[1400ms] group-hover:scale-105 group-hover:grayscale-0"
                          />
                          <div className="absolute left-4 top-4">
                            <KindBadge kind={e.kind} dark />
                          </div>
                          <span className="absolute bottom-0 left-0 h-[3px] w-0 bg-signal transition-all duration-700 group-hover:w-full" />
                        </div>
                        <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                          {e.role}
                          {e.year ? ` · ${e.year}` : ''}
                        </p>
                        <h3 className="mt-2 text-2xl font-light leading-snug tracking-tight transition-colors group-hover:text-deep">
                          {e.title}
                        </h3>
                        {e.about && (
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink/60">
                            {e.about}
                          </p>
                        )}
                        <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-deep">
                          View session details <Arrow className="h-2.5 w-3.5" />
                        </span>
                      </button>
                    </article>
                  </Reveal>
                ))}
                {past.length === 0 && (
                  <p className="col-span-full py-24 text-center text-lg text-ink/50">
                    {initialPast.length === 0
                      ? 'No past events archived yet.'
                      : 'No past events match this filter or search.'}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="bg-paper py-24 lg:py-32">
          <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-10 px-6 lg:flex-row lg:items-center lg:px-10">
            <Reveal>
              <h2 className="title max-w-2xl text-[clamp(2rem,4vw,3.4rem)]">
                Want Drivvize at your event, or a <b>training for your team?</b>
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/contact"
                  className="group inline-flex items-center gap-4 rounded-full bg-signal px-8 py-5 text-[15px] font-bold transition-transform hover:-translate-y-1"
                >
                  Get in touch
                  <Arrow className="transition-transform group-hover:translate-x-2" />
                </Link>
                <button
                  type="button"
                  onClick={() => setNotifyModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-ink/20 bg-white px-7 py-5 text-[15px] font-bold text-ink transition-colors hover:border-ink"
                >
                  <Bell className="h-4 w-4 text-deep" />
                  <span>Get event alerts</span>
                </button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />

      {registerEvent && (
        <RegistrationModal event={registerEvent} onClose={() => setRegisterEvent(null)} />
      )}
      {selectedPast && (
        <PastEventModal event={selectedPast} onClose={() => setSelectedPast(null)} />
      )}
      {notifyModalOpen && <EventNotifyModal onClose={() => setNotifyModalOpen(false)} />}
    </div>
  );
}

export default EventsClient;
