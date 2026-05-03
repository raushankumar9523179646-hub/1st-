import React from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

/**
 * Catches any render-time error in its subtree and shows a graceful fallback.
 * Keeps the app shell alive so the user can navigate elsewhere or retry.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.handleReset = this.handleReset.bind(this);
    this.handleReload = this.handleReload.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Surface errors in dev — swap for Sentry/Datadog when wired.
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary]', error, info);
  }

  handleReset() {
    this.setState({ hasError: false, error: null });
  }

  handleReload() {
    window.location.reload();
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const message = this.state.error?.message || 'Something went wrong while rendering this view.';

    return (
      <section className="page-shell">
        <div className="glass-panel section-card stack error-boundary-card">
          <div className="error-boundary-header">
            <AlertTriangle size={22} className="error-boundary-icon" />
            <div>
              <div className="chip">Unexpected error</div>
              <h2 style={{ marginTop: '0.6rem' }}>We hit a snag.</h2>
            </div>
          </div>

          <p className="muted">{message}</p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="glass-btn" onClick={this.handleReset}>
              <RefreshCcw size={16} />
              Try again
            </button>
            <button type="button" className="glass-btn-outline" onClick={this.handleReload}>
              Reload app
            </button>
          </div>
        </div>
      </section>
    );
  }
}
