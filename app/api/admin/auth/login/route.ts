import { NextResponse } from 'next/server';
import {
  isAdminAuthConfigured,
  validateAdminCredentials,
  signAdminToken,
  setAdminSessionCookie,
} from '@/lib/adminAuth';

export async function POST(req: Request) {
  try {
    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        {
          success: false,
          code: 'ADMIN_AUTH_NOT_CONFIGURED',
          error:
            'Admin credentials are not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local.',
        },
        { status: 503 },
      );
    }

    const body = (await req.json()) as { email?: unknown; password?: unknown };
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email.trim() || !password.trim()) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 },
      );
    }

    const isValid = validateAdminCredentials(email, password);

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid admin email or password' },
        { status: 401 },
      );
    }

    const token = signAdminToken(email);
    const forwardedProto = req.headers.get('x-forwarded-proto');
    const isHttps = forwardedProto === 'https' || req.url.startsWith('https://');
    await setAdminSessionCookie(token, isHttps);

    return NextResponse.json({
      success: true,
      message: 'Admin authentication successful',
      user: {
        email: email.trim().toLowerCase(),
        role: 'superadmin',
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error during login' },
      { status: 500 },
    );
  }
}
