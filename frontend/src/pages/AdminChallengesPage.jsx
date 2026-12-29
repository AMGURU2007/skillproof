import React, { useEffect, useState } from 'react';
import { Plus, Trash2, FolderKanban } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';

const INITIAL_FORM = {
  title: '',
  category: 'Python',
  difficulty: 'Beginner',
  estimated_hours: 3,
  description: '',
  instructions: '',
  expected_deliverable: '',
  evaluation_rubric: '',
  skill_ids: [],
};

export default function AdminChallengesPage() {
  const { showToast } = useToast();
  const [challenges, setChallenges] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/admin/challenges'), api.get('/skills')])
      .then(([chRes, skRes]) => {
        setChallenges(chRes.data.items || []);
        setSkills(skRes.data.items || []);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleSkill = (sid) => {
    setForm((prev) => ({
      ...prev,
      skill_ids: prev.skill_ids.includes(sid)
        ? prev.skill_ids.filter((id) => id !== sid)
        : [...prev.skill_ids, sid],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/challenges', {
        ...form,
        estimated_hours: Number(form.estimated_hours),
      });
      showToast('Practical challenge created!', 'success');
      setForm(INITIAL_FORM);
      setOpen(false);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete challenge "${title}"?`)) return;
    try {
      await api.delete(`/challenges/${id}`);
      showToast('Challenge deleted.', 'success');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading challenges..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <FolderKanban className="h-7 w-7 text-theme-cyan" />
          <div>
            <h1 className="text-2xl font-extrabold text-theme-ink">Manage Challenges</h1>
            <p className="text-sm text-theme-body">Create, review, and retire practical challenges.</p>
          </div>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Challenge
        </button>
      </div>

      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead
              className="text-xs uppercase tracking-wider text-theme-body"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
            >
              <tr>
                <th className="px-5 py-3.5">Challenge</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Difficulty</th>
                <th className="px-5 py-3.5 text-center">Submissions</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {challenges.map((ch) => (
                <tr key={ch.id} className="transition-colors hover:bg-theme-elevated/40" style={{ borderColor: 'var(--border-color)' }}>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-theme-ink">{ch.title}</p>
                    <p className="mt-1 text-xs text-theme-body">
                      {ch.skills.map((s) => s.name).join(', ')}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold text-theme-cyan">{ch.category}</td>
                  <td className="px-5 py-4"><StatusBadge label={ch.difficulty} showIcon={false} /></td>
                  <td className="px-5 py-4 text-center font-mono text-theme-body">{ch.submission_count}</td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => handleDelete(ch.id, ch.title)}
                      className="btn-danger py-1.5 text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Practical Challenge">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label-text">Title *</label>
            <input
              required
              minLength={4}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              placeholder="e.g., Build a CLI Quiz App in Python"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Category</label>
              <input
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="input-field"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="label-text">Est. Hours</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={form.estimated_hours}
                onChange={(e) => setForm({ ...form, estimated_hours: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-text">Description *</label>
            <textarea
              rows={2}
              required
              minLength={15}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Instructions *</label>
            <textarea
              rows={3}
              required
              minLength={20}
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Expected Deliverable *</label>
              <input
                required
                minLength={10}
                value={form.expected_deliverable}
                onChange={(e) => setForm({ ...form, expected_deliverable: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Evaluation Rubric *</label>
              <input
                required
                minLength={10}
                value={form.evaluation_rubric}
                onChange={(e) => setForm({ ...form, evaluation_rubric: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-text">Linked Skills</label>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {skills.map((sk) => {
                const selected = form.skill_ids.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => toggleSkill(sk.id)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      selected ? 'tone-cyan' : 'tone-neutral'
                    }`}
                  >
                    {sk.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create Challenge'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
