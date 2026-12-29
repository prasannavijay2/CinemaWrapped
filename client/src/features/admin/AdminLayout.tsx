import { useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Download,
  FileSpreadsheet,
  Film,
  GitBranch,
  Globe,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { DbcLogoIcon } from '../../components/BrandMark';
import { adminApi, type AdminDatePreset, type AdminDateQuery } from './adminApi';

const NAV_ITEMS = [
  { path: '/admin', label: 'Overview', icon: BarChart3 },
  { path: '/admin/analytics', label: 'Engagement', icon: Activity },
  { path: '/admin/journeys', label: 'Journeys & Funnel', icon: GitBranch },
  { path: '/admin/movies', label: 'Movies', icon: Film },
  { path: '/admin/reports', label: 'Reports', icon: FileSpreadsheet },
  { path: '/admin/traffic', label: 'Traffic Sources', icon: Globe },
  { path: '/admin/settings', label: 'Settings', icon: Settings },
];

const PRESETS: Array<{ id: AdminDatePreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: 'Last 7d' },
  { id: '30d', label: 'Last 30d' },
  { id: 'month', label: 'This Month' },
  { id: 'all', label: 'All Time' },
  { id: 'custom', label: 'Custom' },
];

export function formatIstDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

interface AdminLayoutProps {
  title: string;
  subtitle?: string;
  dateQuery: AdminDateQuery;
  onDateQueryChange: (next: AdminDateQuery) => void;
  children: ReactNode;
}

export function AdminLayout({
  title,
  subtitle,
  dateQuery,
  onDateQueryChange,
  children,
}: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const authQuery = useQuery({
    queryKey: ['admin-me'],
    queryFn: () => adminApi.me(),
    retry: false,
    staleTime: 60_000,
  });

  if (authQuery.isLoading) {
    return (
      <div className="min-h-screen bg-[#080A0F] text-[#F8F7F4] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#7C5CFF] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (authQuery.isError || !authQuery.data) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await adminApi.logout().catch(() => {});
    queryClient.removeQueries({ queryKey: ['admin-me'] });
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#080A0F] text-[#F8F7F4] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#0E121B] border-r border-white/10 flex flex-col justify-between transition-transform lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2.5">
              <DbcLogoIcon size={32} />
              <div className="leading-tight">
                <span className="block text-xs font-heading font-extrabold uppercase tracking-wider text-white">
                  DBC Admin
                </span>
                <span className="block text-[10px] text-white/50">Wrapped &apos;26 Analytics</span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-white/10"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Admin navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-heading font-semibold transition-colors ${
                    active
                      ? 'bg-[#7C5CFF] text-white'
                      : 'text-white/70 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="px-2">
            <p className="text-[11px] font-heading font-semibold text-white/85 truncate">
              {authQuery.data.email}
            </p>
            <p className="text-[10px] text-white/45">Timezone: Asia/Kolkata (IST)</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/8 hover:bg-[#FF5E8E]/20 hover:text-[#FF8FA8] text-xs font-heading font-semibold cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#080A0F]/90 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white/8 hover:bg-white/15"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold">{title}</h1>
                {subtitle && <p className="text-xs text-white/55">{subtitle}</p>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1 bg-[#111520] border border-white/10 rounded-xl p-1">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onDateQueryChange({ ...dateQuery, preset: p.id })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-heading font-semibold cursor-pointer transition-colors ${
                      dateQuery.preset === p.id
                        ? 'bg-[#7C5CFF] text-white'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {dateQuery.preset === 'custom' && (
                <div className="flex items-center gap-1.5 text-xs">
                  <input
                    type="date"
                    aria-label="From date"
                    value={dateQuery.from ?? ''}
                    onChange={(e) => onDateQueryChange({ ...dateQuery, from: e.target.value })}
                    className="px-2 py-1 rounded-lg bg-[#111520] border border-white/15 text-xs text-white"
                  />
                  <span className="text-white/40">to</span>
                  <input
                    type="date"
                    aria-label="To date"
                    value={dateQuery.to ?? ''}
                    onChange={(e) => onDateQueryChange({ ...dateQuery, to: e.target.value })}
                    className="px-2 py-1 rounded-lg bg-[#111520] border border-white/15 text-xs text-white"
                  />
                </div>
              )}

              <a
                href={adminApi.getExportCsvUrl(dateQuery)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111520] border border-white/15 hover:border-[#B9F36A] text-xs font-heading font-semibold text-white/85"
              >
                <Download className="w-3.5 h-3.5 text-[#B9F36A]" />
                <span>CSV</span>
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">{children}</main>
      </div>
    </div>
  );
}
