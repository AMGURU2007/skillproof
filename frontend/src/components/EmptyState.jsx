import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="glass-card flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <div className="tone-cyan mb-4 flex h-12 w-12 items-center justify-center rounded-2xl">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold text-theme-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-theme-body">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
