import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, ArrowRight, Code2, Filter } from 'lucide-react';
import api, { getApiError } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (difficulty !== 'all') params.set('difficulty', difficulty);
    if (statusFilter !== 'all') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());

    api
      .get(`/challenges?${params.toString()}`)
      .then((res) => {
        setChallenges(res.data.items || []);
        if (res.data.categories?.length) setCategories(res.data.categories);
      })
      .catch((err) => setError(getApiError(err, 'Unable to load challenges.')))
      .finally(() => setLoading(false));
  }, [category, difficulty, statusFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">
            Practical Challenge Engine
          </h1>
          <p className="mt-1 text-sm text-theme-body">
            Pick a real-world challenge, submit inspectable evidence, and earn rubric-based evaluation.
          </p>
        </div>
        <span className="tone-neutral rounded-full px-3 py-1 text-xs font-semibold">
          {challenges.length} challenge{challenges.length === 1 ? '' : 's'} shown
        </span>
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-theme-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search challenges..."
              className="input-field pl-9"
            />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="input-field">
            <option value="all">All Difficulties</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field">
            <option value="all">All Statuses</option>
            <option value="Not Started">Not Started</option>
            <option value="Draft">Draft</option>
            <option value="Evaluated">Evaluated</option>
            <option value="Under Review">Under Review</option>
            <option value="Revision Requested">Revision Requested</option>
            <option value="Verified">Verified</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading practical challenges..." />
      ) : error ? (
        <EmptyState icon={Filter} title="Error loading challenges" description={error} />
      ) : challenges.length === 0 ? (
        <EmptyState
          icon={Code2}
          title="No matching challenges"
          description="Try resetting one of your filters or search terms."
          action={
            <button
              onClick={() => {
                setCategory('all');
                setDifficulty('all');
                setStatusFilter('all');
                setSearch('');
              }}
              className="btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {challenges.map((ch) => (
            <div key={ch.id} className="glass-card-hover flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-theme-cyan">
                    {ch.category}
                  </span>
                  <StatusBadge label={ch.difficulty} showIcon={false} />
                </div>
                <h2 className="mt-2.5 text-lg font-bold leading-snug text-theme-ink">{ch.title}</h2>
                <p className="mt-2 line-clamp-3 text-sm text-theme-body">{ch.description}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {ch.skills.map((sk) => (
                    <span
                      key={sk.id}
                      className="tone-neutral rounded-md px-2 py-0.5 text-[11px] font-medium"
                    >
                      {sk.name}
                    </span>
                  ))}
                </div>
              </div>

              <div
                className="mt-5 flex items-center justify-between border-t pt-4"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="flex items-center gap-3">
                  <StatusBadge label={ch.student_status} />
                  <span className="flex items-center gap-1 text-xs text-theme-muted">
                    <Clock className="h-3.5 w-3.5" /> {ch.estimated_hours}h
                  </span>
                </div>
                <Link
                  to={`/challenges/${ch.id}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-theme-royal hover:underline"
                >
                  Open <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
