import React, { useState } from 'react';
import { ArrowLeft, ImagePlus, Sparkles, Type } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createStory } from '../api/storyApi.js';
import Button from '../components/ui/Button.jsx';
import { buildMediaUrl, extractErrorMessage } from '../utils/helpers.js';

const isLikelyValidUrl = (value) => {
  if (!value) return false;
  try {
    // Accept both fully-qualified URLs and relative paths that begin with /uploads.
    if (value.startsWith('/')) return true;
    const parsed = new URL(value);
    return Boolean(parsed.protocol && parsed.host);
  } catch {
    return false;
  }
};

export default function CreateStory() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ mediaUrl: '', caption: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const previewSrc = isLikelyValidUrl(form.mediaUrl) ? buildMediaUrl(form.mediaUrl) : '';

  const handleChange = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError('');
    setSuccess('');

    if (!isLikelyValidUrl(form.mediaUrl)) {
      setError('Please paste a valid image URL (or /uploads path).');
      return;
    }

    setIsSubmitting(true);
    try {
      await createStory({
        mediaUrl: form.mediaUrl.trim(),
        caption: form.caption.trim(),
      });
      setSuccess('Story posted. Redirecting to home…');
      setTimeout(() => navigate('/', { replace: true }), 900);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to publish story.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="page-shell">
      <div>
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          Back
        </Button>
      </div>

      <div className="page-header">
        <div>
          <div className="chip"><Sparkles size={12} style={{ marginRight: 6 }} />Stories / Create</div>
          <h1 className="text-gradient" style={{ fontSize: '2.2rem', marginTop: '0.8rem', fontWeight: 700 }}>
            Post a 24-hour story.
          </h1>
          <p className="page-subtitle" style={{ marginTop: '0.6rem' }}>
            Stories auto-expire after 24 hours. Paste an image URL to get started.
          </p>
        </div>
      </div>

      <div className="split-layout">
        <section className="glass-panel section-card stack">
          {error ? <div className="status-banner status-error">{error}</div> : null}
          {success ? <div className="status-banner status-success">{success}</div> : null}

          <form className="stack" onSubmit={handleSubmit}>
            <div className="glass-input-wrapper">
              <ImagePlus className="glass-input-icon" size={18} />
              <input
                className="glass-input"
                type="url"
                placeholder="https://… (image URL) or /uploads/…"
                value={form.mediaUrl}
                onChange={handleChange('mediaUrl')}
                required
              />
            </div>

            <div className="glass-input-wrapper">
              <Type className="glass-input-icon" size={18} style={{ top: '1.1rem', alignSelf: 'flex-start' }} />
              <textarea
                className="glass-textarea"
                placeholder="Optional caption"
                value={form.caption}
                onChange={handleChange('caption')}
                rows={3}
                maxLength={200}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="muted" style={{ fontSize: '0.82rem' }}>
                {form.caption.length}/200
              </span>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Posting…' : 'Post story'}
              </Button>
            </div>
          </form>
        </section>

        <section className="glass-panel section-card stack">
          <div className="section-heading">
            <h3>Preview</h3>
            <span className="chip">9:16</span>
          </div>

          <div className="story-preview">
            {previewSrc ? (
              <img src={previewSrc} alt="Story preview" />
            ) : (
              <div className="story-preview-empty muted">
                Paste an image URL to see the preview here.
              </div>
            )}
            {form.caption ? (
              <div className="story-preview-caption">{form.caption}</div>
            ) : null}
          </div>
        </section>
      </div>
    </section>
  );
}
