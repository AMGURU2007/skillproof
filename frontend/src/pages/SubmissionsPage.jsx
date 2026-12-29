import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, ArrowRight, ExternalLink, Code2 } from 'lucide-react';
import api, { getApiError } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function SubmissionsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/submissions')
      .then((res) => setItems(res.data.items || []))
      .catch((err) => setError(getApiError(err, 'Failed to load submissions.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? items : items.filter((s) => s.status === filter);

  if (loading) return <LoadingSpinner fullHeight label="Loading your submissions..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">My Submissions</h1>
          <p className="mt-1 text-sm text-theme-body">
            Track assessment statuses from Draft and Preliminary Check through Mentor Verification.
          </p>
        </div>
        <Link to="/challenges" className="btn-primary">
          <Code2 className="h-4 w-4" /> New Submission
        </Link>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2">
        {['all', 'Draft', 'Submitted', 'Under Review', 'Evaluated', 'Revision Requested', 'Verified'].map(
          (st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                filter === st ? 'tone-cyan' : 'tone-neutral hover:opacity-85'
              }`}
            >
              {st === 'all' ? `All (${items.length})` : st}
            </button>
          )
        )}
      </div>

      {error ? (
        <EmptyState icon={Send} title="Error" description={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No submissions in this view"
          description="Attempt a practical challenge to generate evidence-linked submissions."
          action={<Link to="/challenges" className="btn-primary">Browse Challenges</Link>}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <Link
              key={s.id}
              to={`/submissions/${s.id}`}
              className="glass-card-hover flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-theme-cyan">
                    {s.challenge_category}
                  </span>
                  <StatusBadge label={s.status} />
                </div>
                <h2 className="mt-1.5 truncate text-base font-bold text-theme-ink">
                  {s.title || s.challenge_title}
                </h2>
                <p className="mt-0.5 text-xs text-theme-body">Challenge: {s.challenge_title}</p>
                {s.repo_url && (
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-theme-muted">
                    <ExternalLink className="h-3 w-3" /> Repo attached
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-4">
                {s.overall_score !== null && s.overall_score !== undefined ? (
                  <div className="text-right">
                    <p className="font-mono text-2xl font-bold text-theme-cyan">
                      {s.overall_score}
                      <span className="text-xs text-theme-muted">/100</span>
                    </p>
                    <p className="text-[11px] text-theme-muted">
                      {s.status === 'Verified' ? 'Verified Score' : 'Preliminary'}
                    </p>
                  </div>
                ) : (
                  <span className="text-xs text-theme-muted">Not scored</span>
                )}
                <ArrowRight className="h-5 w-5 text-theme-muted" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
