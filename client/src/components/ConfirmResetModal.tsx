import { RotateCcw, X } from 'lucide-react';

interface ConfirmResetModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmResetModal({ open, onCancel, onConfirm }: ConfirmResetModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xl flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-dialog-title"
    >
      <div className="w-full max-w-sm rounded-[34px] ios-glass p-6 text-[#F8F7F4] space-y-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-xs font-heading uppercase tracking-widest text-[#FF5E8E]">
            <RotateCcw className="w-4 h-4" />
            Reset Progress
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel reset"
            className="p-2 rounded-full ios-glass-btn cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <h2 id="reset-dialog-title" className="font-heading text-xl font-bold">
          Start a fresh 2026 journey?
        </h2>
        <p className="text-sm text-white/75">
          This clears your marked movies, favourites, and current progress from this browser.
        </p>
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-full ios-glass-btn text-sm font-semibold cursor-pointer"
          >
            Keep Progress
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-3 rounded-full bg-[#FF5E8E]/90 hover:bg-[#FF5E8E] text-white text-sm font-heading font-bold shadow-lg cursor-pointer"
          >
            Reset All
          </button>
        </div>
      </div>
    </div>
  );
}
