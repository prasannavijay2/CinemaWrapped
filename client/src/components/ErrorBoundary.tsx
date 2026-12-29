import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#08080D] text-[#F8F7F2] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#14141E] border border-white/15 p-8 text-center space-y-4">
            <p className="text-xs font-heading uppercase tracking-widest text-[#FF408C]">
              Reel Jammed
            </p>
            <h1 className="font-display text-4xl">SOMETHING WENT WRONG</h1>
            <p className="text-sm text-white/75">
              We hit an unexpected hiccup rendering this screen. Your saved progress is safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-6 py-3 rounded-full bg-[#D4FF3F] text-[#08080D] font-heading font-bold text-sm hover:scale-[1.02] transition-transform"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
