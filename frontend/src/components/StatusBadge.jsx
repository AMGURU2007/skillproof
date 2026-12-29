import React from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

const STATUS_MAP = {
  Verified: { cls: 'tone-emerald', icon: ShieldCheck },
  Approved: { cls: 'tone-emerald', icon: CheckCircle2 },
  Demonstrated: { cls: 'tone-cyan', icon: Sparkles },
  Evaluated: { cls: 'tone-royal', icon: CheckCircle2 },
  'Under Review': { cls: 'tone-amber', icon: Eye },
  Submitted: { cls: 'tone-ai', icon: Clock },
  'Revision Requested': { cls: 'tone-amber', icon: AlertTriangle },
  Draft: { cls: 'tone-neutral', icon: FileEdit },
  Missing: { cls: 'tone-coral', icon: AlertTriangle },
  'Not Started': { cls: 'tone-neutral', icon: Clock },
  Beginner: { cls: 'tone-emerald', icon: null },
  Intermediate: { cls: 'tone-cyan', icon: null },
  Advanced: { cls: 'tone-ai', icon: null },
  Required: { cls: 'tone-coral', icon: null },
  Recommended: { cls: 'tone-cyan', icon: null },
  student: { cls: 'tone-cyan', icon: null },
  mentor: { cls: 'tone-emerald', icon: null },
  admin: { cls: 'tone-amber', icon: null },
};

export default function StatusBadge({ label, showIcon = true, className = '' }) {
  const cfg = STATUS_MAP[label] || { cls: 'tone-neutral', icon: null };
  const Icon = showIcon ? cfg.icon : null;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize tracking-wide whitespace-nowrap ${cfg.cls} ${className}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {label}
    </span>
  );
}
