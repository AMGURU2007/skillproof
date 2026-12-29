import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, ShieldCheck, ClipboardCheck, CheckCircle2 } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function MentorReviewPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [submissions, setSubmissions] = useState([]);
  const [criteria, setCriteria] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [scores, setScores] = useState({});
  const [decision, setDecision] = useState('Approved');
  const [verifySkills, setVerifySkills] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [strengthsText, setStrengthsText] = useState('');
  const [improvementsText, setImprovementsText] = useState('');

  const loadData = useCallback(() => {
    setLoading(true);
    Promise.all([api.get('/mentor/submissions'), api.get('/evaluations/criteria')])
      .then(([subRes, crRes]) => {
        const list = subRes.data.items || [];
        setSubmissions(list);
        setCriteria(crRes.data.items || []);
        const paramId = Number(searchParams.get('submission'));
        const chosen =
          list.find((s) => s.id === paramId) ||
          list.find((s) => ['Evaluated', 'Under Review', 'Submitted'].includes(s.status)) ||
          list[0];
        if (chosen) setSelectedId(chosen.id);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [searchParams, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selected = submissions.find((s) => s.id === selectedId) || null;

  useEffect(() => {
    if (!selected || criteria.length === 0) return;
    const latest = selected.evaluations?.[0];
    const nextScores = {};
    criteria.forEach((c) => {
      const existing = latest?.criterion_scores?.find((cs) => cs.key === c.key);
      nextScores[c.key] = existing ? existing.score : 75;
    });
    setScores(nextScores);
    setDecision(selected.status === 'Revision Requested' ? 'Revision Requested' : 'Approved');
    setVerifySkills(true);
    setFeedback('');
    setStrengthsText((latest?.strengths || []).join('\n'));
    setImprovementsText((latest?.improvements || []).join('\n'));
  }, [selectedId, selected, criteria]);

  const liveWeightedScore = criteria.reduce((sum, c) => {
    const val = Number(scores[c.key] ?? 0);
    return sum + val * (c.weight / 100);
  }, 0);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selected) return;
    if (feedback.trim().length < 10) {
      showToast('Please provide at least 10 characters of constructive feedback.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/mentor/submissions/${selected.id}/review`, {
        decision,
        criterion_scores: criteria.map((c) => ({
          key: c.key,
          score: Number(scores[c.key] ?? 70),
          rationale: `Mentor scored ${c.name} at ${scores[c.key] ?? 70}/100.`,
        })),
        feedback: feedback.trim(),
        strengths: strengthsText.split('\n').map((s) => s.trim()).filter(Boolean),
        improvements: improvementsText.split('\n').map((s) => s.trim()).filter(Boolean),
        verify_skills: decision === 'Approved' ? verifySkills : false,
      });
      showToast(`Review saved! Status updated (${decision}).`, 'success');
      loadData();
    } catch (err) {
      showToast(getApiError(err, 'Could not submit review.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading submission review console..." />;

  const filteredList =
    statusFilter === 'all' ? submissions : submissions.filter((s) => s.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">
            Submission Review & Verification
          </h1>
          <p className="mt-1 text-sm text-theme-body">
            Inspect student evidence and approve verified skills using the weighted rubric.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-48"
        >
          <option value="all">All Statuses</option>
          <option value="Submitted">Submitted</option>
          <option value="Under Review">Under Review</option>
          <option value="Evaluated">Evaluated (Pending)</option>
          <option value="Revision Requested">Revision Requested</option>
          <option value="Verified">Verified</option>
        </select>
      </div>

      {submissions.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No submissions yet"
          description="Once students submit challenges, they will appear here."
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          {/* Left Queue */}
          <div className="space-y-2.5 xl:col-span-4">
            {filteredList.map((s) => {
              const active = selectedId === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full rounded-xl p-4 text-left transition-all ${
                    active ? 'tone-cyan' : 'glass-card hover:opacity-95'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-theme-ink">{s.student_name}</span>
                    <StatusBadge label={s.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-theme-body">{s.challenge_title}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-theme-muted">
                    <span>{s.challenge_category}</span>
                    <span className="font-mono font-semibold text-theme-cyan">
                      {s.overall_score ?? '—'}/100
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Evidence + Evaluation Form */}
          <div className="space-y-5 xl:col-span-8">
            {selected && (
              <>
                <div className="glass-card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge label={selected.status} />
                        <span className="text-xs text-theme-muted">{selected.challenge_category}</span>
                      </div>
                      <h2 className="mt-2 text-xl font-bold text-theme-ink">
                        {selected.title || selected.challenge_title}
                      </h2>
                      <p className="mt-1 text-xs text-theme-body">
                        By <strong className="text-theme-ink">{selected.student_name}</strong> ({selected.student_email})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selected.repo_url && (
                        <a
                          href={selected.repo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Repo
                        </a>
                      )}
                      {selected.demo_url && (
                        <a
                          href={selected.demo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Demo
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(selected.challenge_skills || []).map((sk) => (
                      <span key={sk.id} className="tone-cyan rounded-md px-2 py-0.5 text-[11px] font-medium">
                        {sk.name}
                      </span>
                    ))}
                  </div>

                  <pre className="surface-code mt-4 max-h-64 overflow-y-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed">
                    {selected.answer_text}
                  </pre>
                </div>

                {/* Mentor Evaluation Form */}
                <form onSubmit={handleSubmitReview} className="glass-card space-y-5 p-6">
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <div>
                      <h3 className="text-lg font-bold text-theme-ink">Mentor Criterion Scoring</h3>
                      <p className="text-xs text-theme-body">
                        Adjust scores (0–100) — final weighted score updates automatically.
                      </p>
                    </div>
                    <div className="tone-emerald rounded-xl px-4 py-2 text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider">Weighted Total</p>
                      <p className="font-mono text-2xl font-extrabold text-theme-ink">
                        {liveWeightedScore.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {criteria.map((c) => (
                      <div key={c.key} className="surface-inset p-3.5">
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="font-semibold text-theme-ink">
                            {c.name} <span className="text-theme-muted">({c.weight}%)</span>
                          </span>
                          <span className="font-mono font-bold text-theme-cyan">
                            {scores[c.key] ?? 0}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={scores[c.key] ?? 0}
                          onChange={(e) =>
                            setScores((prev) => ({ ...prev, [c.key]: Number(e.target.value) }))
                          }
                          className="w-full"
                          style={{ accentColor: 'var(--accent-primary)' }}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Decision</label>
                      <select
                        value={decision}
                        onChange={(e) => setDecision(e.target.value)}
                        className="input-field"
                      >
                        <option value="Approved">Approve</option>
                        <option value="Revision Requested">Request Revision</option>
                        <option value="Under Review">Keep Under Review</option>
                        <option value="Rejected">Reject</option>
                      </select>
                    </div>
                    {decision === 'Approved' && (
                      <label className="tone-emerald mt-6 flex cursor-pointer items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={verifySkills}
                          onChange={(e) => setVerifySkills(e.target.checked)}
                          className="h-4 w-4"
                          style={{ accentColor: 'var(--accent-success)' }}
                        />
                        <ShieldCheck className="h-4 w-4" />
                        Mark linked skills as Verified
                      </label>
                    )}
                  </div>

                  <div>
                    <label className="label-text">Mentor Feedback *</label>
                    <textarea
                      rows={3}
                      required
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Write specific, actionable feedback referencing the student's actual work..."
                      className="input-field"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Strengths (one per line)</label>
                      <textarea
                        rows={3}
                        value={strengthsText}
                        onChange={(e) => setStrengthsText(e.target.value)}
                        className="input-field text-xs"
                      />
                    </div>
                    <div>
                      <label className="label-text">Areas to Improve (one per line)</label>
                      <textarea
                        rows={3}
                        value={improvementsText}
                        onChange={(e) => setImprovementsText(e.target.value)}
                        className="input-field text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button type="submit" disabled={saving} className="btn-success px-6">
                      <CheckCircle2 className="h-4 w-4" />
                      {saving ? 'Saving Review...' : 'Save Mentor Evaluation'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
