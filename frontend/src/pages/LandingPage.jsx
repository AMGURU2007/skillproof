import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  ClipboardCheck,
  ShieldCheck,
  FileBadge2,
  Briefcase,
  Play,
  ExternalLink,
  Menu,
  X,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getHomePathForRole } from '../routes/ProtectedRoute';
import ThemeSwitcher from '../components/ThemeSwitcher';
import BrandLogo from '../components/BrandLogo';
import ModuleExplainerModal from '../components/ModuleExplainerModal';
import { API_DOCS_URL } from '../services/api';

const VIDEO_URL =
  import.meta.env.VITE_EXPLAINER_VIDEO_URL || '/videos/skillproof-explainer.mp4';
const POSTER_URL = '/videos/skillproof-poster.png';
const CAPTIONS_URL = '/videos/skillproof-explainer.vtt';

const PLATFORM_MODULES = [
  {
    title: 'Practical Challenges',
    shortTitle: 'Challenges',
    desc: 'Hands-on Python, Web, SQL, AI, and UI/UX tasks with clear deliverables and rubrics.',
    fullDesc:
      'Pick real-world challenges organized by skill category and difficulty. Open any task to read full instructions, inspect its weighted rubric, save drafts, and submit your walkthrough alongside a GitHub repository or live demo link.',
    highlights: [
      'Filter by category (Python, Web, SQL, AI, Data, UI/UX), difficulty, and status',
      'Inspect starter tips, expected deliverables, and rubric weights before submitting',
      'Save work as Draft or submit directly for instant preliminary scoring',
      'Safe URL validation with zero arbitrary code execution on the server',
    ],
    breakdownTitle: 'Challenge Coverage',
    breakdown: [
      { value: '8+', label: 'Skill Categories' },
      { value: '3 Levels', label: 'Beginner to Advanced' },
    ],
    previewImage: '/explainers/challenges.png',
    icon: Code2,
    tone: 'tone-cyan',
    to: '/challenges',
  },
  {
    title: 'Weighted Evaluation',
    shortTitle: 'Evaluation',
    desc: 'Instant preliminary scoring across 6 transparent criteria with strengths and tips.',
    fullDesc:
      'Every submitted challenge runs through a transparent, deterministic 6-criterion evaluation engine (with optional LLM feedback via API key). See your exact score out of 100, interactive criterion bar chart, strengths, and concrete next improvements.',
    highlights: [
      'Weighted bar chart and full rubric rationale table for every criterion',
      'Clearly labelled Preliminary score — never falsely marked Verified',
      'Optional AI-assisted feedback enabled simply by configuring AI_API_KEY',
      'Full evaluation audit history preserved across revisions and re-submissions',
    ],
    breakdownTitle: 'Scoring Weights (Total 100%)',
    breakdown: [
      { value: '30% / 25%', label: 'Correctness / Problem-Solving' },
      { value: '20% / 25%', label: 'Quality / Other Criteria' },
    ],
    previewImage: '/explainers/evaluation.png',
    icon: ClipboardCheck,
    tone: 'tone-ai',
    to: '/submissions',
  },
  {
    title: 'Mentor Verification',
    shortTitle: 'Verification',
    desc: 'Dedicated evaluator queue to inspect project links, give feedback, and verify skills.',
    fullDesc:
      'Evaluators review pending student submissions side-by-side with submitted code snippets, GitHub repositories, and live demo URLs. Adjust all six rubric sliders with real-time weighted scoring, leave feedback, and promote linked skills to Verified.',
    highlights: [
      'Filterable pending queue highlighting Evaluated and Under Review work',
      'Live weighted score calculator updated instantly as sliders move',
      'Approve & Verify Skills, Request Revision, Keep Under Review, or Reject',
      'Student progress directory tracking verified vs. demonstrated skills',
    ],
    breakdownTitle: 'Verification States',
    breakdown: [
      { value: 'Human', label: 'Required for Verified' },
      { value: 'Live Sync', label: 'Updates Student Profile' },
    ],
    previewImage: '/explainers/mentor.png',
    icon: ShieldCheck,
    tone: 'tone-emerald',
    to: '/mentor/dashboard',
  },
  {
    title: 'Evidence-Linked Profile',
    shortTitle: 'Skill Profile',
    desc: 'Interactive radar chart and clickable Skill Proof Cards backed by real submissions.',
    fullDesc:
      'Every competency on your Skill Profile is permanently connected to real submitted proof. Click any Skill Proof Card to open the slide-over Proof Drawer displaying the linked challenge, verified score, project URL, and mentor feedback note.',
    highlights: [
      'Interactive Skill Competency Radar Chart adapting to Light & Dark modes',
      'Filter skills by Verified, Demonstrated (preliminary), or Under Review',
      'Slide-over Proof Drawer with direct links to rubrics and GitHub repos',
      'Proficiency levels calculated from averaged evidence scores',
    ],
    breakdownTitle: 'Proof Statuses',
    breakdown: [
      { value: 'Verified', label: 'Mentor Approved' },
      { value: 'Proof Trail', label: 'Linked to Real Work' },
    ],
    previewImage: '/explainers/profile.png',
    icon: FileBadge2,
    tone: 'tone-royal',
    to: '/skills',
  },
  {
    title: 'Opportunity Matcher',
    shortTitle: 'Opportunities',
    desc: 'Match percentages for internships & projects with 1-click Prove Missing Skill links.',
    fullDesc:
      'SkillProof AI transparently calculates your match score for internships and real projects using your verified and demonstrated skills. Click any missing skill badge to jump directly to the exact challenge that proves it.',
    highlights: [
      'Transparent formula: Verified 100%, Demonstrated 85%, Under Review 45%',
      'Mandatory competencies weighted 1.5x for accurate role ranking',
      '1-click Prove Missing Skill button opens the matching practical challenge',
      'Paired with the Skill-Gap Analyzer for target role readiness %',
    ],
    breakdownTitle: 'Match Weighting',
    breakdown: [
      { value: '100%', label: 'Verified Skill Weight' },
      { value: '1-Click', label: 'Prove Missing Skill' },
    ],
    previewImage: '/explainers/opportunities.png',
    icon: Briefcase,
    tone: 'tone-amber',
    to: '/opportunities',
  },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeModuleIdx, setActiveModuleIdx] = useState(null);
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-theme-main text-theme-ink">
      {/* 1. Top Navigation Bar + Live Scroll Progress */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--glass-nav-bg)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div
          className="h-[2px] transition-all duration-150"
          style={{
            width: `${scrollPct}%`,
            background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary), var(--accent-ai))',
          }}
        />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center">
            <BrandLogo variant="compact" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-theme-body lg:flex">
            <a href="#walkthrough" className="transition-colors hover:text-theme-cyan">Walkthrough</a>
            <a href="#modules" className="transition-colors hover:text-theme-cyan">Modules</a>
            <a href="#mobile-app" className="transition-colors hover:text-theme-cyan">Mobile App</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>
            <div className="hidden items-center gap-2 md:flex">
              {isAuthenticated ? (
                <Link to={getHomePathForRole(user?.role)} className="btn-primary py-2">
                  Go to Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary py-2 px-4">
                    Sign In
                  </Link>
                  <Link to="/register" className="btn-primary py-2 px-4">
                    Create Account
                  </Link>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="btn-secondary p-2 md:hidden"
              aria-label="Toggle menu"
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
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            <div className="mb-3 flex flex-col gap-1 text-sm font-medium text-theme-body">
              <a href="#walkthrough" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-theme-elevated">Walkthrough</a>
              <a href="#modules" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-theme-elevated">Modules</a>
              <a href="#mobile-app" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-theme-elevated">Mobile App</a>
            </div>
            <div className="mb-4 border-t pt-3" style={{ borderColor: 'var(--border-color)' }}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-theme-muted">
                Appearance
              </p>
              <ThemeSwitcher showLabels className="w-full" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {isAuthenticated ? (
                <Link
                  to={getHomePathForRole(user?.role)}
                  onClick={() => setMenuOpen(false)}
                  className="btn-primary col-span-2 py-2.5"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary py-2.5">
                    Sign In
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary py-2.5">
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Anti-Gravity Hero Section */}
      <section className="relative overflow-hidden bg-grid-subtle bg-grid-pattern">
        {/* Soft GPU-accelerated floating spatial orbs */}
        <div
          aria-hidden="true"
          className="animate-orb-1 pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full blur-3xl"
          style={{ backgroundColor: 'var(--canvas-glow-1)' }}
        />
        <div
          aria-hidden="true"
          className="animate-orb-2 pointer-events-none absolute -right-24 top-28 h-80 w-80 rounded-full blur-3xl"
          style={{ backgroundColor: 'var(--canvas-glow-3)' }}
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-10 text-center sm:px-6 lg:px-8 lg:pt-14">
          <div className="animate-float mb-6 flex justify-center">
            <BrandLogo variant="hero" />
          </div>

          <h1 className="mx-auto max-w-4xl text-3xl font-extrabold tracking-tight text-theme-ink sm:text-5xl">
            Prove Your Skills.{' '}
            <span className="text-gradient-brand sm:whitespace-nowrap">Unlock Your Future.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-theme-body sm:text-lg">
            Complete hands-on challenges, earn weighted evaluations and mentor verification,
            build an evidence-linked skill profile, and match with real internships and projects.
          </p>

          {/* 3. Centerpiece Explainer Video Player */}
          <div id="walkthrough" className="mx-auto mt-9 max-w-4xl scroll-mt-24">
            <div
              className="antigrav-card overflow-hidden rounded-3xl border p-2 sm:p-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                boxShadow: '0 14px 44px rgba(23, 32, 51, 0.08)',
              }}
            >
              <div
                className="relative aspect-video w-full overflow-hidden rounded-2xl border"
                style={{
                  backgroundColor: '#FAFBFD',
                  borderColor: 'var(--border-color)',
                }}
              >
                <video
                  controls
                  playsInline
                  preload="metadata"
                  poster={POSTER_URL}
                  className="h-full w-full object-cover"
                  aria-label="SkillProof AI Platform Walkthrough Video"
                >
                  <source src={VIDEO_URL} type="video/mp4" />
                  <track
                    kind="captions"
                    src={CAPTIONS_URL}
                    srcLang="en"
                    label="English Captions"
                  />
                  Your browser does not support HTML5 video playback.
                </video>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-2 pb-1 text-xs text-theme-body">
                <span className="inline-flex items-center gap-1.5 font-semibold text-theme-ink">
                  <Play className="h-3.5 w-3.5 text-theme-cyan" />
                  SkillProof AI Walkthrough · 1080p HD · 1:42
                </span>
                <span className="text-theme-muted">
                  Multi-angle tour · Highlighted controls · Captions included
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Platform Modules (Clicking Opens Live Explainer Modal!) */}
      <section id="modules" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-theme-cyan">
            <Sparkles className="h-3.5 w-3.5" /> Interactive Platform Modules
          </p>
          <h2 className="mt-1.5 text-2xl font-extrabold text-theme-ink sm:text-3xl">
            Everything in One Verification Workspace
          </h2>
          <p className="mt-2 text-sm text-theme-body">
            Click any module below to explore its live screen preview and full workflow explainer.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PLATFORM_MODULES.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={() => setActiveModuleIdx(idx)}
                className="glass-card antigrav-card flex flex-col justify-between p-5 text-left"
              >
                <div>
                  <div className={`mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl ${mod.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-theme-ink">{mod.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-theme-body">{mod.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-theme-royal">
                  Open Explainer <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Multi-Interface Strip (Web + Android / Expo Go) */}
      <section id="mobile-app" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-10 sm:px-6 lg:px-8">
        <div
          className="glass-card antigrav-card flex flex-col items-start justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-7"
          style={{ borderColor: 'var(--tone-royal-border)' }}
        >
          <div className="flex items-start gap-4">
            <div className="tone-royal flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
              <Smartphone className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-theme-royal">
                Web + Android App Ready
              </p>
              <h3 className="mt-0.5 text-lg font-extrabold text-theme-ink">
                Use SkillProof AI Anywhere with Expo Go & Android APK
              </h3>
              <p className="mt-1 text-xs text-theme-body">
                Same FastAPI backend, live Light/Dark/System themes, mobile challenge submissions, Proof Modal, and Mentor Review.
              </p>
            </div>
          </div>
          <Link to="/register" className="btn-secondary shrink-0 text-xs sm:text-sm">
            Launch Workspace <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 6. Bottom Auth Call-to-Action (Matching Top Navbar) */}
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-2 sm:px-6 lg:px-8">
        <div
          className="glass-card p-8 text-center sm:p-10"
          style={{
            borderColor: 'var(--tone-cyan-border)',
            background: 'linear-gradient(135deg, var(--bg-card) 45%, var(--bg-secondary))',
          }}
        >
          <h2 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">
            Ready to Start Building Verified Proof?
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-theme-body">
            Create your free account or sign in to explore Student, Mentor, and Admin workspaces.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to={isAuthenticated ? getHomePathForRole(user?.role) : '/register'}
              className="btn-primary px-7 py-3 text-base"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!isAuthenticated && (
              <Link to="/login" className="btn-secondary px-7 py-3 text-base">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="border-t py-7"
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
            <a
              href={API_DOCS_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-theme-cyan"
            >
              API Docs <ExternalLink className="h-3 w-3" />
            </a>
            <Link to="/login" className="hover:text-theme-cyan">Sign In</Link>
            <Link to="/register" className="hover:text-theme-cyan">Create Account</Link>
          </div>
        </div>
      </footer>

      {/* Interactive Module Explainer Modal */}
      <ModuleExplainerModal
        modules={PLATFORM_MODULES}
        activeIndex={activeModuleIdx}
        onSelectIndex={setActiveModuleIdx}
        onClose={() => setActiveModuleIdx(null)}
        isAuthenticated={isAuthenticated}
      />
    </div>
  );
}
