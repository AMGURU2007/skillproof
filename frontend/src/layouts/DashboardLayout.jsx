import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Code2,
  Send,
  ShieldCheck,
  Target,
  Briefcase,
  UserCircle2,
  Users,
  ClipboardCheck,
  FolderKanban,
  FolderPlus,
  Tags,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import ThemeSwitcher from '../components/ThemeSwitcher';
import BrandLogo from '../components/BrandLogo';
import { API_DOCS_URL } from '../services/api';

const NAV_BY_ROLE = {
  student: [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/challenges', label: 'Challenges', icon: Code2 },
    { to: '/projects', label: 'Projects', icon: FolderPlus },
    { to: '/submissions', label: 'My Submissions', icon: Send },
    { to: '/skills', label: 'Skill Profile', icon: ShieldCheck },
    { to: '/skill-gaps', label: 'Skill Gap Analyzer', icon: Target },
    { to: '/opportunities', label: 'Opportunities', icon: Briefcase },
    { to: '/profile', label: 'Profile Settings', icon: UserCircle2 },
  ],
  mentor: [
    { to: '/mentor/dashboard', label: 'Mentor Dashboard', icon: LayoutDashboard },
    { to: '/mentor/reviews', label: 'Submission Reviews', icon: ClipboardCheck },
    { to: '/mentor/students', label: 'Students Progress', icon: Users },
    { to: '/challenges', label: 'Challenge Library', icon: Code2 },
    { to: '/projects', label: 'Projects', icon: FolderPlus },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Manage Users', icon: Users },
    { to: '/admin/challenges', label: 'Manage Challenges', icon: FolderKanban },
    { to: '/projects', label: 'Projects', icon: FolderPlus },
    { to: '/admin/opportunities', label: 'Opportunities', icon: Briefcase },
    { to: '/admin/categories', label: 'Skills & Categories', icon: Tags },
    { to: '/mentor/reviews', label: 'All Submissions', icon: ClipboardCheck },
  ],
};

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.student;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div
        className="flex items-center justify-between border-b px-5 py-5"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <Link to="/" className="flex items-center">
          <BrandLogo variant="compact" />
        </Link>
        <button
          className="rounded-lg p-1 text-theme-muted hover:bg-theme-elevated hover:text-theme-ink lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-theme-muted">
          Workspace
        </p>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to.endsWith('/dashboard')}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `nav-pill ${isActive ? 'nav-pill-active' : 'nav-pill-inactive'}`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Mobile theme switcher inside drawer */}
        <div
          className="mt-6 border-t px-1 pt-5 lg:hidden"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-widest text-theme-muted">
            Appearance
          </p>
          <ThemeSwitcher showLabels className="w-full" />
        </div>
      </div>

      <div className="border-t p-4" style={{ borderColor: 'var(--border-color)' }}>
        <div className="surface-inset mb-3 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-theme-ink">{user?.full_name}</p>
            <StatusBadge label={user?.role} showIcon={false} />
          </div>
          <p className="mt-1 truncate text-xs text-theme-body">{user?.email}</p>
          {user?.is_demo && (
            <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-theme-amber">
              Demo Account
            </p>
          )}
        </div>
        <button
          onClick={handleLogout}
          className="btn-danger w-full justify-center py-2 text-sm"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-theme-main text-theme-ink">
      {/* Desktop Sidebar */}
      <aside
        className="sticky top-0 hidden h-screen w-64 shrink-0 border-r lg:block"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 backdrop-blur-sm"
            style={{ backgroundColor: 'var(--overlay-bg)' }}
            onClick={() => setSidebarOpen(false)}
          />
          <aside
            className="relative z-50 h-full w-64 border-r shadow-elevated"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-30 flex h-16 items-center justify-between border-b px-4 backdrop-blur-md lg:px-8"
          style={{
            backgroundColor: 'var(--glass-nav-bg)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              className="btn-secondary p-2 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-theme-body sm:flex">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--accent-success)' }}
              />
              <span>Evidence-First Skill Verification Platform</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>
            <a
              href={API_DOCS_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary hidden py-1.5 px-3 text-xs md:inline-flex"
            >
              API Docs
            </a>
            <span className="tone-cyan hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-flex">
              Live Workspace
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}
