import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Globe2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/BrandMark';
import { useLanguages } from '../../hooks/useCatalogue';
import { useWrappedStore } from '../../store/useWrappedStore';
import { trackEventOncePerJourney, updateJourneyStage } from '../../utils/analytics';

export function LanguageSelectionPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { data: languages = [], isLoading, isError, refetch } = useLanguages();

  const selectedLanguages = useWrappedStore((s) => s.selectedLanguages);
  const toggleLanguage = useWrappedStore((s) => s.toggleLanguage);
  const setSelectedLanguages = useWrappedStore((s) => s.setSelectedLanguages);

  const availableLanguages = languages.filter((l) => l.count > 0);
  const totalSelectedMovies = availableLanguages
    .filter((l) => selectedLanguages.includes(l.code))
    .reduce((sum, l) => sum + l.count, 0);

  const handleSelectAll = () => {
    setSelectedLanguages(availableLanguages.map((l) => l.code));
  };

  const handleClear = () => {
    setSelectedLanguages([]);
  };

  return (
    <main className="relative min-h-screen bg-[#0A0A10] text-[#F8F7F4] flex flex-col justify-between pb-28 sm:pb-12 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute -top-32 left-1/3 w-[34rem] h-[28rem] rounded-full bg-[#7C5CFF]/22 blur-[140px] pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 right-0 w-[26rem] h-[26rem] rounded-full bg-[#FF5E8E]/16 blur-[140px] pointer-events-none"
      />

      <header className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/intro')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full ios-glass-btn text-xs font-heading font-semibold uppercase tracking-wider cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <BrandMark compact />
      </header>

      <section className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 py-8 flex-1">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-heading font-bold uppercase tracking-[0.2em] text-[#B9F36A] mb-2">
              Step 2 of 2 • Ultimate Catalogue
            </p>
            <h1 className="font-display font-extrabold text-4xl sm:text-6xl leading-[0.98]">
              Cinema has no language.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF5E8E] to-[#F5C451]">
                But what&apos;s yours?
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSelectAll}
              disabled={availableLanguages.length === 0}
              className="px-4 py-2 rounded-full ios-glass-btn text-xs font-heading font-semibold uppercase tracking-wider disabled:opacity-40 cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={selectedLanguages.length === 0}
              className="px-4 py-2 rounded-full ios-glass-btn text-xs font-heading font-semibold uppercase tracking-wider disabled:opacity-40 cursor-pointer"
            >
              Clear Selection
            </button>
          </div>
        </div>

        {isError && (
          <div className="rounded-[26px] ios-glass border-[#FF5E8E]/40 p-5 text-sm flex items-center justify-between">
            <span>Could not load available cinema languages.</span>
            <button type="button" onClick={() => refetch()} className="underline font-bold text-[#B9F36A]">
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-36 rounded-[28px] ios-glass-card animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {availableLanguages.map((lang, idx) => {
              const isSelected = selectedLanguages.includes(lang.code);
              return (
                <motion.button
                  key={lang.code}
                  type="button"
                  onClick={() => toggleLanguage(lang.code)}
                  aria-pressed={isSelected}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.25) }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  className="relative overflow-hidden text-left rounded-[28px] p-4 sm:p-5 ios-glass-card transition-all cursor-pointer min-h-[140px] flex flex-col justify-between"
                  style={{
                    borderColor: isSelected ? lang.accentColor : 'rgba(255,255,255,0.14)',
                    boxShadow: isSelected
                      ? `inset 0 1px 0 rgba(255,255,255,0.22), 0 0 32px ${lang.accentColor}2e`
                      : undefined,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute -right-2 -bottom-3 text-4xl sm:text-5xl font-black opacity-12 pointer-events-none select-none"
                    style={{ color: lang.accentColor }}
                  >
                    {lang.nativeName}
                  </span>

                  <div className="flex items-start justify-between gap-2 relative z-10">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full mt-1.5"
                      style={{ backgroundColor: lang.accentColor }}
                    />
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'border-transparent text-[#0A0A10]'
                          : 'border-white/25 text-transparent'
                      }`}
                      style={{ backgroundColor: isSelected ? lang.accentColor : 'rgba(255,255,255,0.06)' }}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </div>

                  <div className="relative z-10 pt-3">
                    <div className="text-xl sm:text-2xl font-bold leading-tight text-[#F8F7F4] flex items-center gap-1.5">
                      {lang.isWorldCinemaBucket && (
                        <Globe2 className="w-5 h-5 text-[#F5C451] shrink-0" />
                      )}
                      <span>{lang.nativeName}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-white/70">
                      <span>{lang.englishName}</span>
                      <span
                        className="font-heading font-bold px-2.5 py-0.5 rounded-full text-[11px]"
                        style={{
                          backgroundColor: `${lang.accentColor}26`,
                          color: lang.accentColor,
                        }}
                      >
                        {lang.count}
                      </span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Sticky iOS Glass Bar */}
      <div className="fixed sm:static bottom-0 inset-x-0 z-30 ios-glass sm:bg-transparent sm:backdrop-blur-none sm:border-none sm:shadow-none px-5 sm:px-8 py-4 pb-[calc(1rem+var(--safe-bottom))]">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-white/60 font-heading">
              Selected Pool
            </p>
            <p className="font-heading font-bold text-base sm:text-lg">
              <span className="text-[#B9F36A]">{totalSelectedMovies}</span>{' '}
              <span className="text-white/85">
                movies across {selectedLanguages.length}{' '}
                {selectedLanguages.length === 1 ? 'language' : 'languages'}
              </span>
            </p>
          </div>

          <button
            type="button"
            disabled={selectedLanguages.length === 0}
            onClick={() => {
              trackEventOncePerJourney('language_selection_completed', 'language_selection_completed', {
                languageCount: selectedLanguages.length,
              });
              updateJourneyStage('select', 'in_progress');
              navigate('/select');
            }}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full ios-glass-btn-accent font-heading font-extrabold text-sm sm:text-base disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <span>Let&apos;s Begin</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </main>
  );
}
