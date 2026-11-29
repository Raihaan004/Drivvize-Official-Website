'use client';

import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { parseVideoEmbedUrl } from '@/lib/videoEmbed';

interface BlogVideoEmbedProps {
  url: string;
  caption?: string;
}

function buildAutoplayUrl(embedUrl: string): string {
  try {
    const parsed = new URL(embedUrl);
    parsed.searchParams.set('autoplay', '1');
    return parsed.toString();
  } catch {
    return embedUrl.includes('?') ? `${embedUrl}&autoplay=1` : `${embedUrl}?autoplay=1`;
  }
}

/**
 * Renders a video preview inside the blog page and plays it inline on the same page
 * without redirecting the visitor to YouTube or external video sites.
 */
export function BlogVideoEmbed({ url, caption }: BlogVideoEmbedProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  const spec = useMemo(() => parseVideoEmbedUrl(url), [url]);

  if (!spec) {
    return null;
  }

  return (
    <figure className="my-8 overflow-hidden rounded-2xl border border-line bg-ink shadow-xs">
      <div className="relative aspect-video w-full bg-[#0A1018]">
        {spec.provider === 'video' ? (
          <video
            src={spec.embedUrl}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full object-contain"
          />
        ) : spec.provider === 'youtube' && !isPlaying ? (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label={caption ? `Play video: ${caption}` : 'Play embedded video'}
            className="group relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden text-left focus:outline-none"
          >
            {spec.thumbnailUrl && !thumbFailed && (
              <img
                src={spec.thumbnailUrl}
                alt={caption || 'Video preview thumbnail'}
                onError={() => setThumbFailed(true)}
                className="h-full w-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-95"
              />
            )}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(10,16,24,0.2),rgba(10,16,24,0.72))]" />

            <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-signal text-ink shadow-2xl transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
                <Play className="ml-1 h-7 w-7 fill-ink sm:h-8 sm:w-8" />
              </span>
              <span className="rounded-full border border-white/20 bg-ink/75 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-xs">
                Click to Play Video
              </span>
            </div>
          </button>
        ) : (
          <iframe
            src={
              spec.provider === 'youtube' && isPlaying
                ? buildAutoplayUrl(spec.embedUrl)
                : spec.embedUrl
            }
            title={caption || 'Embedded video player'}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
          />
        )}
      </div>

      {caption && (
        <figcaption className="border-t border-line bg-paper px-4 py-2.5 text-center text-xs font-medium text-ink/70">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

