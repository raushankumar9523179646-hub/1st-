import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Type } from 'lucide-react';
import { createPost } from '../api/postApi.js';
import Button from '../components/ui/Button.jsx';
import { extractErrorMessage } from '../utils/helpers.js';

export default function CreatePost() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ content: '', mediaUrl: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setIsSubmitting(true);
      setError('');
      const response = await createPost(form);
      setSuccess(response.message || 'Post created successfully.');
      setTimeout(() => navigate('/'), 800);
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Unable to create the post.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <div className="chip">Posts / Create</div>
          <h1 className="text-gradient" style={{ fontSize: '2.2rem', marginTop: '0.8rem', fontWeight: 700 }}>Publish a new post.</h1>
          <p className="page-subtitle" style={{ marginTop: '0.6rem' }}>Share a moment with your network. Media URL is optional.</p>
        </div>
      </div>

      <div className="glass-panel section-card">
        {error ? <div className="status-banner status-error">{error}</div> : null}
        {success ? <div className="status-banner status-success">{success}</div> : null}

        <form className="stack" onSubmit={handleSubmit}>
          <div className="glass-input-wrapper">
            <Type className="glass-input-icon" size={18} style={{ top: '1.1rem', alignSelf: 'flex-start' }} />
            <textarea
              id="post-content"
              className="glass-textarea"
              placeholder="What's on your mind?"
              value={form.content}
              onChange={(e) => setForm((c) => ({ ...c, content: e.target.value }))}
              required
            />
          </div>
          <div className="glass-input-wrapper">
            <ImagePlus className="glass-input-icon" size={18} />
            <input
              id="post-media"
              className="glass-input"
              placeholder="Media URL (optional — https://...)"
              value={form.mediaUrl}
              onChange={(e) => setForm((c) => ({ ...c, mediaUrl: e.target.value }))}
            />
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Publishing...' : 'Publish post'}
          </Button>
        </form>
      </div>
    </section>
  );
}
