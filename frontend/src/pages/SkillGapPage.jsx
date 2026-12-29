import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Target,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function SkillGapPage() {
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/target-roles')
      .then((res) => {
        const list = res.data.items || [];
        setRoles(list);
        if (list.length > 0) setSelectedRole(list[0].name);
      })
      .catch((err) => console.error(getApiError(err)));
  }, []);

  useEffect(() => {
    if (!selectedRole) return;
    setLoading(true);
    api
      .get(`/students/skill-gaps?target_role=${encodeURIComponent(selectedRole)}`)
      .then((res) => setAnalysis(res.data))
      .catch((err) => console.error(getApiError(err)))
      .finally(() => setLoading(false));
  }, [selectedRole]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">
            Explainable Skill-Gap Analyzer
          </h1>
          <p className="mt-1 text-sm text-theme-body">
            Compare your recorded challenge evidence against curated role benchmarks.
          </p>
        </div>
        <div className="w-full sm:w-72">
          <label className="label-text">Target Role</label>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="input-field"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.name}>{r.name}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Analyzing skill gaps..." />
      ) : analysis ? (
        <>
          {/* Summary Banner */}
          <div className="glass-card p-6" style={{ borderColor: 'var(--tone-ai-border)' }}>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-theme-ai">
                  <Target className="h-5 w-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {analysis.category}
                  </span>
                </div>
                <h2 className="mt-1.5 text-2xl font-bold text-theme-ink">{analysis.target_role}</h2>
                <p className="mt-1 text-sm text-theme-body">{analysis.description}</p>
              </div>
              <div className="surface-inset flex items-center gap-5 px-6 py-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-theme-body">
                    Readiness Score
                  </p>
                  <p className="font-mono text-4xl font-extrabold text-theme-cyan">
                    {analysis.readiness_score}%
                  </p>
                </div>
                <div
                  className="space-y-1 border-l pl-5 text-xs text-theme-body"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <p>
                    <strong className="text-theme-emerald">{analysis.demonstrated_count}</strong> /{' '}
                    {analysis.total_required} met
                  </p>
                  <p>
                    <strong className="text-theme-emerald">{analysis.verified_count}</strong> verified
                  </p>
                  <p>
                    <strong className="text-theme-amber">{analysis.needs_evidence.length}</strong> gap(s)
                  </p>
                </div>
              </div>
            </div>
            <div className="tone-ai mt-4 flex items-start gap-2 rounded-xl p-3 text-xs">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{analysis.disclaimer}</span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Demonstrated Skills */}
            <div className="glass-card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-theme-emerald">
                <CheckCircle2 className="h-5 w-5" /> Skills Already Demonstrated
              </h3>
              {analysis.demonstrated_skills.length === 0 ? (
                <p className="text-sm text-theme-body">
                  No role benchmarks met yet. Complete a recommended challenge below!
                </p>
              ) : (
                <div className="space-y-3">
                  {analysis.demonstrated_skills.map((item) => (
                    <div key={item.skill_id} className="tone-emerald rounded-xl p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-theme-ink">{item.skill_name}</span>
                        <StatusBadge label={item.status} />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs text-theme-body">
                        <span>
                          Current: <strong className="font-mono text-theme-emerald">{item.current_score}</strong>
                        </span>
                        <span>
                          Benchmark: <strong className="font-mono text-theme-ink">{item.target_score}</strong>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Needs Evidence */}
            <div className="glass-card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-theme-coral">
                <AlertTriangle className="h-5 w-5" /> Skills Requiring Further Evidence
              </h3>
              {analysis.needs_evidence.length === 0 ? (
                <div className="tone-emerald rounded-xl p-5 text-sm">
                  Awesome! You have demonstrated evidence for every required benchmark in this role.
                </div>
              ) : (
                <div className="space-y-3">
                  {analysis.needs_evidence.map((item) => (
                    <div key={item.skill_id} className="tone-amber rounded-xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-theme-ink">{item.skill_name}</span>
                        <div className="flex items-center gap-2">
                          <StatusBadge label={item.priority} showIcon={false} />
                          <StatusBadge label={item.status} />
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-theme-body">
                        Current: <span className="font-mono text-theme-ink">{item.current_score}</span> / Target:{' '}
                        <span className="font-mono text-theme-ink">{item.target_score}</span> (Gap:{' '}
                        <span className="font-mono font-semibold text-theme-coral">{item.gap}</span>)
                      </p>
                      <p className="mt-2 flex items-start gap-1.5 text-xs text-theme-body">
                        <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-theme-ai" />
                        <span>{item.learning_tip}</span>
                      </p>
                      {item.suggested_challenge_id && (
                        <Link
                          to={`/challenges/${item.suggested_challenge_id}`}
                          className="btn-primary mt-3 py-1.5 px-3 text-xs"
                        >
                          Prove Missing Skill <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Suggested Practical Challenges */}
          {analysis.suggested_challenges?.length > 0 && (
            <div className="glass-card p-6">
              <h3 className="text-base font-bold text-theme-ink">
                Recommended Challenges to Close Your Gaps
              </h3>
              <p className="mt-1 text-xs text-theme-body">
                Ranked by how many missing skills each challenge helps you prove.
              </p>
              <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {analysis.suggested_challenges.map((ch) => (
                  <Link
                    key={ch.id}
                    to={`/challenges/${ch.id}`}
                    className="glass-card-hover flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase text-theme-cyan">
                          {ch.category}
                        </span>
                        <StatusBadge label={ch.difficulty} showIcon={false} />
                      </div>
                      <p className="mt-2 text-sm font-bold text-theme-ink">{ch.title}</p>
                      <p className="mt-2 text-[11px] text-theme-muted">Closes gap(s) in:</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {ch.closes_skills.map((sk) => (
                          <span key={sk} className="tone-ai rounded-md px-2 py-0.5 text-[11px] font-medium">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs font-semibold text-theme-royal">
                      <span>~{ch.estimated_hours} hrs</span>
                      <span className="inline-flex items-center gap-1">
                        Start Challenge <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
