import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, User, ShieldCheck, Settings, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiError } from '../services/api';
import { getHomePathForRole } from '../routes/ProtectedRoute';
import ThemeSwitcher from '../components/ThemeSwitcher';
import BrandLogo from '../components/BrandLogo';

const DEMO_ACCOUNTS = [
  {
    label: 'Student',
    email: 'student@skillproof.demo',
    password: 'DemoPassword123!',
    icon: User,
    tone: 'tone-cyan',
  },
  {
    label: 'Mentor',
    email: 'mentor@skillproof.demo',
    password: 'DemoPassword123!',
    icon: ShieldCheck,
    tone: 'tone-emerald',
  },
  {
    label: 'Admin',
    email: 'admin@skillproof.demo',
    password: 'DemoPassword123!',
    icon: Settings,
    tone: 'tone-amber',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.full_name}!`, 'success');
      navigate(getHomePathForRole(user.role), { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-theme-main px-4 py-12 text-theme-ink">
      <div className="fixed right-5 top-5 z-20">
        <ThemeSwitcher />
      </div>

      <Link to="/" className="mb-6 flex items-center">
        <BrandLogo variant="auth" />
      </Link>

      <div className="glass-card w-full max-w-md p-7">
        <h1 className="text-2xl font-bold text-theme-ink">Sign in to your account</h1>
        <p className="mt-1.5 text-sm text-theme-body">
          Access your evidence-linked skill workspace, mentor reviews, or admin console.
        </p>

        {error && (
          <div className="tone-coral mt-4 flex items-start gap-2.5 rounded-xl p-3 text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label-text" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </div>
          <div>
            <label className="label-text" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="input-field"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 border-t pt-5" style={{ borderColor: 'var(--border-color)' }}>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-theme-body">
            Quick Fill — Demo Role Accounts
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className={`flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold transition-all hover:opacity-90 ${acc.tone}`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{acc.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-center text-[11px] text-theme-muted">
            Demo password: <code className="font-mono text-theme-body">DemoPassword123!</code> (local seed only)
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-theme-body">
          New to SkillProof AI?{' '}
          <Link to="/register" className="font-semibold text-theme-cyan hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
