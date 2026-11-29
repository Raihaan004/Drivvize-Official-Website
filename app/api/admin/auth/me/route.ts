import { NextResponse } from 'next/server';
import { getAdminSession, isAdminAuthConfigured } from '@/lib/adminAuth';

export async function GET() {
  const configured = isAdminAuthConfigured();
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json(
      { authenticated: false, configured, error: 'Unauthorized' },
      { status: 401 },
    );
  }

  return NextResponse.json({
    authenticated: true,
    configured,
    user: {
      email: session.email,
      role: session.role,
    },
  });
}
