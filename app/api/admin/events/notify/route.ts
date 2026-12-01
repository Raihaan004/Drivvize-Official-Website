import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { events, eventSubscribers } from '@/lib/db/schema';
import { getAdminSession } from '@/lib/adminAuth';
import { longDate } from '@/components/events/events-data';
import { normalizeRegistrationUrl } from '@/lib/eventConstants';
import { sendEventAnnouncementBlastEmail } from '@/lib/mailer';

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { eventId?: unknown };
  try {
    body = (await req.json()) as { eventId?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const eventId =
    typeof body.eventId === 'number' && Number.isInteger(body.eventId)
      ? body.eventId
      : parseInt(String(body.eventId ?? ''), 10);

  if (Number.isNaN(eventId)) {
    return NextResponse.json({ error: 'Valid event ID is required.' }, { status: 400 });
  }

  try {
    const [ev] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    if (!ev) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    if (!ev.isPublished) {
      return NextResponse.json(
        { error: 'Publish the event before sending notifications to subscribers.' },
        { status: 400 },
      );
    }

    const allSubscribers = await db.select().from(eventSubscribers);
    const matching = allSubscribers.filter((sub) => {
      if (sub.topic === 'All events') return true;
      if (sub.topic === 'Internal trainings') return ev.kind === 'internal';
      if (sub.topic === 'External conferences') return ev.kind === 'external';
      return true;
    });

    if (matching.length === 0) {
      return NextResponse.json({
        success: true,
        subscriberCount: 0,
        sentCount: 0,
        failedCount: 0,
        message: 'No matching event subscribers to notify yet.',
      });
    }

    const result = await sendEventAnnouncementBlastEmail({
      recipients: matching.map((s) => ({ email: s.email, name: s.name })),
      event: {
        slug: ev.slug,
        title: ev.title,
        kind: ev.kind,
        format: ev.format,
        dateLabel: longDate({
          start: ev.startDate?.toISOString(),
          end: ev.endDate?.toISOString(),
        }),
        timeLabel: ev.timeLabel,
        location: ev.location,
        about: ev.about,
        registrationUrl: normalizeRegistrationUrl(ev.registrationUrl),
      },
    });

    if (result.skippedReason && result.sentCount === 0) {
      return NextResponse.json(
        {
          success: false,
          error: result.skippedReason,
          subscriberCount: matching.length,
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      subscriberCount: matching.length,
      sentCount: result.sentCount,
      failedCount: result.failedCount,
      message: `Notification sent to ${result.sentCount} of ${matching.length} subscriber(s).`,
    });
  } catch (error) {
    console.error('Send event subscriber blast error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to dispatch event notifications.' },
      { status: 500 },
    );
  }
}

