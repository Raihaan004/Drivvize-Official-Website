import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getBlogAuthorProfile } from '@/lib/blogQueries';
import { AuthorProfileClient } from '@/components/blog/AuthorProfileClient';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getBlogAuthorProfile(slug);

  if (!profile) {
    return { title: 'Author Not Found | Drivvize' };
  }

  return {
    title: `${profile.name} — Author Profile | Drivvize`,
    description:
      profile.bio ||
      `${profile.name} (${profile.title}) — Technical articles and engineering insights at Drivvize.`,
  };
}

async function BlogAuthorContent({ params }: Props) {
  await connection();
  const { slug } = await params;
  const profile = await getBlogAuthorProfile(slug);

  if (!profile) {
    notFound();
  }

  return <AuthorProfileClient profile={profile} />;
}

export default function BlogAuthorPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <BlogAuthorContent params={params} />
    </Suspense>
  );
}
