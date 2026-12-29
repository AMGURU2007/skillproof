import React, { useEffect, useState } from 'react';
import { Briefcase, Plus, Trash2 } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';

const INITIAL = {
  title: '',
  organization: '',
  opportunity_type: 'Internship',
  location: 'Remote',
  stipend_or_reward: '',
  description: '',
  eligibility: '',
  skill_ids: [],
};

export default function AdminOpportunitiesPage() {
  const { showToast } = useToast();
  const [opps, setOpps] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(INITIAL);

  const load = () => {
    setLoading(true);
    Promise.all([api.get('/opportunities'), api.get('/skills')])
      .then(([oRes, sRes]) => {
        setOpps(oRes.data.items || []);
        setSkills(sRes.data.items || []);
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
    try {
      await api.post('/opportunities', { ...form, is_demo_listing: true });
      showToast('Opportunity added!', 'success');
      setForm(INITIAL);
      setOpen(false);
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete opportunity "${title}"?`)) return;
    try {
      await api.delete(`/opportunities/${id}`);
      showToast('Opportunity deleted.', 'success');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading opportunities..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <Briefcase className="h-7 w-7 text-theme-cyan" />
          <div>
            <h1 className="text-2xl font-extrabold text-theme-ink">Manage Opportunities</h1>
            <p className="text-sm text-theme-body">Publish internships and project tracks matched to student skills.</p>
          </div>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Opportunity
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {opps.map((o) => (
          <div key={o.id} className="glass-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="tone-royal rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                  {o.opportunity_type}
                </span>
                <button
                  onClick={() => handleDelete(o.id, o.title)}
                  className="btn-danger px-2.5 py-1 text-xs"
                  aria-label={`Delete ${o.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <h2 className="mt-2.5 text-lg font-bold text-theme-ink">{o.title}</h2>
              <p className="text-xs text-theme-muted">{o.organization} · {o.location}</p>
              <p className="mt-2 text-sm text-theme-body">{o.description}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(o.required_skills || []).map((rs) => (
                <span key={rs.skill_id} className="tone-neutral rounded px-2 py-0.5 text-[11px]">
                  {rs.name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Opportunity Listing">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Title *</label>
              <input required minLength={4} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Organization *</label>
              <input required minLength={2} value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="input-field" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Type</label>
              <select value={form.opportunity_type} onChange={(e) => setForm({ ...form, opportunity_type: e.target.value })} className="input-field">
                <option value="Internship">Internship</option>
                <option value="Project">Project</option>
                <option value="Apprenticeship">Apprenticeship</option>
              </select>
            </div>
            <div>
              <label className="label-text">Location</label>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="label-text">Stipend / Reward</label>
              <input value={form.stipend_or_reward} onChange={(e) => setForm({ ...form, stipend_or_reward: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="label-text">Description *</label>
            <textarea rows={2} required minLength={15} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Eligibility *</label>
            <input required minLength={5} value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Required Skills</label>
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
            <button type="submit" className="btn-primary">Create Opportunity</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
