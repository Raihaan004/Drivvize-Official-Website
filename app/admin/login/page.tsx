'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authConfigured, setAuthConfigured] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/auth/me')
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as {
          authenticated?: boolean;
          configured?: boolean;
        } | null;
        if (!mounted) return;
        if (res.ok && data?.authenticated) {
          router.replace('/admin');
          return;
        }
        if (typeof data?.configured === 'boolean') {
          setAuthConfigured(data.configured);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        code?: string;
      };

      if (!res.ok || !data.success) {
        if (data.code === 'ADMIN_AUTH_NOT_CONFIGURED') {
          setAuthConfigured(false);
        }
        throw new Error(data.error || 'Failed to authenticate');
      }

      router.replace('/admin');
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid credentials';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#060A11] px-4 py-12 text-white">
      {/* Subtle architectural grid & ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />
      <div className="pointer-events-none absolute top-1/4 left-1/2 -z-10 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/15 blur-[140px]" />
      <div className="pointer-events-none absolute right-10 bottom-10 -z-10 h-[340px] w-[340px] rounded-full bg-signal/10 blur-[120px]" />

      <div className="w-full max-w-[420px]">
        <div className="mb-7 text-center">
          <Link
            href="/"
            className="mb-5 inline-flex items-center justify-center rounded-xl border border-white/15 bg-white px-4 py-2 shadow-lg transition-transform hover:-translate-y-0.5"
          >
            <img
              src="/drivvize-logo.png"
              alt="Drivvize — Drive. Vision. Realize."
              className="h-8 w-auto object-contain"
            />
          </Link>

          <div className="mx-auto mb-2 inline-flex items-center gap-2 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-signal">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Drivvize Console</span>
          </div>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Admin Authentication
          </h1>
          <p className="mt-1.5 text-xs text-white/55 sm:text-sm">
            Sign in with your authorized administrator credentials to access the console.
          </p>
        </div>

        <div className="rounded-2xl border border-white/12 bg-[#0D1420]/90 p-6 shadow-2xl backdrop-blur-2xl sm:p-7">
          {authConfigured === false && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-signal" />
              <div>
                <p className="font-bold text-signal">Admin Credentials Not Set</p>
                <p className="mt-0.5 text-white/75">
                  Configure <code className="rounded bg-white/10 px-1">ADMIN_EMAIL</code> and{' '}
                  <code className="rounded bg-white/10 px-1">ADMIN_PASSWORD</code> in{' '}
                  <code className="rounded bg-white/10 px-1">.env.local</code>, then restart the server.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em] text-white/65"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter administrator email"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pr-4 pl-10 text-sm text-white placeholder-white/35 transition-all focus:border-signal focus:bg-white/[0.1] focus:outline-none focus:ring-1 focus:ring-signal"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em] text-white/65"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pr-10 pl-10 text-sm text-white placeholder-white/35 transition-all focus:border-signal focus:bg-white/[0.1] focus:outline-none focus:ring-1 focus:ring-signal"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-white/45 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-signal px-5 py-3 text-sm font-bold text-ink shadow-md transition-all hover:bg-yellow-400 active:scale-[0.99] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-ink border-t-transparent" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Console</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 border-t border-white/10 pt-4 text-center">
            <p className="text-[11px] text-white/45">
              Credentials are verified securely against environment configuration.
            </p>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/55 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Drivvize Public Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
