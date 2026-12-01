'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Briefcase,
  Calendar,
  CalendarPlus,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  PenSquare,
  Users,
  X,
} from 'lucide-react';

interface NavGroup {
  group: string;
  items: {
    label: string;
    href: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Overview',
    items: [{ label: 'Dashboard', href: '/admin', Icon: LayoutDashboard }],
  },
  {
    group: 'Publishing',
    items: [
      { label: 'Blog Overview', href: '/admin/blogs/overview', Icon: BarChart3 },
      { label: 'Blog Posts', href: '/admin/blogs', Icon: Newspaper },
      { label: 'Write New Blog', href: '/admin/blogs/new', Icon: PenSquare },
      { label: 'Comments', href: '/admin/blogs/comments', Icon: MessageSquare },
      { label: 'Writers', href: '/admin/blogs/writers', Icon: Users },
      { label: 'Events', href: '/admin/events', Icon: Calendar },
      { label: 'Post New Event', href: '/admin/events/new', Icon: CalendarPlus },
    ],
  },
  {
    group: 'Leads & Site',
    items: [
      { label: 'Contact Overview', href: '/admin/inquiries', Icon: Mail },
      { label: 'Contact Inbox', href: '/admin/inquiries/inbox', Icon: Inbox },
      { label: 'Career Resumes', href: '/admin/careers', Icon: Briefcase },
      { label: 'PDF Downloads', href: '/admin/downloads', Icon: Download },
      { label: 'Pages Overview', href: '/admin/pages', Icon: FileText },
    ],
  },
];

function resolvePageMeta(pathname: string): { section: string; title: string } {
  if (pathname === '/admin') return { section: 'Overview', title: 'Dashboard' };
  if (pathname === '/admin/blogs/overview') return { section: 'Publishing', title: 'Blog Overview' };
  if (pathname === '/admin/blogs/comments') return { section: 'Publishing', title: 'Blog Comments' };
  if (pathname === '/admin/blogs/writers') return { section: 'Publishing', title: 'Writers' };
  if (pathname === '/admin/blogs/new') return { section: 'Publishing', title: 'Write New Blog' };
  if (pathname.startsWith('/admin/blogs/')) return { section: 'Publishing', title: 'Edit Blog Article' };
  if (pathname === '/admin/blogs') return { section: 'Publishing', title: 'Blog Articles' };
  if (pathname === '/admin/events/new') return { section: 'Publishing', title: 'Post New Event' };
  if (pathname.startsWith('/admin/events/')) return { section: 'Publishing', title: 'Edit Event' };
  if (pathname === '/admin/events') return { section: 'Publishing', title: 'Events Manager' };
  if (pathname === '/admin/careers') return { section: 'Leads & Site', title: 'Career Resumes' };
  if (pathname === '/admin/inquiries/inbox') return { section: 'Leads & Site', title: 'Contact Inbox' };
  if (pathname === '/admin/inquiries') return { section: 'Leads & Site', title: 'Contact Overview' };
  if (pathname === '/admin/downloads') return { section: 'Leads & Site', title: 'PDF Downloads' };
  if (pathname === '/admin/pages') return { section: 'Leads & Site', title: 'Pages Overview' };
  return { section: 'Console', title: 'Admin' };
}

function isRouteActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (
    href === '/admin/blogs' &&
    pathname.startsWith('/admin/blogs/') &&
    !pathname.startsWith('/admin/blogs/new') &&
    !pathname.startsWith('/admin/blogs/overview') &&
    !pathname.startsWith('/admin/blogs/comments') &&
    !pathname.startsWith('/admin/blogs/writers')
  ) {
    return true;
  }
  if (
    href === '/admin/events' &&
    pathname.startsWith('/admin/events/') &&
    !pathname.startsWith('/admin/events/new')
  ) {
    return true;
  }
  return false;
}

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/admin/login';

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [adminUser, setAdminUser] = useState<{ email: string; role: string } | null>(null);
  const [isVerifying, setIsVerifying] = useState(!isLoginPage);

  useEffect(() => {
    if (isLoginPage) return;

    let isMounted = true;
    fetch('/api/admin/auth/me')
      .then(async (res) => {
        if (!res.ok) {
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        if (data?.authenticated && data.user) {
          setAdminUser(data.user);
          setIsVerifying(false);
          return;
        }
        setAdminUser(null);
        setIsVerifying(true);
        router.replace('/admin/login');
      })
      .catch(() => {
        if (!isMounted) return;
        setAdminUser(null);
        setIsVerifying(true);
        router.replace('/admin/login');
      });

    return () => {
      isMounted = false;
    };
  }, [pathname, isLoginPage, router]);

  const handleLogout = async () => {
    try {
      setIsVerifying(true);
      setAdminUser(null);
      await fetch('/api/admin/auth/logout', { method: 'POST' });
      router.replace('/admin/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error:', err);
      setIsVerifying(false);
    }
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  const pageMeta = resolvePageMeta(pathname);

  const renderNavLinks = (collapsed: boolean, onNavigate?: () => void) => (
    <div className="space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.group}>
          {!collapsed ? (
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
              {group.group}
            </p>
          ) : (
            <div className="mx-3 mb-2 border-t border-white/10" />
          )}
          <div className="space-y-0.5">
            {group.items.map(({ label, href, Icon }) => {
              const isActive = isRouteActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  title={collapsed ? label : undefined}
                  onClick={onNavigate}
                  className={`group relative flex items-center rounded-xl text-[13px] font-medium transition-all ${
                    collapsed ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'
                  } ${
                    isActive
                      ? 'bg-white/[0.1] font-semibold text-white shadow-xs'
                      : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-signal"
                    />
                  )}
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive ? 'text-signal' : 'text-white/50 group-hover:text-white/85'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      {isVerifying && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-[#070B12] text-white">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-signal border-t-transparent" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">
            Verifying Admin Access...
          </p>
        </div>
      )}

      <div
        aria-hidden={isVerifying || undefined}
        className={`flex min-h-screen bg-[#F3F5F8] text-ink antialiased ${
          isVerifying ? 'pointer-events-none h-screen select-none overflow-hidden opacity-0' : ''
        }`}
      >
        {/* Desktop Collapsible Navigation Rail */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-white/10 bg-[#0A1018] text-white transition-[width] duration-200 lg:flex ${
          sidebarCollapsed ? 'w-[76px] px-2.5 py-4' : 'w-64 px-4 py-4'
        }`}
      >
        <div
          className={`mb-5 flex items-center border-b border-white/10 pb-4 ${
            sidebarCollapsed ? 'justify-center' : 'justify-between px-1'
          }`}
        >
          <Link href="/admin" className="flex items-center gap-2.5">
            {sidebarCollapsed ? (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-signal text-sm font-black text-ink shadow-xs">
                D
              </div>
            ) : (
              <>
                <div className="rounded-xl bg-white px-2.5 py-1 shadow-xs">
                  <img
                    src="/drivvize-logo.png"
                    alt="Drivvize"
                    className="h-5 w-auto object-contain"
                  />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-extrabold tracking-wide text-white">
                    Console
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-signal">
                    Admin
                  </span>
                </div>
              </>
            )}
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto pr-0.5">{renderNavLinks(sidebarCollapsed)}</nav>

        <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
          {!sidebarCollapsed && (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">
                Active Session
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-white/90">
                {adminUser?.email || 'Administrator'}
              </p>
            </div>
          )}

          <Link
            href="/"
            target="_blank"
            title={sidebarCollapsed ? 'Open Public Website' : undefined}
            className={`flex items-center rounded-xl border border-white/12 bg-white/[0.04] text-xs font-semibold text-white/80 transition-colors hover:bg-white/[0.1] hover:text-white ${
              sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
            }`}
          >
            {!sidebarCollapsed && <span>Open Live Website</span>}
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-signal" />
          </Link>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Streamlined Single-Row Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200/85 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-ink hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-ink/70 transition-colors hover:bg-slate-50 hover:text-ink lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <div className="flex min-w-0 items-center gap-1.5 text-xs sm:text-[13px]">
              <Link
                href="/admin"
                className="hidden font-medium text-ink/45 transition-colors hover:text-ink sm:inline"
              >
                Drivvize
              </Link>
              <ChevronRight className="hidden h-3.5 w-3.5 text-ink/30 sm:inline" />
              <span className="hidden font-medium text-ink/50 md:inline">
                {pageMeta.section}
              </span>
              <ChevronRight className="hidden h-3.5 w-3.5 text-ink/30 md:inline" />
              <span className="truncate font-bold text-ink">{pageMeta.title}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/admin/inquiries/inbox"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink/80 transition-colors hover:border-brand/40 hover:bg-slate-50 hover:text-deep md:inline-flex"
            >
              <Inbox className="h-3.5 w-3.5 text-brand" />
              <span>Inbox</span>
            </Link>

            <Link
              href="/admin/blogs/new"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-signal px-3 py-1.5 text-xs font-bold text-ink shadow-xs transition-colors hover:bg-yellow-400 md:inline-flex"
            >
              <PenSquare className="h-3.5 w-3.5" />
              <span>Write Blog</span>
            </Link>

            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink/75 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-ink sm:inline-flex"
            >
              <span>Live Site</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <div className="hidden items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs xl:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="max-w-[140px] truncate font-semibold text-ink">
                {adminUser?.email || 'Administrator'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-ink/60 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 flex w-72 flex-col justify-between bg-[#0A1018] p-5 text-white shadow-2xl">
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-white px-2 py-1">
                      <img src="/drivvize-logo.png" alt="Drivvize" className="h-5 w-auto" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-signal">
                      Console
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {renderNavLinks(false, () => setMobileSidebarOpen(false))}
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
                <Link
                  href="/"
                  target="_blank"
                  className="block rounded-xl border border-white/15 bg-white/5 py-2.5 text-center text-xs font-bold text-white"
                >
                  View Public Website &rarr;
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-xl bg-rose-500/15 py-2.5 text-center text-xs font-bold text-rose-300 hover:bg-rose-500/25"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Dashboard Canvas */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
      </div>
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#070B12] text-white">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-signal border-t-transparent" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">
            Loading Admin Console...
          </p>
        </div>
      }
    >
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </Suspense>
  );
}
