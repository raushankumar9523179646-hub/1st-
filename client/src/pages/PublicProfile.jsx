import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getPostsByAuthor } from '../api/postApi.js';
import { getPublicUserProfile } from '../api/userApi.js';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import FollowButton from '../components/ui/FollowButton.jsx';
import PostCard from '../components/feed/PostCard.jsx';
import useAuth from '../hooks/useAuth.js';
import { buildMediaUrl, extractErrorMessage, formatRelativeDate, getInitials } from '../utils/helpers.js';

export default function PublicProfile() {
  const { userId } = useParams();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError('');

    Promise.all([
      getPublicUserProfile(userId),
      getPostsByAuthor(userId, 1, 20).catch(() => ({ data: [] })),
    ])
      .then(([profileResponse, postsResponse]) => {
        if (cancelled) return;
        setProfile(profileResponse?.data || null);
        setPosts(postsResponse?.data || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(extractErrorMessage(err, 'This profile could not be loaded.'));
      })
      .finally(() => {
        if (cancelled) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const isSelf = user && String(user._id) === String(userId);

  if (isLoading) {
    return (
      <section className="page-shell">
        <div className="glass-panel section-card skeleton" style={{ height: '220px' }} />
        <div className="card-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-panel section-card skeleton" style={{ height: '260px' }} />
          ))}
        </div>
      </section>
    );
  }

  if (error || !profile) {
    return (
      <section className="page-shell">
        <div className="status-banner status-error">{error || 'User not found.'}</div>
        <div>
          <Link to="/" className="link-inline">← Back to home</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-shell">
      <div>
        <Button variant="ghost" onClick={() => window.history.back()}>
          <ArrowLeft size={16} />
          Back
        </Button>
      </div>

      <section className="glass-panel section-card profile-hero">
        <div className="profile-hero-main">
          <div className="profile-avatar-large avatar">
            {profile.profilePicture
              ? <img src={buildMediaUrl(profile.profilePicture)} alt={profile.name} />
              : getInitials(profile.name)}
          </div>
          <div className="stack" style={{ gap: '0.4rem', minWidth: 0 }}>
            <div className="chip">Public profile</div>
            <h1 className="text-gradient" style={{ fontSize: '2rem', fontWeight: 700 }}>{profile.name}</h1>
            <p className="muted">
              Joined {profile.createdAt ? formatRelativeDate(profile.createdAt) : 'recently'}
            </p>
          </div>
        </div>

        <div className="profile-hero-actions">
          {isSelf ? (
            <Link to="/profile">
              <Button variant="secondary">Edit your profile</Button>
            </Link>
          ) : (
            <FollowButton userId={profile._id} showWhenAnonymous />
          )}
        </div>

        <div className="profile-stats">
          <div>
            <strong>{profile.followersCount || 0}</strong>
            <span className="muted">Followers</span>
          </div>
          <div>
            <strong>{profile.followingCount || 0}</strong>
            <span className="muted">Following</span>
          </div>
          <div>
            <strong>{posts.length}</strong>
            <span className="muted">Posts</span>
          </div>
        </div>
      </section>

      <section className="stack">
        <div className="section-heading">
          <h2>Posts by {profile.name.split(' ')[0] || 'this user'}</h2>
          <span className="chip">{posts.length}</span>
        </div>

        {posts.length === 0 ? (
          <EmptyState
            title="No posts yet"
            description={`${profile.name} hasn't published any posts yet. Check back later.`}
          />
        ) : (
          <div className="card-grid">
            {posts.map((post) => (
              <PostCard key={post._id} post={post} />
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
