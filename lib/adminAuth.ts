import crypto from 'crypto';
import { cookies } from 'next/headers';

const SESSION_COOKIE_NAME = 'drivvize_admin_session';

interface AdminPayload {
  email: string;
  role: string;
  exp: number;
}

function getConfiguredAdminCredentials(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? '';
  const password = process.env.ADMIN_PASSWORD?.trim() ?? '';

  if (!email || !password) {
    return null;
  }

  return { email, password };
}

function getSessionSecret(): string {
  const explicitSecret = process.env.ADMIN_JWT_SECRET?.trim();
  if (explicitSecret) {
    return explicitSecret;
  }

  const creds = getConfiguredAdminCredentials();
  const seed = `${creds?.email ?? ''}:${creds?.password ?? ''}:${process.env.DATABASE_URL ?? ''}`;
  return crypto.createHash('sha256').update(seed).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Returns true when ADMIN_EMAIL and ADMIN_PASSWORD are both configured in .env.local / env.
 */
export function isAdminAuthConfigured(): boolean {
  return getConfiguredAdminCredentials() !== null;
}

/**
 * Validate submitted credentials strictly against ADMIN_EMAIL and ADMIN_PASSWORD from env.
 */
export function validateAdminCredentials(email: string, pass: string): boolean {
  const configured = getConfiguredAdminCredentials();
  if (!configured) return false;

  const submittedEmail = email.trim().toLowerCase();
  const submittedPass = pass.trim();

  if (!submittedEmail || !submittedPass) return false;

  return (
    safeEqual(submittedEmail, configured.email) &&
    safeEqual(submittedPass, configured.password)
  );
}

/**
 * Generate a cryptographically signed HMAC token for the admin session.
 */
export function signAdminToken(email: string): string {
  const payload: AdminPayload = {
    email: email.trim().toLowerCase(),
    role: 'superadmin',
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

/**
 * Verify and decode an admin HMAC token against active env config.
 */
export function verifyAdminToken(token: string): AdminPayload | null {
  try {
    const configured = getConfiguredAdminCredentials();
    if (!configured) return null;

    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [encodedPayload, signature] = parts;
    const expectedSignature = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encodedPayload)
      .digest('base64url');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload: AdminPayload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    );

    if (!payload.exp || Date.now() > payload.exp) return null;
    if (!payload.email || !safeEqual(payload.email.trim().toLowerCase(), configured.email)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

/**
 * Get current admin session from incoming cookies.
 */
export async function getAdminSession(): Promise<AdminPayload | null> {
  if (!isAdminAuthConfigured()) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

/**
 * Set the admin session cookie on the response headers.
 */
export async function setAdminSessionCookie(token: string, isSecureRequest = false) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecureRequest,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

/**
 * Clear the admin session cookie on logout.
 */
export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export { SESSION_COOKIE_NAME };
