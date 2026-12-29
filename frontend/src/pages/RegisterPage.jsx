import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiError } from '../services/api';
import { getHomePathForRole } from '../routes/ProtectedRoute';
import ThemeSwitcher from '../components/ThemeSwitcher';
import BrandLogo from '../components/BrandLogo';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'student',
    institution: '',
    target_role: 'Junior Python Developer',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await register(form);
      showToast(`Account created! Welcome, ${user.full_name}.`, 'success');
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Could not complete registration.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-theme-main px-4 py-12 text-theme-ink">
      <div className="fixed right-5 top-5 z-20">
        <ThemeSwitcher />
      </div>

      <Link to="/" className="mb-6 flex items-center">
        <BrandLogo variant="auth" />
      </Link>

      <div className="glass-card w-full max-w-lg p-7">
        <h1 className="text-2xl font-bold text-theme-ink">Create your SkillProof account</h1>
        <p className="mt-1.5 text-sm text-theme-body">
          Turn practical projects into verifiable skill evidence. Admin accounts are managed centrally.
        </p>

        {error && (
          <div className="tone-coral mt-4 flex items-start gap-2.5 rounded-xl p-3 text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                required
                value={form.full_name}
                onChange={(e) => handleChange('full_name', e.target.value)}
                placeholder="e.g., Kavya Krishnan"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text" htmlFor="reg-role">Account Role</label>
              <select
                id="reg-role"
                value={form.role}
                onChange={(e) => handleChange('role', e.target.value)}
                className="input-field"
              >
                <option value="student">Student</option>
                <option value="mentor">Mentor / Evaluator (Demo)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label-text" htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="you@college.edu"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text" htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              placeholder="Minimum 8 characters"
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="reg-inst">College / Organization</label>
              <input
                id="reg-inst"
                type="text"
                value={form.institution}
                onChange={(e) => handleChange('institution', e.target.value)}
                placeholder="Optional"
                className="input-field"
              />
            </div>
            {form.role === 'student' && (
              <div>
                <label className="label-text" htmlFor="reg-target">Target Role</label>
                <select
                  id="reg-target"
                  value={form.target_role}
                  onChange={(e) => handleChange('target_role', e.target.value)}
                  className="input-field"
                >
                  <option value="Junior Python Developer">Junior Python Developer</option>
                  <option value="Full-Stack Web Developer">Full-Stack Web Developer</option>
                  <option value="Junior Data & AI Engineer">Junior Data & AI Engineer</option>
                </select>
              </div>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-theme-body">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-theme-cyan hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
