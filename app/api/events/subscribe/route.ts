import { NextResponse, after } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { eventSubscribers } from '@/lib/db/schema';
import { sendEventSubscriptionEmails } from '@/lib/mailer';

const VALID_TOPICS = new Set([
  'All events',
  'Internal trainings',
  'External conferences',
]);

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export async function POST(request: Request) {
  let body: {
    email?: unknown;
    name?: unknown;
    topic?: unknown;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const rawTopic = typeof body.topic === 'string' ? body.topic.trim() : 'All events';
  const topic = VALID_TOPICS.has(rawTopic) ? rawTopic : 'All events';

  if (!email || !isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  let alreadySubscribed = false;

  try {
    const existing = await db
      .select({ id: eventSubscribers.id })
      .from(eventSubscribers)
      .where(eq(eventSubscribers.email, email))
      .limit(1);

    if (existing.length > 0) {
      alreadySubscribed = true;
      await db
        .update(eventSubscribers)
        .set({
          topic,
          ...(name ? { name } : {}),
        })
        .where(eq(eventSubscribers.id, existing[0].id));
    } else {
      await db.insert(eventSubscribers).values({
        email,
        name: name || null,
        topic,
      });
    }
  } catch (error) {
    console.error('Failed to save event subscriber:', error);
    return NextResponse.json(
      { error: 'Unable to save subscription right now. Please try again.' },
      { status: 500 },
    );
  }

  if (!alreadySubscribed) {
    after(async () => {
      try {
        await sendEventSubscriptionEmails({ email, name: name || null, topic });
      } catch (err) {
        console.warn('Background event subscription email failed:', err);
      }
    });
  }

  return NextResponse.json({
    success: true,
    alreadySubscribed,
    message: alreadySubscribed
      ? `You're already subscribed (${email}). Your alert preference is set to ${topic}.`
      : `Subscribed! We'll notify ${email} when upcoming Drivvize events are announced.`,
  });
}

