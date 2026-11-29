'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ChevronDown,
  ExternalLink,
  Mail,
  PenSquare,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { slugifyBlogTitle } from '@/lib/blogConstants';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';

interface WriterRow {
  id: number;
  name: string;
  title: string;
  role: string;
  email: string | null;
  bio: string | null;
  linkedinUrl: string | null;
  avatarColor: string;
  avatarUrl: string | null;
  postCount: number;
}

const AVATAR_COLORS = ['#2f6b24', '#1d3f6e', '#0f4c81', '#1e40af', '#0a1018', '#315b7d'];
const WRITER_ROLES = ['Owner', 'Managed Writer', 'Editor', 'Guest Contributor'] as const;

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');
}

export default function AdminBlogWritersPage() {
  const [writers, setWriters] = useState<WriterRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWriter, setEditingWriter] = useState<WriterRow | null>(null);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('Functional Safety Consultant');
  const [role, setRole] = useState<string>('Managed Writer');
  const [email, setEmail] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [bio, setBio] = useState('');
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[1]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWriters = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/admin/writers');
      const data = await res.json();
      if (data?.success) {
        setWriters(data.writers || []);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    fetch('/api/admin/writers')
      .then((res) => res.json())
      .then((data) => {
        if (mounted && data?.success) {
          setWriters(data.writers || []);
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const openAddModal = () => {
    setEditingWriter(null);
    setName('');
    setTitle('Functional Safety Consultant');
    setRole('Managed Writer');
    setEmail('');
    setLinkedinUrl('');
    setBio('');
    setAvatarColor(AVATAR_COLORS[1]);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (writer: WriterRow) => {
    setEditingWriter(writer);
    setName(writer.name);
    setTitle(writer.title);
    setRole(writer.role);
    setEmail(writer.email || '');
    setLinkedinUrl(writer.linkedinUrl || '');
    setBio(writer.bio || '');
    setAvatarColor(writer.avatarColor || AVATAR_COLORS[1]);
    setError(null);
    setModalOpen(true);
  };

  const handleSaveWriter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Writer name is required.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const endpoint = editingWriter
        ? `/api/admin/writers/${editingWriter.id}`
        : '/api/admin/writers';
      const method = editingWriter ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          title: title.trim() || 'Functional Safety Consultant',
          role,
          email: email.trim() || null,
          linkedinUrl: linkedinUrl.trim() || null,
          bio: bio.trim() || null,
          avatarColor,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to save writer');
      }

      await loadWriters();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save writer');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWriter = async (writer: WriterRow) => {
    if (!confirm(`Remove "${writer.name}" from writers?`)) return;
    const res = await fetch(`/api/admin/writers/${writer.id}`, { method: 'DELETE' });
    if (res.ok) {
      setWriters((prev) => prev.filter((w) => w.id !== writer.id));
    }
  };

  const stats = useMemo(() => {
    const totalPosts = writers.reduce((acc, w) => acc + (w.postCount || 0), 0);
    const activeAuthors = writers.filter((w) => w.postCount > 0).length;
    return { totalWriters: writers.length, totalPosts, activeAuthors };
  }, [writers]);

  const filteredWriters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return writers;
    return writers.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.title.toLowerCase().includes(q) ||
        w.role.toLowerCase().includes(q) ||
        (w.email ?? '').toLowerCase().includes(q),
    );
  }, [writers, searchQuery]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Editorial Team"
        title="Writers"
        description="Manage author profiles, designations, LinkedIn links, and contributor roles synced to the blog editor."
        meta={
          <Link
            href="/admin/blogs/new"
            className="text-[11px] font-bold text-deep hover:underline"
          >
            Use in blog editor &rarr;
          </Link>
        }
        actions={
          <>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-slate-50"
              >
                <span>Quick Navigation</span>
                <ChevronDown className="h-3.5 w-3.5 text-ink/60" />
              </button>
              {moreOpen && (
                <div className="absolute top-full right-0 z-20 mt-2 w-44 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  <Link
                    href="/admin/blogs/overview"
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    Blog Overview
                  </Link>
                  <Link
                    href="/admin/blogs"
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    All Blog Posts
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      void loadWriters();
                    }}
                    className="block w-full cursor-pointer rounded-xl px-3 py-2 text-left text-xs font-semibold text-ink hover:bg-slate-50"
                  >
                    Refresh List
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-signal px-4 py-2 text-xs font-bold text-ink shadow-xs transition-colors hover:bg-yellow-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Writer</span>
            </button>
          </>
        }
      />

      {/* Team Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-deep" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">
                Total Writers
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">
                {stats.totalWriters}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-deep">
              <Users className="h-4 w-4" />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-brand" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">
                Authored Articles
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">
                {stats.totalPosts}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-deep">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-emerald-600" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink/50">
                Active Contributors
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">
                {stats.activeAuthors}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <PenSquare className="h-4 w-4" />
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)] sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search writers by name, designation, or role..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-4 pl-10 text-xs text-ink placeholder-ink/40 focus:border-brand focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
        <span className="text-xs font-semibold text-ink/50">
          Showing {filteredWriters.length} of {writers.length} profiles
        </span>
      </div>

      {/* Editorial Roster Cards Grid */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/85 bg-white py-16 text-xs text-ink/45">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          <span>Loading writers directory...</span>
        </div>
      ) : filteredWriters.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/85 bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-ink/40">
            <Users className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-ink">No writers found</p>
          <p className="mt-1 text-xs text-ink/55">
            Add an author profile so it can be selected when publishing articles.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 cursor-pointer rounded-xl bg-signal px-5 py-2 text-xs font-bold text-ink hover:bg-yellow-400"
          >
            + Add Writer
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredWriters.map((writer, idx) => (
            <div
              key={writer.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)] transition-all hover:border-slate-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold text-white shadow-xs"
                      style={{ backgroundColor: writer.avatarColor || '#1d3f6e' }}
                    >
                      {getInitials(writer.name)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-extrabold text-ink">{writer.name}</h2>
                      <p className="truncate text-xs font-medium text-ink/60">{writer.title}</p>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-lg border border-blue-200/70 bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-deep">
                    {writer.role}
                  </span>
                </div>

                <p className="mt-4 line-clamp-2 min-h-[34px] text-xs leading-relaxed text-ink/65">
                  {writer.bio ||
                    'Drivvize engineering contributor specializing in ISO 26262, SOTIF, and automotive safety systems.'}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-ink/65">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold tabular-nums text-ink">
                    {writer.postCount} {writer.postCount === 1 ? 'Article' : 'Articles'}
                  </span>
                  {writer.email && (
                    <a
                      href={`mailto:${writer.email}`}
                      title={writer.email}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-ink/70 hover:bg-slate-50"
                    >
                      <Mail className="h-3 w-3" />
                      <span className="max-w-[130px] truncate">{writer.email}</span>
                    </a>
                  )}
                  {writer.linkedinUrl && (
                    <a
                      href={writer.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-deep hover:bg-blue-50"
                    >
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                      <span>LinkedIn</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                <Link
                  href={`/blog/author/${slugifyBlogTitle(writer.name)}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-ink/75 transition-colors hover:bg-slate-50 hover:text-ink"
                >
                  <span>Public Profile</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(writer)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-deep transition-colors hover:bg-slate-200"
                  >
                    Edit
                  </button>
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteWriter(writer)}
                      aria-label={`Delete ${writer.name}`}
                      className="inline-flex cursor-pointer items-center rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Add / Edit Writer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-ink px-6 py-5 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-signal">
                  Writer Profile
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold">
                  {editingWriter ? `Edit ${editingWriter.name}` : 'Add New Writer'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWriter} className="space-y-4 p-6">
              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                  Writer Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Nageswaran Jayaraman"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-semibold text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                    Designation / Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Functional Safety Consultant"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:bg-white focus:outline-none"
                  >
                    {WRITER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="writer@drivvize.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                    LinkedIn URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/in/..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-ink focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                  Avatar Color
                </label>
                <div className="flex items-center gap-2">
                  {AVATAR_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAvatarColor(hex)}
                      className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                        avatarColor === hex ? 'border-signal ring-2 ring-ink/20' : 'border-white'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink/70">
                  Short Bio (Optional)
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Brief engineering background..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-5 py-2 text-xs font-bold text-ink/70 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-signal px-6 py-2.5 text-xs font-bold text-ink hover:bg-yellow-400 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingWriter ? 'Save Writer' : 'Add Writer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
