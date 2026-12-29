import { ExternalLink, Instagram, X } from 'lucide-react';

export function DbcLogoIcon({
  size = 32,
  className = '',
  accentRing,
}: {
  size?: number;
  className?: string;
  accentRing?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        width="64"
        height="64"
        rx="16"
        fill="#9FD757"
        stroke={accentRing ?? 'rgba(255,255,255,0.25)'}
        strokeWidth="2"
      />
      {/* Filmstrip outer frame + curtain silhouette */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill="#080A0F"
        d="
          M10 14 H54 V50 H10 V14 Z
          M12.5 16.2 V20.2 H16.8 V16.2 H12.5 Z
          M19.4 16.2 V20.2 H23.7 V16.2 H19.4 Z
          M26.4 16.2 V20.2 H30.7 V16.2 H26.4 Z
          M33.3 16.2 V20.2 H37.6 V16.2 H33.3 Z
          M40.3 16.2 V20.2 H44.6 V16.2 H40.3 Z
          M47.2 16.2 V20.2 H51.5 V16.2 H47.2 Z
          M12.5 43.8 V47.8 H16.8 V43.8 H12.5 Z
          M19.4 43.8 V47.8 H23.7 V43.8 H19.4 Z
          M26.4 43.8 V47.8 H30.7 V43.8 H26.4 Z
          M33.3 43.8 V47.8 H37.6 V43.8 H33.3 Z
          M40.3 43.8 V47.8 H44.6 V43.8 H40.3 Z
          M47.2 43.8 V47.8 H51.5 V43.8 H47.2 Z
          M32 23.2 C29.2 31.8 22.8 36.8 14.5 38.2 C16.8 39.2 17.6 40.5 17.5 42 H46.5 C46.4 40.5 47.2 39.2 49.5 38.2 C41.2 36.8 34.8 31.8 32 23.2 Z
        "
      />
      {/* Left curtain drape folds */}
      <path
        d="M16.5 22 C16.2 26.8 14.6 29.8 11.8 31.2"
        stroke="#9FD757"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M21.2 22 C20.2 28.4 17.2 32.4 12.2 34.2"
        stroke="#9FD757"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M26.2 22 C24.4 30.2 19.8 35.2 12.8 37"
        stroke="#9FD757"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Right curtain drape folds */}
      <path
        d="M47.5 22 C47.8 26.8 49.4 29.8 52.2 31.2"
        stroke="#9FD757"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M42.8 22 C43.8 28.4 46.8 32.4 51.8 34.2"
        stroke="#9FD757"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M37.8 22 C39.6 30.2 44.2 35.2 51.2 37"
        stroke="#9FD757"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <DbcLogoIcon size={34} className="shrink-0 shadow-md rounded-[10px]" />
      <div className="leading-none">
        <span className="block font-heading text-[11px] font-bold tracking-[0.2em] uppercase text-[#F8F7F4]">
          Deep Breathe Cinema
        </span>
        {!compact && (
          <span className="block text-[10px] text-[#F8F7F4]/60 tracking-widest uppercase mt-0.5">
            Wrapped &apos;26
          </span>
        )}
      </div>
    </div>
  );
}

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
  isFixtureData?: boolean;
  catalogueVersion?: string;
}

const FOUNDERS = [
  {
    name: 'Prasanna Venkatesh',
    role: 'FOUNDER',
    org: 'Film Deluxe',
    avatar: '/founders/prasanna.jpg',
    igUrl: 'https://www.instagram.com/prasanna_venkatesh_2809?dmpr=ajh0MzJ1NTV5dm92',
  },
  {
    name: 'Ashwin',
    role: 'FOUNDER',
    org: 'Film Deluxe',
    avatar: '/founders/ashwin.jpg',
    igUrl: 'https://www.instagram.com/ashhhwyn?gwpx=YWcwcDIza2FlbTVz',
  },
];

const OUR_PAGES = [
  {
    name: 'Film Deluxe',
    role: 'OUR PAGE',
    handle: '@filmdeluxe.in',
    avatar: '/pages/filmdeluxe.jpg',
    igUrl: 'https://www.instagram.com/filmdeluxe.in/',
  },
  {
    name: 'Deep Breathe Cinema',
    role: 'OUR PAGE',
    handle: '@deep_breathe_cinema',
    avatar: '/pages/dbc.jpg',
    igUrl: 'https://www.instagram.com/deep_breathe_cinema?utm_source=ig_web_button_share_sheet&lqvp=ZDNlZDc0MzIxNw==',
  },
  {
    name: 'Criticsnerd',
    role: 'OUR PAGE',
    handle: '@criticsnerd',
    avatar: '/pages/criticsnerd.jpg',
    igUrl: 'https://www.instagram.com/criticsnerd/',
  },
];

export function AboutModal({
  open,
  onClose,
}: AboutModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xl flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
    >
      <div className="w-full max-w-2xl rounded-[34px] ios-glass p-6 sm:p-8 text-[#F8F7F4] max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-heading font-bold uppercase tracking-[0.2em] text-[#B9F36A]">
              About
            </p>
            <h2 id="about-modal-title" className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              ABOUT FILM WRAPPED
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="p-2.5 rounded-full ios-glass-btn cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-[#F8F7F4]/85 leading-relaxed">
          <div className="rounded-[24px] ios-glass-card p-5">
            <p>
              Celebrate your cinematic journey through personalised viewing statistics, favourite
              films, genres, and unforgettable movie memories, transforming your year in cinema into
              an interactive digital experience.
            </p>
          </div>

          <div className="rounded-[24px] ios-glass-card p-5 space-y-2.5">
            <h3 className="font-heading text-xs font-extrabold uppercase tracking-[0.18em] text-[#F5C451]">
              ABOUT FILM DELUXE
            </h3>
            <p className="italic text-[#B9F36A] font-medium">
              Every Dream Deserves a Frame...
            </p>
            <p>
              Film Deluxe is a professional networking platform for the cinema industry, empowering
              artists to showcase their portfolios, filmmakers to post casting calls and recruitment
              opportunities, and industry professionals to discover talent, connect, and collaborate.
              Our vision is to build a connected cinematic ecosystem where creativity meets
              opportunity.
            </p>
            <div className="pt-2">
              <a
                href="https://film-deluxe-web-984598132650.asia-south1.run.app/"
                target="_blank"
                rel="noreferrer"
                className="rounded-full ios-glass-card p-2 pr-3 flex items-center gap-3 hover:border-white/35 transition-colors max-w-xs"
              >
                <img
                  src="/pages/filmdeluxe.jpg"
                  alt="Film Deluxe"
                  className="w-11 h-11 rounded-full object-cover shrink-0 border border-white/20"
                />
                <div className="min-w-0 flex-1 leading-tight">
                  <span className="block font-heading font-bold text-sm text-[#F8F7F4] truncate">
                    Film Deluxe
                  </span>
                  <span className="block text-[11px] text-white/60 truncate mt-0.5">
                    Explore Platform
                  </span>
                </div>
                <span className="w-9 h-9 rounded-full ios-glass-btn flex items-center justify-center shrink-0 text-white/85">
                  <ExternalLink className="w-4 h-4" />
                </span>
              </a>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide text-[#F8F7F4]">
              FOUNDERS
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FOUNDERS.map((founder) => (
                <div
                  key={founder.name}
                  className="rounded-full ios-glass-card p-2 pr-3 flex items-center gap-3"
                >
                  <img
                    src={founder.avatar}
                    alt={founder.name}
                    className="w-12 h-12 rounded-full object-cover shrink-0 border border-white/20"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <span className="block text-[9px] font-heading font-extrabold uppercase tracking-[0.2em] text-[#FF5E8E]">
                      {founder.role}
                    </span>
                    <span className="block font-heading font-bold text-sm text-[#F8F7F4] truncate mt-0.5">
                      {founder.name}
                    </span>
                    <span className="block text-[11px] text-white/60 mt-0.5">
                      {founder.org}
                    </span>
                  </div>
                  <a
                    href={founder.igUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${founder.name} on Instagram`}
                    className="w-9 h-9 rounded-full ios-glass-btn flex items-center justify-center shrink-0 text-white/85 hover:text-[#FF5E8E] transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-wide text-[#F8F7F4]">
              OUR PAGES
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {OUR_PAGES.map((page) => (
                <div
                  key={page.name}
                  className="rounded-full ios-glass-card p-2 pr-3 flex items-center gap-3"
                >
                  <img
                    src={page.avatar}
                    alt={page.name}
                    className="w-12 h-12 rounded-full object-cover shrink-0 border border-white/20"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <span className="block font-heading font-bold text-sm text-[#F8F7F4] truncate">
                      {page.name}
                    </span>
                    <span className="block text-[11px] text-white/60 truncate mt-0.5">
                      {page.handle}
                    </span>
                  </div>
                  <a
                    href={page.igUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${page.name} on Instagram`}
                    className="w-9 h-9 rounded-full ios-glass-btn flex items-center justify-center shrink-0 text-white/85 hover:text-[#FF5E8E] transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          </div>

          <p className="text-center font-heading font-bold text-[#F8F7F4] pt-1">
            Proudly developed and curated by cinephiles, for cinephiles.
          </p>
        </div>
      </div>
    </div>
  );
}
