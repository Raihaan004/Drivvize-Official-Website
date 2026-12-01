import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { eventSubscribers } from '@/lib/db/schema';
import { getAdminSession } from '@/lib/adminAuth';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const rows = await db
      .select()
      .from(eventSubscribers)
      .orderBy(desc(eventSubscribers.createdAt));

    return NextResponse.json({ success: true, subscribers: rows });
  } catch (error) {
    console.error('Fetch event subscribers error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve event subscribers' },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const idParam = searchParams.get('id');
  const subId = idParam ? parseInt(idParam, 10) : NaN;
  if (Number.isNaN(subId)) {
    return NextResponse.json({ error: 'Invalid subscriber ID' }, { status: 400 });
  }

  try {
    const [deleted] = await db
      .delete(eventSubscribers)
      .where(eq(eventSubscribers.id, subId))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: 'Subscriber not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete event subscriber error:', error);
    return NextResponse.json({ error: 'Failed to remove subscriber' }, { status: 500 });
  }
}

