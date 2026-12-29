import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi, type AdminDateQuery } from './adminApi';
import { AdminLayout } from './AdminLayout';

function MetricCard({
  label,
  value,
  sublabel,
  delta,
  accent = '#B9F36A',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  delta?: number | null;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl bg-[#111520] border border-white/10 p-4 sm:p-5 space-y-1.5">
      <p className="text-[11px] font-heading font-semibold uppercase tracking-wider text-white/55">
        {label}
      </p>
      <p className="font-display text-2xl sm:text-3xl font-extrabold" style={{ color: accent }}>
        {value}
      </p>
      {sublabel && <p className="text-[11px] text-white/50">{sublabel}</p>}
      {delta !== undefined && delta !== null && (
        <p className={`text-[11px] font-semibold ${delta >= 0 ? 'text-[#34D399]' : 'text-[#FF5E8E]'}`}>
          {delta >= 0 ? `+${delta}` : delta} vs prev period
        </p>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-28 rounded-2xl bg-[#111520] animate-pulse border border-white/5" />
      ))}
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-2xl bg-[#FF5E8E]/10 border border-[#FF5E8E]/40 p-6 text-sm text-[#FF8FA8]">
      {message}
    </div>
  );
}

export function AdminOverviewPage() {
  const [dateQuery, setDateQuery] = useState<AdminDateQuery>({ preset: '30d' });
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-dashboard', dateQuery],
    queryFn: () => adminApi.getDashboard(dateQuery),
  });

  const m = data?.metrics;
  const p = data?.previousMetrics;
  const diff = (cur?: number, prev?: number) =>
    cur !== undefined && prev !== undefined ? Math.round((cur - prev) * 10) / 10 : null;

  return (
    <AdminLayout
      title="Overview"
      subtitle="Anonymous browser/session usage & Cinema Wrapped report metrics (IST)"
      dateQuery={dateQuery}
      onDateQueryChange={setDateQuery}
    >
      {isLoading && <LoadingSkeleton />}
      {isError && <ErrorBox message={error instanceof Error ? error.message : 'Failed to load dashboard.'} />}
      {data && m && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Unique Anonymous Visitors"
              value={m.uniqueVisitors}
              sublabel="Distinct browser profiles"
              delta={diff(m.uniqueVisitors, p?.uniqueVisitors)}
              accent="#B9F36A"
            />
            <MetricCard
              label="Today's Visitors (IST)"
              value={data.todayVisitors}
              sublabel={`Yesterday: ${data.yesterdayVisitors}`}
              accent="#5AC8FA"
            />
            <MetricCard
              label="Total Sessions"
              value={m.totalSessions}
              delta={diff(m.totalSessions, p?.totalSessions)}
              accent="#F8F7F4"
            />
            <MetricCard
              label="Completion Rate"
              value={`${m.completionRate}%`}
              sublabel={`${m.completedJourneys} completed / ${m.journeysStarted} journeys started`}
              accent="#F5C451"
            />
            <MetricCard
              label="Journeys Started"
              value={m.journeysStarted}
              delta={diff(m.journeysStarted, p?.journeysStarted)}
              accent="#B8AEFF"
            />
            <MetricCard
              label="Completed Journeys"
              value={m.completedJourneys}
              delta={diff(m.completedJourneys, p?.completedJourneys)}
              accent="#34D399"
            />
            <MetricCard
              label="Reports Generated"
              value={m.reportsGenerated}
              delta={diff(m.reportsGenerated, p?.reportsGenerated)}
              accent="#B9F36A"
            />
            <MetricCard
              label="Story PNG Downloads"
              value={m.storyDownloads}
              delta={diff(m.storyDownloads, p?.storyDownloads)}
              accent="#FF5E8E"
            />
            <MetricCard
              label="Share Button Clicks"
              value={m.shareClicks}
              delta={diff(m.shareClicks, p?.shareClicks)}
              accent="#FFA8B8"
            />
            <MetricCard
              label="Avg Movies / Report"
              value={m.avgMoviesWatched}
              accent="#F8F7F4"
            />
            <MetricCard
              label="Avg Theatre Visits"
              value={m.avgTheatreWatched}
              accent="#F5C451"
            />
            <MetricCard
              label="Avg OTT Viewings"
              value={m.avgOttWatched}
              accent="#B8AEFF"
            />
            <MetricCard
              label="Avg Watch Hours"
              value={`${m.avgEstimatedHours}h`}
              sublabel="Based on known runtimes"
              accent="#5AC8FA"
            />
            <MetricCard
              label="Avg Est. Theatre Spend"
              value={`₹${m.avgTheatreSpend.toLocaleString('en-IN')}`}
              sublabel="Among reports with ticket price"
              accent="#B9F36A"
            />
          </div>
          <p className="text-[11px] text-white/45">
            Note: Anonymous visitor counts represent distinct browser profiles (localStorage UUID), not guaranteed unique individuals.
          </p>
        </>
      )}
    </AdminLayout>
  );
}

export function AdminEngagementPage() {
  const [dateQuery, setDateQuery] = useState<AdminDateQuery>({ preset: '30d' });
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-engagement', dateQuery],
    queryFn: () => adminApi.getFunnelAndEngagement(dateQuery),
  });

  return (
    <AdminLayout
      title="User Engagement"
      subtitle="Daily visitors, sessions, hourly IST distribution & export trends"
      dateQuery={dateQuery}
      onDateQueryChange={setDateQuery}
    >
      {isLoading && <LoadingSkeleton />}
      {isError && <ErrorBox message={error instanceof Error ? error.message : 'Failed to load engagement.'} />}
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <MetricCard
              label="Returning Anonymous Visitors"
              value={data.returningVisitors}
              sublabel="2+ sessions in period"
              accent="#5AC8FA"
            />
            <MetricCard
              label="Avg Journey Duration"
              value={
                data.avgDurationSeconds !== null
                  ? `${Math.floor(data.avgDurationSeconds / 60)}m ${data.avgDurationSeconds % 60}s`
                  : '—'
              }
              sublabel="Measured start → report"
              accent="#B9F36A"
            />
            <MetricCard
              label="Active Days in Range"
              value={data.daily.length}
              accent="#B8AEFF"
            />
          </div>

          <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-3">
            <h2 className="font-heading font-bold text-sm uppercase tracking-wider text-white/80">
              Daily Visitors, Sessions &amp; Completed Reports (IST)
            </h2>
            {data.daily.length === 0 ? (
              <p className="text-sm text-white/50 py-10 text-center">No engagement data recorded for this period yet.</p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.daily}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="date" stroke="#9CA3AF" fontSize={11} />
                    <YAxis stroke="#9CA3AF" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#111520', borderColor: 'rgba(255,255,255,0.15)', borderRadius: 12 }}
                    />
                    <Area type="monotone" dataKey="uniqueVisitors" name="Visitors" stroke="#B9F36A" fill="#B9F36A33" />
                    <Area type="monotone" dataKey="sessions" name="Sessions" stroke="#5AC8FA" fill="#5AC8FA26" />
                    <Area type="monotone" dataKey="reportsCompleted" name="Reports" stroke="#7C5CFF" fill="#7C5CFF33" />
                    <Area type="monotone" dataKey="downloads" name="Downloads" stroke="#FF5E8E" fill="#FF5E8E26" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-3">
            <h2 className="font-heading font-bold text-sm uppercase tracking-wider text-white/80">
              Hourly Traffic Distribution (Asia/Kolkata)
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.hourly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="hour" stroke="#9CA3AF" fontSize={10} interval={2} />
                  <YAxis stroke="#9CA3AF" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#111520', borderColor: 'rgba(255,255,255,0.15)', borderRadius: 12 }}
                  />
                  <Bar dataKey="sessions" name="Sessions" fill="#7C5CFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

export function AdminFunnelPage() {
  const [dateQuery, setDateQuery] = useState<AdminDateQuery>({ preset: '30d' });
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-funnel', dateQuery],
    queryFn: () => adminApi.getFunnelAndEngagement(dateQuery),
  });

  return (
    <AdminLayout
      title="Journeys & Conversion Funnel"
      subtitle="Stage-by-stage distinct visitor conversion and drop-off analysis"
      dateQuery={dateQuery}
      onDateQueryChange={setDateQuery}
    >
      {isLoading && <LoadingSkeleton />}
      {isError && <ErrorBox message={error instanceof Error ? error.message : 'Failed to load funnel.'} />}
      {data && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#111520] border border-white/10 p-5 space-y-3">
            <h2 className="font-heading font-bold text-sm uppercase tracking-wider text-white/80">
              Funnel Progression
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.funnel} layout="vertical" margin={{ left: 30, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis type="number" stroke="#9CA3AF" fontSize={11} allowDecimals={false} />
                  <YAxis type="category" dataKey="stage" stroke="#E5E7EB" fontSize={11} width={170} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#111520', borderColor: 'rgba(255,255,255,0.15)', borderRadius: 12 }}
                  />
                  <Bar dataKey="visitors" name="Distinct Visitors" fill="#B9F36A" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-[#111520] border border-white/10 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/10 text-white/55 text-[11px] uppercase font-heading">
                <tr>
                  <th className="px-4 py-3">Funnel Stage</th>
                  <th className="px-4 py-3">Distinct Visitors</th>
                  <th className="px-4 py-3">Overall Conversion</th>
                  <th className="px-4 py-3">Step Conversion</th>
                  <th className="px-4 py-3">Step Drop-off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {data.funnel.map((row) => (
                  <tr key={row.stage} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-semibold">{row.stage}</td>
                    <td className="px-4 py-3 tabular-nums">{row.visitors}</td>
                    <td className="px-4 py-3 tabular-nums text-[#B9F36A]">{row.conversionFromStartPct}%</td>
                    <td className="px-4 py-3 tabular-nums text-[#5AC8FA]">{row.stepConversionPct}%</td>
                    <td className="px-4 py-3 tabular-nums text-[#FF5E8E]">{row.dropOffPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
