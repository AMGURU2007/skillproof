import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  MapPin,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Info,
  BookmarkCheck,
  ArrowRight,
} from 'lucide-react';
import api, { getApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

export default function OpportunitiesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);

  const load = () => {
    setLoading(true);
    api
      .get('/opportunities/recommendations')
      .then((res) => {
        setItems(res.data.items || []);
        setExplanation(res.data.scoring_explanation || '');
      })
      .catch((err) => showToast(getApiError(err), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveInterest = async (opp) => {
    setApplyingId(opp.id);
    try {
      const res = await api.post(`/opportunities/${opp.id}/apply`, {
        note: `Interested based on ${opp.match_score}% competency match.`,
      });
      showToast(res.data.message, 'success');
      load();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setApplyingId(null);
    }
  };

  if (loading) return <LoadingSpinner fullHeight label="Matching opportunities to your skills..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-theme-ink sm:text-3xl">
          Opportunity Matching
        </h1>
        <p className="mt-1 text-sm text-theme-body">
          Internships and real-world projects ranked transparently against your demonstrated skills.
        </p>
      </div>

      {explanation && (
        <div className="tone-cyan flex items-start gap-2.5 rounded-xl p-3.5 text-xs">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{explanation}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {items.map((opp) => (
          <div key={opp.id} className="glass-card-hover flex flex-col justify-between p-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tone-royal rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                      {opp.opportunity_type}
                    </span>
                    {opp.is_demo_listing && (
                      <span className="tone-amber rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                        Demo Listing
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2.5 text-xl font-bold text-theme-ink">{opp.title}</h2>
                  <p className="mt-0.5 text-sm text-theme-body">{opp.organization}</p>
                </div>

                <div className="tone-emerald shrink-0 rounded-2xl px-3.5 py-2 text-center">
                  <p className="font-mono text-2xl font-extrabold">{opp.match_score}%</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider">Match</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-theme-muted">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {opp.location}
                </span>
                {opp.stipend_or_reward && (
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" /> {opp.stipend_or_reward}
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-theme-body">{opp.description}</p>
              <p className="mt-2 text-xs text-theme-body">
                <strong className="text-theme-ink">Eligibility:</strong> {opp.eligibility}
              </p>

              {/* Transparent Skill Match Breakdown */}
              <div className="surface-inset mt-4 space-y-2 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-theme-body">
                  {opp.match_explanation}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(opp.matched_skills || []).map((sk) => (
                    <span
                      key={sk.skill_id}
                      className="tone-emerald inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                    >
                      <CheckCircle2 className="h-3 w-3" /> {sk.name} ({sk.status})
                    </span>
                  ))}
                  {(opp.partial_skills || []).map((sk) => (
                    <span
                      key={sk.skill_id}
                      className="tone-amber inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                    >
                      <Clock className="h-3 w-3" /> {sk.name} (Under Review)
                    </span>
                  ))}
                  {(opp.missing_skills || []).map((sk) =>
                    sk.suggested_challenge_id ? (
                      <Link
                        key={sk.skill_id}
                        to={`/challenges/${sk.suggested_challenge_id}`}
                        title={`Prove ${sk.name}: ${sk.suggested_challenge_title}`}
                        className="tone-coral inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-transform hover:scale-[1.03]"
                      >
                        <AlertTriangle className="h-3 w-3" /> Prove {sk.name}
                        <ArrowRight className="h-2.5 w-2.5" />
                      </Link>
                    ) : (
                      <span
                        key={sk.skill_id}
                        className="tone-coral inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                      >
                        <AlertTriangle className="h-3 w-3" /> {sk.name} (Missing)
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>

            <div
              className="mt-5 flex items-center justify-between gap-3 border-t pt-4"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <span className="text-[11px] text-theme-muted">
                Match scores guide discovery — not a hiring guarantee.
              </span>
              {opp.has_applied ? (
                <span className="tone-emerald inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold">
                  <BookmarkCheck className="h-4 w-4" /> {opp.application_status}
                </span>
              ) : (
                <button
                  onClick={() => handleSaveInterest(opp)}
                  disabled={applyingId === opp.id}
                  className="btn-primary shrink-0 text-xs"
                >
                  {applyingId === opp.id ? 'Saving...' : 'Save Demo Interest'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
