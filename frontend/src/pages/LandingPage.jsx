import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Code2,
  ClipboardCheck,
  FileBadge2,
  Target,
  Briefcase,
  Clock,
  CheckCircle2,
  Menu,
  X,
  Play,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getHomePathForRole } from '../routes/ProtectedRoute';
import ThemeSwitcher from '../components/ThemeSwitcher';
import BrandLogo from '../components/BrandLogo';
import StatusBadge from '../components/StatusBadge';
import api, { API_DOCS_URL } from '../services/api';

const SAMPLE_PROOFS = [
  {
    id: 'web',
    tab: 'Web Dev',
    skill: 'JavaScript & CRUD Design',
    category: 'Web Development',
    score: 85.7,
    level: 'Advanced',
    challenge: 'Build a Student Task Manager',
    verifier: 'Dr. Karthik Menon',
    note: 'Clean modular CRUD flow with keyboard accessibility and input validation.',
    rubric: [
      { label: 'Technical Correctness (30%)', val: 88 },
      { label: 'Problem-Solving (25%)', val: 84 },
      { label: 'Implementation Quality (20%)', val: 86 },
      { label: 'Creativity (10%)', val: 80 },
      { label: 'Completeness (10%)', val: 90 },
      { label: 'Practical Applicability (5%)', val: 88 },
    ],
  },
  {
    id: 'python',
    tab: 'Python OOP',
    skill: 'Python & OOP Architecture',
    category: 'Programming',
    score: 82.1,
    level: 'Proficient',
    challenge: 'Modular Python Expense Tracker',
    verifier: 'Dr. Karthik Menon',
    note: 'Clear separation between dataclass models, tracker service, and export layer.',
    rubric: [
      { label: 'Technical Correctness (30%)', val: 84 },
      { label: 'Problem-Solving (25%)', val: 80 },
      { label: 'Implementation Quality (20%)', val: 85 },
      { label: 'Creativity (10%)', val: 76 },
      { label: 'Completeness (10%)', val: 82 },
      { label: 'Practical Applicability (5%)', val: 80 },
    ],
  },
  {
    id: 'api',
    tab: 'FastAPI',
    skill: 'REST API Development',
    category: 'Python',
    score: 78.7,
    level: 'Proficient',
    challenge: 'Validated Campus Notes REST API',
    verifier: 'Pending Mentor Review',
    note: 'Preliminary weighted rubric evaluation generated with Pydantic & HTTP test coverage.',
    pending: true,
    rubric: [
      { label: 'Technical Correctness (30%)', val: 79 },
      { label: 'Problem-Solving (25%)', val: 76 },
      { label: 'Implementation Quality (20%)', val: 82 },
      { label: 'Creativity (10%)', val: 72 },
      { label: 'Completeness (10%)', val: 78 },
      { label: 'Practical Applicability (5%)', val: 84 },
    ],
  },
];

const MODULES = [
  { title: 'Practical Challenge Engine', desc: 'Filterable Python, Web, SQL, Data Structures, AI, and UI/UX tasks with rubrics.', icon: Code2, tone: 'tone-cyan' },
  { title: 'Weighted Evaluation Engine', desc: 'Deterministic 6-criterion scoring out of 100 with optional LLM feedback.', icon: ClipboardCheck, tone: 'tone-ai' },
  { title: 'Mentor Verification Console', desc: 'Review submitted code and links, adjust scores, and verify skills in real time.', icon: ShieldCheck, tone: 'tone-emerald' },
  { title: 'Evidence-Linked Skill Cards', desc: 'Interactive radar charts and proof drawers linked directly to project artifacts.', icon: FileBadge2, tone: 'tone-royal' },
  { title: 'Skill-Gap Analyzer', desc: 'Role readiness tracking with 1-click actions to prove missing competencies.', icon: Target, tone: 'tone-amber' },
  { title: 'Opportunity Matcher', desc: 'Transparent internship and project match percentages based on verified proof.', icon: Briefcase, tone: 'tone-cyan' },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [health, setHealth] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeProofId, setActiveProofId] = useState('web');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api.get('/health').then((r) => setHealth(r.data)).catch(() => {});
    api.get('/challenges').then((r) => setChallenges(r.data.items || [])).catch(() => {});
  }, []);

  const activeProof = SAMPLE_PROOFS.find((p) => p.id === activeProofId) || SAMPLE_PROOFS[0];
  const visibleChallenges = (
    activeCategory === 'All'
      ? challenges
      : challenges.filter((c) => c.category === activeCategory)
  ).slice(0, 4);

  return (
    <div className="min-h-screen bg-theme-main text-theme-ink">
      {/* Sticky Product Navbar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--glass-nav-bg)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center">
            <BrandLogo variant="compact" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-theme-body md:flex">
            <a href="#preview" className="transition-colors hover:text-theme-cyan">Proof Preview</a>
            <a href="#challenges" className="transition-colors hover:text-theme-cyan">Challenges</a>
            <a href="#modules" className="transition-colors hover:text-theme-cyan">Platform</a>
            <a href="#demo" className="transition-colors hover:text-theme-cyan">Demo Access</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>
            <div className="hidden items-center gap-2 md:flex">
              {isAuthenticated ? (
                <Link to={getHomePathForRole(user?.role)} className="btn-primary py-2">
                  Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary py-2">Sign In</Link>
                  <Link to="/register" className="btn-primary py-2">
                    Start a Challenge <ArrowRight className="h-4 w-4" />
                  </Link>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="btn-secondary p-2 md:hidden"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div
            className="animate-fade-in border-t px-4 py-4 md:hidden"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div className="flex flex-col gap-2 text-sm font-medium text-theme-body">
              <a href="#preview" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-theme-elevated">Proof Preview</a>
              <a href="#challenges" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-theme-elevated">Challenges</a>
              <a href="#modules" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-theme-elevated">Platform</a>
              <a href="#demo" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-theme-elevated">Demo Access</a>
            </div>
            <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--border-color)' }}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-theme-muted">Appearance</p>
              <ThemeSwitcher showLabels className="w-full" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {isAuthenticated ? (
                <Link to={getHomePathForRole(user?.role)} className="btn-primary col-span-2 py-2">
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary py-2">Sign In</Link>
                  <Link to="/register" className="btn-primary py-2">Get Started</Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section — Pure Product, Immediate Action */}
      <section
        className="relative overflow-hidden border-b bg-grid-subtle bg-grid-pattern"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 flex justify-center">
              <BrandLogo variant="hero" />
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-theme-ink sm:text-5xl lg:text-6xl">
              Prove Your Skills.{' '}
              <span className="text-gradient-brand">Unlock Your Future.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-theme-body sm:text-lg">
              Build real challenges, get transparent rubric scores, earn mentor-verified skill
              proof, and match directly with internships and projects.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to={isAuthenticated ? '/challenges' : '/register'} className="btn-primary px-6 py-3 text-base">
                Start a Challenge <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                <Play className="h-4 w-4 text-theme-cyan" /> Try Demo
              </Link>
              {!isAuthenticated && (
                <Link to="/login" className="px-4 py-3 text-sm font-semibold text-theme-royal hover:underline">
                  Sign In
                </Link>
              )}
            </div>

            {health && (
              <div className="glass-card mt-8 inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2 text-xs text-theme-body">
                <span className="flex items-center gap-1.5 font-semibold text-theme-emerald">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-success)' }} />
                  API Live
                </span>
                <span className="text-theme-muted">·</span>
                <span>
                  <strong className="text-theme-ink">
                    {health.database_engine === 'postgresql' ? 'PostgreSQL' : 'SQLite'}
                  </strong>
                </span>
                <span className="text-theme-muted">·</span>
                <span className="text-theme-ai font-semibold">
                  {health.ai_service?.ai_configured
                    ? `AI Evaluator (${health.ai_service.model})`
                    : 'Weighted Rubric Engine'}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Live Preview: Verified Skill Proof Card + Challenge Workspace */}
      <section id="preview" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Interactive Skill Proof Card */}
          <div className="glass-card flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-theme-cyan">
                  Interactive Skill Proof Preview
                </span>
                <div className="flex gap-1">
                  {SAMPLE_PROOFS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActiveProofId(p.id)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        activeProofId === p.id ? 'tone-cyan' : 'tone-neutral'
                      }`}
                    >
                      {p.tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="surface-inset mt-5 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <StatusBadge label={activeProof.pending ? 'Evaluated' : 'Verified'} />
                    <h2 className="mt-2.5 text-xl font-extrabold text-theme-ink">
                      {activeProof.skill}
                    </h2>
                    <p className="mt-0.5 text-xs text-theme-body">
                      {activeProof.challenge} · {activeProof.level}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-3xl font-extrabold text-theme-cyan">
                      {activeProof.score}
                    </p>
                    <p className="text-[10px] font-semibold uppercase text-theme-muted">/100</p>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  {activeProof.rubric.map((r) => (
                    <div key={r.label}>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="font-medium text-theme-body">{r.label}</span>
                        <span className="font-mono font-semibold text-theme-ink">{r.val}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-theme-card">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${r.val}%`,
                            background: activeProof.pending
                              ? 'linear-gradient(90deg, var(--accent-primary), var(--accent-ai))'
                              : 'linear-gradient(90deg, var(--accent-primary), var(--accent-success))',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 border-t pt-3.5 text-xs" style={{ borderColor: 'var(--border-color)' }}>
                  <p className="flex items-center gap-1.5 font-semibold text-theme-ink">
                    {activeProof.pending ? (
                      <Clock className="h-3.5 w-3.5 text-theme-amber" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-theme-emerald" />
                    )}
                    {activeProof.verifier}
                  </p>
                  <p className="mt-1 text-theme-body">{activeProof.note}</p>
                </div>
              </div>
            </div>

            <Link to="/login" className="btn-secondary mt-4 w-full justify-center text-xs">
              Open Full Proof Profile <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Live Challenge Workspace Preview */}
          <div id="challenges" className="glass-card p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-theme-royal">
                  Live Challenge Workspace
                </span>
                <h2 className="mt-1 text-xl font-extrabold text-theme-ink">
                  Jump Into a Practical Task
                </h2>
              </div>
              <Link to={isAuthenticated ? '/challenges' : '/login'} className="text-xs font-semibold text-theme-cyan hover:underline">
                Browse all →
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {['All', 'Python', 'Web Development', 'Database Management', 'Artificial Intelligence'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    activeCategory === cat ? 'tone-royal' : 'tone-neutral'
                  }`}
                >
                  {cat === 'Database Management' ? 'SQL / DB' : cat === 'Artificial Intelligence' ? 'AI / ML' : cat}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {visibleChallenges.map((ch) => (
                <Link
                  key={ch.id}
                  to={isAuthenticated ? `/challenges/${ch.id}` : '/login'}
                  className="surface-inset flex flex-col justify-between p-4 transition-all hover:border-theme-cyan"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-theme-cyan">
                        {ch.category}
                      </span>
                      <StatusBadge label={ch.difficulty} showIcon={false} />
                    </div>
                    <h3 className="mt-2 text-sm font-bold leading-snug text-theme-ink">
                      {ch.title}
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {(ch.skills || []).slice(0, 3).map((sk) => (
                        <span key={sk.id} className="tone-neutral rounded px-1.5 py-0.5 text-[10px] font-medium">
                          {sk.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-theme-muted">
                      <Clock className="h-3 w-3" /> {ch.estimated_hours}h
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-theme-royal">
                      Attempt <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Modules */}
      <section
        id="modules"
        className="border-y py-16"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-extrabold text-theme-ink">
              Complete Verification Workspace
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="glass-card-hover p-5">
                  <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${item.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-theme-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-theme-body">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Instant Workspace Access */}
      <section id="demo" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="glass-card p-7" style={{ borderColor: 'var(--tone-cyan-border)' }}>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold text-theme-ink">Explore Every Role Workspace</h2>
              <p className="mt-1 text-sm text-theme-body">
                Launch immediately with preloaded Student, Mentor, or Admin accounts.
              </p>
            </div>
            <Link to="/login" className="btn-primary shrink-0">
              Launch Demo Sign In <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { role: 'Student', email: 'student@skillproof.demo', note: 'Challenges, Proof Cards & Matches', tone: 'text-theme-cyan' },
              { role: 'Mentor', email: 'mentor@skillproof.demo', note: 'Review Queue & Skill Verification', tone: 'text-theme-emerald' },
              { role: 'Admin', email: 'admin@skillproof.demo', note: 'Analytics, Users & Challenges', tone: 'text-theme-amber' },
            ].map((acc) => (
              <Link
                key={acc.email}
                to="/login"
                className="surface-inset p-4 transition-all hover:border-theme-cyan"
              >
                <p className={`text-xs font-bold uppercase tracking-wider ${acc.tone}`}>{acc.role}</p>
                <p className="mt-1 font-mono text-xs text-theme-ink">{acc.email}</p>
                <p className="mt-1 text-xs text-theme-body">{acc.note}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <footer
        className="border-t py-8"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-theme-muted sm:flex-row sm:px-6 lg:px-8">
          <span>
            © 2026 <strong className="text-theme-ink">SkillProof AI</strong> · Powered by Quantum Rockers
          </span>
          <div className="flex items-center gap-5">
            <a href={API_DOCS_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-theme-cyan">
              API Docs <ExternalLink className="h-3 w-3" />
            </a>
            <Link to="/login" className="hover:text-theme-cyan">Sign In</Link>
            <Link to="/register" className="hover:text-theme-cyan">Get Started</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
