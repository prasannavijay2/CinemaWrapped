import { Tv, X } from 'lucide-react';
import { SeriesSelectionPanel } from './SeriesSelectionPanel';

interface SeriesSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function SeriesSearchModal({ open, onClose }: SeriesSearchModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xl flex items-start justify-center p-4 sm:pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="Add missing series of 2026"
    >
      <div className="w-full max-w-2xl rounded-[34px] ios-glass overflow-hidden shadow-2xl flex flex-col max-h-[86vh]">
        <div className="p-4 sm:p-5 border-b border-white/12 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Tv className="w-5 h-5 text-[#C4B5FD] shrink-0" />
            <h2 className="font-heading font-bold text-sm sm:text-base text-[#F8F7F4] truncate">
              Add Missing Series of 2026
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close series search"
            className="p-2 rounded-full ios-glass-btn cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
          <SeriesSelectionPanel />
        </div>

        <div className="p-4 border-t border-white/12 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-full ios-glass-btn-accent font-heading font-extrabold text-xs sm:text-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
