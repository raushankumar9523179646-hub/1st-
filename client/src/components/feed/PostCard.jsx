import React, { useMemo, useState } from 'react';
import { Heart, MessageCircle, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toggleLike } from '../../api/likeApi.js';
import useAuth from '../../hooks/useAuth.js';
import { buildMediaUrl, extractErrorMessage, formatRelativeDate, getInitials } from '../../utils/helpers.js';
import FollowButton from '../ui/FollowButton.jsx';

export default function PostCard({ post, onPostUpdate }) {
  const { isAuthenticated } = useAuth();
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [likeMessage, setLikeMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const author = useMemo(() => post.authorId || {}, [post.authorId]);

  const handleLike = async () => {
    if (!isAuthenticated || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const response = await toggleLike(post._id, 'Post');
      setLikesCount((current) => Math.max(0, current + (response.data.action === 'liked' ? 1 : -1)));
      setLikeMessage(response.data.message);
      onPostUpdate?.(post._id, response.data.action);
    } catch (error) {
      setLikeMessage(extractErrorMessage(error, 'Unable to update like.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <article className="glass-panel post-card">
      <header className="post-card-header">
        <div className="post-card-author">
          <div className="avatar">
            {author.profilePicture ? <img src={buildMediaUrl(author.profilePicture)} alt={author.name} /> : getInitials(author.name)}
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
          <span className="chip">Post</span>
        </div>
      </header>

      <Link to={`/p/${post._id}`} className="post-card-content-link">
        <div className="post-card-content stack">
          <p style={{ lineHeight: 1.7 }}>{post.content}</p>
          {post.mediaUrl ? (
            <div className="post-media-wrap">
              <img src={buildMediaUrl(post.mediaUrl)} alt="Post media" className="post-media" />
            </div>
          ) : null}
        </div>
      </Link>

      <footer className="post-card-footer">
        <button type="button" className="icon-stat" onClick={handleLike} disabled={!isAuthenticated || isSubmitting}>
          <Heart size={18} />
          <span>{likesCount}</span>
        </button>
        <div className="icon-stat muted">
          <MessageCircle size={18} />
          <span>{post.commentsCount || 0}</span>
        </div>
        <div className="icon-stat muted">
          <Share2 size={18} />
          <span>Share</span>
        </div>
      </footer>

      {likeMessage ? <div className="muted" style={{ fontSize: '0.88rem' }}>{likeMessage}</div> : null}
    </article>
  );
}
