import React, { useEffect, useState } from 'react';
import { Save, UserCircle2, CheckCircle2 } from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

const INTEREST_OPTIONS = [
  'Python',
  'Web Development',
  'API Development',
  'Data Structures',
  'Database Management',
  'Artificial Intelligence',
  'Data Analysis',
  'UI/UX Design',
  'Problem-Solving',
];

export default function StudentProfilePage() {
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/students/profile'), api.get('/target-roles')])
      .then(([profRes, rolesRes]) => {
        setProfile(profRes.data);
        setRoles(rolesRes.data.items || []);
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const toggleInterest = (tag) => {
    const current = profile.areas_of_interest || [];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    setProfile({ ...profile, areas_of_interest: next });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        full_name: profile.full_name,
        headline: profile.headline || null,
        bio: profile.bio || null,
        institution: profile.institution || null,
        degree: profile.degree || null,
        graduation_year: profile.graduation_year ? Number(profile.graduation_year) : null,
        location: profile.location || null,
        github_url: profile.github_url || null,
        portfolio_url: profile.portfolio_url || null,
        linkedin_url: profile.linkedin_url || null,
        target_role: profile.target_role || null,
        areas_of_interest: profile.areas_of_interest || [],
      };
      const res = await api.put('/students/profile', payload);
      setProfile(res.data);
      showToast('Profile saved successfully!', 'success');
    } catch (err) {
      showToast(getApiError(err, 'Failed to save profile.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Loading profile..." />;
  if (!profile) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="tone-cyan flex h-12 w-12 items-center justify-center rounded-2xl">
            <UserCircle2 className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-theme-ink">Profile Settings</h1>
            <p className="text-sm text-theme-body">
              Complete your profile so mentors and opportunity matches have full context.
            </p>
          </div>
        </div>
        <div className="tone-emerald rounded-xl px-4 py-2 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider">Completion</p>
          <p className="font-mono text-xl font-bold text-theme-ink">{profile.profile_completion}%</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="glass-card space-y-6 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Full Name</label>
            <input
              type="text"
              required
              value={profile.full_name || ''}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Email (Read-only)</label>
            <input
              type="email"
              disabled
              value={profile.email || ''}
              className="input-field cursor-not-allowed opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="label-text">Headline</label>
          <input
            type="text"
            value={profile.headline || ''}
            onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
            placeholder="e.g., 3rd-Year CS Student | Python & Web Builder"
            className="input-field"
          />
        </div>

        <div>
          <label className="label-text">Bio</label>
          <textarea
            rows={3}
            value={profile.bio || ''}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            placeholder="Describe what you enjoy building and learning..."
            className="input-field"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="label-text">Institution</label>
            <input
              type="text"
              value={profile.institution || ''}
              onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Degree</label>
            <input
              type="text"
              value={profile.degree || ''}
              onChange={(e) => setProfile({ ...profile, degree: e.target.value })}
              placeholder="B.Sc. CS / B.Tech"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Grad Year</label>
            <input
              type="number"
              min={2000}
              max={2040}
              value={profile.graduation_year || ''}
              onChange={(e) => setProfile({ ...profile, graduation_year: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Location</label>
            <input
              type="text"
              value={profile.location || ''}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              placeholder="City, Country"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Target Role (for Skill-Gap Analyzer)</label>
            <select
              value={profile.target_role || ''}
              onChange={(e) => setProfile({ ...profile, target_role: e.target.value })}
              className="input-field"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.name}>{r.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text">GitHub URL</label>
            <input
              type="url"
              value={profile.github_url || ''}
              onChange={(e) => setProfile({ ...profile, github_url: e.target.value })}
              placeholder="https://github.com/..."
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">Portfolio URL</label>
            <input
              type="url"
              value={profile.portfolio_url || ''}
              onChange={(e) => setProfile({ ...profile, portfolio_url: e.target.value })}
              placeholder="https://..."
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text">LinkedIn URL</label>
            <input
              type="url"
              value={profile.linkedin_url || ''}
              onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })}
              placeholder="https://linkedin.com/in/..."
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="label-text">Areas of Interest</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((tag) => {
              const selected = (profile.areas_of_interest || []).includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                    selected ? 'tone-cyan' : 'tone-neutral hover:opacity-80'
                  }`}
                >
                  {selected && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end border-t pt-4" style={{ borderColor: 'var(--border-color)' }}>
          <button type="submit" disabled={saving} className="btn-primary px-6">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
