import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, Search } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getProxiedTmdbPosterUrl } from '../../utils/genres';
import { adminApi, type AdminDateQuery } from './adminApi';
import { AdminLayout, formatIstDateTime } from './AdminLayout';

const CHART_COLORS = ['#B9F36A', '#7C5CFF', '#FF5E8E', '#F5C451', '#5AC8FA', '#34D399'];

function MovieRankList({
  title,
  items,
}: {
  title: string;
  items: Array<{ tmdbId: number; title: string; originalLanguage: string; posterPath: string | null; count: number }>;
}) {
  return (
    <div className="rounded-2xl bg-[#111520] border border-white/10 p-4 space-y-3">
      <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-white/45 py-4">No data yet.</p>
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {items.map((m, i) => (
            <div key={m.tmdbId} className="flex items-center gap-2.5 text-xs">
              <span className="w-5 text-white/50 font-mono text-[11px]">{i + 1}</span>
              {m.posterPath ? (
                <img
                  src={getProxiedTmdbPosterUrl(m.posterPath, 'w342') ?? undefined}
                  alt={m.title}
                  className="w-7 h-10 rounded object-cover shrink-0 bg-white/5"
                />
              ) : (
                <div className="w-7 h-10 rounded bg-white/10 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white truncate">{m.title}</p>
                <p className="text-[10px] text-white/50 uppercase">{m.originalLanguage}</p>
              </div>
              <span className="font-heading font-bold text-[#B9F36A] tabular-nums">{m.count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminMoviesPage() {
  const [dateQuery, setDateQuery] = useState<AdminDateQuery>({ preset: '30d' });
  const [language, setLanguage] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-movies', dateQuery, language],
    queryFn: () => adminApi.getMovies(dateQuery, language || undefined),
  });

  return (
    <AdminLayout
      title="Movie Analytics"
      subtitle="Top 20 watched, theatre, OTT, rewatched & favourite selections"
      dateQuery={dateQuery}
      onDateQueryChange={setDateQuery}
    >
      <div className="flex items-center gap-3">
        <label className="text-xs font-heading text-white/70 flex items-center gap-2">
          <span>Language Filter:</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-[#111520] border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
          >
            <option value="">All Languages</option>
            <option value="ta">Tamil</option>
            <option value="ml">Malayalam</option>
            <option value="te">Telugu</option>
            <option value="hi">Hindi</option>
            <option value="en">English</option>
            <option value="kn">Kannada</option>
            <option value="ko">Korean</option>
            <option value="ja">Japanese</option>
          </select>
        </label>
      </div>

      {isLoading && <div className="h-48 rounded-2xl bg-[#111520] animate-pulse" />}
      {isError && (
        <div className="rounded-2xl bg-[#FF5E8E]/10 border border-[#FF5E8E]/40 p-5 text-sm text-[#FF8FA8]">
          {error instanceof Error ? error.message : 'Unable to load movie analytics.'}
        </div>
      )}
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-2">
              <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
                Theatre vs OTT Split
              </h3>
              <p className="text-2xl font-display font-bold text-[#F5C451]">
                {data.platformSplit.theatrePct}% Theatre / {data.platformSplit.ottPct}% OTT
              </p>
              <p className="text-xs text-white/55">
                {data.platformSplit.theatreViewings} theatre visits • {data.platformSplit.ottViewings} OTT viewings
              </p>
            </div>

            <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-2 lg:col-span-2">
              <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
                Most Common Cinema Personalities
              </h3>
              <div className="flex flex-wrap gap-2 pt-1">
                {data.personalities.length === 0 ? (
                  <p className="text-xs text-white/45">No reports yet.</p>
                ) : (
                  data.personalities.map((p) => (
                    <span
                      key={p.personality}
                      className="px-3 py-1 rounded-full bg-white/8 border border-white/12 text-xs font-heading"
                    >
                      {p.personality} <strong className="text-[#B9F36A] ml-1">{p.count}</strong>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <MovieRankList title="Top 20 Most Watched" items={data.topWatched} />
            <MovieRankList title="Top 20 Theatre Movies" items={data.topTheatre} />
            <MovieRankList title="Top 20 OTT Movies" items={data.topOtt} />
            <MovieRankList title="Top 20 Rewatched Movies" items={data.topRewatched} />
            <MovieRankList title="Top Favourite Theatre" items={data.topFavouriteTheatre} />
            <MovieRankList title="Top Favourite OTT" items={data.topFavouriteOtt} />
            <MovieRankList title="Top Overall Favourites" items={data.topOverallFavourites} />
            <MovieRankList title="Top #1 Ranked Movies" items={data.topNumberOneRanked} />
          </div>

          <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-3">
            <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
              Language Popularity Across Reports
            </h3>
            {data.languageDistribution.length === 0 ? (
              <p className="text-xs text-white/45 py-4">No language data yet.</p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.languageDistribution.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="language" stroke="#9CA3AF" fontSize={11} />
                    <YAxis stroke="#9CA3AF" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#111520', borderColor: 'rgba(255,255,255,0.15)', borderRadius: 12 }}
                    />
                    <Bar dataKey="count" name="Movies Watched" fill="#5AC8FA" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminReportsPage() {
  const [dateQuery, setDateQuery] = useState<AdminDateQuery>({ preset: '30d' });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-reports', dateQuery, page],
    queryFn: () => adminApi.getReports(dateQuery, page),
  });

  const filteredRecords = (data?.records ?? []).filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (r.userName ?? 'Anonymous').toLowerCase().includes(q) ||
      r.cinemaPersonality.toLowerCase().includes(q) ||
      (r.mostWatchedLanguage ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout
      title="Reports Analytics"
      subtitle="Aggregated statistics & anonymized completed report summaries (estimates labeled)"
      dateQuery={dateQuery}
      onDateQueryChange={(next) => {
        setPage(1);
        setDateQuery(next);
      }}
    >
      {isLoading && <div className="h-48 rounded-2xl bg-[#111520] animate-pulse" />}
      {isError && (
        <div className="rounded-2xl bg-[#FF5E8E]/10 border border-[#FF5E8E]/40 p-5 text-sm text-[#FF8FA8]">
          {error instanceof Error ? error.message : 'Failed to load reports.'}
        </div>
      )}
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Completed Reports', val: data.summary.completedReports },
              { label: 'Mean / Median Movies', val: `${data.summary.averageMoviesWatched} / ${data.summary.medianMoviesWatched}` },
              { label: 'Highest Movie Count', val: data.summary.highestMovieCount },
              { label: 'Est. Total Ticket Spend', val: `₹${data.summary.totalEstimatedTicketSpend.toLocaleString('en-IN')}` },
              { label: 'Est. Total Watch Hours', val: `${data.summary.totalEstimatedWatchHours.toLocaleString()}h` },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-[#111520] border border-white/10 p-4">
                <p className="text-[11px] font-heading uppercase text-white/55">{item.label}</p>
                <p className="font-display text-2xl font-bold text-[#B9F36A] mt-1">{item.val}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-3">
            <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
              Movies Watched Distribution
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="label" stroke="#9CA3AF" fontSize={11} />
                  <YAxis stroke="#9CA3AF" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#111520', borderColor: 'rgba(255,255,255,0.15)', borderRadius: 12 }}
                  />
                  <Bar dataKey="count" name="Reports" fill="#F5C451" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-[#111520] border border-white/10 overflow-hidden">
            <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
                Anonymized Report Records ({data.pagination.total})
              </h3>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by name, personality or language..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#0A0D14] border border-white/15 text-xs text-white outline-none"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-white/55 uppercase font-heading">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Generated (IST)</th>
                    <th className="px-4 py-3">Movies</th>
                    <th className="px-4 py-3">Theatre</th>
                    <th className="px-4 py-3">OTT</th>
                    <th className="px-4 py-3">Rewatches</th>
                    <th className="px-4 py-3">Est. Spend</th>
                    <th className="px-4 py-3">Top Lang</th>
                    <th className="px-4 py-3">Personality</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-white/45">
                        No anonymized reports match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((r) => (
                      <tr key={r.id} className="hover:bg-white/[0.03]">
                        <td className="px-4 py-2.5 font-medium text-white">{r.userName || 'Anonymous'}</td>
                        <td className="px-4 py-2.5 whitespace-nowrap">{formatIstDateTime(r.createdAtIst)}</td>
                        <td className="px-4 py-2.5 font-bold text-[#B9F36A]">{r.totalUniqueMovies}</td>
                        <td className="px-4 py-2.5">{r.theatreViewings}</td>
                        <td className="px-4 py-2.5">{r.ottViewings}</td>
                        <td className="px-4 py-2.5">{r.totalRewatches}</td>
                        <td className="px-4 py-2.5">₹{r.estimatedTicketExpense.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5">{r.mostWatchedLanguage ?? '—'}</td>
                        <td className="px-4 py-2.5">{r.cinemaPersonality}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-3 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
              <span>
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-lg bg-white/10 disabled:opacity-35 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= data.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded-lg bg-white/10 disabled:opacity-35 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminTrafficPage() {
  const [dateQuery, setDateQuery] = useState<AdminDateQuery>({ preset: '30d' });
  const [utmSource, setUtmSource] = useState('instagram');
  const [utmMedium, setUtmMedium] = useState('social');
  const [utmCampaign, setUtmCampaign] = useState('wrapped2026');
  const [copied, setCopied] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-traffic', dateQuery],
    queryFn: () => adminApi.getTraffic(dateQuery),
  });

  const generatedUrl = `https://wrapped.deepbreathecinema.online/?utm_source=${encodeURIComponent(utmSource.trim() || 'instagram')}&utm_medium=${encodeURIComponent(utmMedium.trim() || 'social')}&utm_campaign=${encodeURIComponent(utmCampaign.trim() || 'wrapped2026')}`;

  return (
    <AdminLayout
      title="Traffic Sources"
      subtitle="Referrer channels, device breakdown, UTM performance & campaign link builder"
      dateQuery={dateQuery}
      onDateQueryChange={setDateQuery}
    >
      {isLoading && <div className="h-48 rounded-2xl bg-[#111520] animate-pulse" />}
      {isError && (
        <div className="rounded-2xl bg-[#FF5E8E]/10 border border-[#FF5E8E]/40 p-5 text-sm text-[#FF8FA8]">
          {error instanceof Error ? error.message : 'Failed to load traffic.'}
        </div>
      )}
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-3">
              <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
                Referral Channels ({data.totalSessions} sessions)
              </h3>
              <div className="space-y-2.5">
                {data.channels.map((c, idx) => (
                  <div key={c.channel} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{c.channel}</span>
                      <span className="font-bold">
                        {c.sessions} ({c.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(2, c.percentage)}%`,
                          backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-3">
              <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
                Device Distribution
              </h3>
              {data.devices.length === 0 ? (
                <p className="text-xs text-white/45 py-8 text-center">No device data yet.</p>
              ) : (
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.devices} dataKey="sessions" nameKey="device" outerRadius={80} label>
                        {data.devices.map((d, i) => (
                          <Cell key={d.device} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#111520', borderColor: 'rgba(255,255,255,0.15)', borderRadius: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-4">
            <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
              Campaign Link Generator
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                placeholder="utm_source (e.g. instagram)"
                className="px-3 py-2 rounded-xl bg-[#0A0D14] border border-white/15 text-xs text-white"
              />
              <input
                type="text"
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                placeholder="utm_medium (e.g. social)"
                className="px-3 py-2 rounded-xl bg-[#0A0D14] border border-white/15 text-xs text-white"
              />
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="utm_campaign (e.g. wrapped2026)"
                className="px-3 py-2 rounded-xl bg-[#0A0D14] border border-white/15 text-xs text-white"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 bg-[#0A0D14] border border-white/10 rounded-xl p-3">
              <code className="text-xs text-[#B9F36A] break-all flex-1">{generatedUrl}</code>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(generatedUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7C5CFF] text-white text-xs font-semibold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminSettingsPage() {
  const [dateQuery, setDateQuery] = useState<AdminDateQuery>({ preset: '30d' });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const auditQuery = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => adminApi.getAuditLogs(),
  });

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      await adminApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback('Password updated cleanly and all other sessions were revoked.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    }
  };

  return (
    <AdminLayout
      title="Admin Settings"
      subtitle="Password rotation, active session revocation & security audit log"
      dateQuery={dateQuery}
      onDateQueryChange={setDateQuery}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handlePasswordChange}
          className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-4"
        >
          <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
            Change Administrator Password
          </h3>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0D14] border border-white/15 text-xs text-white"
          />
          <input
            type="password"
            required
            minLength={10}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 10 characters)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0D14] border border-white/15 text-xs text-white"
          />
          {feedback && <p className="text-xs text-[#B9F36A]">{feedback}</p>}
          {error && <p className="text-xs text-[#FF5E8E]">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#7C5CFF] text-white text-xs font-heading font-bold cursor-pointer"
            >
              Update Password
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await adminApi.revokeOtherSessions();
                setFeedback(`Revoked ${res.revoked} other admin session(s).`);
              }}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-heading font-semibold cursor-pointer"
            >
              Revoke Other Sessions
            </button>
          </div>
        </form>

        <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-3">
          <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
            Privacy &amp; Data Minimization Policy
          </h3>
          <ul className="text-xs text-white/65 space-y-2 list-disc pl-4">
            <li>First-party anonymous UUIDs only — zero raw IP addresses, browser fingerprinting, or personal names stored in analytics.</li>
            <li>Unique visitor counts reflect anonymous browser profiles (localStorage), not guaranteed unique individuals.</li>
            <li>Default analytics retention window is 365 days (configurable via <code className="text-white">ANALYTICS_RETENTION_DAYS</code>).</li>
          </ul>
        </div>
      </div>

      <div className="rounded-2xl bg-[#111520] border border-white/10 overflow-hidden">
        <div className="p-4 border-b border-white/10">
          <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-white/80">
            Recent Admin Audit Log (IST)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-white/55 uppercase font-heading">
              <tr>
                <th className="px-4 py-3">Timestamp (IST)</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {(auditQuery.data?.logs ?? []).map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2.5 whitespace-nowrap">{formatIstDateTime(log.created_at)}</td>
                  <td className="px-4 py-2.5 font-mono text-[#B9F36A]">{log.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
