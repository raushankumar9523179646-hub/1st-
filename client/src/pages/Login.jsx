import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import useAuth from '../hooks/useAuth.js';
import { extractErrorMessage } from '../utils/helpers.js';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      setError('');
      await login(form);
      navigate(location.state?.from || '/', { replace: true });
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Unable to sign in.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-shell">
      <div className="glass-panel auth-card">
        <div className="stack">
          <div>
            <div className="chip">Auth / Login</div>
            <h1 className="text-gradient" style={{ fontSize: '2.6rem', marginTop: '0.8rem', fontWeight: 700 }}>Welcome back.</h1>
            <p style={{ marginTop: '0.8rem', color: 'var(--text-secondary)' }}>Sign in to access your personalized feed, notifications, and profile tools.</p>
          </div>

          {error ? <div className="status-banner status-error">{error}</div> : null}

          <form className="stack" onSubmit={handleSubmit}>
            <div className="glass-input-wrapper">
              <Mail className="glass-input-icon" size={18} />
              <input className="glass-input" id="login-email" type="email" placeholder="Email address" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} required />
            </div>
            <div className="glass-input-wrapper">
              <Lock className="glass-input-icon" size={18} />
              <input className="glass-input" id="login-password" type="password" placeholder="Password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} required />
            </div>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in...' : 'Sign in'}</Button>
          </form>

          <p className="muted">New here? <Link className="link-inline" to="/signup">Create an account</Link></p>
        </div>
      </div>
    </section>
  );
}
