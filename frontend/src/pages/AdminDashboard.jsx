import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Code2,
  Send,
  ShieldCheck,
  Clock,
  Activity,
  Database,
  Cpu,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api, { getApiError } from '../services/api';
import { useChartTheme } from '../hooks/useChartTheme';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminDashboard() {
  const chart = useChartTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => console.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullHeight label="Loading platform telemetry..." />;
  if (!data) return null;

  const stats = data.stats;
  const sys = data.system_status;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="tone-amber rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
            Admin Console
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-theme-ink sm:text-3xl">
            Platform Intelligence Overview
          </h1>
          <p className="mt-1 text-sm text-theme-body">
            Real-time statistics computed directly from the relational database.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="tone-cyan inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium">
            <Database className="h-3.5 w-3.5" />
            {sys.database_engine === 'postgresql' ? 'PostgreSQL (Primary)' : 'SQLite (Local Fallback)'}
          </span>
          <span className="tone-ai inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium">
            <Cpu className="h-3.5 w-3.5" />
            {sys.ai_service?.ai_configured
              ? `AI (${sys.ai_service.model})`
              : 'Rule-Based Evaluator'}
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Students" value={stats.total_students} subtitle={`${stats.total_mentors} mentor(s)`} icon={Users} accent="cyan" />
        <StatCard title="Total Challenges" value={stats.total_challenges} subtitle={`${stats.total_opportunities} opportunities`} icon={Code2} accent="royal" />
        <StatCard title="Total Submissions" value={stats.total_submissions} subtitle={`${stats.pending_reviews} pending review`} icon={Send} accent="amber" />
        <StatCard title="Verified Skills" value={stats.verified_skills} subtitle={`${stats.total_evaluations} evaluations`} icon={ShieldCheck} accent="emerald" />
      </div>

      {/* Theme-Aware Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <h2 className="mb-4 text-base font-bold text-theme-ink">Submissions by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.submissions_by_status}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                <XAxis dataKey="status" tick={{ fill: chart.axisMuted, fontSize: 11 }} stroke={chart.grid} />
                <YAxis allowDecimals={false} tick={{ fill: chart.axisMuted, fontSize: 11 }} stroke={chart.grid} />
                <Tooltip
                  contentStyle={chart.tooltipStyle}
                  labelStyle={chart.labelStyle}
                  itemStyle={chart.itemStyle}
                />
                <Bar dataKey="count" fill={chart.primary} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="mb-4 text-base font-bold text-theme-ink">Challenges by Category</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.challenges_by_category} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: chart.axisMuted, fontSize: 11 }} stroke={chart.grid} />
                <YAxis type="category" dataKey="category" width={120} tick={{ fill: chart.axis, fontSize: 11 }} stroke={chart.grid} />
                <Tooltip
                  contentStyle={chart.tooltipStyle}
                  labelStyle={chart.labelStyle}
                  itemStyle={chart.itemStyle}
                />
                <Bar dataKey="count" fill={chart.secondary} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Admin Actions & Activity Logs */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card p-6 lg:col-span-1">
          <h2 className="mb-4 text-base font-bold text-theme-ink">Quick Management</h2>
          <div className="space-y-2.5">
            <Link to="/admin/users" className="btn-secondary w-full justify-start">
              <Users className="h-4 w-4 text-theme-cyan" /> Manage Users & Roles
            </Link>
            <Link to="/admin/challenges" className="btn-secondary w-full justify-start">
              <Code2 className="h-4 w-4 text-theme-royal" /> Create & Edit Challenges
            </Link>
            <Link to="/admin/opportunities" className="btn-secondary w-full justify-start">
              <Clock className="h-4 w-4 text-theme-emerald" /> Manage Opportunities
            </Link>
            <Link to="/admin/categories" className="btn-secondary w-full justify-start">
              <ShieldCheck className="h-4 w-4 text-theme-amber" /> Skills & Categories
            </Link>
          </div>
        </div>

        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-theme-ink">
            <Activity className="h-5 w-5 text-theme-cyan" /> Recent Platform Activity
          </h2>
          <div className="space-y-2.5">
            {data.recent_activity.map((log) => (
              <div
                key={log.id}
                className="surface-inset flex flex-col justify-between gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div>
                  <span className="font-semibold text-theme-ink">{log.details}</span>
                  <p className="text-[11px] text-theme-muted">
                    {log.actor_name} · {log.action}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-theme-muted">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
