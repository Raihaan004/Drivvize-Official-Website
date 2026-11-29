import { IMG } from '@/components/premium-home/data';

export const BLOG_CATEGORIES = [
  'Functional Safety',
  'Automotive Cybersecurity',
  'Cybersecurity',
  'SOTIF',
  'ADAS & Autonomous',
  'Software-Defined Vehicles (SDV)',
  'Case Study',
  'Industry Insights',
] as const;

export const BLOG_TAG_SUGGESTIONS = [
  'ISO 26262',
  'SOTIF',
  'ISO/SAE 21434',
  'ASPICE',
  'EU CRA',
  'SEooC',
  'ADAS',
  'SDV',
  'PAS 8800',
  'AI Safety',
  'ASIL',
  'Cybersecurity',
] as const;

export const BLOG_AUTHORS = [
  'Drivvize Engineering',
  'Mohammed Raihaan',
  'Drivvize Security Team',
] as const;

export const BLOG_THUMBNAIL_PRESETS = [
  { label: 'Automotive Headlight', url: IMG.headlight },
  { label: 'Chassis & Wheel', url: IMG.wheel },
  { label: 'Cybersecurity Servers', url: IMG.servers },
  { label: 'Digital Cluster', url: IMG.cluster },
  { label: 'Embedded Code', url: IMG.code },
  { label: 'Autonomous Highway', url: IMG.aerialRoad },
  { label: 'EV Charging', url: IMG.charging },
  { label: 'Engineering Team', url: IMG.office },
] as const;

export const BLOG_FALLBACK_IMAGES = [
  IMG.headlight,
  IMG.wheel,
  IMG.servers,
  IMG.cluster,
  IMG.code,
];

export interface DbBlogRow {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  category: string;
  tags: string | null;
  author: string;
  readTime: string | null;
  coverImage: string | null;
  views: number;
  publishedAt: string | null;
  createdAt: string;
}

export interface BlogCardData {
  slug: string;
  title: string;
  category: string;
  tags: string[];
  excerpt: string;
  image: string;
  author: string;
  publishedAt: string | null;
  readTimeLabel: string;
}

export function parseBlogTags(raw: unknown): string[] {
  let list: string[] = [];

  if (Array.isArray(raw)) {
    list = raw.filter((item): item is string => typeof item === 'string');
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (Array.isArray(parsed)) {
          list = parsed.filter((item): item is string => typeof item === 'string');
        }
      } catch {
        list = trimmed.split(',');
      }
    } else if (trimmed) {
      list = trimmed.split(',');
    }
  }

  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const item of list) {
    const clean = item.replace(/^#+/, '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(clean);
    }
  }
  return normalized;
}

export function serializeBlogTags(tags: string[]): string | null {
  const clean = parseBlogTags(tags);
  return clean.length > 0 ? JSON.stringify(clean) : null;
}

export function slugifyBlogTitle(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function estimateReadTime(content: string): string {
  const plain = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .trim();
  const words = plain ? plain.split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

export function formatBlogDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function toDateInputValue(value: string | Date | null | undefined): string {
  if (!value) return '';
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

export function mergeBlogCards(dbRows: DbBlogRow[]): BlogCardData[] {
  return dbRows.map((b, idx) => ({
    slug: b.slug,
    title: b.title,
    category: b.category || 'Functional Safety',
    tags: parseBlogTags(b.tags),
    excerpt:
      b.excerpt && b.excerpt.trim().toLowerCase() !== b.title.trim().toLowerCase()
        ? b.excerpt
        : '',
    image: b.coverImage || BLOG_FALLBACK_IMAGES[idx % BLOG_FALLBACK_IMAGES.length],
    author: b.author || 'Drivvize Engineering',
    publishedAt: b.publishedAt || b.createdAt,
    readTimeLabel: b.readTime || '5 min read',
  }));
}

/**
 * Extracts a readable plain-text snippet from article HTML or Markdown content.
 */
export function deriveExcerptFromContent(
  content: string,
  title = '',
  maxLength = 175,
): string {
  if (!content || !content.trim()) return '';

  let plain = content
    .replace(/<figure[^>]*data-video-embed="true"[^>]*>[\s\S]*?<\/figure>/gi, ' ')
    .replace(/<(script|style|iframe|video|figcaption)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^[#>*`-\s]+/gm, '')
    .replace(/[*_`]/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();

  const cleanTitle = title.trim();
  if (cleanTitle && plain.toLowerCase().startsWith(cleanTitle.toLowerCase())) {
    const remainder = plain.slice(cleanTitle.length).replace(/^[\s:\-–—·]+/, '').trim();
    if (remainder) {
      plain = remainder;
    } else {
      return '';
    }
  }

  if (!plain) return '';
  if (plain.length <= maxLength) return plain;

  const sliced = plain.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const cutoff = lastSpace > maxLength * 0.55 ? lastSpace : maxLength;
  return `${sliced.slice(0, cutoff).trim()}…`;
}

/**
 * Returns the custom excerpt if distinct from the title; otherwise derives one from the article body.
 */
export function resolveBlogExcerpt(
  rawExcerpt: string | null | undefined,
  content: string | null | undefined,
  title: string,
  maxLength = 175,
): string {
  const cleanExcerpt = (rawExcerpt ?? '').trim();
  if (cleanExcerpt && cleanExcerpt.toLowerCase() !== title.trim().toLowerCase()) {
    return cleanExcerpt;
  }
  return deriveExcerptFromContent(content ?? '', title, maxLength);
}

