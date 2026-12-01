import { NextResponse, after } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { eventRegistrations, events } from '@/lib/db/schema';
import { sendEventRegistrationEmails } from '@/lib/mailer';
import { longDate } from '@/components/events/events-data';

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export async function POST(request: Request) {
  let body: {
    eventId?: unknown;
    eventSlug?: unknown;
    eventTitle?: unknown;
    name?: unknown;
    email?: unknown;
    phone?: unknown;
    company?: unknown;
    notes?: unknown;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 });
  }

  const rawEventId =
    typeof body.eventId === 'number' && Number.isInteger(body.eventId)
      ? body.eventId
      : null;
  const eventSlug = typeof body.eventSlug === 'string' ? body.eventSlug.trim() : '';
  const bodyEventTitle = typeof body.eventTitle === 'string' ? body.eventTitle.trim() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const company = typeof body.company === 'string' ? body.company.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

  if (!eventSlug || !bodyEventTitle) {
    return NextResponse.json({ error: 'Event details are required.' }, { status: 400 });
  }

  if (!name || name.length < 2) {
    return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
  }

  if (!email || !isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  let matchedEvent: typeof events.$inferSelect | undefined;
  try {
    const rows = rawEventId
      ? await db.select().from(events).where(eq(events.id, rawEventId)).limit(1)
      : await db.select().from(events).where(eq(events.slug, eventSlug)).limit(1);
    matchedEvent = rows[0];
  } catch (err) {
    console.warn('Event lookup before registration failed:', err);
  }

  const canonicalId = matchedEvent?.id ?? rawEventId;
  const canonicalSlug = matchedEvent?.slug ?? eventSlug;
  const canonicalTitle = matchedEvent?.title ?? bodyEventTitle;
  const dateLabel = matchedEvent
    ? longDate({
        start: matchedEvent.startDate?.toISOString(),
        end: matchedEvent.endDate?.toISOString(),
      })
    : 'Date to be announced';

  let registrationId: number | null = null;
  let alreadyRegistered = false;

  try {
    const existing = await db
      .select({ id: eventRegistrations.id })
      .from(eventRegistrations)
      .where(
        and(
          eq(eventRegistrations.eventSlug, canonicalSlug),
          eq(eventRegistrations.email, email),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      alreadyRegistered = true;
      registrationId = existing[0].id;
      await db
        .update(eventRegistrations)
        .set({
          name,
          phone: phone || null,
          company: company || null,
          notes: notes || null,
        })
        .where(eq(eventRegistrations.id, existing[0].id));
    } else {
      const [inserted] = await db
        .insert(eventRegistrations)
        .values({
          eventId: canonicalId,
          eventSlug: canonicalSlug,
          eventTitle: canonicalTitle,
          name,
          email,
          phone: phone || null,
          company: company || null,
          notes: notes || null,
        })
        .returning({ id: eventRegistrations.id });

      registrationId = inserted?.id ?? null;
    }
  } catch (error) {
    console.error('Failed to save event registration:', error);
    return NextResponse.json(
      { error: 'Unable to save registration right now. Please try again.' },
      { status: 500 },
    );
  }

  if (!alreadyRegistered) {
    after(async () => {
      try {
        await sendEventRegistrationEmails({
          eventTitle: canonicalTitle,
          dateLabel,
          timeLabel: matchedEvent?.timeLabel ?? null,
          location: matchedEvent?.location ?? 'Shared upon confirmation',
          format: matchedEvent?.format ?? null,
          name,
          email,
          phone,
          company,
          notes,
        });
      } catch (err) {
        console.warn('Background event registration emails failed:', err);
      }
    });
  }

  return NextResponse.json({
    success: true,
    id: registrationId,
    alreadyRegistered,
    message: alreadyRegistered
      ? `Your registration for "${canonicalTitle}" (${email}) is already confirmed and has been updated.`
      : `You're registered for "${canonicalTitle}". We've sent confirmation details for ${email}.`,
  });
}
