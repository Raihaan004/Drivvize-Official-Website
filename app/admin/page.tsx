'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Calendar,
  Download,
  FileText,
  Inbox,
  Mail,
  MessageSquare,
  Newspaper,
  PenSquare,
  Plus,
  Users,
} from 'lucide-react';

interface AdminStats {
  totalBlogs: number;
  totalEvents: number;
  totalRegistrations: number;
  totalInquiries: number;
  totalDownloads: number;
  totalResumes: number;
}

interface Inquiry {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string | null;
  message: string;
  createdAt: string;
}

interface DownloadRow {
  id: number;
  email: string;
  fileName: string;
  fileTitle: string;
  field: string;
  downloadedAt: string;
}

const STUDIO_SHORTCUTS = [
  { label: 'Blog Analytics', href: '/admin/blogs/overview', Icon: BarChart3 },
  { label: 'Comments', href: '/admin/blogs/comments', Icon: MessageSquare },
  { label: 'Team Writers', href: '/admin/blogs/writers', Icon: Users },
  { label: 'Site Pages', href: '/admin/pages', Icon: FileText },
];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats>({
    totalBlogs: 0,
    totalEvents: 0,
    totalRegistrations: 0,
    totalInquiries: 0,
    totalDownloads: 0,
    totalResumes: 0,
  });
  const [recentInquiries, setRecentInquiries] = useState<Inquiry[]>([]);
  const [recentDownloads, setRecentDownloads] = useState<DownloadRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/stats')
      .then((res) => res.json())
      .then((data) => {
        if (data?.success) {
          setStats(data.stats);
          setRecentInquiries(data.recentInquiries || []);
          setRecentDownloads(data.recentDownloads || []);
        }
      })
      .catch((err) => console.error('Failed to load dashboard stats:', err))
      .finally(() => setIsLoading(false));
  }, []);

  const metricCards = [
    {
      label: 'Blog Articles',
      value: stats.totalBlogs,
      badge: 'Published & Drafts',
      href: '/admin/blogs',
      linkText: 'Manage articles',
      Icon: Newspaper,
      accentBar: 'bg-deep',
      iconBg: 'bg-blue-50 text-deep ring-blue-200/70',
      linkColor: 'text-deep',
    },
    {
      label: 'Contact Inquiries',
      value: stats.totalInquiries,
      badge: 'Client Messages',
      href: '/admin/inquiries/inbox',
      linkText: 'Open contact inbox',
      Icon: Mail,
      accentBar: 'bg-amber-500',
      iconBg: 'bg-amber-50 text-amber-700 ring-amber-200/70',
      linkColor: 'text-amber-700',
    },
    {
      label: 'PDF Downloads',
      value: stats.totalDownloads,
      badge: 'Learn Leads',
      href: '/admin/downloads',
      linkText: 'View download leads',
      Icon: Download,
      accentBar: 'bg-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
      linkColor: 'text-emerald-700',
    },
    {
      label: 'Events & Trainings',
      value: stats.totalEvents,
      badge: `${stats.totalRegistrations} registrations`,
      href: '/admin/events',
      linkText: 'Manage events',
      Icon: Calendar,
      accentBar: 'bg-indigo-600',
      iconBg: 'bg-indigo-50 text-indigo-700 ring-indigo-200/70',
      linkColor: 'text-indigo-700',
    },
    {
      label: 'Career Resumes',
      value: stats.totalResumes,
      badge: 'Candidate Intake',
      href: '/admin/careers',
      linkText: 'Review candidate CVs',
      Icon: Briefcase,
      accentBar: 'bg-purple-600',
      iconBg: 'bg-purple-50 text-purple-700 ring-purple-200/70',
      linkColor: 'text-purple-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Command Header */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0A1018] via-[#101C2E] to-[#1A355B] px-5 py-5 text-white shadow-sm sm:px-7 sm:py-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-48 w-72 translate-x-12 -translate-y-12 rounded-full bg-brand/20 blur-3xl"
        />
        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-signal">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" />
              Operational Overview
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Admin Dashboard
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-white/70 sm:text-sm">
              Real-time control center for engineering blogs, client inbox, whitepapers, events, and resumes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:flex-nowrap">
            <Link
              href="/admin/blogs/new"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-signal px-4 py-2.5 text-xs font-bold text-ink shadow-xs transition-colors hover:bg-yellow-400"
            >
              <PenSquare className="h-3.5 w-3.5 shrink-0" />
              <span>Write New Blog</span>
            </Link>

            <Link
              href="/admin/events/new"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/15"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Post New Event</span>
            </Link>

            <Link
              href="/admin/inquiries/inbox"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/20 bg-white px-4 py-2.5 text-xs font-bold text-ink transition-colors hover:bg-slate-100"
            >
              <Inbox className="h-3.5 w-3.5 shrink-0 text-deep" />
              <span>Contact Inbox</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Balanced 3x2 KPI + Studio Bento Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metricCards.map((card) => {
          const Icon = card.Icon;
          return (
            <div
              key={card.label}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)] transition-all hover:border-slate-300 hover:shadow-md"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-[3px] ${card.accentBar}`}
              />

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.12em] text-ink/55">
                    {card.label}
                  </p>
                  <div className="mt-2 flex items-baseline gap-2.5">
                    <span className="text-3xl font-extrabold tracking-tight tabular-nums text-ink">
                      {isLoading ? '—' : card.value}
                    </span>
                    <span className="truncate rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-ink/60">
                      {card.badge}
                    </span>
                  </div>
                </div>

                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${card.iconBg}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <Link
                  href={card.href}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-bold ${card.linkColor} hover:underline`}
                >
                  <span>{card.linkText}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          );
        })}

        {/* Slot 6: Quick Workspace Launchpad */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] bg-brand"
          />
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink/55">
                Workspace Modules
              </p>
              <p className="mt-0.5 text-sm font-bold text-ink">Quick Jump</p>
            </div>
            <Link
              href="/admin/inquiries"
              className="whitespace-nowrap text-xs font-bold text-deep hover:underline"
            >
              Contact Overview &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {STUDIO_SHORTCUTS.map(({ label, href, Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand/40 hover:bg-blue-50/50 hover:text-deep"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-brand" />
                <span className="truncate">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Main Activity Feed Grid */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Inquiries (7 cols) */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_1px_2px_rgba(10,16,24,0.03)] xl:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-extrabold text-ink">Recent Contact Inquiries</h2>
              <p className="text-xs text-ink/55">
                Latest submissions from <span className="font-mono">/contact</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/admin/inquiries/inbox"
                className="whitespace-nowrap rounded-lg bg-deep px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-ink"
              >
                Open Inbox
              </Link>
              <Link
                href="/admin/inquiries"
                className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-ink/75 transition-colors hover:bg-slate-50"
              >
                View All
              </Link>
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-ink/45">Loading inquiries...</div>
          ) : recentInquiries.length === 0 ? (
            <div className="py-12 text-center text-xs text-ink/45">
              No inquiries submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentInquiries.map((inq) => {
                const initials =
                  `${inq.firstName.charAt(0)}${inq.lastName.charAt(0)}`.toUpperCase() || 'C';
                return (
                  <div
                    key={inq.id}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:px-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-xs font-bold text-signal">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-bold text-ink">
                              {inq.firstName} {inq.lastName}
                            </p>
                            {inq.companyName && (
                              <span className="rounded-md bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-deep">
                                {inq.companyName}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-ink/55">
                            {inq.email} &bull; {inq.phone}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-[11px] text-ink/45">
                        {new Date(inq.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/75 px-3.5 py-2.5">
                      <p className="line-clamp-2 text-xs leading-relaxed text-ink/75">
                        &ldquo;{inq.message}&rdquo;
                      </p>
                      <Link
                        href={`/admin/inquiries/inbox?id=${inq.id}`}
                        className="shrink-0 whitespace-nowrap text-[11px] font-bold text-deep hover:underline"
                      >
                        Reply &rarr;
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent PDF Downloads (5 cols) */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_1px_2px_rgba(10,16,24,0.03)] xl:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-extrabold text-ink">Recent PDF Downloads</h2>
              <p className="text-xs text-ink/55">
                Whitepaper leads from <span className="font-mono">/learn</span>
              </p>
            </div>
            <Link
              href="/admin/downloads"
              className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-deep transition-colors hover:bg-slate-50"
            >
              View All
            </Link>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-ink/45">
              Loading download events...
            </div>
          ) : recentDownloads.length === 0 ? (
            <div className="py-12 text-center text-xs text-ink/45">
              No download events logged yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentDownloads.map((dl) => (
                <div
                  key={dl.id}
                  className="flex items-start justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70 sm:px-6"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                      <Download className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">{dl.fileTitle}</p>
                      <p className="truncate text-xs text-ink/60">{dl.email}</p>
                      <span className="mt-1.5 inline-block rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        {dl.field}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-ink/45">
                    {new Date(dl.downloadedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
