import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  FileBadge2,
  Sparkles,
  Eye,
  Code2,
  ArrowRight,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import SkillRadarChart from '../components/SkillRadarChart';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ProofDrawer from '../components/ProofDrawer';

export default function SkillProfilePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedSkill, setSelectedSkill] = useState(null);

  useEffect(() => {
    api
      .get('/students/skills')
      .then((res) => setData(res.data))
      .catch((err) => console.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullHeight label="Building evidence-linked skill profile..." />;

  const items = data?.items || [];
  const filtered = filter === 'all' ? items : items.filter((s) => s.status === filter);
  const summary = data?.summary || { total: 0, verified: 0, demonstrated: 0, under_review: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">
            Evidence-Based Skill Profile
          </h1>
          <p className="mt-1 text-sm text-theme-body">
            Every skill below is backed by real challenge submissions, scores, and mentor feedback.
            Skills become <strong className="text-theme-emerald">Verified</strong> only after human mentor approval.
          </p>
        </div>
        <Link to="/challenges" className="btn-primary">
          <Code2 className="h-4 w-4" /> Prove More Skills
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Recorded Skills" value={summary.total} icon={FileBadge2} accent="cyan" />
        <StatCard title="Verified by Mentor" value={summary.verified} icon={ShieldCheck} accent="emerald" />
        <StatCard title="Demonstrated (Prelim)" value={summary.demonstrated} icon={Sparkles} accent="royal" />
        <StatCard title="Under Review" value={summary.under_review} icon={Eye} accent="amber" />
      </div>

      {items.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="glass-card p-6 lg:col-span-2">
            <h2 className="text-base font-bold text-theme-ink">Competency Radar</h2>
            <p className="mb-3 text-xs text-theme-body">Visual snapshot of verified & demonstrated scores</p>
            <SkillRadarChart skills={items} height={290} />
          </div>

          <div className="glass-card p-6 lg:col-span-3">
            <h2 className="text-base font-bold text-theme-ink">Proficiency Overview</h2>
            <p className="mb-4 text-xs text-theme-body">Weighted averages across linked evidence</p>
            <div className="space-y-3">
              {items.slice(0, 7).map((s) => (
                <div key={s.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-theme-ink">{s.skill_name}</span>
                    <span className="font-mono text-theme-body">
                      {s.proficiency_score}/100 · {s.proficiency_level}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-theme-elevated">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, s.proficiency_score)}%`,
                        backgroundColor:
                          s.status === 'Verified'
                            ? 'var(--accent-success)'
                            : s.status === 'Demonstrated'
                            ? 'var(--accent-primary)'
                            : 'var(--accent-warning)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {['all', 'Verified', 'Demonstrated', 'Under Review'].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
              filter === st ? 'tone-cyan' : 'tone-neutral hover:opacity-85'
            }`}
          >
            {st === 'all' ? `All Skills (${items.length})` : st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No skills in this status yet"
          description="Submit practical challenges to build evidence-linked competencies."
          action={<Link to="/challenges" className="btn-primary">Start a Challenge</Link>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((sk) => (
            <button
              key={sk.id}
              type="button"
              onClick={() => setSelectedSkill(sk)}
              className="glass-card-hover flex flex-col justify-between p-5 text-left"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-theme-cyan">
                    {sk.category}
                  </span>
                  <StatusBadge label={sk.status} />
                </div>
                <h3 className="mt-2.5 text-lg font-bold text-theme-ink">{sk.skill_name}</h3>
                <p className="mt-1 text-xs text-theme-body">
                  {sk.proficiency_level} · {sk.evidence_count} linked artifact
                  {sk.evidence_count === 1 ? '' : 's'}
                </p>
                {sk.verified_by_name && (
                  <p className="mt-1.5 text-[11px] font-semibold text-theme-emerald">
                    Verified by {sk.verified_by_name}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-mono text-base font-bold text-theme-cyan">
                    {sk.proficiency_score}
                    <span className="text-xs font-normal text-theme-muted">/100</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-theme-royal">
                    Inspect Proof <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-theme-elevated">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, sk.proficiency_score)}%`,
                      backgroundColor:
                        sk.status === 'Verified'
                          ? 'var(--accent-success)'
                          : sk.status === 'Demonstrated'
                          ? 'var(--accent-primary)'
                          : 'var(--accent-warning)',
                    }}
                  />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <ProofDrawer skill={selectedSkill} onClose={() => setSelectedSkill(null)} />
    </div>
  );
}
