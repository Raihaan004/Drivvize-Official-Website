import { desc, eq, sql } from 'drizzle-orm';
import { db, logQueryFallback } from '@/lib/db';
import { eventRegistrations, events, type EventRow } from '@/lib/db/schema';
import type { EventKind } from '@/components/events/events-data';
import {
  parseJsonStringArray,
  toPublicPastEvent,
  toPublicUpcomingEvent,
  type DbEventSerialized,
  type EventFormat,
  type EventStatus,
} from './eventConstants';

export function serializeEventRow(
  row: EventRow,
  registrationCount?: number,
): DbEventSerialized {
  const kind: EventKind = row.kind === 'external' ? 'external' : 'internal';
  const format: EventFormat =
    row.format === 'In person' || row.format === 'Hybrid' ? row.format : 'Online';
  const status: EventStatus = row.status === 'past' ? 'past' : 'upcoming';

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    kind,
    format,
    status,
    startDate: row.startDate ? row.startDate.toISOString() : null,
    endDate: row.endDate ? row.endDate.toISOString() : null,
    timeLabel: row.timeLabel ?? null,
    location: row.location,
    hosts: parseJsonStringArray(row.hosts, ['Drivvize Engineering']),
    about: row.about,
    agenda: parseJsonStringArray(row.agenda, []),
    tags: parseJsonStringArray(row.tags, []),
    role: row.role ?? null,
    year: row.year ?? null,
    image: row.image ?? null,
    registrationUrl: row.registrationUrl ?? null,
    isFeatured: row.isFeatured,
    isPublished: row.isPublished,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    registrationCount,
  };
}

export type PublicUpcomingEvent = ReturnType<typeof toPublicUpcomingEvent>;
export type PublicPastEvent = ReturnType<typeof toPublicPastEvent>;

function isEventExpired(row: DbEventSerialized, nowMs: number): boolean {
  const effectiveEnd = row.endDate ?? row.startDate;
  if (!effectiveEnd) return false;
  const endMs = new Date(effectiveEnd).getTime();
  return !Number.isNaN(endMs) && endMs < nowMs;
}

export async function getPublicEventsData(): Promise<{
  upcoming: PublicUpcomingEvent[];
  past: PublicPastEvent[];
}> {
  try {
    const rows = await db
      .select()
      .from(events)
      .where(eq(events.isPublished, true))
      .orderBy(desc(events.isFeatured), desc(events.createdAt));

    if (rows.length === 0) {
      return {
        upcoming: [],
        past: [],
      };
    }

    const nowMs = Date.now();
    const serialized = rows.map((r) => serializeEventRow(r));

    const upcomingRows: DbEventSerialized[] = [];
    const pastRows: DbEventSerialized[] = [];

    for (const row of serialized) {
      if (row.status === 'past' || isEventExpired(row, nowMs)) {
        pastRows.push(row);
      } else {
        upcomingRows.push(row);
      }
    }

    upcomingRows.sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      if (a.startDate && b.startDate) {
        return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
      }
      if (a.startDate) return -1;
      if (b.startDate) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    pastRows.sort((a, b) => {
      const yA = a.year ?? (a.startDate ? new Date(a.startDate).getFullYear() : 0);
      const yB = b.year ?? (b.startDate ? new Date(b.startDate).getFullYear() : 0);
      if (yB !== yA) return yB - yA;
      const dA = a.startDate ? new Date(a.startDate).getTime() : 0;
      const dB = b.startDate ? new Date(b.startDate).getTime() : 0;
      return dB - dA;
    });

    return {
      upcoming: upcomingRows.map(toPublicUpcomingEvent),
      past: pastRows.map(toPublicPastEvent),
    };
  } catch (error) {
    logQueryFallback('Failed to query events from Neon Postgres', error);
    return {
      upcoming: [],
      past: [],
    };
  }
}

export async function getAdminEventsWithCounts(): Promise<DbEventSerialized[]> {
  const [rows, counts] = await Promise.all([
    db.select().from(events).orderBy(desc(events.createdAt)),
    db
      .select({
        eventSlug: eventRegistrations.eventSlug,
        total: sql<number>`count(*)::int`,
      })
      .from(eventRegistrations)
      .groupBy(eventRegistrations.eventSlug),
  ]);

  const countMap = new Map(counts.map((c) => [c.eventSlug, Number(c.total || 0)]));
  return rows.map((row) => serializeEventRow(row, countMap.get(row.slug) ?? 0));
}
