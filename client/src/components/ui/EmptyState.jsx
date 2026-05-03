import React from 'react';

export default function EmptyState({ title, description, action = null }) {
  return (
    <div className="glass-panel section-card stack" style={{ textAlign: 'center' }}>
      <div>
        <h3>{title}</h3>
        <p className="muted" style={{ marginTop: '0.5rem' }}>{description}</p>
      </div>
      {action}
    </div>
  );
}
