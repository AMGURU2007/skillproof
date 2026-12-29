import React from 'react';
import logoImg from '../assets/skillproof-logo.jpg';

/**
 * Official SkillProof AI logo badge.
 * Renders cleanly inside a soft white surface pill so it stays crisp and balanced
 * in both Dark Mode (#080D18) and Light Mode (#F5F7FB).
 */
export default function BrandLogo({ variant = 'compact', className = '' }) {
  if (variant === 'hero') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl border bg-white px-5 py-3 shadow-elevated ${className}`}
        style={{ borderColor: 'var(--border-color)' }}
      >
        <img
          src={logoImg}
          alt="SkillProof AI — Prove Your Skills. Unlock Your Future. Powered by Quantum Rockers"
          className="h-20 w-auto max-w-full object-contain sm:h-24 md:h-28"
        />
      </div>
    );
  }

  if (variant === 'auth') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl border bg-white px-4 py-2.5 shadow-card ${className}`}
        style={{ borderColor: 'var(--border-color)' }}
      >
        <img
          src={logoImg}
          alt="SkillProof AI — Prove Your Skills. Unlock Your Future."
          className="h-14 w-auto object-contain sm:h-16"
        />
      </div>
    );
  }

  // compact navbar / sidebar variant
  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl border bg-white px-2.5 py-1.5 shadow-sm ${className}`}
      style={{ borderColor: 'var(--border-color)' }}
    >
      <img
        src={logoImg}
        alt="SkillProof AI"
        className="h-8 w-auto object-contain sm:h-9"
      />
    </div>
  );
}
