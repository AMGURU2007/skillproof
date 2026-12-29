import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Info,
  RefreshCw,
  Send,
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
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useChartTheme } from '../hooks/useChartTheme';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function SubmissionDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const chart = useChartTheme();

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningEval, setRunningEval] = useState(false);
  const [editingDraft, setEditingDraft] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [draftRepo, setDraftRepo] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    api
      .get(`/submissions/${id}`)
      .then((res) => {
        setSubmission(res.data);
        setDraftText(res.data.answer_text || '');
        setDraftRepo(res.data.repo_url || '');
      })
      .catch((err) => showToast(getApiError(err, 'Submission not found.'), 'error'))
      .finally(() => setLoading(false));
  }, [id, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRunPreliminary = async () => {
    setRunningEval(true);
    try {
      await api.post('/evaluations', { submission_id: Number(id) });
      showToast('Preliminary rubric evaluation completed.', 'success');
      load();
    } catch (err) {
      showToast(getApiError(err, 'Could not run evaluation.'), 'error');
    } finally {
      setRunningEval(false);
    }
  };

  const handleResubmit = async (e) => {
    e.preventDefault();
    setRunningEval(true);
    try {
      const res = await api.put(`/submissions/${id}`, {
        answer_text: draftText,
        repo_url: draftRepo.trim() || null,
        submit_now: true,
      });
      setSubmission(res.data);
      setEditingDraft(false);
      showToast('Submission updated and preliminary check completed!', 'success');
    } catch (err) {
      showToast(getApiError(err, 'Could not resubmit.'), 'error');
    } finally {
      setRunningEval(false);
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading submission & evaluation..." />;
  if (!submission) return null;

  const latestEval = submission.evaluations?.[0] || null;
  const chartData = (latestEval?.criterion_scores || []).map((c) => ({
    name: c.name.replace(' & ', ' / '),
    score: c.score,
    weight: c.weight,
    weighted: c.weighted_score,
  }));

  const canEdit =
    user?.role === 'student' &&
    ['Draft', 'Revision Requested'].includes(submission.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={user?.role === 'student' ? '/submissions' : '/mentor/reviews'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-theme-body hover:text-theme-cyan"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          {submission.status !== 'Draft' &&
            submission.status !== 'Verified' &&
            user?.role === 'student' && (
              <button
                onClick={handleRunPreliminary}
                disabled={runningEval}
                className="btn-secondary text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${runningEval ? 'animate-spin' : ''}`} />
                Re-run Preliminary Check
              </button>
            )}
          {canEdit && (
            <button onClick={() => setEditingDraft(!editingDraft)} className="btn-primary text-xs">
              <Send className="h-3.5 w-3.5" />
              {submission.status === 'Draft' ? 'Complete & Submit' : 'Edit & Resubmit'}
            </button>
          )}
        </div>
      </div>

      {/* Header */}
      <div className="glass-card p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-theme-cyan">
                {submission.challenge_category}
              </span>
              <StatusBadge label={submission.status} />
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-theme-ink">
              {submission.title || submission.challenge_title}
            </h1>
            <p className="mt-1 text-sm text-theme-body">
              Challenge: <strong className="text-theme-ink">{submission.challenge_title}</strong>
              {submission.verified_by_name && (
                <>
                  {' '}· Verified by <strong className="text-theme-emerald">{submission.verified_by_name}</strong>
                </>
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {submission.repo_url && (
                <a
                  href={submission.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="tone-cyan inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold hover:opacity-85"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> GitHub Repository
                </a>
              )}
              {submission.demo_url && (
                <a
                  href={submission.demo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="tone-emerald inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold hover:opacity-85"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                </a>
              )}
            </div>
          </div>

          <div className="surface-inset px-6 py-4 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-theme-body">
              {submission.status === 'Verified' ? 'Verified Score' : 'Overall Score'}
            </p>
            <p className="mt-1 font-mono text-4xl font-extrabold text-theme-ink">
              {submission.overall_score !== null && submission.overall_score !== undefined
                ? submission.overall_score
                : '—'}
              {submission.overall_score !== null && <span className="text-sm text-theme-muted">/100</span>}
            </p>
          </div>
        </div>
      </div>

      {/* Edit Draft / Revision Form */}
      {editingDraft && (
        <form
          onSubmit={handleResubmit}
          className="glass-card space-y-4 p-6"
          style={{ borderColor: 'var(--tone-cyan-border)' }}
        >
          <h2 className="text-lg font-bold text-theme-ink">Update & Submit Solution</h2>
          <div>
            <label className="label-text">Updated Solution Walkthrough</label>
            <textarea
              rows={7}
              required
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              className="input-field font-mono text-xs"
            />
          </div>
          <div>
            <label className="label-text">GitHub Repository URL</label>
            <input
              type="url"
              value={draftRepo}
              onChange={(e) => setDraftRepo(e.target.value)}
              className="input-field"
              placeholder="https://github.com/..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingDraft(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={runningEval} className="btn-primary">
              <Send className="h-4 w-4" /> Submit & Evaluate
            </button>
          </div>
        </form>
      )}

      {/* Latest Evaluation Visualization */}
      {latestEval && (
        <div className="glass-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-theme-ink">Latest Evaluation Breakdown</h2>
              <p className="text-xs text-theme-body">
                Evaluator: <strong className="text-theme-ink">{latestEval.evaluator_name}</strong> · Mode:{' '}
                <code className="font-mono text-theme-ai">{latestEval.evaluation_mode}</code>
              </p>
            </div>
            {latestEval.is_mentor_review ? (
              <span className="tone-emerald inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                <ShieldCheck className="h-4 w-4" /> Mentor Reviewed ({latestEval.decision})
              </span>
            ) : (
              <span className="tone-amber inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                <Info className="h-4 w-4" /> Preliminary — Pending Mentor Verification
              </span>
            )}
          </div>

          <div className="tone-ai rounded-xl p-3 text-xs">
            <strong>Transparency Note:</strong> {latestEval.confidence_note}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Theme-Aware Bar Chart */}
            <div className="surface-inset h-72 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-theme-body">
                Criterion Scores (0–100)
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: chart.axisMuted, fontSize: 11 }} stroke={chart.grid} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fill: chart.axis, fontSize: 11 }}
                    stroke={chart.grid}
                  />
                  <Tooltip
                    contentStyle={chart.tooltipStyle}
                    labelStyle={chart.labelStyle}
                    itemStyle={chart.itemStyle}
                    formatter={(val, _n, p) => [`${val}/100 (weight ${p.payload.weight}%)`, 'Score']}
                  />
                  <Bar dataKey="score" fill={chart.primary} radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Strengths & Improvements */}
            <div className="space-y-4">
              <div className="tone-emerald rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-wider">Feedback Summary</p>
                <p className="mt-1.5 text-sm leading-relaxed text-theme-ink">{latestEval.feedback}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="surface-inset p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-theme-emerald">
                    <CheckCircle2 className="h-4 w-4" /> Strengths
                  </p>
                  <ul className="space-y-1.5 text-xs text-theme-body">
                    {(latestEval.strengths || []).map((st, idx) => (
                      <li key={idx}>• {st}</li>
                    ))}
                  </ul>
                </div>
                <div className="surface-inset p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-theme-amber">
                    <AlertCircle className="h-4 w-4" /> Areas to Improve
                  </p>
                  <ul className="space-y-1.5 text-xs text-theme-body">
                    {(latestEval.improvements || []).length > 0 ? (
                      latestEval.improvements.map((im, idx) => <li key={idx}>• {im}</li>)
                    ) : (
                      <li className="text-theme-muted">No major gaps flagged.</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Criterion Table */}
          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border-color)' }}>
            <table className="w-full text-left text-xs">
              <thead
                className="uppercase tracking-wider text-theme-body"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              >
                <tr>
                  <th className="px-4 py-3">Criterion</th>
                  <th className="px-4 py-3 text-right">Weight</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3 text-right">Weighted</th>
                  <th className="px-4 py-3">Rationale</th>
                </tr>
              </thead>
              <tbody className="divide-y text-theme-body" style={{ borderColor: 'var(--border-color)' }}>
                {(latestEval.criterion_scores || []).map((cs) => (
                  <tr key={cs.key} style={{ borderColor: 'var(--border-color)' }}>
                    <td className="px-4 py-3 font-semibold text-theme-ink">{cs.name}</td>
                    <td className="px-4 py-3 text-right font-mono">{cs.weight}%</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-theme-cyan">{cs.score}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-theme-emerald">
                      {cs.weighted_score}
                    </td>
                    <td className="px-4 py-3 text-theme-body">{cs.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Submitted Content & Evidence */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-theme-ink">Submitted Work</h2>
          {submission.project_description && (
            <p className="mt-2 text-sm text-theme-body">{submission.project_description}</p>
          )}
          <pre className="surface-code mt-4 whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed">
            {submission.answer_text}
          </pre>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-base font-bold text-theme-ink">Linked Evidence Records</h2>
          <p className="mt-1 text-xs text-theme-body">
            Skills attached to this challenge update automatically from this evidence.
          </p>
          <div className="mt-4 space-y-3">
            {(submission.evidence_items || []).length === 0 ? (
              <p className="text-xs text-theme-muted">No evidence records created yet (draft).</p>
            ) : (
              submission.evidence_items.map((ev) => (
                <div key={ev.id} className="surface-inset p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-theme-ink">{ev.skill_name}</span>
                    <StatusBadge label={ev.status} />
                  </div>
                  <p className="mt-1 text-xs text-theme-body">Score: {ev.score}/100</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Full Evaluation History */}
      {(submission.evaluations || []).length > 1 && (
        <div className="glass-card p-6">
          <h2 className="text-base font-bold text-theme-ink">Evaluation Audit History</h2>
          <div className="mt-3 space-y-3">
            {submission.evaluations.map((ev) => (
              <div
                key={ev.id}
                className="surface-inset flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
              >
                <div>
                  <p className="font-semibold text-theme-ink">
                    {ev.is_mentor_review ? `Mentor Review (${ev.evaluator_name})` : 'Preliminary Check'}
                    {' · '}
                    <span className="text-theme-cyan">{ev.decision}</span>
                  </p>
                  <p className="mt-1 text-theme-body">{ev.feedback}</p>
                </div>
                <span className="font-mono text-lg font-bold text-theme-ink">{ev.overall_score}/100</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
