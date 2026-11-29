'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  EyeOff,
  MessageSquare,
  RefreshCw,
  Reply,
  Search,
  Trash2,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';

interface AdminCommentRow {
  id: number;
  blogSlug: string;
  blogTitle: string;
  authorName: string;
  authorEmail: string;
  comment: string;
  status: 'approved' | 'pending' | 'hidden';
  adminReply: string | null;
  createdAt: string;
}

export default function AdminBlogCommentsPage() {
  const [comments, setComments] = useState<AdminCommentRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'approved' | 'hidden'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyingId, setReplyingId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [savingReply, setSavingReply] = useState(false);

  const loadComments = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/admin/blogs/comments');
      const data = await res.json();
      if (data?.success) {
        setComments(data.comments || []);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/blogs/comments')
      .then((res) => res.json())
      .then((data) => {
        if (mounted && data?.success) {
          setComments(data.comments || []);
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleToggleStatus = async (item: AdminCommentRow) => {
    const nextStatus = item.status === 'approved' ? 'hidden' : 'approved';
    const res = await fetch('/api/admin/blogs/comments', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, status: nextStatus }),
    });
    const data = await res.json();
    if (res.ok && data?.success && data.comment) {
      setComments((prev) => prev.map((c) => (c.id === item.id ? data.comment : c)));
    }
  };

  const handleSaveReply = async (id: number) => {
    setSavingReply(true);
    try {
      const res = await fetch('/api/admin/blogs/comments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, adminReply: replyText }),
      });
      const data = await res.json();
      if (res.ok && data?.success && data.comment) {
        setComments((prev) => prev.map((c) => (c.id === id ? data.comment : c)));
        setReplyingId(null);
        setReplyText('');
      }
    } finally {
      setSavingReply(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Permanently delete this comment?')) return;
    const res = await fetch(`/api/admin/blogs/comments?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setComments((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const stats = useMemo(() => {
    const visible = comments.filter((c) => c.status === 'approved').length;
    const hidden = comments.filter((c) => c.status === 'hidden').length;
    const replied = comments.filter((c) => Boolean(c.adminReply)).length;
    return { total: comments.length, visible, hidden, replied };
  }, [comments]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return comments.filter((c) => {
      const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        c.authorName.toLowerCase().includes(q) ||
        c.authorEmail.toLowerCase().includes(q) ||
        c.comment.toLowerCase().includes(q) ||
        c.blogTitle.toLowerCase().includes(q)
      );
    });
  }, [comments, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Reader Engagement"
        title="Blog Comments"
        description="Review reader feedback, post official Drivvize engineering replies, or hide off-topic comments."
        actions={
          <>
            <Link
              href="/admin/blogs/overview"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-ink/75 hover:bg-slate-50"
            >
              <span>Blog Overview</span>
            </Link>
            <button
              type="button"
              onClick={loadComments}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-ink/75 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </>
        }
      />

      {/* Moderation Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-deep" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">
            Total Comments
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{stats.total}</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-emerald-600" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">
            Visible Live
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{stats.visible}</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-amber-500" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">Hidden</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{stats.hidden}</p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-brand" />
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">
            Official Replies
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{stats.replied}</p>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)] sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by reader name, email, blog title, or comment..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-4 pl-10 text-xs text-ink placeholder-ink/40 focus:border-brand focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          {(
            [
              { id: 'ALL', label: `All (${stats.total})` },
              { id: 'approved', label: `Visible (${stats.visible})` },
              { id: 'hidden', label: `Hidden (${stats.hidden})` },
            ] as const
          ).map((status) => (
            <button
              key={status.id}
              type="button"
              onClick={() => setStatusFilter(status.id)}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                statusFilter === status.id
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink/65 hover:text-ink'
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>
      </div>

      {/* Comments Feed */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/85 bg-white py-16 text-xs text-ink/45">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          <span>Loading comments...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/85 bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-ink/40">
            <MessageSquare className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-ink">No comments matching this view</h3>
          <p className="mt-1 text-xs text-ink/60">
            Reader comments submitted on public engineering articles will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)] transition-colors hover:border-slate-300"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-xs font-extrabold text-signal">
                      {item.authorName.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink">{item.authorName}</p>
                      <p className="font-mono text-[11px] text-ink/50">{item.authorEmail}</p>
                    </div>
                    <span
                      className={`rounded-lg border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        item.status === 'approved'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-700'
                      }`}
                    >
                      {item.status === 'approved' ? 'Visible' : 'Hidden'}
                    </span>
                    <span className="ml-auto font-mono text-[11px] text-ink/45">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-ink/50">Article:</span>
                    <Link
                      href={`/blog/${item.blogSlug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-deep hover:bg-blue-50"
                    >
                      <span>{item.blogTitle}</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  <p className="mt-3 rounded-xl border border-slate-200/70 bg-slate-50/75 p-3.5 text-sm leading-relaxed text-ink">
                    {item.comment}
                  </p>

                  {item.adminReply && (
                    <div className="mt-2.5 rounded-xl border border-brand/25 bg-blue-50/60 p-3.5 text-xs text-deep">
                      <span className="font-bold uppercase tracking-wider text-brand">
                        Drivvize Reply:
                      </span>{' '}
                      {item.adminReply}
                    </div>
                  )}

                  {replyingId === item.id && (
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write official reply..."
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingReply}
                          onClick={() => handleSaveReply(item.id)}
                          className="cursor-pointer whitespace-nowrap rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white hover:bg-deep disabled:opacity-50"
                        >
                          {savingReply ? 'Saving...' : 'Save Reply'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyingId(null)}
                          className="cursor-pointer whitespace-nowrap rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-ink/60"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingId(item.id);
                      setReplyText(item.adminReply || '');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-ink hover:bg-slate-50"
                  >
                    <Reply className="h-3.5 w-3.5" />
                    <span>{item.adminReply ? 'Edit Reply' : 'Reply'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(item)}
                    className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-ink hover:bg-slate-100"
                  >
                    {item.status === 'approved' ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Approve</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete comment"
                    className="inline-flex cursor-pointer items-center rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
