'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  ExternalLink,
  Eye,
  Heart,
  MessageSquare,
  PenSquare,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { BLOG_FALLBACK_IMAGES, formatBlogDate } from '@/lib/blogConstants';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';

interface OverviewAnalytics {
  totalPostViews: number;
  viewsLast30Days: number;
  viewsToday: number;
  uniqueVisitors30d: number;
  uniqueVisitorsToday: number;
  totalComments: number;
  totalLikes: number;
  totalRatings: number;
  averageRating: number;
  totalEngagement: number;
  dailyViewsSeries: number[];
  dailyUniqueSeries: number[];
}

interface OverviewPost {
  id: number;
  title: string;
  slug: string;
  coverImage: string | null;
  category: string;
  author: string;
  isPublished: boolean;
  views: number;
  likes: number;
  ratingCount: number;
  avgRating: number;
  commentsCount: number;
  publishedAt: string;
}

function Sparkline({ data, color = '#1D3F6E' }: { data: number[]; color?: string }) {
  const { points, areaPoints } = useMemo(() => {
    const arr = data.length > 1 ? data : [0, 0];
    const max = Math.max(...arr, 1);
    const width = 96;
    const height = 32;
    const coords = arr.map((val, idx) => {
      const x = (idx / (arr.length - 1)) * width;
      const y = height - (val / max) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return {
      points: coords.join(' '),
      areaPoints: `0,${height} ${coords.join(' ')} ${width},${height}`,
    };
  }, [data]);

  return (
    <svg width="96" height="32" viewBox="0 0 96 32" className="shrink-0 overflow-visible">
      <polygon fill={color} fillOpacity="0.08" points={areaPoints} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export default function AdminBlogOverviewPage() {
  const [analytics, setAnalytics] = useState<OverviewAnalytics | null>(null);
  const [posts, setPosts] = useState<OverviewPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'published' | 'draft' | 'all'>('published');
  const [moreOpen, setMoreOpen] = useState(false);

  const loadOverview = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/admin/blogs/overview');
      const data = await res.json();
      if (data?.success) {
        setAnalytics(data.analytics);
        setPosts(data.posts || []);
      }
    } catch (err) {
      console.error('Failed to load blog overview:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/blogs/overview')
      .then((res) => res.json())
      .then((data) => {
        if (mounted && data?.success) {
          setAnalytics(data.analytics);
          setPosts(data.posts || []);
        }
      })
      .catch((err) => {
        if (mounted) console.error('Failed to load blog overview:', err);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleDelete = async (id: number, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    const res = await fetch(`/api/admin/blogs/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const publishedCount = posts.filter((p) => p.isPublished).length;
  const draftCount = posts.filter((p) => !p.isPublished).length;
  const publishRatio = posts.length > 0 ? Math.round((publishedCount / posts.length) * 100) : 0;

  const visiblePosts = posts.filter((p) => {
    if (statusFilter === 'published') return p.isPublished;
    if (statusFilter === 'draft') return !p.isPublished;
    return true;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Editorial Analytics"
        title="Blog Overview"
        description="Track readership growth, engagement, ratings, and publishing velocity across every engineering article."
        actions={
          <>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:bg-slate-50"
              >
                <span>Quick Navigation</span>
                <ChevronDown className="h-3.5 w-3.5 text-ink/60" />
              </button>
              {moreOpen && (
                <div className="absolute top-full right-0 z-20 mt-2 w-48 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  <Link
                    href="/admin/blogs"
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    All Blog Posts
                  </Link>
                  <Link
                    href="/admin/blogs/writers"
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    Manage Writers
                  </Link>
                  <Link
                    href="/admin/blogs/comments"
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    Moderate Comments
                  </Link>
                  <Link
                    href="/blog"
                    target="_blank"
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-deep hover:bg-slate-50"
                  >
                    View Public Blog &rarr;
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-ink/75 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>

            <Link
              href="/admin/blogs/new"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink shadow-xs hover:bg-yellow-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Write New Post</span>
            </Link>
          </>
        }
      />

      {/* Analytics KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-deep" />
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink/55">
                Total Post Views
              </p>
              <p className="mt-1.5 text-3xl font-extrabold tabular-nums text-ink">
                {isLoading ? '—' : analytics?.totalPostViews ?? 0}
              </p>
              <p className="mt-1.5 text-xs font-medium text-ink/55">
                <span className="font-bold text-deep">{analytics?.viewsToday ?? 0}</span> today &bull;{' '}
                {analytics?.viewsLast30Days ?? 0} (30d)
              </p>
            </div>
            <Sparkline data={analytics?.dailyViewsSeries ?? []} color="#1D3F6E" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-brand" />
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink/55">
                Unique Visitors (30d)
              </p>
              <p className="mt-1.5 text-3xl font-extrabold tabular-nums text-ink">
                {isLoading ? '—' : analytics?.uniqueVisitors30d ?? 0}
              </p>
              <p className="mt-1.5 text-xs font-medium text-ink/55">
                <span className="font-bold text-brand">
                  {analytics?.uniqueVisitorsToday ?? 0}
                </span>{' '}
                active today
              </p>
            </div>
            <Sparkline data={analytics?.dailyUniqueSeries ?? []} color="#4F81BD" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-emerald-600" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink/55">
                Reader Comments
              </p>
              <p className="mt-1.5 text-3xl font-extrabold tabular-nums text-ink">
                {isLoading ? '—' : analytics?.totalComments ?? 0}
              </p>
              <p className="mt-1.5 text-xs font-medium text-ink/55">
                {analytics?.totalRatings ?? 0} ratings ({analytics?.averageRating ?? 0}★ avg)
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
              <MessageSquare className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-amber-500" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink/55">
                Total Engagement
              </p>
              <p className="mt-1.5 text-3xl font-extrabold tabular-nums text-ink">
                {isLoading ? '—' : analytics?.totalEngagement ?? 0}
              </p>
              <p className="mt-1.5 text-xs font-medium text-ink/55">
                {analytics?.totalLikes ?? 0} likes &bull; {analytics?.totalRatings ?? 0} ratings
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/70">
              <BarChart3 className="h-5 w-5" />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Split: Performance Table + Studio Panel */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Post Performance Leaderboard (8 cols) */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-[0_1px_2px_rgba(10,16,24,0.03)] xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-extrabold text-ink">Article Performance</h2>
              <p className="text-xs text-ink/55">
                Views, reader likes, comments, and star ratings per article
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: 'published', label: `Published (${publishedCount})` },
                  { id: 'draft', label: `Drafts (${draftCount})` },
                  { id: 'all', label: `All (${posts.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-white text-ink shadow-xs'
                      : 'text-ink/60 hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-xs text-ink/45">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
              <span>Loading post analytics...</span>
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm font-bold text-ink">No articles in this filter</p>
              <p className="mt-1 text-xs text-ink/55">
                Create a new engineering post or switch filter tabs.
              </p>
              <Link
                href="/admin/blogs/new"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink hover:bg-yellow-400"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create New Post</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-ink/50">
                    <th className="px-5 py-3 sm:px-6">Article</th>
                    <th className="px-4 py-3">Views</th>
                    <th className="px-4 py-3">Signals</th>
                    <th className="px-5 py-3 text-right sm:px-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visiblePosts.map((post, idx) => {
                    const thumb =
                      post.coverImage ||
                      BLOG_FALLBACK_IMAGES[idx % BLOG_FALLBACK_IMAGES.length];
                    const dateStr = formatBlogDate(post.publishedAt) || '—';

                    return (
                      <tr key={post.id} className="transition-colors hover:bg-slate-50/70">
                        <td className="max-w-md px-5 py-3.5 sm:px-6">
                          <div className="flex items-center gap-3.5">
                            <img
                              src={thumb}
                              alt={post.title}
                              className="h-12 w-16 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-cover"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Link
                                  href={`/admin/blogs/${post.id}`}
                                  className="line-clamp-1 font-bold text-ink hover:text-deep"
                                >
                                  {post.title}
                                </Link>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-ink/55">
                                <span
                                  className={`rounded-md px-1.5 py-0.5 font-bold ${
                                    post.isPublished
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {post.isPublished ? 'Published' : 'Draft'}
                                </span>
                                <span>{post.author}</span>
                                <span>&bull;</span>
                                <span>{dateStr}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-ink">
                            <Eye className="h-3.5 w-3.5 text-ink/50" />
                            <span>{post.views}</span>
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-ink/75">
                          <div className="flex items-center gap-3 font-semibold tabular-nums">
                            <span className="inline-flex items-center gap-1" title="Likes">
                              <Heart className="h-3.5 w-3.5 text-rose-500" />
                              {post.likes}
                            </span>
                            <span className="inline-flex items-center gap-1" title="Comments">
                              <MessageSquare className="h-3.5 w-3.5 text-deep" />
                              {post.commentsCount}
                            </span>
                            <span className="inline-flex items-center gap-1" title="Avg Rating">
                              <Star className="h-3.5 w-3.5 fill-signal text-signal" />
                              {post.ratingCount > 0 ? post.avgRating : '—'}
                            </span>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-3.5 text-right sm:px-6">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {post.isPublished && (
                              <Link
                                href={`/blog/${post.slug}`}
                                target="_blank"
                                title="Open live post"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-deep hover:bg-slate-50"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            )}
                            <Link
                              href={`/admin/blogs/${post.id}`}
                              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-slate-200"
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDelete(post.id, post.title)}
                              aria-label={`Delete ${post.title}`}
                              className="inline-flex cursor-pointer items-center rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Editorial Inventory & Tools (4 cols) */}
        <div className="space-y-4 xl:col-span-4">
          {/* Publishing Ratio Snapshot */}
          <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0A1018] via-[#111D30] to-[#1A3458] p-5 text-white shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-signal">
                Editorial Health
              </span>
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                {posts.length} Total
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <p className="text-2xl font-extrabold tabular-nums">
                {publishedCount} <span className="text-sm font-medium text-white/65">Live</span>
              </p>
              <p className="text-xs font-semibold text-white/70">{draftCount} Drafts</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-signal transition-all"
                style={{ width: `${publishRatio}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] text-white/60">
              {publishRatio}% of repository articles are published on /blog and /learn.
            </p>
          </div>

          {/* Studio Tools */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
            <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-ink/70">
              Editorial Shortcuts
            </h2>

            <Link
              href="/admin/blogs/new"
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-all hover:border-brand/40 hover:bg-white hover:shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-signal text-ink">
                  <PenSquare className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">Write a New Post</p>
                  <p className="text-[11px] text-ink/55">Rich editor with PDFs &amp; tables</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-ink/35 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/admin/blogs"
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-all hover:border-brand/40 hover:bg-white hover:shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                  <BarChart3 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">Manage All Articles</p>
                  <p className="text-[11px] text-ink/55">Toggle drafts, slugs, and categories</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-ink/35 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/admin/blogs/writers"
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-all hover:border-brand/40 hover:bg-white hover:shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-deep">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">Manage Writers</p>
                  <p className="text-[11px] text-ink/55">Author profiles &amp; designations</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-ink/35 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/admin/blogs/comments"
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-all hover:border-brand/40 hover:bg-white hover:shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">Moderate Comments</p>
                  <p className="text-[11px] text-ink/55">Reply to readers or hide spam</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-ink/35 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/blog"
              target="_blank"
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-all hover:border-brand/40 hover:bg-white hover:shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
                  <Eye className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">Preview Public Blog</p>
                  <p className="text-[11px] text-ink/55">Inspect live /blog layout</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-ink/35 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
