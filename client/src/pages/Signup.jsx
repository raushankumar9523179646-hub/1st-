import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import useAuth from '../hooks/useAuth.js';
import { extractErrorMessage } from '../utils/helpers.js';

export default function Signup() {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      setError('');
      const response = await signup(form);
      setSuccess(response.message || 'Registration successful. Please log in.');
      setTimeout(() => navigate('/login'), 900);
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Unable to create your account.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-shell">
      <div className="glass-panel auth-card">
        <div className="stack">
          <div>
            <div className="chip">Auth / Signup</div>
            <h1 className="text-gradient" style={{ fontSize: '2.6rem', marginTop: '0.8rem', fontWeight: 700 }}>Creator Profile.</h1>
            <p style={{ marginTop: '0.8rem', color: 'var(--text-secondary)' }}>Register against the backend auth module and unlock posts, follows, stories, and notifications.</p>
          </div>

          {error ? <div className="status-banner status-error">{error}</div> : null}
          {success ? <div className="status-banner status-success">{success}</div> : null}

          <form className="stack" onSubmit={handleSubmit}>
            <div className="glass-input-wrapper">
              <User className="glass-input-icon" size={18} />
              <input className="glass-input" id="signup-name" placeholder="Full Name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required />
            </div>
            <div className="glass-input-wrapper">
              <Mail className="glass-input-icon" size={18} />
              <input className="glass-input" id="signup-email" type="email" placeholder="Email Address" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} required />
            </div>
            <div className="glass-input-wrapper">
              <Lock className="glass-input-icon" size={18} />
              <input className="glass-input" id="signup-password" type="password" placeholder="Master Password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} required />
            </div>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Creating account...' : 'Create account'}</Button>
          </form>

          <p className="muted">Already registered? <Link className="link-inline" to="/login">Sign in</Link></p>
        </div>
      </div>
    </section>
  );
}
