import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { LearnClient } from '@/components/learn/LearnClient';
import { getCachedFsfArticles } from '@/lib/functionalsafetyfirst';
import { getPublishedBlogRows } from '@/lib/blogQueries';

export const metadata: Metadata = {
  title: 'Learn & Publications | Whitepapers, ISO 26262 SEooC & EU CRA Guides | Drivvize',
  description:
    'Download authoritative automotive engineering whitepapers and guides: ISO 26262 SEooC Functional Safety Training, Vehicle-to-Everything (V2X) architecture, and EU Cyber Resilience Act (CRA) compliance.',
};

async function LearnContent() {
  await connection();
  const [initialKnowledge, initialBlogs] = await Promise.all([
    getCachedFsfArticles(4),
    getPublishedBlogRows(3),
  ]);

  return <LearnClient initialKnowledge={initialKnowledge} initialBlogs={initialBlogs} />;
}

export default function LearnPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink" />}>
      <LearnContent />
    </Suspense>
  );
}
