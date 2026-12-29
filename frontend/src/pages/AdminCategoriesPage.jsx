import React, { useEffect, useState } from 'react';
import { Tags, Plus, Trash2 } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Programming');
  const [description, setDescription] = useState('');

  const load = () => {
    setLoading(true);
    api
      .get('/skills')
      .then((res) => setSkills(res.data.items || []))
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/skills', { name, category, description: description || null });
      showToast('Skill added!', 'success');
      setName('');
      setDescription('');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleDelete = async (id, skName) => {
    if (!window.confirm(`Delete skill "${skName}"?`)) return;
    try {
      await api.delete(`/admin/skills/${id}`);
      showToast('Skill deleted.', 'success');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading skills taxonomy..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Tags className="h-7 w-7 text-theme-cyan" />
        <div>
          <h1 className="text-2xl font-extrabold text-theme-ink">Skills & Categories</h1>
          <p className="text-sm text-theme-body">
            Maintain the competency taxonomy shared across challenges, profiles, and matching.
          </p>
        </div>
      </div>

      <form onSubmit={handleAdd} className="glass-card grid gap-4 p-5 md:grid-cols-4 md:items-end">
        <div>
          <label className="label-text">Skill Name *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Git & GitHub" className="input-field" />
        </div>
        <div>
          <label className="label-text">Category *</label>
          <input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., DevOps" className="input-field" />
        </div>
        <div>
          <label className="label-text">Short Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" className="input-field" />
        </div>
        <button type="submit" className="btn-primary">
          <Plus className="h-4 w-4" /> Add Skill
        </button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {skills.map((sk) => (
          <div key={sk.id} className="glass-card flex items-start justify-between gap-3 p-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-theme-cyan">
                {sk.category}
              </span>
              <h3 className="text-sm font-bold text-theme-ink">{sk.name}</h3>
              {sk.description && <p className="mt-1 text-xs text-theme-body">{sk.description}</p>}
            </div>
            <button
              onClick={() => handleDelete(sk.id, sk.name)}
              className="rounded-lg p-1.5 text-theme-muted transition-colors hover:bg-theme-elevated hover:text-theme-coral"
              aria-label={`Delete ${sk.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
