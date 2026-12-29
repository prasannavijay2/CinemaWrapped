import { useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/BrandMark';
import { useWrappedStore } from '../../store/useWrappedStore';

export function PersonalizationPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const storedName = useWrappedStore((s) => s.userName);
  const setUserName = useWrappedStore((s) => s.setUserName);
  const [name, setName] = useState(storedName);

  const trimmed = name.trim();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setUserName(trimmed);
    navigate('/languages');
  };

  const handleSkip = () => {
    setUserName('');
    navigate('/languages');
  };

  return (
    <main className="relative min-h-screen bg-[#0A0A10] text-[#F8F7F4] flex flex-col justify-between overflow-hidden">
      {/* Soft iOS Aurora Glow */}
      <div
        aria-hidden="true"
        className="absolute -top-28 -right-24 w-[32rem] h-[32rem] rounded-full bg-[#7C5CFF]/35 blur-[130px] pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-28 -left-20 w-[30rem] h-[30rem] rounded-full bg-[#5AC8FA]/22 blur-[130px] pointer-events-none"
      />
      <div aria-hidden="true" className="absolute inset-0 film-grain" />

      <header className="relative z-10 w-full max-w-4xl mx-auto px-5 sm:px-8 pt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full ios-glass-btn text-xs font-heading font-semibold uppercase tracking-wider cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <BrandMark compact />
      </header>

      <section className="relative z-10 w-full max-w-3xl mx-auto px-5 sm:px-8 py-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="rounded-[34px] ios-glass-card p-6 sm:p-10"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full ios-glass text-[#B9F36A] text-xs font-heading font-bold uppercase tracking-widest mb-5">
            <span>Step 1 of 2</span>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-5xl md:text-6xl leading-[1.02] text-[#F8F7F4]">
            Every cinema journey has a main character.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#B9F36A] to-[#5AC8FA]">
              What&apos;s your name?
            </span>
          </h1>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="viewer-name-input" className="sr-only">
                First name or nickname (optional)
              </label>
              <input
                id="viewer-name-input"
                type="text"
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Type your first name or nickname..."
                autoFocus
                className="w-full rounded-[24px] bg-white/10 backdrop-blur-xl border border-white/20 focus:border-[#B9F36A] px-5 py-4 sm:py-5 text-lg sm:text-2xl font-heading font-bold text-[#F8F7F4] placeholder:text-white/40 outline-none shadow-inner transition-colors"
              />
            </div>

            <div className="rounded-[22px] bg-white/5 border border-white/12 px-5 py-3.5 text-sm sm:text-base font-heading">
              {trimmed ? (
                <span>
                  Ready for the credits, <strong className="text-[#B9F36A]">{trimmed}</strong>?{' '}
                  We&apos;ll headline your 2026 Cinema Wrapped just for you.
                </span>
              ) : (
                <span className="text-white/80">
                  Prefer to stay mysterious? Totally fine — you can skip straight ahead.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                type="submit"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full ios-glass-btn-accent font-heading font-extrabold text-base cursor-pointer"
              >
                <span>{trimmed ? `Continue as ${trimmed}` : 'Continue'}</span>
                <ArrowRight className="w-5 h-5" />
              </motion.button>

              <button
                type="button"
                onClick={handleSkip}
                className="px-6 py-4 rounded-full ios-glass-btn text-[#F8F7F4] font-heading font-semibold text-sm cursor-pointer"
              >
                Skip this step
              </button>
            </div>
          </form>
        </motion.div>
      </section>

      <div className="relative z-10 px-5 sm:px-8 pb-6 text-center text-xs text-[#F8F7F4]/70 font-medium">
        Optional first name only • Stored locally in your browser
      </div>
    </main>
  );
}
