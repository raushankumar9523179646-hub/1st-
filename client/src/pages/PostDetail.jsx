import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Heart, MessageCircle, Share2, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deletePost, getPostById } from '../api/postApi.js';
import { toggleLike } from '../api/likeApi.js';
import Button from '../components/ui/Button.jsx';
import FollowButton from '../components/ui/FollowButton.jsx';
import useAuth from '../hooks/useAuth.js';
import {
  buildMediaUrl,
  extractErrorMessage,
  formatRelativeDate,
  getInitials,
} from '../utils/helpers.js';

export default function PostDetail() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [post, setPost] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [likesCount, setLikesCount] = useState(0);
  const [isLikeBusy, setIsLikeBusy] = useState(false);
  const [likeMessage, setLikeMessage] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError('');

    getPostById(postId)
      .then((response) => {
        if (cancelled) return;
        const data = response?.data || null;
        setPost(data);
        setLikesCount(data?.likesCount || 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(extractErrorMessage(err, 'This post could not be loaded.'));
      })
      .finally(() => {
        if (cancelled) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [postId]);

  const author = useMemo(() => post?.authorId || {}, [post]);
  const isOwner = Boolean(user && author?._id && String(user._id) === String(author._id));

  const handleLike = async () => {
    if (!isAuthenticated || isLikeBusy || !post) return;
    setIsLikeBusy(true);
    setLikeMessage('');
    try {
      const response = await toggleLike(post._id, 'Post');
      setLikesCount((current) => Math.max(0, current + (response.data.action === 'liked' ? 1 : -1)));
      setLikeMessage(response.data.message || '');
    } catch (err) {
      setLikeMessage(extractErrorMessage(err, 'Unable to update like.'));
    } finally {
      setIsLikeBusy(false);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/p/${postId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: author.name || 'Story Platform post', url });
      } else {
        await navigator.clipboard.writeText(url);
        setLikeMessage('Link copied to clipboard.');
      }
    } catch {
      /* user cancelled */
    }
  };

  const handleDelete = async () => {
    if (!isOwner || isDeleting) return;
    const confirmed = window.confirm('Delete this post? This cannot be undone.');
    if (!confirmed) return;
    setIsDeleting(true);
    try {
      await deletePost(post._id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to delete this post.'));
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <section className="page-shell">
        <div className="glass-panel section-card skeleton" style={{ height: '420px' }} />
      </section>
    );
  }

  if (error || !post) {
    return (
      <section className="page-shell">
        <div className="status-banner status-error">{error || 'Post not found.'}</div>
        <div>
          <Link to="/" className="link-inline">← Back to home</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-shell">
      <div className="post-detail-back">
        <Button variant="ghost" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          Back
        </Button>
      </div>

      <article className="glass-panel section-card stack post-detail">
        <header className="post-card-header">
          <div className="post-card-author">
            <div className="avatar" style={{ width: '48px', height: '48px' }}>
              {author.profilePicture
                ? <img src={buildMediaUrl(author.profilePicture)} alt={author.name} />
                : getInitials(author.name)}
            </div>
            <div>
              {author._id ? (
                <Link to={`/u/${author._id}`} className="post-card-author-name">{author.name || 'Story user'}</Link>
              ) : (
                <strong>{author.name || 'Story user'}</strong>
              )}
              <div className="muted">{formatRelativeDate(post.createdAt)}</div>
            </div>
          </div>
          <div className="post-card-meta">
            <FollowButton userId={author._id} size="sm" />
            {isOwner ? (
              <Button variant="ghost" onClick={handleDelete} disabled={isDeleting}>
                <Trash2 size={15} />
                {isDeleting ? 'Deleting...' : 'Delete'}
              </Button>
            ) : null}
          </div>
        </header>

        {post.mediaUrl ? (
          <div className="post-detail-media">
            <img src={buildMediaUrl(post.mediaUrl)} alt="Post media" className="post-media" />
          </div>
        ) : null}

        <p className="post-detail-body">{post.content}</p>

        <footer className="post-card-footer">
          <button
            type="button"
            className="icon-stat"
            onClick={handleLike}
            disabled={!isAuthenticated || isLikeBusy}
            aria-label="Like"
          >
            <Heart size={18} />
            <span>{likesCount}</span>
          </button>
          <div className="icon-stat muted">
            <MessageCircle size={18} />
            <span>{post.commentsCount || 0}</span>
          </div>
          <button type="button" className="icon-stat" onClick={handleShare} aria-label="Share">
            <Share2 size={18} />
            <span>Share</span>
          </button>
        </footer>

        {likeMessage ? <div className="muted" style={{ fontSize: '0.88rem' }}>{likeMessage}</div> : null}
      </article>

      <section className="glass-panel section-card stack">
        <div className="section-heading">
          <h3>Comments</h3>
          <span className="chip">Coming soon</span>
        </div>
        <p className="muted">
          The comments API is on the backend roadmap. Once it ships, threaded replies will live right here.
        </p>
      </section>
    </section>
  );
}
