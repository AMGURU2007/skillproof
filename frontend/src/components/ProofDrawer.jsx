import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  ShieldCheck,
  ExternalLink,
  ArrowRight,
  Award,
  FileBadge2,
} from 'lucide-react';
import StatusBadge from './StatusBadge';

/**
 * Evidence-Linked Skill Proof Slide-Over Drawer.
 * Opens when a student clicks any Skill Proof Card to inspect its exact
 * challenges, scores, artifact URLs, and mentor verification notes.
 */
export default function ProofDrawer({ skill, onClose }) {
  useEffect(() => {
    if (!skill) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [skill, onClose]);

  if (!skill) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end backdrop-blur-sm"
      style={{ backgroundColor: 'var(--overlay-bg)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Proof details for ${skill.skill_name}`}
    >
      <aside
        className="animate-fade-in flex h-full w-full max-w-lg flex-col border-l shadow-elevated"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-start justify-between gap-4 border-b p-6"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-theme-cyan">
                {skill.category}
              </span>
              <StatusBadge label={skill.status} />
            </div>
            <h2 className="mt-2 text-2xl font-extrabold text-theme-ink">{skill.skill_name}</h2>
            <p className="mt-1 text-xs text-theme-body">
              Evidence-Linked Skill Proof · {skill.evidence_count} linked artifact
              {skill.evidence_count === 1 ? '' : 's'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-theme-muted transition-colors hover:bg-theme-elevated hover:text-theme-ink"
            aria-label="Close proof drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Score Card */}
          <div
            className="surface-inset flex items-center justify-between gap-4 p-5"
            style={{
              borderColor:
                skill.status === 'Verified'
                  ? 'var(--tone-emerald-border)'
                  : 'var(--tone-cyan-border)',
            }}
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-theme-body">
                Proficiency Level
              </p>
              <p className="mt-1 flex items-center gap-2 text-lg font-bold text-theme-ink">
                <Award className="h-5 w-5 text-theme-amber" />
                {skill.proficiency_level}
              </p>
              {skill.verified_by_name && (
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-theme-emerald">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified by {skill.verified_by_name}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="font-mono text-4xl font-extrabold text-theme-cyan">
                {skill.proficiency_score}
              </p>
              <p className="text-xs text-theme-muted">out of 100</p>
            </div>
          </div>

          {skill.mentor_note && (
            <div className="tone-emerald rounded-xl p-4 text-xs leading-relaxed">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-wider">
                Mentor Verification Note
              </p>
              <p className="text-theme-ink">{skill.mentor_note}</p>
            </div>
          )}

          {/* Evidence Trail */}
          <div>
            <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-theme-body">
              <FileBadge2 className="h-4 w-4 text-theme-cyan" /> Supporting Proof Trail
            </p>
            <div className="space-y-3">
              {(skill.evidence || []).map((ev) => (
                <div key={ev.id} className="surface-inset p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-theme-ink">{ev.title}</p>
                    <StatusBadge label={ev.status} />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-theme-body">{ev.summary}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs" style={{ borderColor: 'var(--border-color)' }}>
                    <span className="font-mono font-semibold text-theme-cyan">
                      Score: {ev.score}/100
                    </span>
                    <div className="flex items-center gap-3">
                      {ev.artifact_url && (
                        <a
                          href={ev.artifact_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-theme-body hover:text-theme-ink"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Project Link
                        </a>
                      )}
                      <Link
                        to={`/submissions/${ev.submission_id}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-1 font-semibold text-theme-royal hover:underline"
                      >
                        Full Rubric <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between border-t p-4"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <span className="text-[11px] text-theme-muted">
            Verified only after human mentor review.
          </span>
          <button onClick={onClose} className="btn-secondary py-2 text-xs">
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
