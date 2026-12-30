import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  ShieldCheck,
  Clock,
  FileBadge2,
  Target,
  ArrowRight,
  Briefcase,
  TrendingUp,
  Plus,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import WorkflowStepper from '../components/WorkflowStepper';
import SkillRadarChart from '../components/SkillRadarChart';
import EmptyState from '../components/EmptyState';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/students/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(getApiError(err, 'Unable to load dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullHeight label="Loading your SkillProof dashboard..." />;
  if (error) {
    return (
      <EmptyState
        icon={Target}
        title="Could not load dashboard"
        description={error}
        action={<button onClick={() => window.location.reload()} className="btn-primary">Retry</button>}
      />
    );
  }

  const stats = data.stats;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div
        className="glass-card relative overflow-hidden p-6"
        style={{
          borderColor: 'var(--tone-cyan-border)',
          background: 'linear-gradient(125deg, var(--bg-card) 55%, var(--tone-cyan-bg))',
        }}
      >
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="tone-cyan rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                Student Workspace
              </span>
              {data.is_demo && (
                <span className="tone-amber rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                  Demo Seed Profile
                </span>
              )}
            </div>
            <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">
              Welcome back, {data.welcome_name}
            </h1>
            <p className="mt-1.5 text-sm text-theme-body">
              Target role: <strong className="text-theme-cyan">{data.target_role}</strong> · Role
              readiness score:{' '}
              <strong className="font-mono text-theme-emerald">{stats.readiness_score}%</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/challenges" className="btn-primary">
              <Code2 className="h-4 w-4" /> Browse Challenges
            </Link>
            <Link to="/projects" className="btn-secondary">
              <Plus className="h-4 w-4" /> New Project
            </Link>
            <Link to="/skills" className="btn-secondary">
              <ShieldCheck className="h-4 w-4" /> Skill Profile
            </Link>
          </div>
        </div>

        {/* Profile Completion Bar */}
        <div className="mt-5 max-w-md">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-theme-body">Profile Completion</span>
            <Link to="/profile" className="font-semibold text-theme-cyan hover:underline">
              {stats.profile_completion}% · Complete profile
            </Link>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-theme-elevated">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${stats.profile_completion}%`,
                background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
              }}
            />
          </div>
        </div>
      </div>

      {/* Live Workflow Progress */}
      <WorkflowStepper progress={data.workflow_progress} />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Challenges Completed"
          value={stats.challenges_completed}
          subtitle={`Average score: ${stats.average_score}/100`}
          icon={Code2}
          accent="cyan"
        />
        <StatCard
          title="Verified Skills"
          value={stats.verified_skills}
          subtitle={`Out of ${stats.total_skills} recorded`}
          icon={ShieldCheck}
          accent="emerald"
        />
        <StatCard
          title="Verified Evidence"
          value={stats.verified_evidence}
          subtitle="Mentor-approved artifacts"
          icon={FileBadge2}
          accent="royal"
        />
        <StatCard
          title="Pending Assessments"
          value={stats.pending_assessments}
          subtitle="Drafts or awaiting review"
          icon={Clock}
          accent="amber"
        />
      </div>

      {/* Analytics + Recent Evaluations */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="glass-card p-6 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-theme-ink">Skill Competency Radar</h2>
              <p className="text-xs text-theme-body">Live scores from evaluated submissions</p>
            </div>
            <Link to="/skills" className="text-xs font-semibold text-theme-cyan hover:underline">
              View all →
            </Link>
          </div>
          <SkillRadarChart skills={data.skills_overview} height={280} />
        </div>

        <div className="glass-card p-6 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-theme-ink">Recent Evaluations & Submissions</h2>
              <p className="text-xs text-theme-body">Click any item to inspect rubric breakdown</p>
            </div>
            <Link to="/submissions" className="text-xs font-semibold text-theme-cyan hover:underline">
              All submissions →
            </Link>
          </div>

          {data.recent_evaluations.length === 0 ? (
            <div
              className="rounded-xl border border-dashed p-8 text-center"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <p className="text-sm text-theme-body">No submissions yet.</p>
              <Link to="/challenges" className="btn-primary mt-3 inline-flex">
                Attempt Your First Challenge
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recent_evaluations.map((item) => (
                <Link
                  key={item.submission_id}
                  to={`/submissions/${item.submission_id}`}
                  className="surface-inset flex flex-col justify-between gap-2 p-4 transition-all hover:border-theme-cyan sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-theme-ink">
                        {item.challenge_title}
                      </p>
                      <StatusBadge label={item.status} />
                    </div>
                    <p className="mt-1 truncate text-xs text-theme-body">
                      {item.feedback_summary || `${item.category} challenge submission`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {item.overall_score !== null && item.overall_score !== undefined ? (
                      <span className="font-mono text-lg font-bold text-theme-cyan">
                        {item.overall_score}
                        <span className="text-xs text-theme-muted">/100</span>
                      </span>
                    ) : (
                      <span className="text-xs text-theme-muted">Pending</span>
                    )}
                    <ArrowRight className="h-4 w-4 text-theme-muted" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommended Challenges & Opportunities */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-theme-ai" />
              <h2 className="text-base font-bold text-theme-ink">Recommended Challenges</h2>
            </div>
            <Link to="/skill-gaps" className="text-xs font-semibold text-theme-cyan hover:underline">
              Skill gap view →
            </Link>
          </div>
          <div className="space-y-3">
            {data.recommended_challenges.map((ch) => (
              <Link
                key={ch.id}
                to={`/challenges/${ch.id}`}
                className="surface-inset block p-4 transition-all hover:border-theme-cyan"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-theme-ink">{ch.title}</p>
                    <p className="mt-1 text-xs text-theme-body">
                      {ch.category} · ~{ch.estimated_hours} hrs
                    </p>
                  </div>
                  <StatusBadge label={ch.difficulty} showIcon={false} />
                </div>
                {ch.closes_skills?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {ch.closes_skills.slice(0, 4).map((sk) => (
                      <span key={sk} className="tone-ai rounded-md px-2 py-0.5 text-[11px] font-medium">
                        {sk}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-theme-emerald" />
              <h2 className="text-base font-bold text-theme-ink">Top Matched Opportunities</h2>
            </div>
            <Link to="/opportunities" className="text-xs font-semibold text-theme-cyan hover:underline">
              See all →
            </Link>
          </div>
          <div className="space-y-3">
            {data.recommended_opportunities.map((opp) => (
              <Link
                key={opp.id}
                to="/opportunities"
                className="surface-inset block p-4 transition-all hover:border-theme-emerald"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-theme-ink">{opp.title}</p>
                    <p className="mt-1 text-xs text-theme-body">
                      {opp.organization} · {opp.opportunity_type}
                    </p>
                  </div>
                  <span className="tone-emerald shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold">
                    {opp.match_score}% match
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-theme-muted">
                  {opp.matched_skills?.length || 0} matched · {opp.missing_skills?.length || 0} skill(s) to demonstrate
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
