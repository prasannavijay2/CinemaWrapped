import type { StoryTemplateId, WrappedReportData } from '../../types/movie';
import { DbcLogoIcon } from '../../components/BrandMark';
import { getProxiedTmdbPosterUrl } from '../../utils/genres';

export type StoryCardVariant =
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | '11'
  | '12'
  | '13'
  | '14'
  | '15'
  | '16'
  | '17';

export const STORY_CARD_LIST: Array<{ id: StoryCardVariant; num: string; label: string; subtitle: string }> = [
  { id: '17', num: '17', label: 'My Cinema Wrapped 2026', subtitle: 'Consolidated shareable report' },
  { id: '01', num: '01', label: 'The Opening Credits', subtitle: 'Personalized cinematic introduction' },
  { id: '02', num: '02', label: 'Your Year in Numbers', subtitle: 'Total unique movies watched' },
  { id: '03', num: '03', label: 'Your Big Screen Journey', subtitle: 'Theatre movies and total visits' },
  { id: '04', num: '04', label: 'Your OTT Journey', subtitle: 'OTT movies and total viewings' },
  { id: '05', num: '05', label: 'Theatre vs OTT', subtitle: 'Viewing platform preference' },
  { id: '06', num: '06', label: 'Time You Gave to Cinema', subtitle: 'Combined theatre and OTT watching hours' },
  { id: '07', num: '07', label: 'The Theatre Was Your Second Home', subtitle: 'Hours and days spent watching movies in theatres' },
  { id: '08', num: '08', label: 'Your Investment in Cinema', subtitle: 'Estimated theatre ticket expenditure' },
  { id: '09', num: '09', label: 'Cinema Beyond Borders', subtitle: 'Language-wise movie breakdown' },
  { id: '10', num: '10', label: 'Your Cinema Comfort Zone', subtitle: 'Most-watched language' },
  { id: '11', num: '11', label: 'Once Was Never Enough', subtitle: 'Total rewatches' },
  { id: '12', num: '12', label: 'Your Movie on Repeat', subtitle: 'Most rewatched movie' },
  { id: '13', num: '13', label: 'Your Theatre Movie of the Year', subtitle: 'Favourite theatre movie' },
  { id: '14', num: '14', label: 'Your OTT Movie of the Year', subtitle: 'Favourite OTT movie' },
  { id: '15', num: '15', label: 'The Unforgettable Five', subtitle: 'Top five favourite movies' },
  { id: '16', num: '16', label: 'Your Cinema Personality', subtitle: 'Personalized cinema identity' },
];

interface StoryTemplateCardProps {
  template: StoryTemplateId;
  variant?: StoryCardVariant;
  report: WrappedReportData;
  appUrl: string;
  showSafeZone?: boolean;
}

interface PartyTheme {
  bg: string;
  fg: string;
  accent: string;
  muted: string;
  waveA: string;
  waveB: string;
  waveC: string;
  isSunburst?: boolean;
  isTamil?: boolean;
}

const TEMPLATE_STYLES: Record<string, PartyTheme> = {
  'aurora-party': {
    bg: '#0E0E14',
    fg: '#F8F7F4',
    accent: '#B9F36A',
    muted: 'rgba(248, 247, 244, 0.72)',
    waveA: '#34D399',
    waveB: '#5AC8FA',
    waveC: '#FF5E8E',
  },
  'peach-hologram': {
    bg: '#110F16',
    fg: '#F8F7F4',
    accent: '#FFA8B8',
    muted: 'rgba(248, 247, 244, 0.74)',
    waveA: '#7C5CFF',
    waveB: '#34D399',
    waveC: '#5AC8FA',
  },
  'lavender-pass': {
    bg: '#0E0F18',
    fg: '#F8F7F4',
    accent: '#B8AEFF',
    muted: 'rgba(248, 247, 244, 0.74)',
    waveA: '#7C5CFF',
    waveB: '#5AC8FA',
    waveC: '#F5C451',
  },
  'sunburst-26': {
    bg: '#0D1712',
    fg: '#F8F7F4',
    accent: '#B9F36A',
    muted: 'rgba(248, 247, 244, 0.76)',
    waveA: '#22C55E',
    waveB: '#5AC8FA',
    waveC: '#FF5E8E',
    isSunburst: true,
  },
  'tamil-party': {
    bg: '#120C1A',
    fg: '#F8F7F4',
    accent: '#F5C451',
    muted: 'rgba(248, 247, 244, 0.76)',
    waveA: '#FF5E8E',
    waveB: '#7C5CFF',
    waveC: '#F5C451',
    isTamil: true,
  },
};

export function getPartyTheme(template: string): PartyTheme {
  return TEMPLATE_STYLES[template] ?? TEMPLATE_STYLES['aurora-party'];
}

export const STORY_TEMPLATE_LIST: Array<{ id: StoryTemplateId; name: string }> = [
  { id: 'aurora-party', name: 'Aurora Party' },
  { id: 'peach-hologram', name: 'Peach Hologram' },
  { id: 'lavender-pass', name: 'Lavender Pass' },
  { id: 'sunburst-26', name: "Sunburst '26" },
  { id: 'tamil-party', name: 'Tamil Cinema Party' },
];

function DbcLogoMark({ color }: { color: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
      <DbcLogoIcon size={64} accentRing={color} />
      <span
        style={{
          fontSize: 21,
          fontWeight: 900,
          letterSpacing: '0.11em',
          color,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        DEEP BREATHE CINEMA
      </span>
    </div>
  );
}

function PosterArtTile({
  title,
  posterPath,
  accent,
  width,
  height,
  borderRadius = 22,
  circular = false,
}: {
  title: string;
  posterPath: string | null;
  accent: string;
  width: number;
  height: number;
  borderRadius?: number;
  circular?: boolean;
}) {
  const url = posterPath ? getProxiedTmdbPosterUrl(posterPath, 'w500') : null;
  const radius = circular ? 9999 : borderRadius;

  if (url) {
    return (
      <img
        key={url}
        src={url}
        alt={title}
        crossOrigin="anonymous"
        style={{ width, height, objectFit: 'cover', borderRadius: radius, display: 'block' }}
      />
    );
  }

  return (
    <div
      style={{
        width,
        height,
        borderRadius: radius,
        background: 'linear-gradient(155deg, #252538 0%, #0D0D14 100%)',
        border: `4px solid ${accent}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: 24,
        color: '#F8F7F4',
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, 'Noto Sans Tamil', sans-serif",
        fontWeight: 800,
        fontSize: Math.max(20, Math.round(width * 0.12)),
        lineHeight: 1.05,
        textTransform: 'uppercase',
      }}
    >
      {title}
    </div>
  );
}

function HeroNumberCard({
  eyebrow,
  bigValue,
  headline,
  subtext,
  accent,
  fg,
}: {
  eyebrow: string;
  bigValue: string;
  headline: string;
  subtext: string;
  accent: string;
  fg: string;
}) {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: 26,
      }}
    >
      <p
        style={{
          margin: 0,
          fontSize: 28,
          lineHeight: 1.3,
          fontWeight: 800,
          letterSpacing: '0.16em',
          color: accent,
          textTransform: 'uppercase',
          maxWidth: 880,
        }}
      >
        {eyebrow}
      </p>
      <div
        style={{
          fontSize: bigValue.length > 6 ? 152 : 210,
          lineHeight: 1.05,
          fontWeight: 800,
          color: accent,
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, 'Noto Sans Tamil', sans-serif",
          textShadow: `0 0 60px ${accent}44`,
        }}
      >
        {bigValue}
      </div>
      <div
        style={{
          margin: 0,
          fontSize: 44,
          lineHeight: 1.18,
          fontWeight: 800,
          textTransform: 'uppercase',
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
          color: fg,
          maxWidth: 880,
        }}
      >
        {headline}
      </div>
      <p
        style={{
          margin: 0,
          fontSize: 32,
          fontWeight: 600,
          maxWidth: 820,
          lineHeight: 1.4,
          opacity: 0.9,
        }}
      >
        {subtext}
      </p>
    </div>
  );
}

function SpotlightPosterCard({
  eyebrow,
  badge,
  movie,
  metaLine,
  accent,
}: {
  eyebrow: string;
  badge: string;
  movie: { title: string; posterPath: string | null } | null;
  metaLine: string;
  accent: string;
}) {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: 32,
      }}
    >
      <p
        style={{
          margin: 0,
          fontSize: 28,
          lineHeight: 1.3,
          fontWeight: 800,
          letterSpacing: '0.16em',
          color: accent,
          textTransform: 'uppercase',
          maxWidth: 880,
        }}
      >
        {eyebrow}
      </p>
      <div
        style={{
          padding: 18,
          background: 'rgba(255,255,255,0.14)',
          border: '2px solid rgba(255,255,255,0.32)',
          borderRadius: 42,
          boxShadow: '0 32px 90px rgba(0,0,0,0.65)',
          transform: 'rotate(-1.5deg)',
        }}
      >
        <PosterArtTile
          title={movie ? movie.title : 'NOT SELECTED YET'}
          posterPath={movie?.posterPath ?? null}
          accent={accent}
          width={450}
          height={640}
          borderRadius={26}
        />
      </div>
      <span
        style={{
          padding: '10px 26px',
          borderRadius: 999,
          backgroundColor: accent,
          color: '#0A0A10',
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        }}
      >
        {badge}
      </span>
      <div
        style={{
          margin: 0,
          fontSize: 52,
          fontWeight: 800,
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, 'Noto Sans Tamil', sans-serif",
          lineHeight: 1.15,
          maxWidth: 880,
        }}
      >
        {movie ? movie.title : 'Pick in Favourites'}
      </div>
      <p style={{ margin: 0, fontSize: 28, lineHeight: 1.35, fontWeight: 600, opacity: 0.8 }}>{metaLine}</p>
    </div>
  );
}

export function StoryTemplateCard({
  template,
  variant = '17',
  report,
  showSafeZone = false,
}: StoryTemplateCardProps) {
  const theme = getPartyTheme(template);
  const heroItem = report.favouriteTheatreMovie
    ? {
        movie: report.favouriteTheatreMovie,
        totalWatches:
          report.topMovies.find((m) => m.movie.id === report.favouriteTheatreMovie?.id)?.totalWatches ?? 1,
        theatreCount:
          report.topMovies.find((m) => m.movie.id === report.favouriteTheatreMovie?.id)?.theatreCount ?? 1,
        ottCount:
          report.topMovies.find((m) => m.movie.id === report.favouriteTheatreMovie?.id)?.ottCount ?? 0,
      }
    : report.favouriteMovie
      ? {
          movie: report.favouriteMovie,
          totalWatches:
            report.topMovies.find((m) => m.movie.id === report.favouriteMovie?.id)?.totalWatches ?? 1,
          theatreCount:
            report.topMovies.find((m) => m.movie.id === report.favouriteMovie?.id)?.theatreCount ?? 1,
          ottCount:
            report.topMovies.find((m) => m.movie.id === report.favouriteMovie?.id)?.ottCount ?? 0,
        }
      : report.topMovies[0] ?? null;

  const topFiveDisplay =
    report.topFiveMovies.length > 0 ? report.topFiveMovies : report.topMovies.map((x) => x.movie);

  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        boxSizing: 'border-box',
        backgroundColor: theme.bg,
        color: theme.fg,
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        paddingTop: 115,
        paddingBottom: 95,
        paddingLeft: 76,
        paddingRight: 76,
        lineHeight: 1.3,
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, 'Noto Sans Tamil', sans-serif",
      }}
    >
      {/* Holographic Aurora Backdrop */}
      <div
        style={{
          position: 'absolute',
          top: -120,
          left: -140,
          right: -140,
          height: 980,
          background: theme.isSunburst
            ? `repeating-conic-gradient(from 15deg at 50% 42%, ${theme.waveA}44 0deg 12deg, transparent 12deg 28deg, ${theme.waveB}33 28deg 38deg, ${theme.waveC}28 38deg 48deg)`
            : `radial-gradient(ellipse 65% 45% at 22% 24%, ${theme.waveA}cc 0%, transparent 68%),
               radial-gradient(ellipse 60% 48% at 78% 18%, ${theme.waveB}cc 0%, transparent 66%),
               radial-gradient(ellipse 55% 42% at 52% 40%, ${theme.waveC}b3 0%, transparent 68%)`,
          filter: 'blur(52px)',
          opacity: 0.9,
          pointerEvents: 'none',
        }}
      />

      {showSafeZone && (
        <>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 150, borderBottom: '2px dashed rgba(255,64,140,0.85)', backgroundColor: 'rgba(255,64,140,0.12)', zIndex: 40 }} />
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 175, borderTop: '2px dashed rgba(255,64,140,0.85)', backgroundColor: 'rgba(255,64,140,0.12)', zIndex: 40 }} />
        </>
      )}

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        {variant === '01' && (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32 }}>
            <p style={{ margin: 0, fontSize: 28, lineHeight: 1.3, fontWeight: 800, letterSpacing: '0.18em', color: theme.accent }}>
              01 // THE OPENING CREDITS
            </p>
            <div style={{ fontSize: 108, lineHeight: 1.06, fontWeight: 800, fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" }}>
              2026.<br />
              <span style={{ color: theme.accent }}>What a year</span><br />
              for cinema.
            </div>
            <p style={{ margin: 0, fontSize: 34, lineHeight: 1.35, fontWeight: 700, maxWidth: 800 }}>
              {report.userName
                ? `${report.userName}'s personalized 2026 Cinema Wrapped.`
                : 'Here is how 2026 unfolded on your screens.'}
            </p>
            {heroItem && (
              <div style={{ padding: 14, background: 'rgba(255,255,255,0.14)', border: '2px solid rgba(255,255,255,0.28)', borderRadius: 38, transform: 'rotate(-2deg)' }}>
                <PosterArtTile title={heroItem.movie.title} posterPath={heroItem.movie.posterPath} accent={theme.accent} width={340} height={490} borderRadius={26} />
              </div>
            )}
          </div>
        )}

        {variant === '02' && (
          <HeroNumberCard
            eyebrow="02 // YOUR YEAR IN NUMBERS"
            bigValue={String(report.totalWatched)}
            headline={report.totalWatched === 1 ? 'UNIQUE MOVIE WATCHED' : 'UNIQUE MOVIES WATCHED'}
            subtext={
              report.totalWatchSessions > report.totalWatched
                ? `${report.totalWatchSessions} total viewings including rewatches in 2026.`
                : `Every story you experienced across 2026 cinema.`
            }
            accent={theme.accent}
            fg={theme.fg}
          />
        )}

        {variant === '03' && (
          <HeroNumberCard
            eyebrow="03 // YOUR BIG SCREEN JOURNEY"
            bigValue={String(report.theatreCount)}
            headline={report.theatreCount === 1 ? 'THEATRE VISIT' : 'TOTAL THEATRE VISITS'}
            subtext={`Across ${report.theatreUniqueMovies} ${report.theatreUniqueMovies === 1 ? 'movie' : 'distinct movies'} experienced on the big screen.`}
            accent={theme.accent}
            fg={theme.fg}
          />
        )}

        {variant === '04' && (
          <HeroNumberCard
            eyebrow="04 // YOUR OTT JOURNEY"
            bigValue={String(report.ottCount)}
            headline={report.ottCount === 1 ? 'OTT VIEWING' : 'TOTAL OTT VIEWINGS'}
            subtext={
              report.seriesSeasonCount > 0
                ? `Across ${report.ottUniqueMovies} ${report.ottUniqueMovies === 1 ? 'movie' : 'movies'} + ${report.seriesSeasonCount} series ${report.seriesSeasonCount === 1 ? 'season' : 'seasons'} (${report.seriesEpisodeCount} episodes).`
                : `Across ${report.ottUniqueMovies} ${report.ottUniqueMovies === 1 ? 'movie' : 'distinct movies'} streamed at home.`
            }
            accent={theme.accent}
            fg={theme.fg}
          />
        )}

        {variant === '05' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 38, textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 28, lineHeight: 1.3, fontWeight: 800, letterSpacing: '0.18em', color: theme.accent }}>
              05 // THEATRE VS OTT
            </p>
            <div style={{ fontSize: 70, lineHeight: 1.1, fontWeight: 800, fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, sans-serif", color: theme.accent }}>
              {report.platformPreference}
            </div>
            <div style={{ display: 'flex', gap: 28 }}>
              <div style={{ flex: 1, padding: '40px 28px', borderRadius: 40, background: 'rgba(255,255,255,0.08)', border: `2px solid ${theme.accent}cc` }}>
                <span style={{ fontSize: 24, lineHeight: 1.3, fontWeight: 700, opacity: 0.85 }}>THEATRE</span>
                <div style={{ fontSize: 122, fontWeight: 800, fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, sans-serif", color: theme.accent, lineHeight: 1.08, margin: '8px 0' }}>{report.theatrePercentage}%</div>
                <p style={{ margin: 0, fontSize: 28, lineHeight: 1.3, fontWeight: 700 }}>{report.theatreCount} {report.theatreCount === 1 ? 'visit' : 'visits'}</p>
              </div>
              <div style={{ flex: 1, padding: '40px 28px', borderRadius: 40, background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.24)' }}>
                <span style={{ fontSize: 24, lineHeight: 1.3, fontWeight: 700, opacity: 0.85 }}>OTT</span>
                <div style={{ fontSize: 122, fontWeight: 800, fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, sans-serif", lineHeight: 1.08, margin: '8px 0' }}>{report.ottPercentage}%</div>
                <p style={{ margin: 0, fontSize: 28, lineHeight: 1.3, fontWeight: 700 }}>{report.ottCount} {report.ottCount === 1 ? 'viewing' : 'viewings'}</p>
              </div>
            </div>
            {report.bothTheatreAndOttCount > 0 && (
              <p style={{ margin: 0, fontSize: 30, lineHeight: 1.35, fontWeight: 800, color: theme.accent }}>
                {report.bothTheatreAndOttCount} watched in BOTH Theatre &amp; OTT
              </p>
            )}
          </div>
        )}

        {variant === '06' && (
          <HeroNumberCard
            eyebrow="06 // TIME YOU GAVE TO CINEMA"
            bigValue={`${report.knownRuntimeHours}H`}
            headline={`${report.knownRuntimeMinutes.toLocaleString()} MINUTES`}
            subtext={
              report.seriesEpisodeCount > 0
                ? `~${report.knownRuntimeDays} ${report.knownRuntimeDays === 1 ? 'day' : 'days'} (${report.theatreKnownRuntimeHours}h Theatre + ${report.ottKnownRuntimeHours}h OTT). Includes ${report.seriesEpisodeCount} series episodes (${report.seriesRuntimeHours}h).`
                : `~${report.knownRuntimeDays} ${report.knownRuntimeDays === 1 ? 'day' : 'days'} combined (${report.theatreKnownRuntimeHours}h Theatre + ${report.ottKnownRuntimeHours}h OTT).`
            }
            accent={theme.accent}
            fg={theme.fg}
          />
        )}

        {variant === '07' && (
          <HeroNumberCard
            eyebrow="07 // THEATRE WAS YOUR SECOND HOME"
            bigValue={`${report.theatreKnownRuntimeHours}H`}
            headline={`${report.theatreKnownRuntimeDays} ${report.theatreKnownRuntimeDays === 1 ? 'DAY' : 'DAYS'} IN THEATRES`}
            subtext={`Time spent inside darkened cinema halls across ${report.theatreCount} theatre visits.`}
            accent={theme.accent}
            fg={theme.fg}
          />
        )}

        {variant === '08' && (
          <HeroNumberCard
            eyebrow="08 // YOUR INVESTMENT IN CINEMA"
            bigValue={`~₹${report.estimatedTheatreSpend.toLocaleString('en-IN')}`}
            headline="ESTIMATED THEATRE SPEND"
            subtext={`Calculated across ${report.theatreCount} theatre tickets at ₹${report.ticketPrice} avg per movie.`}
            accent={theme.accent}
            fg={theme.fg}
          />
        )}

        {variant === '09' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <p style={{ fontSize: 32, fontWeight: 800, letterSpacing: '0.18em', color: theme.accent, textAlign: 'center', marginBottom: 24 }}>
              09 // CINEMA BEYOND BORDERS
            </p>
            <div style={{ borderTop: `2px solid ${theme.accent}99` }}>
              {(report.languageBreakdown.length > 0
                ? report.languageBreakdown.slice(0, 6)
                : [{ code: 'none', englishName: 'No Languages Yet', nativeName: '—', count: 0, percentage: 0 }]
              ).map((lang, idx) => (
                <div
                  key={lang.code}
                  style={{
                    borderBottom: `2px solid ${theme.accent}99`,
                    padding: '32px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
                    <span style={{ fontSize: 30, fontWeight: 700, color: theme.accent, opacity: 0.75 }}>{idx + 1}</span>
                    <span style={{ fontSize: 48, fontWeight: 900, color: theme.accent }}>{lang.englishName}</span>
                  </div>
                  {lang.count > 0 && (
                    <span style={{ fontSize: 32, fontWeight: 800, color: theme.fg }}>{lang.count} films</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {variant === '10' && (
          <HeroNumberCard
            eyebrow="10 // YOUR CINEMA COMFORT ZONE"
            bigValue={report.topLanguage ? report.topLanguage.nativeName : '—'}
            headline={report.topLanguage ? `${report.topLanguage.englishName.toUpperCase()} CINEMA` : 'ALL LANGUAGES'}
            subtext={
              report.topLanguage
                ? `${report.topLanguage.count} ${report.topLanguage.englishName} ${report.topLanguage.count === 1 ? 'movie' : 'movies'} — your #1 language of 2026.`
                : 'Select watched movies to reveal your comfort zone language.'
            }
            accent={theme.accent}
            fg={theme.fg}
          />
        )}

        {variant === '11' && (
          <HeroNumberCard
            eyebrow="11 // ONCE WAS NEVER ENOUGH"
            bigValue={String(report.totalRewatches)}
            headline={report.totalRewatches === 1 ? 'TOTAL REWATCH' : 'TOTAL REWATCHES'}
            subtext={
              report.totalRewatches > 0
                ? `Extra viewings across ${report.rewatchedMovieCount} ${report.rewatchedMovieCount === 1 ? 'film' : 'films'} you couldn't leave behind.`
                : 'Zero repeats — every movie you watched was a first-time watch.'
            }
            accent={theme.accent}
            fg={theme.fg}
          />
        )}

        {variant === '12' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 40 }}>
            <p style={{ fontSize: 32, fontWeight: 800, letterSpacing: '0.18em', color: theme.accent, whiteSpace: 'nowrap' }}>
              12 // YOUR MOVIE ON REPEAT
            </p>
            <div
              style={{
                width: 820,
                minHeight: 980,
                boxSizing: 'border-box',
                borderRadius: '240px 36px 36px 36px',
                background: `linear-gradient(155deg, ${theme.waveC}40 0%, ${theme.waveA}cc 42%, ${theme.waveB}ee 100%)`,
                padding: 44,
                paddingRight: 126,
                position: 'relative',
                transform: 'rotate(-2deg)',
                boxShadow: '0 40px 100px rgba(0,0,0,0.72)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 24,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  width: 94,
                  borderLeft: '2px solid rgba(255,255,255,0.35)',
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  borderRadius: '0 36px 36px 0',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 42,
                  paddingBottom: 42,
                  color: '#08080D',
                }}
              >
                <span style={{ writingMode: 'vertical-rl', fontSize: 30, fontWeight: 900, whiteSpace: 'nowrap' }}>2026 DBC WRAPPED</span>
                <span style={{ writingMode: 'vertical-rl', fontSize: 18, fontWeight: 800, letterSpacing: '0.14em', whiteSpace: 'nowrap' }}>ON REPEAT</span>
                <span style={{ writingMode: 'vertical-rl', fontSize: 22, fontWeight: 800, whiteSpace: 'nowrap' }}>#{report.totalWatched}</span>
              </div>

              <div style={{ alignSelf: 'center', marginTop: 12 }}>
                <div style={{ borderRadius: 9999, padding: 8, background: 'rgba(255,255,255,0.65)' }}>
                  <PosterArtTile
                    title={report.topRewatchedMovie?.movie.title ?? 'NO REWATCHES YET'}
                    posterPath={report.topRewatchedMovie?.movie.posterPath ?? null}
                    accent={theme.accent}
                    width={400}
                    height={400}
                    circular
                  />
                </div>
              </div>

              <div>
                <div style={{ fontSize: 54, lineHeight: 1.08, fontWeight: 800, color: '#F8F7F4', fontFamily: "system-ui, -apple-system, 'Segoe UI', Arial, 'Noto Sans Tamil', sans-serif", marginBottom: 22 }}>
                  {report.topRewatchedMovie?.movie.title ?? 'One Watch Each'}
                </div>
                <div style={{ borderTop: '2px solid rgba(255,255,255,0.45)', paddingTop: 22, display: 'flex', gap: 44, color: '#F8F7F2' }}>
                  <div>
                    <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.12em', whiteSpace: 'nowrap' }}>TOTAL WATCHES</span>
                    <div style={{ fontSize: 40, fontWeight: 900, whiteSpace: 'nowrap' }}>{report.topRewatchedMovie?.totalWatches ?? 1}×</div>
                  </div>
                  <div>
                    <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.12em', whiteSpace: 'nowrap' }}>THEATRE / OTT</span>
                    <div style={{ fontSize: 40, fontWeight: 900, whiteSpace: 'nowrap' }}>
                      {report.topRewatchedMovie?.theatreCount ?? 0}T / {report.topRewatchedMovie?.ottCount ?? 0}O
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {variant === '13' && (
          <SpotlightPosterCard
            eyebrow="13 // YOUR THEATRE MOVIE OF THE YEAR"
            badge="BIG SCREEN #1"
            movie={report.favouriteTheatreMovie}
            metaLine={report.favouriteTheatreMovie?.director ? `Directed by ${report.favouriteTheatreMovie.director}` : '2026 Theatrical Favourite'}
            accent={theme.accent}
          />
        )}

        {variant === '14' && (
          <SpotlightPosterCard
            eyebrow="14 // YOUR OTT MOVIE OF THE YEAR"
            badge="STREAMING #1"
            movie={report.favouriteOttMovie}
            metaLine={report.favouriteOttMovie?.director ? `Directed by ${report.favouriteOttMovie.director}` : '2026 OTT Favourite'}
            accent={theme.accent}
          />
        )}

        {variant === '15' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <p style={{ fontSize: 32, fontWeight: 800, letterSpacing: '0.18em', color: theme.accent, textAlign: 'center', marginBottom: 22 }}>
              15 // THE UNFORGETTABLE FIVE
            </p>
            <div style={{ borderTop: `2px solid ${theme.accent}99` }}>
              {(topFiveDisplay.length > 0
                ? topFiveDisplay.slice(0, 5)
                : [{ id: 0, title: 'Select Top 5 in Favourites', posterPath: null, director: '' }]
              ).map((m, idx) => (
                <div
                  key={m.id}
                  style={{
                    borderBottom: `2px solid ${theme.accent}99`,
                    padding: '26px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 28,
                  }}
                >
                  <span style={{ fontSize: 36, fontWeight: 900, color: theme.accent, width: 42 }}>{idx + 1}</span>
                  <PosterArtTile title={m.title} posterPath={m.posterPath} accent={theme.accent} width={92} height={132} borderRadius={12} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 42, fontWeight: 900, color: theme.accent, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.title}
                    </div>
                    {m.director && (
                      <div style={{ fontSize: 24, opacity: 0.75, marginTop: 4 }}>{m.director}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {variant === '16' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 42 }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ borderRadius: 9999, padding: 10, background: `linear-gradient(135deg, ${theme.accent}, ${theme.waveB})`, boxShadow: '0 30px 90px rgba(0,0,0,0.65)' }}>
                <PosterArtTile
                  title={heroItem ? heroItem.movie.title : report.personality.title}
                  posterPath={heroItem?.movie.posterPath ?? null}
                  accent={theme.accent}
                  width={520}
                  height={520}
                  circular
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36 }}>
              <div>
                <p style={{ margin: '0 0 8px 0', fontSize: 24, lineHeight: 1.3, color: theme.muted }}>Cinema Personality</p>
                <div style={{ fontSize: 44, fontWeight: 900, color: theme.accent, lineHeight: 1.15 }}>{report.personality.title}</div>
              </div>
              <div>
                <p style={{ margin: '0 0 8px 0', fontSize: 24, lineHeight: 1.3, color: theme.muted }}>Cinema Status</p>
                <div style={{ fontSize: 40, fontWeight: 900, color: theme.accent, lineHeight: 1.15 }}>{report.cinemaStatus}</div>
              </div>
            </div>
            <div>
              <p style={{ margin: '0 0 10px 0', fontSize: 24, lineHeight: 1.3, color: theme.muted }}>My Screening Place</p>
              <div style={{ fontSize: 38, fontWeight: 900, color: theme.accent, lineHeight: 1.2 }}>{report.cinemaVibePlace}</div>
            </div>
          </div>
        )}

        {variant === '17' && (
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 34 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              {theme.isTamil && (
                <p style={{ fontSize: 25, fontWeight: 800, letterSpacing: '0.12em', color: theme.accent, marginBottom: 22, textTransform: 'uppercase', whiteSpace: 'nowrap', textAlign: 'center' }}>
                  தமிழ் &amp; WORLD CINEMA WRAPPED &apos;26
                </p>
              )}
              <div style={{ padding: 18, background: 'rgba(255,255,255,0.14)', border: '2px solid rgba(255,255,255,0.32)', borderRadius: 42, boxShadow: '0 32px 90px rgba(0,0,0,0.65)', transform: 'rotate(-1.5deg)' }}>
                <PosterArtTile
                  title={heroItem ? heroItem.movie.title : '2026 CINEMA'}
                  posterPath={heroItem?.movie.posterPath ?? null}
                  accent={theme.accent}
                  width={440}
                  height={theme.isTamil ? 590 : 620}
                  borderRadius={26}
                />
              </div>
              {report.userName && (
                <p style={{ fontSize: 30, fontWeight: 700, marginTop: 22, color: theme.fg }}>
                  {report.userName}&apos;s Cinema Wrapped 2026
                </p>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 48, rowGap: 36 }}>
              <div>
                <p style={{ fontSize: 23, color: theme.muted, marginBottom: 12, fontWeight: 600 }}>Unforgettable Five</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {topFiveDisplay.length > 0 ? (
                    topFiveDisplay.slice(0, 5).map((m, idx) => (
                      <div key={m.id} style={{ fontSize: 29, fontWeight: 800, color: theme.accent, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        <span style={{ opacity: 0.75, marginRight: 12 }}>{idx + 1}</span>
                        {m.title}
                      </div>
                    ))
                  ) : (
                    <p style={{ fontSize: 28, fontWeight: 700, color: theme.accent }}>Ready to Watch</p>
                  )}
                </div>
              </div>

              <div>
                <p style={{ fontSize: 23, color: theme.muted, marginBottom: 12, fontWeight: 600 }}>Theatre &amp; OTT</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 30, fontWeight: 800, color: theme.accent }}>
                    {report.theatreCount} Theatre ({report.theatreKnownRuntimeHours}h)
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: theme.fg }}>
                    {report.ottCount} OTT ({report.ottKnownRuntimeHours}h)
                  </div>
                  {report.seriesEpisodeCount > 0 && (
                    <div style={{ fontSize: 21, fontWeight: 700, color: theme.accent, opacity: 0.92 }}>
                      Includes series: {report.seriesEpisodeCount}{' '}
                      {report.seriesEpisodeCount === 1 ? 'episode' : 'episodes'} (
                      {report.seriesSeasonCount}{' '}
                      {report.seriesSeasonCount === 1 ? 'season' : 'seasons'})
                    </div>
                  )}
                  <div style={{ fontSize: 27, fontWeight: 800, color: theme.accent }}>
                    Est. ~₹{report.estimatedTheatreSpend.toLocaleString('en-IN')} spent
                  </div>
                  {report.topRewatchedMovie && (
                    <div style={{ fontSize: 25, fontWeight: 700, color: theme.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      Repeat: {report.topRewatchedMovie.movie.title} ({report.topRewatchedMovie.totalWatches}×)
                    </div>
                  )}
                </div>
              </div>

              <div>
                <p style={{ margin: '0 0 6px 0', fontSize: 23, lineHeight: 1.3, color: theme.muted, fontWeight: 600 }}>Total &amp; Hours</p>
                <div style={{ fontSize: 50, fontWeight: 900, color: theme.accent, lineHeight: 1.12 }}>
                  {report.totalWatchSessions} ({report.knownRuntimeHours}h)
                </div>
                {report.seriesEpisodeCount > 0 && (
                  <p style={{ margin: '6px 0 0 0', fontSize: 21, lineHeight: 1.3, color: theme.accent, fontWeight: 700 }}>
                    Includes series ({report.seriesEpisodeCount} eps)
                  </p>
                )}
                <p style={{ margin: '8px 0 0 0', fontSize: 23, lineHeight: 1.3, color: theme.fg, fontWeight: 600 }}>
                  {report.topLanguage?.englishName ?? 'All'} • {report.totalRewatches} rewatches
                </p>
              </div>

              <div>
                <p style={{ margin: '0 0 6px 0', fontSize: 23, lineHeight: 1.3, color: theme.muted, fontWeight: 600 }}>Cinema Personality</p>
                <div style={{ fontSize: 38, fontWeight: 900, color: theme.accent, lineHeight: 1.18 }}>
                  {report.personality.title}
                </div>
                <p style={{ margin: '8px 0 0 0', fontSize: 23, lineHeight: 1.3, color: theme.fg, fontWeight: 600 }}>
                  {report.topGenres[0]?.name ?? 'Cinema Lover'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom DBC Brand Footer */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          paddingTop: 28,
          borderTop: '1px solid rgba(255,255,255,0.16)',
        }}
      >
        <DbcLogoMark color={theme.accent} />
        <span
          style={{
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: '0.02em',
            color: theme.accent,
            lineHeight: 1,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          wrapped.deepbreathecinema.online
        </span>
      </div>
    </div>
  );
}
