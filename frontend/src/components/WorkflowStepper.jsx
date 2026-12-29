import React from 'react';
import {
  Code2,
  Send,
  ClipboardCheck,
  FileBadge2,
  ShieldCheck,
  Briefcase,
  ArrowRight,
  Check,
} from 'lucide-react';

const STEPS = [
  { key: 'challenge', label: 'Challenge', icon: Code2 },
  { key: 'has_submission', label: 'Submission', icon: Send },
  { key: 'has_evaluation', label: 'Evaluation', icon: ClipboardCheck },
  { key: 'has_evidence', label: 'Evidence', icon: FileBadge2 },
  { key: 'has_verified_skill', label: 'Verified Skill', icon: ShieldCheck },
  { key: 'has_matched_opportunity', label: 'Opportunity', icon: Briefcase },
];

export default function WorkflowStepper({ progress = {}, compact = false }) {
  return (
    <div className="glass-card p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-theme-cyan">
            Evidence-First Verification Loop
          </p>
          {!compact && (
            <p className="text-xs text-theme-body">
              Every verified skill connects directly back to real project evidence and mentor review.
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:justify-between">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const active = idx === 0 || Boolean(progress[step.key]);
          const isVerified = step.key === 'has_verified_skill' && active;
          const toneClass = isVerified ? 'tone-emerald' : active ? 'tone-cyan' : 'surface-inset text-theme-muted';

          return (
            <React.Fragment key={step.key}>
              <div
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition-all ${toneClass} ${
                  compact ? 'text-xs' : 'min-w-[125px] flex-1 text-xs'
                }`}
              >
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: active ? 'var(--bg-card)' : 'var(--bg-secondary)',
                    color: isVerified
                      ? 'var(--accent-success)'
                      : active
                      ? 'var(--accent-primary)'
                      : 'var(--text-muted)',
                  }}
                >
                  {active && idx > 0 ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <span className="font-semibold leading-tight">{step.label}</span>
              </div>
              {idx < STEPS.length - 1 && (
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-theme-muted lg:block" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
