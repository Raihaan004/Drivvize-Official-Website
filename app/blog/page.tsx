import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getPublishedBlogRows } from '@/lib/blogQueries';
import { BlogListClient } from '@/components/blog/BlogListClient';

export const metadata: Metadata = {
  title: 'Engineering Blog & Technical Insights | Drivvize',
  description:
    'In-depth technical articles on ISO 26262 functional safety, ISO/SAE 21434 automotive cybersecurity, SOTIF methodologies, and Software-Defined Vehicle engineering.',
};

async function BlogIndexContent({
  searchParams,
}: {
  searchParams?: Promise<{ tag?: string }>;
}) {
  await connection();
  const [formattedBlogs, resolvedParams] = await Promise.all([
    getPublishedBlogRows(),
    searchParams ?? Promise.resolve({} as { tag?: string }),
  ]);

  const initialTag =
    typeof resolvedParams?.tag === 'string' ? resolvedParams.tag.trim() : '';

  return <BlogListClient initialBlogs={formattedBlogs} initialTag={initialTag} />;
}

export default function BlogIndexPage({
  searchParams,
}: {
  searchParams?: Promise<{ tag?: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink" />}>
      <BlogIndexContent searchParams={searchParams} />
    </Suspense>
  );
}
