import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './features/landing/LandingPage';

// Route-based code splitting for fast initial landing load
const PersonalizationPage = lazy(() =>
  import('./features/onboarding/PersonalizationPage').then((m) => ({
    default: m.PersonalizationPage,
  }))
);
const LanguageSelectionPage = lazy(() =>
  import('./features/languages/LanguageSelectionPage').then((m) => ({
    default: m.LanguageSelectionPage,
  }))
);
const MovieSelectionPage = lazy(() =>
  import('./features/movie-selection/MovieSelectionPage').then((m) => ({
    default: m.MovieSelectionPage,
  }))
);
const FavouriteSelectionPage = lazy(() =>
  import('./features/favourites/FavouriteSelectionPage').then((m) => ({
    default: m.FavouriteSelectionPage,
  }))
);
const WrappedReportPage = lazy(() =>
  import('./features/wrapped/WrappedReportPage').then((m) => ({
    default: m.WrappedReportPage,
  }))
);
const ShareStudioPage = lazy(() =>
  import('./features/share/ShareStudioPage').then((m) => ({
    default: m.ShareStudioPage,
  }))
);
const AdminLoginPage = lazy(() =>
  import('./features/admin/AdminLoginPage').then((m) => ({
    default: m.AdminLoginPage,
  }))
);
const AdminOverviewPage = lazy(() =>
  import('./features/admin/AdminOverviewPages').then((m) => ({
    default: m.AdminOverviewPage,
  }))
);
const AdminEngagementPage = lazy(() =>
  import('./features/admin/AdminOverviewPages').then((m) => ({
    default: m.AdminEngagementPage,
  }))
);
const AdminFunnelPage = lazy(() =>
  import('./features/admin/AdminOverviewPages').then((m) => ({
    default: m.AdminFunnelPage,
  }))
);
const AdminMoviesPage = lazy(() =>
  import('./features/admin/AdminInsightsPages').then((m) => ({
    default: m.AdminMoviesPage,
  }))
);
const AdminReportsPage = lazy(() =>
  import('./features/admin/AdminInsightsPages').then((m) => ({
    default: m.AdminReportsPage,
  }))
);
const AdminTrafficPage = lazy(() =>
  import('./features/admin/AdminInsightsPages').then((m) => ({
    default: m.AdminTrafficPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('./features/admin/AdminInsightsPages').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

function RouteLoader() {
  return (
    <div className="min-h-screen bg-[#08080D] text-[#F8F7F2] flex flex-col items-center justify-center gap-3">
      <div className="w-10 h-10 rounded-full border-2 border-[#D4FF3F] border-t-transparent animate-spin" />
      <p className="text-xs font-heading uppercase tracking-[0.25em] text-white/60">
        Loading Reel
      </p>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <Suspense fallback={<RouteLoader />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/intro" element={<PersonalizationPage />} />
                <Route path="/languages" element={<LanguageSelectionPage />} />
                <Route path="/mode" element={<Navigate to="/select" replace />} />
                <Route path="/select" element={<MovieSelectionPage />} />
                <Route path="/favourites" element={<FavouriteSelectionPage />} />
                <Route path="/wrapped" element={<WrappedReportPage />} />
                <Route path="/share" element={<ShareStudioPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin" element={<AdminOverviewPage />} />
                <Route path="/admin/analytics" element={<AdminEngagementPage />} />
                <Route path="/admin/journeys" element={<AdminFunnelPage />} />
                <Route path="/admin/movies" element={<AdminMoviesPage />} />
                <Route path="/admin/reports" element={<AdminReportsPage />} />
                <Route path="/admin/traffic" element={<AdminTrafficPage />} />
                <Route path="/admin/settings" element={<AdminSettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </MotionConfig>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
