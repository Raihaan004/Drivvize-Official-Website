'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  Hash,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minimize2,
  Plus,
  Tag,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  BLOG_CATEGORIES,
  BLOG_TAG_SUGGESTIONS,
  BLOG_THUMBNAIL_PRESETS,
  deriveExcerptFromContent,
  estimateReadTime,
  parseBlogTags,
  slugifyBlogTitle,
  toDateInputValue,
} from '@/lib/blogConstants';
import { ArticleContent } from '@/components/blog/ArticleContent';
import PostCard from '@/components/learn/PostCard';
import { RichTextEditor } from './RichTextEditor';
import {
  compressImageToDataUrl,
  formatFileSizeLabel,
  readDocumentAsDataUrl,
} from './blogEditorHelpers';

export interface BlogEditorInitialData {
  title: string;
  slug: string;
  category: string;
  tags?: string[];
  author: string;
  readTime: string;
  coverImage: string;
  excerpt: string;
  content: string;
  documentName?: string;
  documentSize?: string;
  documentUrl?: string;
  isPublished: boolean;
  publishedAt: string | null;
  views?: number;
}

interface BlogEditorFormProps {
  mode: 'create' | 'edit';
  blogId?: string;
  initialData?: BlogEditorInitialData;
}

const CUSTOM_CATEGORY_VALUE = '__custom__';

export function BlogEditorForm({ mode, blogId, initialData }: BlogEditorFormProps) {
  const router = useRouter();

  const initialCategory = initialData?.category || 'Functional Safety';
  const isKnownInitialCategory = (BLOG_CATEGORIES as readonly string[]).includes(initialCategory);

  const [title, setTitle] = useState(initialData?.title ?? '');
  const [slug, setSlug] = useState(initialData?.slug ?? '');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(mode === 'edit');
  const [selectedCategory, setSelectedCategory] = useState(
    isKnownInitialCategory ? initialCategory : CUSTOM_CATEGORY_VALUE,
  );
  const [customCategory, setCustomCategory] = useState(
    isKnownInitialCategory ? '' : initialCategory,
  );
  const [author, setAuthor] = useState(initialData?.author || '');
  const [writers, setWriters] = useState<
    Array<{ id: string | number; name: string; title?: string; role?: string }>
  >([]);
  const [writersLoaded, setWritersLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/writers')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.success && Array.isArray(data.writers)) {
          setWriters(data.writers);
          if (mode === 'create' && data.writers.length > 0) {
            setAuthor((current) => {
              const exists = data.writers.some(
                (w: { name: string }) =>
                  w.name.trim().toLowerCase() === current.trim().toLowerCase(),
              );
              return exists ? current : data.writers[0].name;
            });
          }
        }
      })
      .catch(() => {
        // Keep current state if writers fetch fails
      })
      .finally(() => {
        if (active) setWritersLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [mode]);

  const matchedWriter = writers.find(
    (w) => w.name.trim().toLowerCase() === author.trim().toLowerCase(),
  );
  const [readTime, setReadTime] = useState(initialData?.readTime || '5 min read');
  const [readTimeManuallyEdited, setReadTimeManuallyEdited] = useState(mode === 'edit');
  const [publishedDate, setPublishedDate] = useState(
    toDateInputValue(initialData?.publishedAt) || new Date().toISOString().slice(0, 10),
  );
  const [coverImage, setCoverImage] = useState(initialData?.coverImage ?? '');
  const [tags, setTags] = useState<string[]>(initialData?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [excerpt, setExcerpt] = useState(initialData?.excerpt ?? '');
  const [content, setContent] = useState(initialData?.content ?? '');
  const [documentName, setDocumentName] = useState(initialData?.documentName ?? '');
  const [documentSize, setDocumentSize] = useState(initialData?.documentSize ?? '');
  const [documentUrl, setDocumentUrl] = useState(initialData?.documentUrl ?? '');
  const [isPublished, setIsPublished] = useState(
    initialData ? initialData.isPublished : true,
  );

  const [editorTab, setEditorTab] = useState<'write' | 'preview' | 'card'>('write');
  const [isBodyFullWidth, setIsBodyFullWidth] = useState(false);
  const [showPresetPicker, setShowPresetPicker] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const effectiveCategory =
    selectedCategory === CUSTOM_CATEGORY_VALUE
      ? customCategory.trim() || 'Functional Safety'
      : selectedCategory;

  const autoEstimatedReadTime = useMemo(() => estimateReadTime(content), [content]);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugManuallyEdited) {
      setSlug(slugifyBlogTitle(value));
    }
  };

  const handleContentChange = (value: string) => {
    setContent(value);
    if (!readTimeManuallyEdited) {
      setReadTime(estimateReadTime(value));
    }
  };

  const addTagsFromInput = (raw: string) => {
    const incoming = parseBlogTags(raw);
    if (incoming.length === 0) return;
    setTags((prev) => parseBlogTags([...prev, ...incoming]));
    setTagInput('');
  };

  const removeTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t.toLowerCase() !== tagToRemove.toLowerCase()));
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingImage(true);
    setError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCoverImage(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDocumentFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingDoc(true);
    setError(null);
    try {
      const dataUrl = await readDocumentAsDataUrl(file);
      setDocumentUrl(dataUrl);
      setDocumentName(file.name);
      setDocumentSize(formatFileSizeLabel(file.size));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to attach document.');
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const saveArticle = async (publishTarget: boolean) => {
    const plainContent = content.replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim();
    const hasRichMedia = /<(img|table|iframe|video)\b|data-video-embed/i.test(content);

    if (!title.trim()) {
      setError('Article Title is required.');
      return;
    }

    if (publishTarget && !plainContent && !hasRichMedia) {
      setError('Article Content is required before publishing.');
      return;
    }

    if (publishTarget && !author.trim()) {
      setError('Please select a writer from the Writers page before publishing.');
      return;
    }

    const finalSlug = slugifyBlogTitle(slug.trim() || title.trim());
    if (!finalSlug) {
      setError('Please enter a valid URL slug.');
      return;
    }

    setIsSaving(true);
    setError(null);
    setSaveSuccess(null);
    setIsPublished(publishTarget);

    const payload = {
      title: title.trim(),
      slug: finalSlug,
      category: effectiveCategory,
      tags: parseBlogTags([...tags, ...parseBlogTags(tagInput)]),
      author: author.trim() || writers[0]?.name || 'Drivvize Engineering',
      readTime: readTime.trim() || autoEstimatedReadTime,
      coverImage: coverImage.trim() || null,
      excerpt: excerpt.trim() || deriveExcerptFromContent(content, title) || '',
      content: content.trim(),
      documentName: documentUrl.trim() ? documentName.trim() || 'Attached_Document' : null,
      documentSize: documentUrl.trim() ? documentSize.trim() || null : null,
      documentUrl: documentUrl.trim() || null,
      isPublished: publishTarget,
      publishedAt: publishTarget && publishedDate ? `${publishedDate}T12:00:00.000Z` : null,
    };

    try {
      const endpoint =
        mode === 'edit' && blogId ? `/api/admin/blogs/${blogId}` : '/api/admin/blogs';
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        blog?: { id?: number; slug: string };
      };

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save blog post.');
      }

      if (mode === 'create') {
        if (!publishTarget && data.blog?.id) {
          router.push(`/admin/blogs/${data.blog.id}`);
          router.refresh();
        } else {
          router.push('/admin/blogs');
          router.refresh();
        }
      } else {
        setSlug(data.blog?.slug || finalSlug);
        setSaveSuccess(
          publishTarget
            ? 'Article published and synced to the public blog.'
            : 'Draft saved (hidden from the public blog).',
        );
        router.refresh();
        setTimeout(() => setSaveSuccess(null), 4500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while saving.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveArticle(isPublished);
  };

  const handleDelete = async () => {
    if (mode !== 'edit' || !blogId) return;
    if (!window.confirm('Are you sure you want to permanently delete this blog post?')) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/blogs/${blogId}`, { method: 'DELETE' });
      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete blog post.');
      }
      router.push('/admin/blogs');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete blog post.');
      setIsDeleting(false);
    }
  };

  const previewCard = {
    slug: slug || 'preview-slug',
    title: title.trim() || 'Your Article Title Preview',
    category: effectiveCategory,
    tags,
    excerpt:
      excerpt.trim() ||
      deriveExcerptFromContent(content, title) ||
      'A short summary or opening lines from your article body will appear here.',
    image: coverImage.trim() || BLOG_THUMBNAIL_PRESETS[0].url,
    author: author.trim() || 'Drivvize Engineering',
    publishedAt: publishedDate ? `${publishedDate}T12:00:00.000Z` : new Date().toISOString(),
    readTimeLabel: readTime.trim() || autoEstimatedReadTime,
  };

  return (
    <div className="space-y-5">
      {/* Studio Command Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(10,16,24,0.03)] sm:px-6 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <Link
            href="/admin/blogs"
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-ink/50 transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Blog Posts</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              {mode === 'create' ? 'Write New Blog' : 'Edit Blog Article'}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-bold ${
                isPublished
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-700'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPublished ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {isPublished ? 'Published' : 'Draft'}
            </span>
            {mode === 'edit' && typeof initialData?.views === 'number' && (
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-ink/60">
                {initialData.views} views
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
          {mode === 'edit' && slug && isPublished && (
            <Link
              href={`/blog/${slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-ink/75 transition-colors hover:bg-slate-50 hover:text-ink"
            >
              <span>View Live</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}

          {mode === 'edit' && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void saveArticle(false)}
            disabled={isSaving}
            className="cursor-pointer whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-ink transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Draft'}
          </button>

          <button
            type="button"
            onClick={() => void saveArticle(true)}
            disabled={isSaving}
            className="cursor-pointer whitespace-nowrap rounded-xl bg-signal px-5 py-2 text-xs font-bold text-ink shadow-xs transition-colors hover:bg-yellow-400 disabled:opacity-50"
          >
            {isSaving
              ? 'Saving...'
              : mode === 'edit' && isPublished
              ? 'Update Published'
              : 'Publish Article'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-500/25 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="ml-4 font-bold">
            &times;
          </button>
        </div>
      )}

      {saveSuccess && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <span>{saveSuccess}</span>
          <Link href={`/blog/${slug}`} target="_blank" className="underline">
            Open Live Article &rarr;
          </Link>
        </div>
      )}

      {/* Two-Column Editorial Studio (or Full-Width Editor Mode) */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT COLUMN: Writing Canvas */}
        <div
          className={`min-w-0 space-y-5 ${
            isBodyFullWidth ? 'xl:col-span-12' : 'xl:col-span-8'
          }`}
        >
          {/* Headline, Slug, Excerpt & Tags */}
          <div className="space-y-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)] sm:p-6">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink/60">
                Article Headline *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g., Demystifying ASIL Decomposition in Modern EV Architectures"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-base font-bold text-ink placeholder-ink/35 focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink/60">
                  URL Permalink Slug *
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs focus-within:border-brand focus-within:bg-white">
                  <span className="font-mono text-ink/40">/blog/</span>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugManuallyEdited(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="demystifying-asil-decomposition"
                    className="w-full bg-transparent pl-1 font-mono text-xs text-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60">
                    Short Excerpt
                  </label>
                  <span className="font-mono text-[10px] text-ink/40">
                    {excerpt.length} chars
                  </span>
                </div>
                <input
                  type="text"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="1-2 sentence overview for blog cards..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs text-ink placeholder-ink/40 focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Blog Tags Input */}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink/60">
                  <Hash className="h-3.5 w-3.5 text-brand" />
                  <span>Article Tags</span>
                </label>
                <span className="text-[11px] text-ink/45">
                  Press Enter or comma to add &bull; shown on public blog cards &amp; posts
                </span>
              </div>

              {tags.length > 0 && (
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-deep"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="cursor-pointer rounded text-deep/60 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addTagsFromInput(tagInput);
                    }
                  }}
                  placeholder="e.g., ISO 26262, SOTIF, PAS 8800, AI Safety..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs text-ink placeholder-ink/40 focus:border-brand focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addTagsFromInput(tagInput)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:bg-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Tag</span>
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink/40">
                  Quick Add:
                </span>
                {BLOG_TAG_SUGGESTIONS.filter(
                  (sug) => !tags.some((t) => t.toLowerCase() === sug.toLowerCase()),
                )
                  .slice(0, 8)
                  .map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => addTagsFromInput(sug)}
                      className="cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-ink/65 transition-colors hover:border-brand/40 hover:bg-blue-50 hover:text-deep"
                    >
                      + {sug}
                    </button>
                  ))}
              </div>
            </div>
          </div>

          {/* Rich Text Canvas & Previews */}
          <div className="min-w-0 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-ink">
                  Article Body Content *
                </label>
                <p className="text-[11px] text-ink/50">
                  Supports headings, tables, code blocks, callouts, and inline images.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                  {(['write', 'preview', 'card'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setEditorTab(tab)}
                      className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                        editorTab === tab
                          ? 'bg-white text-ink shadow-xs'
                          : 'text-ink/60 hover:text-ink'
                      }`}
                    >
                      {tab === 'write'
                        ? 'Write'
                        : tab === 'preview'
                        ? 'Article Preview'
                        : 'Card Preview'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsBodyFullWidth((prev) => !prev)}
                  title={
                    isBodyFullWidth
                      ? 'Return to split sidebar view'
                      : 'Expand Article Body Content to full width'
                  }
                  className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    isBodyFullWidth
                      ? 'border-deep bg-deep text-white'
                      : 'border-slate-200 bg-white text-ink hover:bg-slate-50'
                  }`}
                >
                  {isBodyFullWidth ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>Split View</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Full Width</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {editorTab === 'write' && (
              <RichTextEditor
                value={content}
                onChange={handleContentChange}
                fullWidth={isBodyFullWidth}
              />
            )}

            {editorTab === 'preview' && (
              <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white p-6">
                {content.replace(/<[^>]+>/g, '').trim() ||
                /<(img|table|iframe|video)\b|data-video-embed/i.test(content) ? (
                  <ArticleContent content={content} />
                ) : (
                  <p className="py-12 text-center text-sm text-ink/45">
                    Start writing in the Write tab to preview your formatted article.
                  </p>
                )}
              </div>
            )}

            {editorTab === 'card' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                <div className="mx-auto max-w-md rounded-xl bg-white p-5 shadow-sm">
                  <PostCard post={previewCard} previewOnly />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Publishing Inspector Sidebar */}
        <aside
          className={`min-w-0 ${
            isBodyFullWidth
              ? 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:col-span-12'
              : 'space-y-5 xl:col-span-4'
          }`}
        >
          {/* Publishing Status & Schedule */}
          <div className="space-y-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Layers className="h-4 w-4 text-brand" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                Publishing Settings
              </h2>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-3">
              <div>
                <p className="text-xs font-bold text-ink">Visibility on /blog</p>
                <p className="text-[11px] text-ink/55">
                  {isPublished ? 'Visible publicly' : 'Hidden draft'}
                </p>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="peer sr-only"
                />
                <div className="peer h-6 w-11 rounded-full border border-slate-300 bg-slate-200 after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-slate-200 after:bg-white after:transition-all after:content-[''] peer-checked:bg-signal peer-checked:after:translate-x-full peer-checked:after:border-white" />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ink/60">
                  <Calendar className="h-3 w-3" />
                  <span>Publish Date</span>
                </label>
                <input
                  type="date"
                  value={publishedDate}
                  onChange={(e) => setPublishedDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs font-semibold text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ink/60">
                    <Clock className="h-3 w-3" />
                    <span>Read Time</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setReadTimeManuallyEdited(false);
                      setReadTime(autoEstimatedReadTime);
                    }}
                    className="cursor-pointer text-[10px] font-bold text-brand hover:underline"
                  >
                    Auto
                  </button>
                </div>
                <input
                  type="text"
                  value={readTime}
                  onChange={(e) => {
                    setReadTimeManuallyEdited(true);
                    setReadTime(e.target.value);
                  }}
                  placeholder="5 min read"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs font-semibold text-ink focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Category & Author */}
          <div className="space-y-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Tag className="h-4 w-4 text-brand" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                Category &amp; Writer
              </h2>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink/60">
                Engineering Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:bg-white focus:outline-none"
              >
                {BLOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value={CUSTOM_CATEGORY_VALUE}>+ Custom Category...</option>
              </select>
              {selectedCategory === CUSTOM_CATEGORY_VALUE && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter custom category"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                />
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ink/60">
                  <UserCheck className="h-3 w-3" />
                  <span>Author</span>
                </label>
                <Link
                  href="/admin/blogs/writers"
                  className="text-[11px] font-bold text-deep hover:underline"
                >
                  Manage Writers &rarr;
                </Link>
              </div>
              {writersLoaded && writers.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <p className="font-semibold">No writers configured yet.</p>
                  <Link
                    href="/admin/blogs/writers"
                    className="mt-1 inline-block font-bold text-deep underline"
                  >
                    Create a writer &rarr;
                  </Link>
                </div>
              ) : (
                <>
                  <select
                    value={matchedWriter ? matchedWriter.name : author}
                    onChange={(e) => setAuthor(e.target.value)}
                    disabled={!writersLoaded && writers.length === 0}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs font-semibold text-ink focus:border-brand focus:bg-white focus:outline-none disabled:opacity-60"
                  >
                    {!writersLoaded && (
                      <option value={author}>{author || 'Loading writers...'}</option>
                    )}
                    {writersLoaded && author && !matchedWriter && (
                      <option value={author}>{author} (Existing)</option>
                    )}
                    {writers.map((writer) => (
                      <option key={writer.id} value={writer.name}>
                        {writer.name}
                        {writer.title ? ` — ${writer.title}` : ''}
                      </option>
                    ))}
                  </select>
                  {writers.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {writers.slice(0, 6).map((writer) => {
                        const selected =
                          writer.name.trim().toLowerCase() === author.trim().toLowerCase();
                        return (
                          <button
                            key={writer.id}
                            type="button"
                            onClick={() => setAuthor(writer.name)}
                            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                              selected
                                ? 'bg-deep text-white'
                                : 'bg-slate-100 text-ink/70 hover:bg-slate-200 hover:text-ink'
                            }`}
                          >
                            {writer.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Cover Image Card */}
          <div className="space-y-3 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-brand" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                  Cover Thumbnail
                </h2>
              </div>
              {coverImage && (
                <button
                  type="button"
                  onClick={() => setCoverImage('')}
                  className="cursor-pointer rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-100"
                >
                  Clear
                </button>
              )}
            </div>

            {coverImage && (
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img src={coverImage} alt="Thumbnail preview" className="h-full w-full object-cover" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-ink transition-colors hover:bg-slate-100">
                {isUploadingImage ? 'Optimizing...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/*,.avif"
                  onChange={handleImageFileChange}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => setShowPresetPicker((prev) => !prev)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-bold text-ink transition-colors hover:bg-slate-100"
              >
                {showPresetPicker ? 'Hide Presets' : 'Choose Preset'}
              </button>
            </div>

            <input
              type="text"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="Or paste image URL (https://... or /images/...)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs text-ink placeholder-ink/40 focus:border-brand focus:bg-white focus:outline-none"
            />

            {showPresetPicker && (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                {BLOG_THUMBNAIL_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setCoverImage(preset.url);
                      setShowPresetPicker(false);
                    }}
                    className={`group cursor-pointer overflow-hidden rounded-lg border text-left transition-all ${
                      coverImage === preset.url
                        ? 'border-ink ring-2 ring-signal'
                        : 'border-slate-200 hover:border-ink/40'
                    }`}
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-deep">
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    </div>
                    <p className="truncate bg-white px-2 py-1 text-[10px] font-semibold text-ink">
                      {preset.label}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Optional PDF Attachment Card */}
          <div className="space-y-3 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_1px_2px_rgba(10,16,24,0.03)]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-brand" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                  Document Attachment
                </h2>
              </div>
              {(documentUrl || documentName) && (
                <button
                  type="button"
                  onClick={() => {
                    setDocumentUrl('');
                    setDocumentName('');
                    setDocumentSize('');
                  }}
                  className="cursor-pointer rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-100"
                >
                  Remove
                </button>
              )}
            </div>

            <p className="text-[11px] leading-relaxed text-ink/55">
              Optional downloadable file (PDF, Excel XLSX, Word DOCX, PPTX, CSV, ZIP, etc.) rendered inside the article page.
            </p>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] font-bold text-ink transition-colors hover:bg-slate-100">
              {isUploadingDoc ? 'Reading...' : 'Upload Document (Any Type)'}
              <input
                type="file"
                onChange={handleDocumentFileChange}
                className="sr-only"
              />
            </label>

            <div className="space-y-2">
              <input
                type="text"
                value={documentName}
                onChange={(e) => setDocumentName(e.target.value)}
                placeholder="File label (e.g. Safety_Checklist.xlsx or Guide.pdf)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-ink placeholder-ink/40 focus:border-brand focus:bg-white focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={documentSize}
                  onChange={(e) => setDocumentSize(e.target.value)}
                  placeholder="Size (2.1 MB)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-ink placeholder-ink/40 focus:border-brand focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={documentUrl.startsWith('data:') ? '(Uploaded File Attached)' : documentUrl}
                  onChange={(e) => setDocumentUrl(e.target.value)}
                  readOnly={documentUrl.startsWith('data:')}
                  placeholder="Or paste URL"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-ink placeholder-ink/40 focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
