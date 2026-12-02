import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import Nav from '@/components/premium-home/Nav';
import { EventsClient } from '@/components/events/EventsClient';
import { getPublicEventsData } from '@/lib/eventQueries';

export const metadata: Metadata = {
  title: 'Events & Trainings | Meet Drivvize in person or online | Drivvize',
  description:
    'Our own automotive functional safety and cybersecurity trainings, workshops, and industry conferences where Drivvize speaks.',
};

async function EventsContent() {
  await connection();
  const { upcoming, past } = await getPublicEventsData();
  return <EventsClient initialUpcoming={upcoming} initialPast={past} />;
}

function EventsLoadingShell() {
  return (
    <div className="min-h-screen bg-ink text-white">
      <Nav />
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 pt-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-signal border-t-transparent" />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/60">
          Loading events...
        </p>
      </div>
    </div>
  );
}

export default function EventsPage() {
  return (
    <Suspense fallback={<EventsLoadingShell />}>
      <EventsContent />
    </Suspense>
  );
}
