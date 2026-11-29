import { isSafeEmbedIframeSrc, parseVideoEmbedUrl } from './videoEmbed';

function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isHtmlContent(value: string): boolean {
  return /<(p|div|h[1-6]|ul|ol|li|blockquote|pre|code|span|strong|b|em|i|u|a|br|img|figure|table|iframe|video)\b[^>]*>/i.test(
    value.trim(),
  );
}

function formatMarkdownInline(raw: string): string {
  let html = escapeHtmlText(raw);
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  );
  return html
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

/**
 * Converts legacy Markdown blog content into editable HTML for the Word-style editor.
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown.trim()) return '';
  if (isHtmlContent(markdown)) return markdown;

  const lines = markdown.split('\n');
  const out: string[] = [];
  let para: string[] = [];
  let list: string[] = [];
  let ordered = false;
  let quote: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  const flushPara = () => {
    if (!para.length) return;
    out.push(`<p>${formatMarkdownInline(para.join(' '))}</p>`);
    para = [];
  };
  const flushList = () => {
    if (!list.length) return;
    const tag = ordered ? 'ol' : 'ul';
    out.push(`<${tag}>${list.map((li) => `<li>${formatMarkdownInline(li)}</li>`).join('')}</${tag}>`);
    list = [];
  };
  const flushQuote = () => {
    if (!quote.length) return;
    out.push(`<blockquote>${formatMarkdownInline(quote.join(' '))}</blockquote>`);
    quote = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      flushPara();
      flushList();
      flushQuote();
      if (inCode) {
        out.push(`<pre><code>${escapeHtmlText(codeLines.join('\n'))}</code></pre>`);
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }
    if (!trimmed) {
      flushPara();
      flushList();
      flushQuote();
      continue;
    }
    if (/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)$/.test(trimmed)) {
      flushPara();
      flushList();
      flushQuote();
      const m = trimmed.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)$/);
      if (m) {
        const alt = escapeHtmlText(m[1]);
        const src = escapeHtmlText(m[2]);
        out.push(
          alt
            ? `<figure><img src="${src}" alt="${alt}" /><figcaption>${alt}</figcaption></figure>`
            : `<figure><img src="${src}" alt="" /></figure>`,
        );
      }
    } else if (trimmed.startsWith('### ')) {
      flushPara();
      flushList();
      flushQuote();
      out.push(`<h3>${formatMarkdownInline(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith('## ')) {
      flushPara();
      flushList();
      flushQuote();
      out.push(`<h2>${formatMarkdownInline(trimmed.slice(3))}</h2>`);
    } else if (trimmed.startsWith('# ')) {
      flushPara();
      flushList();
      flushQuote();
      out.push(`<h1>${formatMarkdownInline(trimmed.slice(2))}</h1>`);
    } else if (trimmed.startsWith('> ')) {
      flushPara();
      flushList();
      quote.push(trimmed.slice(2));
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      flushPara();
      flushQuote();
      if (list.length && ordered) flushList();
      ordered = false;
      list.push(trimmed.slice(2));
    } else if (/^\d+\.\s/.test(trimmed)) {
      flushPara();
      flushQuote();
      if (list.length && !ordered) flushList();
      ordered = true;
      list.push(trimmed.replace(/^\d+\.\s/, ''));
    } else {
      flushList();
      flushQuote();
      para.push(trimmed);
    }
  }

  if (inCode && codeLines.length) {
    out.push(`<pre><code>${escapeHtmlText(codeLines.join('\n'))}</code></pre>`);
  }
  flushPara();
  flushList();
  flushQuote();
  return out.join('');
}

const ALLOWED_CSS_PROPS = new Set([
  'color',
  'background-color',
  'font-size',
  'text-align',
  'line-height',
  'margin-left',
  'padding-left',
  'font-weight',
  'font-style',
  'text-decoration',
]);

function sanitizeStyleAttribute(styleValue: string): string {
  return styleValue
    .split(';')
    .map((decl) => decl.trim())
    .filter(Boolean)
    .map((decl) => {
      const colonIdx = decl.indexOf(':');
      if (colonIdx === -1) return '';
      const prop = decl.slice(0, colonIdx).trim().toLowerCase();
      const val = decl.slice(colonIdx + 1).trim();
      if (!ALLOWED_CSS_PROPS.has(prop)) return '';
      if (/url\s*\(|expression\s*\(|javascript:/i.test(val)) return '';
      return `${prop}: ${val}`;
    })
    .filter(Boolean)
    .join('; ');
}

const ALLOWED_TAGS = new Set([
  'p',
  'div',
  'br',
  'h1',
  'h2',
  'h3',
  'h4',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'a',
  'span',
  'font',
  'hr',
  'img',
  'figure',
  'figcaption',
  'iframe',
  'video',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
]);

function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (/^(https?:\/\/|\/)/i.test(trimmed)) return true;
  if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,[a-z0-9+/=]+$/i.test(trimmed)) return true;
  return false;
}

function isSafeDirectVideoSrc(src: string): boolean {
  const trimmed = src.trim();
  return /^(https?:\/\/|\/)/i.test(trimmed);
}

function buildVideoFigureHtml(embedUrl: string, provider: string, caption = ''): string {
  const safeUrl = escapeHtmlText(embedUrl);
  const safeProvider = escapeHtmlText(provider);
  const capHtml = caption.trim()
    ? `<figcaption>${escapeHtmlText(caption.trim())}</figcaption>`
    : '';

  if (provider === 'video') {
    return `<figure data-video-embed="true" data-provider="video"><video src="${safeUrl}" controls="true" playsinline="true" preload="metadata"></video>${capHtml}</figure>`;
  }

  return `<figure data-video-embed="true" data-provider="${safeProvider}"><iframe src="${safeUrl}" title="Embedded video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen="true" loading="lazy"></iframe>${capHtml}</figure>`;
}

function upgradeStandaloneVideoUrlBlocks(html: string): string {
  return html.replace(
    /<(p|div)[^>]*>\s*(?:<a[^>]*href\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]*>([\s\S]*?)<\/a>|(https?:\/\/[^\s<]+)|(\/[^\s<]+\.(?:mp4|webm|ogg|mov)(?:\?[^\s<]*)?))\s*<\/\1>/gi,
    (fullMatch, _tag: string, href1?: string, href2?: string, linkText?: string, bareUrl?: string, relVideo?: string) => {
      const candidate = (href1 ?? href2 ?? bareUrl ?? relVideo ?? '').trim();
      if (!candidate) return fullMatch;
      const parsed = parseVideoEmbedUrl(candidate);
      if (!parsed) return fullMatch;
      // Only auto-upgrade links when the link label itself is also a URL (standalone pasted link)
      if (linkText) {
        const cleanLabel = linkText.replace(/<[^>]+>/g, '').trim();
        if (cleanLabel && !/^https?:\/\/|^\/|^youtu\.?be/i.test(cleanLabel)) {
          return fullMatch;
        }
      }
      return buildVideoFigureHtml(parsed.embedUrl, parsed.provider);
    },
  );
}

/**
 * Sanitizes rich-text HTML authored in the editor so scripts/event handlers are stripped
 * while preserving safe formatting (headings, colors, highlights, alignment, spacing, links, and safe video embeds).
 */
export function sanitizeBlogHtml(html: string): string {
  // Remove dangerous block elements outright (note: safe embed iframes are validated below)
  const withoutDangerous = upgradeStandaloneVideoUrlBlocks(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(object|embed|form|input|button|textarea|select|meta|link)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(object|embed|form|input|button|meta|link)[^>]*\/?>/gi, '');

  const cleaned = withoutDangerous.replace(
    /<(\/?)([a-z0-9]+)([^>]*)>/gi,
    (match, slash: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return '';

      if (tag === 'iframe') {
        if (slash) return '</iframe>';
        const srcMatch = rawAttrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const rawSrc = (srcMatch?.[1] ?? srcMatch?.[2] ?? '').trim();
        const parsed = parseVideoEmbedUrl(rawSrc);
        const resolvedSrc = parsed?.provider !== 'video' && parsed?.embedUrl ? parsed.embedUrl : rawSrc;
        if (!isSafeEmbedIframeSrc(resolvedSrc)) {
          return '';
        }
        return `<iframe src="${escapeHtmlText(resolvedSrc)}" title="Embedded video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen="true" loading="lazy">`;
      }

      if (tag === 'video') {
        if (slash) return '</video>';
        const srcMatch = rawAttrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const rawSrc = (srcMatch?.[1] ?? srcMatch?.[2] ?? '').trim();
        if (!isSafeDirectVideoSrc(rawSrc)) {
          return '';
        }
        return `<video src="${escapeHtmlText(rawSrc)}" controls="true" playsinline="true" preload="metadata">`;
      }

      if (slash) return `</${tag}>`;

      if (tag === 'br' || tag === 'hr') {
        return `<${tag} />`;
      }

      const attrs: string[] = [];

      if (tag === 'figure') {
        if (/\bdata-video-embed\s*=\s*(?:"true"|'true'|true)/i.test(rawAttrs)) {
          attrs.push('data-video-embed="true"');
        }
        const providerMatch = rawAttrs.match(/\bdata-provider\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const provider = (providerMatch?.[1] ?? providerMatch?.[2] ?? '').trim();
        if (provider && /^(youtube|vimeo|loom|video)$/i.test(provider)) {
          attrs.push(`data-provider="${escapeHtmlText(provider.toLowerCase())}"`);
        }
      }

      const styleMatch = rawAttrs.match(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const rawStyle = styleMatch?.[1] ?? styleMatch?.[2] ?? '';
      const safeStyle = rawStyle ? sanitizeStyleAttribute(rawStyle) : '';
      if (safeStyle) {
        attrs.push(`style="${escapeHtmlText(safeStyle)}"`);
      }

      if (tag === 'a') {
        const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const href = (hrefMatch?.[1] ?? hrefMatch?.[2] ?? '').trim();
        if (/^(https?:\/\/|mailto:|\/|#)/i.test(href)) {
          attrs.push(`href="${escapeHtmlText(href)}"`);
          attrs.push('target="_blank"');
          attrs.push('rel="noopener noreferrer"');
        }
      }

      if (tag === 'img') {
        const srcMatch = rawAttrs.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const rawSrc = (srcMatch?.[1] ?? srcMatch?.[2] ?? '').trim();
        if (!isSafeImageSrc(rawSrc)) return '';

        const altMatch = rawAttrs.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const rawAlt = (altMatch?.[1] ?? altMatch?.[2] ?? '').trim();

        const imgAttrs = [
          `src="${escapeHtmlText(rawSrc)}"`,
          `alt="${escapeHtmlText(rawAlt)}"`,
          'loading="lazy"',
        ];
        if (safeStyle) {
          imgAttrs.push(`style="${escapeHtmlText(safeStyle)}"`);
        }
        return `<img ${imgAttrs.join(' ')} />`;
      }

      if (tag === 'th' || tag === 'td') {
        const colspanMatch = rawAttrs.match(/\bcolspan\s*=\s*(?:"(\d+)"|'(\d+)'|(\d+))/i);
        const rowspanMatch = rawAttrs.match(/\browspan\s*=\s*(?:"(\d+)"|'(\d+)'|(\d+))/i);
        const colspan = colspanMatch?.[1] ?? colspanMatch?.[2] ?? colspanMatch?.[3];
        const rowspan = rowspanMatch?.[1] ?? rowspanMatch?.[2] ?? rowspanMatch?.[3];
        if (colspan && Number(colspan) > 1 && Number(colspan) <= 20) {
          attrs.push(`colspan="${colspan}"`);
        }
        if (rowspan && Number(rowspan) > 1 && Number(rowspan) <= 20) {
          attrs.push(`rowspan="${rowspan}"`);
        }
      }

      if (tag === 'font') {
        const colorMatch = rawAttrs.match(/\bcolor\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        const color = (colorMatch?.[1] ?? colorMatch?.[2] ?? '').trim();
        if (color && !/javascript:|url\(/i.test(color)) {
          attrs.push(`color="${escapeHtmlText(color)}"`);
        }
      }

      return attrs.length > 0 ? `<${tag} ${attrs.join(' ')}>` : `<${tag}>`;
    },
  );

  // Strip any empty iframe/video tags left behind if src failed validation
  return cleaned.replace(/<iframe[^>]*>\s*<\/iframe>/gi, (m) =>
    /\bsrc=/i.test(m) ? m : '',
  );
}

