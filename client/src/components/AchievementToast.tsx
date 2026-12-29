import { AnimatePresence, motion } from 'framer-motion';
import { Trophy, X } from 'lucide-react';
import type { AchievementTier } from '../types/movie';

interface AchievementToastProps {
  achievement: AchievementTier | null;
  onDismiss: () => void;
}

export function AchievementToast({ achievement, onDismiss }: AchievementToastProps) {
  return (
    <AnimatePresence>
      {achievement && (
        <motion.div
          initial={{ opacity: 0, y: -24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md pointer-events-auto"
        >
          <div
            className="rounded-[28px] ios-glass px-4 py-3.5 flex items-center gap-3"
            style={{ borderColor: `${achievement.accent}88` }}
          >
            <div
              className="w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0 text-[#0A0A10]"
              style={{ backgroundColor: achievement.accent }}
            >
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className="text-[11px] font-heading font-bold uppercase tracking-widest"
                style={{ color: achievement.accent }}
              >
                Milestone Unlocked • {achievement.threshold}+ Movies
              </p>
              <p className="font-heading font-bold text-base text-[#F8F7F2] truncate">
                {achievement.title}
              </p>
              <p className="text-xs text-[#F8F7F2]/80 line-clamp-2">{achievement.message}</p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss milestone notification"
              className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
