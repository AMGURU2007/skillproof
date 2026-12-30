import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FolderPlus,
  Plus,
  Search,
  ExternalLink,
  GitBranch,
  FileText,
  Pencil,
  Trash2,
  ShieldCheck,
  Lock,
  Globe,
  X,
  MessageSquare,
  Layers,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const PROJECT_CATEGORIES = [
  'Web Development',
  'Python',
  'Artificial Intelligence',
  'Data Analysis',
  'Mobile App',
  'Database Management',
  'UI/UX Design',
  'Programming',
];

const EMPTY_FORM = {
  title: '',
  category: 'Web Development',
  description: '',
  tech_stack: [],
  repo_url: '',
  demo_url: '',
  documentation_url: '',
  skill_ids: [],
  is_public: true,
};

export default function ProjectsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState(PROJECT_CATEGORIES);
  const [loading, setLoading] = useState(true);

  const [scope, setScope] = useState(user?.role === 'student' ? 'mine' : 'all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [techInput, setTechInput] = useState('');
  const [saving, setSaving] = useState(false);

  // Mentor/Admin review modal state
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('Verified');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const [deletingId, setDeletingId] = useState(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = { scope };
      if (categoryFilter !== 'All') params.category = categoryFilter;
      if (search.trim()) params.search = search.trim();
      const res = await api.get('/projects', { params });
      setProjects(res.data.items || []);
      const merged = Array.from(
        new Set([...PROJECT_CATEGORIES, ...(res.data.categories || [])])
      ).sort();
      setCategories(merged);
    } catch (err) {
      showToast(getApiError(err, 'Unable to load projects.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [scope, categoryFilter, search, showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    api
      .get('/skills')
      .then((res) => setSkills(res.data.items || res.data || []))
      .catch(() => {});
  }, []);

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(EMPTY_FORM);
    setTechInput('');
    setModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setForm({
      title: project.title || '',
      category: project.category || 'Web Development',
      description: project.description || '',
      tech_stack: project.tech_stack || [],
      repo_url: project.repo_url || '',
      demo_url: project.demo_url || '',
      documentation_url: project.documentation_url || '',
      skill_ids: (project.skills || []).map((s) => s.id),
      is_public: project.is_public !== false,
    });
    setTechInput('');
    setModalOpen(true);
  };

  const addTechTags = (raw) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setForm((prev) => {
      const existingLower = new Set(prev.tech_stack.map((t) => t.toLowerCase()));
      const additions = [];
      for (const p of parts) {
        if (!existingLower.has(p.toLowerCase())) {
          existingLower.add(p.toLowerCase());
          additions.push(p.slice(0, 40));
        }
      }
      return { ...prev, tech_stack: [...prev.tech_stack, ...additions].slice(0, 20) };
    });
    setTechInput('');
  };

  const removeTechTag = (tag) => {
    setForm((prev) => ({
      ...prev,
      tech_stack: prev.tech_stack.filter((t) => t !== tag),
    }));
  };

  const toggleSkill = (skillId) => {
    setForm((prev) => ({
      ...prev,
      skill_ids: prev.skill_ids.includes(skillId)
        ? prev.skill_ids.filter((id) => id !== skillId)
        : [...prev.skill_ids, skillId],
    }));
  };

  const handleSaveProject = async (saveAsDraft) => {
    if (form.title.trim().length < 3) {
      showToast('Project title must be at least 3 characters.', 'error');
      return;
    }
    if (form.description.trim().length < 15) {
      showToast('Project description must be at least 15 characters.', 'error');
      return;
    }

    const pendingTags = techInput.trim()
      ? techInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
    const finalTechStack = Array.from(new Set([...form.tech_stack, ...pendingTags])).slice(0, 20);

    const payload = {
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      tech_stack: finalTechStack,
      repo_url: form.repo_url.trim() || null,
      demo_url: form.demo_url.trim() || null,
      documentation_url: form.documentation_url.trim() || null,
      skill_ids: form.skill_ids,
      is_public: form.is_public,
      save_as_draft: saveAsDraft,
    };

    setSaving(true);
    try {
      if (editingProject) {
        await api.put(`/projects/${editingProject.id}`, payload);
        showToast(
          saveAsDraft ? 'Project saved as draft.' : 'Project updated and submitted for review.',
          'success'
        );
      } else {
        await api.post('/projects', payload);
        showToast(
          saveAsDraft
            ? 'Project draft created.'
            : 'Project created! Pending mentor review for verification.',
          'success'
        );
      }
      setModalOpen(false);
      setTechInput('');
      await loadProjects();
    } catch (err) {
      showToast(getApiError(err, 'Could not save project.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete project "${project.title}"? This action cannot be undone.`)) {
      return;
    }
    setDeletingId(project.id);
    try {
      await api.delete(`/projects/${project.id}`);
      showToast('Project deleted.', 'success');
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
    } catch (err) {
      showToast(getApiError(err, 'Could not delete project.'), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const openReviewModal = (project) => {
    setReviewTarget(project);
    setReviewStatus(project.status === 'Verified' ? 'Verified' : 'Verified');
    setReviewFeedback(project.mentor_feedback || '');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    if (reviewFeedback.trim().length < 5) {
      showToast('Please provide brief feedback (at least 5 characters).', 'error');
      return;
    }
    setReviewing(true);
    try {
      await api.put(`/projects/${reviewTarget.id}/review`, {
        status: reviewStatus,
        mentor_feedback: reviewFeedback.trim(),
      });
      showToast(`Project marked as ${reviewStatus}.`, 'success');
      setReviewTarget(null);
      await loadProjects();
    } catch (err) {
      showToast(getApiError(err, 'Could not submit review.'), 'error');
    } finally {
      setReviewing(false);
    }
  };

  const summary = useMemo(() => {
    const verified = projects.filter((p) => p.status === 'Verified').length;
    const submitted = projects.filter((p) => p.status === 'Submitted' || p.status === 'Under Review').length;
    return { total: projects.length, verified, submitted };
  }, [projects]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div
        className="glass-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
        style={{
          borderColor: 'var(--tone-cyan-border)',
          background: 'linear-gradient(125deg, var(--bg-card) 60%, var(--tone-royal-bg))',
        }}
      >
        <div>
          <span className="tone-royal mb-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
            <Layers className="h-3.5 w-3.5" /> Project Showcase
          </span>
          <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">Projects</h1>
          <p className="mt-1 text-sm text-theme-body">
            Create, link skills, and publish projects for mentor verification.
          </p>
        </div>
        <button onClick={openCreateModal} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" /> Create Project
        </button>
      </div>

      {/* Filters & Summary Strip */}
      <div className="glass-card flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScope('mine')}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
              scope === 'mine' ? 'tone-cyan' : 'bg-theme-elevated text-theme-body hover:text-theme-ink'
            }`}
          >
            My Projects
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
              scope === 'all' ? 'tone-cyan' : 'bg-theme-elevated text-theme-body hover:text-theme-ink'
            }`}
          >
            All Projects
          </button>
          <span className="mx-1 hidden h-5 w-px lg:inline-block" style={{ backgroundColor: 'var(--border-color)' }} />
          <span className="text-xs text-theme-muted">
            <strong className="text-theme-ink">{summary.total}</strong> total ·{' '}
            <strong className="text-theme-emerald">{summary.verified}</strong> verified ·{' '}
            <strong className="text-theme-amber">{summary.submitted}</strong> pending
          </span>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-theme-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="input-field py-2 pl-9 text-sm sm:w-56"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field py-2 text-sm sm:w-48"
            aria-label="Filter projects by category"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Project List */}
      {loading ? (
        <LoadingSpinner fullHeight label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderPlus}
          title={scope === 'mine' ? 'No projects yet' : 'No matching projects'}
          description={
            scope === 'mine'
              ? 'Create your first project to showcase code, live demos, and linked skills.'
              : 'Try adjusting your category filter or search query, or create a new project.'
          }
          action={
            <button onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" /> Create Project
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((project) => (
            <div key={project.id} className="glass-card glass-card-hover flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tone-neutral rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                        {project.category}
                      </span>
                      <StatusBadge label={project.status} />
                      <span
                        className="inline-flex items-center gap-1 text-[11px] text-theme-muted"
                        title={project.is_public ? 'Public project' : 'Private project'}
                      >
                        {project.is_public ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {project.is_public ? 'Public' : 'Private'}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-lg font-bold text-theme-ink">{project.title}</h2>
                    <p className="mt-0.5 text-xs text-theme-muted">
                      by <strong className="text-theme-body">{project.owner_name}</strong>
                      {project.verified_by_name && (
                        <>
                          {' '}
                          · Verified by <strong className="text-theme-emerald">{project.verified_by_name}</strong>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-theme-body">
                  {project.description}
                </p>

                {/* Tech Stack */}
                {project.tech_stack?.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {project.tech_stack.map((tech) => (
                      <span key={tech} className="tone-cyan rounded-md px-2 py-0.5 text-[11px] font-medium">
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                {/* Linked Skills */}
                {project.skills?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {project.skills.map((sk) => (
                      <span key={sk.id} className="tone-ai rounded-md px-2 py-0.5 text-[11px] font-medium">
                        {sk.name}
                      </span>
                    ))}
                  </div>
                )}

                {/* External Links */}
                {(project.repo_url || project.demo_url || project.documentation_url) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {project.repo_url && (
                      <a
                        href={project.repo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="surface-inset inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-theme-ink transition-colors hover:text-theme-cyan"
                      >
                        <GitBranch className="h-3.5 w-3.5" /> Repository
                      </a>
                    )}
                    {project.demo_url && (
                      <a
                        href={project.demo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="surface-inset inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-theme-ink transition-colors hover:text-theme-cyan"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                      </a>
                    )}
                    {project.documentation_url && (
                      <a
                        href={project.documentation_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="surface-inset inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-theme-ink transition-colors hover:text-theme-cyan"
                      >
                        <FileText className="h-3.5 w-3.5" /> Docs
                      </a>
                    )}
                  </div>
                )}

                {/* Mentor Feedback */}
                {project.mentor_feedback && (
                  <div
                    className="mt-4 rounded-xl border p-3 text-xs"
                    style={{
                      borderColor:
                        project.status === 'Verified'
                          ? 'var(--tone-emerald-border)'
                          : 'var(--tone-amber-border)',
                      backgroundColor:
                        project.status === 'Verified' ? 'var(--tone-emerald-bg)' : 'var(--tone-amber-bg)',
                    }}
                  >
                    <p className="mb-1 inline-flex items-center gap-1.5 font-semibold text-theme-ink">
                      <MessageSquare className="h-3.5 w-3.5" /> Mentor Feedback
                    </p>
                    <p className="text-theme-body">{project.mentor_feedback}</p>
                  </div>
                )}
              </div>

              {/* Action Row */}
              {(project.can_edit || project.can_review) && (
                <div
                  className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t pt-3.5"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  {project.can_review && (
                    <button
                      type="button"
                      onClick={() => openReviewModal(project)}
                      className="btn-success px-3 py-1.5 text-xs"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />{' '}
                      {project.status === 'Verified' ? 'Update Review' : 'Review & Verify'}
                    </button>
                  )}
                  {project.can_edit && (project.status !== 'Verified' || user?.role === 'admin') && (
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                  )}
                  {project.can_edit && (
                    <button
                      type="button"
                      disabled={deletingId === project.id}
                      onClick={() => handleDelete(project)}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingProject ? 'Edit Project' : 'Create New Project'}
        subtitle="Published projects enter Submitted status and require mentor review to become Verified."
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text" htmlFor="project-title">
                Project Title *
              </label>
              <input
                id="project-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Smart Campus Expense Tracker"
                className="input-field"
                maxLength={200}
              />
            </div>

            <div>
              <label className="label-text" htmlFor="project-category">
                Category *
              </label>
              <select
                id="project-category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="input-field"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <label className="surface-inset flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                <span className="flex items-center gap-2 font-medium text-theme-ink">
                  {form.is_public ? (
                    <Globe className="h-4 w-4 text-theme-cyan" />
                  ) : (
                    <Lock className="h-4 w-4 text-theme-muted" />
                  )}
                  Public Showcase
                </span>
                <input
                  type="checkbox"
                  checked={form.is_public}
                  onChange={(e) => setForm((p) => ({ ...p, is_public: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="label-text" htmlFor="project-description">
              Description *
            </label>
            <textarea
              id="project-description"
              rows={4}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Describe what you built, architecture decisions, and key features..."
              className="input-field resize-y"
              maxLength={5000}
            />
          </div>

          {/* Tech Stack */}
          <div>
            <label className="label-text" htmlFor="project-tech">
              Tech Stack (press Enter or comma to add)
            </label>
            <div className="flex gap-2">
              <input
                id="project-tech"
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addTechTags(techInput);
                  }
                }}
                placeholder="React, FastAPI, PostgreSQL"
                className="input-field flex-1"
              />
              <button
                type="button"
                onClick={() => addTechTags(techInput)}
                className="btn-secondary shrink-0 px-3.5 text-xs"
              >
                Add
              </button>
            </div>
            {form.tech_stack.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {form.tech_stack.map((tag) => (
                  <span
                    key={tag}
                    className="tone-cyan inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTechTag(tag)}
                      className="rounded-full p-0.5 hover:opacity-75"
                      aria-label={`Remove ${tag}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* URLs */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text" htmlFor="project-repo">
                GitHub / Repo URL
              </label>
              <input
                id="project-repo"
                type="url"
                value={form.repo_url}
                onChange={(e) => setForm((p) => ({ ...p, repo_url: e.target.value }))}
                placeholder="https://github.com/..."
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text" htmlFor="project-demo">
                Live Demo URL
              </label>
              <input
                id="project-demo"
                type="url"
                value={form.demo_url}
                onChange={(e) => setForm((p) => ({ ...p, demo_url: e.target.value }))}
                placeholder="https://..."
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text" htmlFor="project-docs">
                Docs / Slides URL
              </label>
              <input
                id="project-docs"
                type="url"
                value={form.documentation_url}
                onChange={(e) => setForm((p) => ({ ...p, documentation_url: e.target.value }))}
                placeholder="https://..."
                className="input-field"
              />
            </div>
          </div>

          {/* Linked Skills */}
          {skills.length > 0 && (
            <div>
              <p className="label-text">Link Demonstrated Skills</p>
              <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border p-2.5" style={{ borderColor: 'var(--border-color)' }}>
                {skills.map((sk) => {
                  const selected = form.skill_ids.includes(sk.id);
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => toggleSkill(sk.id)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                        selected
                          ? 'tone-ai'
                          : 'bg-theme-elevated text-theme-body hover:text-theme-ink'
                      }`}
                    >
                      {sk.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div
            className="flex flex-wrap items-center justify-end gap-2.5 border-t pt-4"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveProject(true)}
              className="btn-secondary"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveProject(false)}
              className="btn-primary"
            >
              {saving ? 'Saving...' : editingProject ? 'Update & Submit' : 'Publish Project'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Mentor / Admin Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => !reviewing && setReviewTarget(null)}
        title={`Review Project: ${reviewTarget?.title || ''}`}
        subtitle="Verify project evidence or request revisions with clear feedback."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="label-text" htmlFor="review-status">
              Verification Decision
            </label>
            <select
              id="review-status"
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value)}
              className="input-field"
            >
              <option value="Verified">Verified</option>
              <option value="Under Review">Under Review</option>
              <option value="Revision Requested">Revision Requested</option>
            </select>
          </div>

          <div>
            <label className="label-text" htmlFor="review-feedback">
              Feedback *
            </label>
            <textarea
              id="review-feedback"
              rows={4}
              value={reviewFeedback}
              onChange={(e) => setReviewFeedback(e.target.value)}
              placeholder="Summarize code quality, implementation highlights, or requested changes..."
              className="input-field resize-y"
              required
            />
          </div>

          <div
            className="flex justify-end gap-2.5 border-t pt-4"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <button
              type="button"
              disabled={reviewing}
              onClick={() => setReviewTarget(null)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={reviewing} className="btn-success">
              {reviewing ? 'Submitting...' : 'Save Review'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
