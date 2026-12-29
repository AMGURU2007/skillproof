import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ClipboardCheck, ShieldCheck, AlertTriangle, ArrowRight } from 'lucide-react';
import api, { getApiError } from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function MentorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/mentor/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => console.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullHeight label="Loading mentor workspace..." />;
  if (!data) return null;

  const stats = data.stats;

  return (
    <div className="space-y-6">
      <div
        className="glass-card p-6"
        style={{
          borderColor: 'var(--tone-emerald-border)',
          background: 'linear-gradient(125deg, var(--bg-card) 58%, var(--tone-emerald-bg))',
        }}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="tone-emerald rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              Mentor / Evaluator Portal
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-theme-ink sm:text-3xl">
              Welcome, {data.mentor_name}
            </h1>
            <p className="mt-1 text-sm text-theme-body">
              Review practical evidence, assign criterion-based ratings, and verify real student skills.
            </p>
          </div>
          <Link to="/mentor/reviews" className="btn-success shrink-0">
            <ClipboardCheck className="h-4 w-4" /> Open Review Queue
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Pending Reviews" value={stats.pending_reviews} icon={ClipboardCheck} accent="amber" />
        <StatCard title="Verified Submissions" value={stats.verified_submissions} icon={ShieldCheck} accent="emerald" />
        <StatCard title="Revision Requested" value={stats.revision_requested} icon={AlertTriangle} accent="ai" />
        <StatCard title="Active Students" value={stats.total_students} icon={Users} accent="cyan" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-theme-ink">Submissions Awaiting Review</h2>
            <Link to="/mentor/reviews" className="text-xs font-semibold text-theme-cyan hover:underline">
              Review all →
            </Link>
          </div>
          {data.pending_queue.length === 0 ? (
            <p className="text-sm text-theme-body">All submissions are reviewed! Great job.</p>
          ) : (
            <div className="space-y-3">
              {data.pending_queue.map((s) => (
                <Link
                  key={s.id}
                  to={`/mentor/reviews?submission=${s.id}`}
                  className="surface-inset flex items-center justify-between gap-3 p-4 transition-all hover:border-theme-amber"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-theme-ink">{s.challenge_title}</p>
                      <StatusBadge label={s.status} />
                    </div>
                    <p className="mt-1 text-xs text-theme-body">
                      Student: <strong className="text-theme-ink">{s.student_name}</strong> · Prelim:{' '}
                      <span className="font-mono text-theme-cyan">{s.overall_score ?? '—'}/100</span>
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-theme-muted" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-theme-ink">Recently Verified Evidence</h2>
            <Link to="/mentor/students" className="text-xs font-semibold text-theme-cyan hover:underline">
              Students →
            </Link>
          </div>
          <div className="space-y-3">
            {data.recent_verified.map((s) => (
              <div
                key={s.id}
                className="tone-emerald flex items-center justify-between gap-3 rounded-xl p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-theme-ink">{s.challenge_title}</p>
                  <p className="mt-1 text-xs text-theme-body">
                    {s.student_name} · Verified by {s.verified_by_name}
                  </p>
                </div>
                <span className="font-mono text-lg font-bold">{s.overall_score}/100</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
