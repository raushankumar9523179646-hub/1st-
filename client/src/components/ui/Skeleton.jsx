import React from 'react';

/**
 * Shimmering placeholder that matches the glass aesthetic.
 * Use as a drop-in block, or via the preset subcomponents below.
 */
export default function Skeleton({
  width = '100%',
  height = '1rem',
  radius = '8px',
  className = '',
  style = {},
  as: Tag = 'span',
}) {
  return (
    <Tag
      className={`skeleton skeleton-block ${className}`}
      aria-hidden
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

export function SkeletonText({ lines = 3, lastLineWidth = '60%', gap = '0.5rem' }) {
  return (
    <span className="skeleton-text" style={{ gap }}>
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          height="0.8rem"
          width={idx === lines - 1 ? lastLineWidth : '100%'}
        />
      ))}
    </span>
  );
}

export function SkeletonCard({ mediaHeight = '180px' }) {
  return (
    <div className="glass-panel section-card skeleton-card">
      <div className="skeleton-card-header">
        <Skeleton width="40px" height="40px" radius="50%" />
        <div style={{ flex: 1 }}>
          <Skeleton width="50%" height="0.9rem" />
          <Skeleton width="30%" height="0.7rem" style={{ marginTop: '0.4rem' }} />
        </div>
      </div>
      <Skeleton width="100%" height={mediaHeight} radius="12px" style={{ marginTop: '1rem' }} />
      <SkeletonText lines={2} lastLineWidth="70%" />
    </div>
  );
}

export function SkeletonList({ rows = 4, rowHeight = '64px' }) {
  return (
    <div className="stack">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="glass-panel section-card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Skeleton width="40px" height="40px" radius="50%" />
            <div style={{ flex: 1 }}>
              <Skeleton width="55%" height="0.85rem" />
              <Skeleton width="35%" height="0.7rem" style={{ marginTop: '0.4rem' }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
