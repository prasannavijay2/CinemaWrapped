import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  Layers,
  RotateCcw,
  Share2,
  Ticket,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmResetModal } from '../../components/ConfirmResetModal';
import { useCatalogueStats } from '../../hooks/useCatalogue';
import { useWrappedStore } from '../../store/useWrappedStore';
import type { Movie } from '../../types/movie';
import {
  dataUrlToPngFile,
  exportStoryNodeToPng,
  isInAppBrowser,
  triggerPngDownload,
} from '../../utils/storyExport';
import { buildWrappedReport } from '../../utils/wrappedReport';
import { trackEvent } from '../../utils/analytics';
import {
  STORY_CARD_LIST,
  STORY_TEMPLATE_LIST,
  StoryTemplateCard,
  type StoryCardVariant,
} from './StoryTemplateCard';

const VALID_CARD_IDS = new Set<StoryCardVariant>(STORY_CARD_LIST.map((c) => c.id));

const VOUCHER_TAG_PAGES = [
  { handle: '@deep_breathe_cinema', url: 'https://www.instagram.com/deep_breathe_cinema/' },
  { handle: '@filmdeluxe.in', url: 'https://www.instagram.com/filmdeluxe.in/' },
  { handle: '@bts.filmmaking', url: 'https://www.instagram.com/bts.filmmaking/' },
];

export function ShareStudioPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { data: stats } = useCatalogueStats();

  const userName = useWrappedStore((s) => s.userName);
  const ticketPrice = useWrappedStore((s) => s.ticketPrice);
  const movieStates = useWrappedStore((s) => s.movieStates);
  const movieWatchCounts = useWrappedStore((s) => s.movieWatchCounts);
  const movieWatchTypes = useWrappedStore((s) => s.movieWatchTypes);
  const movieSnapshots = useWrappedStore((s) => s.movieSnapshots);
  const selectedSeries = useWrappedStore((s) => s.selectedSeries);
  const favouriteMovieId = useWrappedStore((s) => s.favouriteMovieId);
  const favouriteTheatreMovieId = useWrappedStore((s) => s.favouriteTheatreMovieId);
  const favouriteOttMovieId = useWrappedStore((s) => s.favouriteOttMovieId);
  const topFiveIds = useWrappedStore((s) => s.topFiveIds);
  const topThreeIds = useWrappedStore((s) => s.topThreeIds);
  const favouriteTamilMovieId = useWrappedStore((s) => s.favouriteTamilMovieId);
  const selectedTemplate = useWrappedStore((s) => s.selectedStoryTemplate);
  const setSelectedTemplate = useWrappedStore((s) => s.setSelectedStoryTemplate);
  const resetJourney = useWrappedStore((s) => s.resetJourney);

  const paramCard = searchParams.get('card') as StoryCardVariant | null;
  const initialCard: StoryCardVariant =
    paramCard && VALID_CARD_IDS.has(paramCard) ? paramCard : '17';

  const [variant, setVariant] = useState<StoryCardVariant>(initialCard);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [tagsCopied, setTagsCopied] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<{ dataUrl: string; filename: string } | null>(
    null
  );
  const [exportProgress, setExportProgress] = useState<{ current: number; total: number } | null>(
    null
  );

  const exportRef = useRef<HTMLDivElement | null>(null);

  const appUrl =
    (import.meta.env.VITE_APP_URL as string | undefined) || 'https://wrapped.deepbreathecinema.online';

  const report = useMemo(() => {
    const map = new Map<number, Movie>(
      Object.entries(movieSnapshots).map(([k, v]) => [Number(k), v])
    );
    return buildWrappedReport({
      userName,
      movieStates,
      movieWatchCounts,
      movieWatchTypes,
      selectedSeries,
      ticketPrice,
      movieMap: map,
      eligibleCatalogueCount:
        stats?.totalMovies ?? Math.max(map.size, Object.keys(movieStates).length),
      experienceMode: 'ultimate',
      favouriteMovieId,
      favouriteTheatreMovieId,
      favouriteOttMovieId,
      topFiveIds,
      topThreeIds,
      favouriteTamilMovieId,
      isFixtureData: stats?.isFixtureData ?? false,
    });
  }, [
    userName,
    movieStates,
    movieWatchCounts,
    movieWatchTypes,
    selectedSeries,
    ticketPrice,
    movieSnapshots,
    stats?.totalMovies,
    stats?.isFixtureData,
    favouriteMovieId,
    favouriteTheatreMovieId,
    favouriteOttMovieId,
    topFiveIds,
    topThreeIds,
    favouriteTamilMovieId,
  ]);

  const handleDownloadCurrent = async () => {
    setBusyAction('download');
    setFeedback(null);
    try {
      const filename = `dbc-cinema-wrapped-2026-${selectedTemplate}-slide-${variant}.png`;
      const dataUrl = await exportStoryNodeToPng({
        element: exportRef.current,
        template: selectedTemplate,
        variant,
        report,
        appUrl,
      });

      if (isInAppBrowser()) {
        try {
          const file = await dataUrlToPngFile(dataUrl, filename);
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'My 2026 Cinema Wrapped',
              files: [file],
            });
            trackEvent('story_downloaded', { card: variant, template: selectedTemplate, via: 'inapp-share' });
            setFeedback('Saved / shared via your device sheet!');
            return;
          }
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            setFeedback(null);
            return;
          }
        }
        setPreviewImage({ dataUrl, filename });
        trackEvent('story_downloaded', { card: variant, template: selectedTemplate, via: 'inapp-preview' });
        setFeedback('Long-press the preview image to save it to your phone.');
        return;
      }

      triggerPngDownload(dataUrl, filename);
      trackEvent('story_downloaded', { card: variant, template: selectedTemplate });
      setFeedback(`1080×1920 PNG for Card ${variant} downloaded!`);
    } catch {
      setFeedback('Could not generate the story image. Please try another template.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareNative = async () => {
    setBusyAction('share');
    setFeedback(null);
    trackEvent('share_clicked', { card: variant, template: selectedTemplate });
    try {
      const dataUrl = await exportStoryNodeToPng({
        element: exportRef.current,
        template: selectedTemplate,
        variant,
        report,
        appUrl,
      });
      const file = await dataUrlToPngFile(
        dataUrl,
        `dbc-cinema-wrapped-2026-${selectedTemplate}-slide-${variant}.png`
      );
      const shareText = `I watched ${report.totalWatched} movies in 2026 (${report.theatreCount} in theatres)! Discover your Cinema Wrapped: ${appUrl}`;

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'My 2026 Cinema Wrapped',
          text: shareText,
          files: [file],
        });
        trackEvent('native_share_completed', { card: variant, template: selectedTemplate });
        setFeedback('Shared via your device share sheet!');
      } else {
        triggerPngDownload(dataUrl, `dbc-cinema-wrapped-2026-${selectedTemplate}-slide-${variant}.png`);
        trackEvent('story_downloaded', { card: variant, template: selectedTemplate, fallbackFromShare: true });
        setFeedback('Native file sharing is unavailable on this browser — PNG downloaded instead!');
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setFeedback(null);
      } else {
        setFeedback('Share sheet failed, please use Download Story instead.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadAllCards = async () => {
    if (isInAppBrowser()) {
      setFeedback('Instagram/in-app browsers block multi-file downloads. Opening preview for this card — or open in Safari/Chrome to download all 17.');
      await handleDownloadCurrent();
      return;
    }
    setBusyAction('all');
    setFeedback(null);
    setExportProgress({ current: 0, total: STORY_CARD_LIST.length });
    try {
      const originalVariant = variant;
      for (let idx = 0; idx < STORY_CARD_LIST.length; idx += 1) {
        const card = STORY_CARD_LIST[idx];
        setExportProgress({ current: idx + 1, total: STORY_CARD_LIST.length });
        setVariant(card.id);
        await new Promise((r) => window.setTimeout(r, 350));
        const dataUrl = await exportStoryNodeToPng({
          element: exportRef.current,
          template: selectedTemplate,
          variant: card.id,
          report,
          appUrl,
        });
        triggerPngDownload(dataUrl, `dbc-wrapped-2026-${card.num}-${card.id}.png`);
        await new Promise((r) => window.setTimeout(r, 350));
      }
      setVariant(originalVariant);
      trackEvent('story_downloaded', { card: 'all-17', template: selectedTemplate });
      setFeedback(`Downloaded all ${STORY_CARD_LIST.length} 1080×1920 PNG party cards!`);
    } catch {
      setFeedback('Failed while exporting all cards.');
    } finally {
      setExportProgress(null);
      setBusyAction(null);
    }
  };

  const handleChallengeFriends = async () => {
    const text = `I watched ${report.totalWatched} movies in 2026 (${report.personality.title}). Can you beat my count? ${appUrl}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setFeedback('Challenge message & link copied to clipboard!');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setFeedback(text);
    }
  };

  const handleCopyTags = async () => {
    const tags = VOUCHER_TAG_PAGES.map((p) => p.handle).join(' ');
    try {
      await navigator.clipboard.writeText(tags);
      setTagsCopied(true);
      setFeedback('Instagram tags copied! Paste them onto your Story.');
      window.setTimeout(() => setTagsCopied(false), 2500);
    } catch {
      setFeedback(tags);
    }
  };

  const activeCardMeta = STORY_CARD_LIST.find((c) => c.id === variant) ?? STORY_CARD_LIST[0];

  return (
    <main className="min-h-screen bg-[#0A0A10] text-[#F8F7F4] pb-14 relative overflow-x-clip">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-[-10%] w-[28rem] h-[28rem] rounded-full bg-[#7C5CFF]/15 blur-[130px]" />
        <div className="absolute bottom-0 right-[-10%] w-[26rem] h-[26rem] rounded-full bg-[#B9F36A]/10 blur-[130px]" />
      </div>

      <header className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('/wrapped')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full ios-glass-btn text-xs font-heading font-semibold uppercase tracking-wider whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Slides</span>
        </button>
        <span className="text-[11px] sm:text-xs font-heading font-bold uppercase tracking-widest text-[#B9F36A] whitespace-nowrap">
          17 Party Cards • 1080×1920
        </span>
      </header>

      <section className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-5">
        <div className="rounded-[26px] border border-[#B9F36A]/45 bg-gradient-to-r from-[#7C5CFF]/25 via-[#FF5E8E]/18 to-[#B9F36A]/20 backdrop-blur-xl px-5 py-4 sm:px-6 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#B9F36A]/20 border border-[#B9F36A]/50 flex items-center justify-center shrink-0 mt-0.5">
              <Ticket className="w-5 h-5 text-[#B9F36A]" />
            </div>
            <div className="space-y-2 min-w-0">
              <p className="font-heading font-extrabold text-sm sm:text-base text-[#F8F7F4] leading-snug">
                TAG{' '}
                <span className="text-[#B9F36A]">@deep_breathe_cinema</span>{' '}
                <span className="text-[#B9F36A]">@filmdeluxe.in</span> and{' '}
                <span className="text-[#B9F36A]">@bts.filmmaking</span> pages in Instagram
                Story with your report to get{' '}
                <span className="text-[#F5C451] underline decoration-[#F5C451]/60 underline-offset-4">
                  Free Movie Ticket Voucher
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {VOUCHER_TAG_PAGES.map((page) => (
                  <a
                    key={page.handle}
                    href={page.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] sm:text-xs font-heading font-bold text-[#F8F7F4] transition-colors"
                  >
                    {page.handle}
                  </a>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyTags}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full ios-glass-btn-accent text-xs font-heading font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {tagsCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{tagsCopied ? 'Tags Copied!' : 'Copy Tags'}</span>
          </button>
        </div>
      </section>

      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Live Scaled 9:16 Preview */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-[270px] h-[480px] sm:w-[324px] sm:h-[576px] rounded-[34px] overflow-hidden shadow-[0_28px_90px_rgba(0,0,0,0.75)] border border-white/20 bg-[#14141E]">
            <div
              className="origin-top-left scale-[0.25] sm:scale-[0.3]"
              style={{ width: 1080, height: 1920 }}
            >
              <StoryTemplateCard
                template={selectedTemplate}
                variant={variant}
                report={report}
                appUrl={appUrl}
                showSafeZone={showSafeZone}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSafeZone((v) => !v)}
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-white/65 hover:text-white cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showSafeZone ? 'Hide' : 'Show'} Instagram UI Safe Zones</span>
          </button>
        </div>

        {/* Right: Controls & 17-Card Picker */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-heading font-bold uppercase tracking-[0.2em] text-[#FF5E8E]">
              Card {activeCardMeta.num} — {activeCardMeta.subtitle}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl mt-1">
              {activeCardMeta.label}
            </h1>
          </div>

          {/* Palette Picker */}
          <div className="space-y-2">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-white/65 block">
              Party Color Theme
            </span>
            <div className="flex flex-wrap gap-2">
              {STORY_TEMPLATE_LIST.map((tpl) => {
                const active = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplate(tpl.id)}
                    className={`px-4 py-2 rounded-full text-xs font-heading font-bold transition-all cursor-pointer ${
                      active
                        ? 'ios-glass-btn-accent shadow-lg'
                        : 'ios-glass-btn text-white/85'
                    }`}
                  >
                    {tpl.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 17 Party Cards Selector */}
          <div className="space-y-2">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-white/65 block">
              Choose Story Card (01–17)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              {STORY_CARD_LIST.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setVariant(card.id)}
                  className={`text-left px-3.5 py-2.5 rounded-[18px] text-xs font-heading transition-all cursor-pointer flex items-center gap-2.5 border ${
                    variant === card.id
                      ? 'bg-[#7C5CFF]/80 border-[#B9F36A]/85 text-white font-bold shadow-md backdrop-blur-md'
                      : 'ios-glass-card text-white/80 hover:border-white/30'
                  }`}
                >
                  <span className="font-mono text-[11px] opacity-80 shrink-0">{card.num}</span>
                  <span className="truncate">{card.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadCurrent}
              disabled={busyAction !== null}
              className="py-4 px-6 rounded-full ios-glass-btn-accent font-heading font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-5 h-5" />
              <span>{busyAction === 'download' ? 'Rendering PNG...' : `Download Card ${variant}`}</span>
            </button>

            <button
              type="button"
              onClick={handleShareNative}
              disabled={busyAction !== null}
              className="py-4 px-6 rounded-full bg-[#7C5CFF]/85 hover:bg-[#7C5CFF] border border-white/25 backdrop-blur-md text-white font-heading font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-lg"
            >
              <Share2 className="w-5 h-5" />
              <span>{busyAction === 'share' ? 'Preparing...' : 'Share Report'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadAllCards}
              disabled={busyAction !== null}
              className="py-3.5 px-5 rounded-full ios-glass-btn text-sm font-heading font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Layers className="w-4 h-4 text-[#F5C451]" />
              <span>{busyAction === 'all' ? 'Exporting 17 Cards...' : 'Download All 17 Cards'}</span>
            </button>

            <button
              type="button"
              onClick={handleChallengeFriends}
              className="py-3.5 px-5 rounded-full ios-glass-btn text-sm font-heading font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#B9F36A]" /> : <Copy className="w-4 h-4 text-[#FF5E8E]" />}
              <span>{copied ? 'Challenge Copied!' : 'Challenge Friends'}</span>
            </button>
          </div>

          {feedback && (
            <div
              role="status"
              className="rounded-[22px] ios-glass-card !border-[#B9F36A]/45 px-4 py-3 text-xs sm:text-sm text-[#B9F36A]"
            >
              {feedback}
            </div>
          )}

          <div className="pt-2 border-t border-white/12 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('/favourites')}
              className="text-xs sm:text-sm font-heading font-semibold text-white/75 hover:text-white underline cursor-pointer"
            >
              Edit Favourites &amp; Top 5
            </button>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-heading font-semibold text-[#FF5E8E] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Try Again (Reset Journey)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Offscreen full-resolution 1080x1920 node for html-to-image capture (kept in viewport with opacity:0 so mobile compositors always paint posters) */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: 1080,
          height: 1920,
          opacity: 0,
          zIndex: -1,
          pointerEvents: 'none',
        }}
      >
        <div ref={exportRef} style={{ opacity: 1 }}>
          <StoryTemplateCard
            template={selectedTemplate}
            variant={variant}
            report={report}
            appUrl={appUrl}
            showSafeZone={false}
          />
        </div>
      </div>

      {busyAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
          role="status"
          aria-live="polite"
        >
          <div className="flex w-full max-w-xs flex-col items-center gap-4 rounded-3xl border border-white/15 bg-[#12121a] p-6 text-center shadow-2xl">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-lime-300" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-white">
                {exportProgress
                  ? `Generating Card ${exportProgress.current} of ${exportProgress.total}`
                  : 'Preparing Your Story Card'}
              </p>
              <p className="text-xs text-white/65">
                Loading high-resolution movie posters for your 1080×1920 export…
              </p>
            </div>
          </div>
        </div>
      )}

      <ConfirmResetModal
        open={resetOpen}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          resetJourney();
          setResetOpen(false);
          navigate('/');
        }}
      />

      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Save Story Image"
        >
          <div className="flex max-h-[92vh] w-full max-w-sm flex-col items-center gap-3 rounded-3xl border border-white/15 bg-[#12121a] p-4 text-center shadow-2xl">
            <p className="text-sm font-semibold text-white">
              Tap &amp; hold the image below and choose <span className="text-lime-300">Save Image</span>
            </p>
            <p className="text-xs text-white/65">
              Instagram&apos;s in-app browser blocks direct file downloads. You can also copy the link and open in Safari or Chrome.
            </p>
            <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/10">
              <img
                src={previewImage.dataUrl}
                alt={previewImage.filename}
                className="max-h-[58vh] w-auto object-contain"
              />
            </div>
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    setFeedback('Link copied! Open Safari or Chrome and paste it.');
                  } catch {
                    setFeedback('Copy the URL from the top bar to open in Safari/Chrome.');
                  }
                }}
                className="flex-1 rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 text-xs font-semibold text-white"
              >
                Copy Link
              </button>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="flex-1 rounded-2xl bg-lime-300 px-3 py-2.5 text-xs font-bold text-black"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
