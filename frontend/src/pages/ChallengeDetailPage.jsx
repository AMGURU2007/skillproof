import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  Lightbulb,
  Send,
  Save,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ChallengeDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [challenge, setChallenge] = useState(null);
  const [criteria, setCriteria] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    answer_text: '',
    project_description: '',
    repo_url: '',
    demo_url: '',
    extra_link: '',
  });

  useEffect(() => {
    Promise.all([api.get(`/challenges/${id}`), api.get('/evaluations/criteria')])
      .then(([chRes, crRes]) => {
        setChallenge(chRes.data);
        setCriteria(crRes.data.items || []);
        setAiStatus(crRes.data.ai_status || null);
        setForm((prev) => ({
          ...prev,
          title: `${chRes.data.title} — Solution`,
        }));
      })
      .catch((err) => showToast(getApiError(err, 'Challenge not found.'), 'error'))
      .finally(() => setLoading(false));
  }, [id, showToast]);

  const handleSubmit = async (saveAsDraft) => {
    if (form.answer_text.trim().length < 20) {
      showToast('Please write at least 20 characters explaining your solution.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        challenge_id: Number(id),
        title: form.title.trim() || `${challenge.title} Submission`,
        answer_text: form.answer_text.trim(),
        project_description: form.project_description.trim() || null,
        repo_url: form.repo_url.trim() || null,
        demo_url: form.demo_url.trim() || null,
        supporting_links: form.extra_link.trim() ? [form.extra_link.trim()] : [],
        save_as_draft: saveAsDraft,
        run_preliminary_evaluation: !saveAsDraft,
      };
      const res = await api.post('/submissions', payload);
      showToast(
        saveAsDraft
          ? 'Draft saved! You can finish and submit anytime.'
          : 'Submitted! Transparent preliminary evaluation generated.',
        'success'
      );
      navigate(`/submissions/${res.data.id}`);
    } catch (err) {
      showToast(getApiError(err, 'Could not save submission.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading challenge details..." />;
  if (!challenge) return null;

  return (
    <div className="space-y-6">
      <Link to="/challenges" className="inline-flex items-center gap-1.5 text-sm font-medium text-theme-body hover:text-theme-cyan">
        <ArrowLeft className="h-4 w-4" /> Back to Challenges
      </Link>

      {/* Challenge Overview */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tone-cyan rounded-full px-3 py-0.5 text-xs font-semibold">
              {challenge.category}
            </span>
            <StatusBadge label={challenge.difficulty} showIcon={false} />
            <StatusBadge label={challenge.student_status} />
          </div>
          <span className="flex items-center gap-1.5 text-xs text-theme-muted">
            <Clock className="h-4 w-4" /> Estimated {challenge.estimated_hours} hrs
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold text-theme-ink sm:text-3xl">{challenge.title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-theme-body">
          {challenge.description}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {challenge.skills.map((sk) => (
            <span key={sk.id} className="tone-neutral rounded-lg px-2.5 py-1 text-xs font-semibold">
              {sk.name}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Instructions & Rubric */}
        <div className="space-y-6 lg:col-span-2">
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-theme-ink">Task Instructions</h2>
            <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-theme-body">
              {challenge.instructions}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="surface-inset p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-theme-cyan">
                  Expected Deliverable
                </p>
                <p className="mt-1.5 text-sm text-theme-body">{challenge.expected_deliverable}</p>
              </div>
              <div className="surface-inset p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-theme-emerald">
                  Evaluation Focus
                </p>
                <p className="mt-1.5 text-sm text-theme-body">{challenge.evaluation_rubric}</p>
              </div>
            </div>

            {challenge.starter_tips?.length > 0 && (
              <div className="tone-amber mt-5 rounded-xl p-4">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                  <Lightbulb className="h-4 w-4" /> Starter Tips
                </p>
                <ul className="mt-2 space-y-1.5 text-sm text-theme-ink">
                  {challenge.starter_tips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-theme-amber" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Submission Form (Students only) */}
          {user?.role === 'student' ? (
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold text-theme-ink">Submit Your Practical Evidence</h2>
              <p className="mt-1 text-xs text-theme-body">
                No arbitrary code is executed on the server. Evaluations review your written
                walkthrough, snippets, and linked repository/demo artifacts safely.
              </p>

              {aiStatus && (
                <div className="tone-ai mt-4 flex items-start gap-2.5 rounded-xl p-3 text-xs">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{aiStatus.disclosure}</span>
                </div>
              )}

              <div className="mt-5 space-y-4">
                <div>
                  <label className="label-text">Submission Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="label-text">Project Description (Short Summary)</label>
                  <input
                    type="text"
                    value={form.project_description}
                    onChange={(e) => setForm({ ...form, project_description: e.target.value })}
                    placeholder="One-line summary of what you built and how it works"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="label-text">Solution Walkthrough / Code Snippets *</label>
                  <textarea
                    rows={8}
                    required
                    value={form.answer_text}
                    onChange={(e) => setForm({ ...form, answer_text: e.target.value })}
                    placeholder="Explain your architecture, key logic/code snippets, edge cases, testing approach, and trade-offs..."
                    className="input-field font-mono text-xs leading-relaxed"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">GitHub Repository URL</label>
                    <input
                      type="url"
                      value={form.repo_url}
                      onChange={(e) => setForm({ ...form, repo_url: e.target.value })}
                      placeholder="https://github.com/username/repo"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Live Demo URL</label>
                    <input
                      type="url"
                      value={form.demo_url}
                      onChange={(e) => setForm({ ...form, demo_url: e.target.value })}
                      placeholder="https://your-demo.example.com"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="label-text">Supporting Evidence Link (Optional)</label>
                  <input
                    type="url"
                    value={form.extra_link}
                    onChange={(e) => setForm({ ...form, extra_link: e.target.value })}
                    placeholder="https://... (ER diagram, Figma wireframe, screenshots)"
                    className="input-field"
                  />
                </div>

                <div
                  className="flex flex-wrap items-center justify-end gap-3 border-t pt-4"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmit(true)}
                    className="btn-secondary"
                  >
                    <Save className="h-4 w-4" /> Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSubmit(false)}
                    className="btn-primary"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? 'Submitting...' : 'Submit & Run Preliminary Check'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card tone-amber flex items-start gap-3 p-5 text-sm">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                You are viewing this challenge as a <strong>{user?.role}</strong>. Challenge
                submissions are available on student accounts.
              </span>
            </div>
          )}
        </div>

        {/* Right: Transparent Rubric Weights + Past Submissions */}
        <div className="space-y-6">
          <div className="glass-card p-6">
            <h2 className="text-base font-bold text-theme-ink">Transparent Weighted Rubric</h2>
            <p className="mt-1 text-xs text-theme-body">
              Scores are computed out of 100 using these exact weights.
            </p>
            <div className="mt-4 space-y-3">
              {criteria.map((c) => (
                <div key={c.id} className="surface-inset p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-theme-ink">{c.name}</span>
                    <span className="font-mono font-bold text-theme-cyan">{c.weight}%</span>
                  </div>
                  <p className="mt-1 text-[11px] text-theme-body">{c.description}</p>
                </div>
              ))}
            </div>
          </div>

          {challenge.my_submissions?.length > 0 && (
            <div className="glass-card p-6">
              <h2 className="text-base font-bold text-theme-ink">Your Previous Attempts</h2>
              <div className="mt-3 space-y-2.5">
                {challenge.my_submissions.map((s) => (
                  <Link
                    key={s.id}
                    to={`/submissions/${s.id}`}
                    className="surface-inset flex items-center justify-between p-3 transition-all hover:border-theme-cyan"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-theme-ink">{s.title}</p>
                      <StatusBadge label={s.status} className="mt-1" />
                    </div>
                    {s.overall_score !== null && (
                      <span className="font-mono text-sm font-bold text-theme-cyan">
                        {s.overall_score}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
