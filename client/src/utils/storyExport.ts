import { toPng } from 'html-to-image';
import type { StoryTemplateId, WrappedReportData } from '../types/movie';
import type { StoryCardVariant } from '../features/share/StoryTemplateCard';

async function waitForFontsAndImages(container: HTMLElement): Promise<void> {
  if ('fonts' in document) {
    await document.fonts.ready;
  }
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          window.setTimeout(done, 8000);
        })
    )
  );
}

async function inlineImagesForExport(container: HTMLElement): Promise<() => void> {
  const images = Array.from(container.querySelectorAll('img'));
  const originals: Array<{ img: HTMLImageElement; src: string }> = [];

  await Promise.all(
    images.map(async (img) => {
      const src = img.getAttribute('src') || img.src;
      if (!src || src.startsWith('data:')) return;
      originals.push({ img, src });
      try {
        const res = await fetch(src);
        if (!res.ok) return;
        const blob = await res.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = () => reject(new Error('FileReader failed'));
          reader.readAsDataURL(blob);
        });
        if (dataUrl) {
          img.src = dataUrl;
          if (typeof img.decode === 'function') {
            await img.decode().catch(() => {});
          }
        }
      } catch {
        // Keep original src if fetch fails
      }
    })
  );

  return () => {
    for (const { img, src } of originals) {
      img.src = src;
    }
  };
}

const CANVAS_THEMES: Record<string, { bg: string; fg: string; accent: string; card: string }> = {
  'aurora-party': { bg: '#0E0E14', fg: '#F8F7F4', accent: '#B9F36A', card: '#1B1B26' },
  'peach-hologram': { bg: '#110F16', fg: '#F8F7F4', accent: '#FFA8B8', card: '#1E1B28' },
  'lavender-pass': { bg: '#0E0F18', fg: '#F8F7F4', accent: '#B8AEFF', card: '#1B1C2B' },
  'sunburst-26': { bg: '#0D1712', fg: '#F8F7F4', accent: '#B9F36A', card: '#16251D' },
  'tamil-party': { bg: '#120C1A', fg: '#F8F7F4', accent: '#F5C451', card: '#20152D' },
};

/**
 * Pure Canvas 2D fallback renderer guaranteed to output crisp 1080x1920 PNG
 * if html-to-image encounters any browser/SVG rendering constraint.
 */
export function renderStoryToCanvasFallback(
  template: StoryTemplateId,
  report: WrappedReportData,
  appUrl: string
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  const theme = CANVAS_THEMES[template] ?? CANVAS_THEMES['aurora-party'];
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, 1080, 1920);

  // Header
  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('DEEP BREATHE CINEMA PRESENTS', 84, 210);

  ctx.fillStyle = theme.fg;
  ctx.font = 'bold 88px sans-serif';
  ctx.fillText('CINEMA WRAPPED 2026', 84, 315);

  if (report.userName) {
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(`${report.userName}'s Year in Movies`, 84, 380);
  }

  // Main Card
  ctx.fillStyle = theme.card;
  ctx.beginPath();
  ctx.roundRect(84, 460, 912, 420, 44);
  ctx.fill();

  ctx.fillStyle = theme.fg;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('MOVIES & MINUTES WATCHED', 132, 540);

  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 165px sans-serif';
  ctx.fillText(`${report.knownRuntimeMinutes.toLocaleString()}m`, 132, 725);

  ctx.fillStyle = theme.fg;
  ctx.font = 'bold 34px sans-serif';
  const seriesSuffix =
    report.seriesEpisodeCount > 0 ? ` • incl. ${report.seriesEpisodeCount} series eps` : '';
  ctx.fillText(
    `${report.totalWatched} movies • ${report.theatreCount} Theatre (~₹${report.estimatedTheatreSpend.toLocaleString('en-IN')}) • ${report.ottCount} OTT${seriesSuffix}`,
    132,
    820
  );

  // Personality Card
  ctx.fillStyle = theme.card;
  ctx.beginPath();
  ctx.roundRect(84, 930, 912, 320, 44);
  ctx.fill();

  ctx.fillStyle = theme.fg;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('CINEMA PERSONALITY', 132, 1005);

  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(report.personality.title.toUpperCase(), 132, 1100);

  if (report.topRewatchedMovie) {
    ctx.fillStyle = theme.fg;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(
      `Most Rewatched: ${report.topRewatchedMovie.movie.title} (${report.topRewatchedMovie.totalWatches}×)`,
      132,
      1175
    );
  } else if (report.favouriteMovie) {
    ctx.fillStyle = theme.fg;
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`Favourite: ${report.favouriteMovie.title}`, 132, 1185);
  }

  // Languages Card
  ctx.fillStyle = theme.card;
  ctx.beginPath();
  ctx.roundRect(84, 1300, 912, 230, 36);
  ctx.fill();
  ctx.fillStyle = theme.fg;
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('TOP LANGUAGES', 132, 1375);

  const langText =
    report.languageBreakdown
      .slice(0, 4)
      .map((l) => `${l.englishName}: ${l.count}`)
      .join('  •  ') || 'No movies marked yet';
  ctx.fillStyle = theme.accent;
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(langText, 132, 1455);

  // Footer
  ctx.fillStyle = theme.fg;
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText(
    `I watched ${report.totalWatched} movies in 2026 (${report.theatreCount} in theatres).`,
    84,
    1660
  );
  ctx.font = '26px sans-serif';
  ctx.fillText(appUrl, 84, 1715);

  return canvas.toDataURL('image/png');
}

export async function exportStoryNodeToPng(params: {
  element: HTMLElement | null;
  template: StoryTemplateId;
  variant: StoryCardVariant;
  report: WrappedReportData;
  appUrl: string;
}): Promise<string> {
  const { element, template, report, appUrl } = params;
  if (element) {
    let restoreImages: (() => void) | null = null;
    try {
      await waitForFontsAndImages(element);
      restoreImages = await inlineImagesForExport(element);
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            window.setTimeout(resolve, 80);
          });
        });
      });
      const dataUrl = await toPng(element, {
        width: 1080,
        height: 1920,
        pixelRatio: 1,
        cacheBust: false,
        skipFonts: true,
      });
      if (dataUrl && dataUrl.startsWith('data:image/png')) {
        return dataUrl;
      }
    } catch {
      // Fallback to Canvas 2D renderer
    } finally {
      restoreImages?.();
    }
  }
  return renderStoryToCanvasFallback(template, report, appUrl);
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Instagram|FBAN|FBAV|FB_IAB|Messenger|Line|Snapchat|TikTok|BytedanceWebview/i.test(ua);
}

export function triggerPngDownload(dataUrl: string, filename: string): void {
  try {
    const parts = dataUrl.split(',');
    const mimeMatch = parts[0]?.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const binary = atob(parts[1] || '');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = blobUrl;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  } catch {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export async function dataUrlToPngFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: 'image/png' });
}
