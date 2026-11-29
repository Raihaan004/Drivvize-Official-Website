export type VideoProvider = 'youtube' | 'vimeo' | 'loom' | 'video';

export interface ParsedVideoEmbed {
  provider: VideoProvider;
  originalUrl: string;
  embedUrl: string;
  thumbnailUrl?: string;
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{6,20}$/;
const VIMEO_ID_RE = /^\d{5,15}$/;
const LOOM_ID_RE = /^[a-zA-Z0-9]{16,40}$/;

function parseYouTubeStartSeconds(url: URL): number | null {
  const raw = url.searchParams.get('t') || url.searchParams.get('start');
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return Number(raw);
  const match = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
  if (!match) return null;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  const total = hours * 3600 + mins * 60 + secs;
  return total > 0 ? total : null;
}

/**
 * Parses YouTube, Vimeo, Loom, or direct video file URLs into safe same-page embed specs.
 * Returns null if the URL is not a supported video source.
 */
export function parseVideoEmbedUrl(rawUrl: string): ParsedVideoEmbed | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Allow relative local videos like /videos/demo.mp4
  if (trimmed.startsWith('/') && /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
    return {
      provider: 'video',
      originalUrl: trimmed,
      embedUrl: trimmed,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  const pathSegments = parsed.pathname.split('/').filter(Boolean);

  // 1. YouTube & youtu.be (watch, shorts, live, embed)
  if (
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = pathSegments[0] ?? '';
    } else if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v') ?? '';
    } else if (
      pathSegments[0] === 'embed' ||
      pathSegments[0] === 'shorts' ||
      pathSegments[0] === 'live' ||
      pathSegments[0] === 'v'
    ) {
      videoId = pathSegments[1] ?? '';
    }

    if (YOUTUBE_ID_RE.test(videoId)) {
      const start = parseYouTubeStartSeconds(parsed);
      const query = new URLSearchParams({ rel: '0', modestbranding: '1' });
      if (start) query.set('start', String(start));
      return {
        provider: 'youtube',
        originalUrl: trimmed,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?${query.toString()}`,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      };
    }
  }

  // 2. Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const candidate =
      host === 'player.vimeo.com' && pathSegments[0] === 'video'
        ? pathSegments[1]
        : pathSegments[pathSegments.length - 1];
    if (candidate && VIMEO_ID_RE.test(candidate)) {
      return {
        provider: 'vimeo',
        originalUrl: trimmed,
        embedUrl: `https://player.vimeo.com/video/${candidate}`,
      };
    }
  }

  // 3. Loom
  if (host === 'loom.com') {
    if (
      (pathSegments[0] === 'share' || pathSegments[0] === 'embed') &&
      pathSegments[1] &&
      LOOM_ID_RE.test(pathSegments[1])
    ) {
      return {
        provider: 'loom',
        originalUrl: trimmed,
        embedUrl: `https://www.loom.com/embed/${pathSegments[1]}`,
      };
    }
  }

  // 4. Direct MP4 / WebM / OGG / MOV video URLs
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(parsed.pathname)) {
    return {
      provider: 'video',
      originalUrl: trimmed,
      embedUrl: trimmed,
    };
  }

  return null;
}

/**
 * Validates allowlisted iframe embed src URLs for safe rendering inside article bodies.
 */
export function isSafeEmbedIframeSrc(src: string): boolean {
  const trimmed = src.trim();
  return (
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/[a-zA-Z0-9_-]{6,20}(\?[^\s"']*)?$/i.test(
      trimmed,
    ) ||
    /^https:\/\/www\.youtube\.com\/embed\/[a-zA-Z0-9_-]{6,20}(\?[^\s"']*)?$/i.test(trimmed) ||
    /^https:\/\/player\.vimeo\.com\/video\/\d{5,15}(\?[^\s"']*)?$/i.test(trimmed) ||
    /^https:\/\/www\.loom\.com\/embed\/[a-zA-Z0-9]{16,40}(\?[^\s"']*)?$/i.test(trimmed)
  );
}

