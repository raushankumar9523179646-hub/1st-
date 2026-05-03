import React, { useEffect, useState } from 'react';
import { Mail, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getFollowers, getFollowing } from '../api/followApi.js';
import { getStoriesByUser } from '../api/storyApi.js';
import { getCurrentUserProfile, updateCurrentUserProfile, uploadProfilePicture } from '../api/userApi.js';
import Button from '../components/ui/Button.jsx';
import FollowButton from '../components/ui/FollowButton.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import useAuth from '../hooks/useAuth.js';
import { buildMediaUrl, extractErrorMessage, getInitials } from '../utils/helpers.js';

function UserListRow({ user }) {
  if (!user) return null;
  return (
    <div className="user-row">
      <Link to={`/u/${user._id}`} className="user-row-main">
        <div className="avatar" style={{ width: '36px', height: '36px' }}>
          {user.profilePicture
            ? <img src={buildMediaUrl(user.profilePicture)} alt={user.name} />
            : getInitials(user.name)}
        </div>
        <span className="user-row-name">{user.name || 'User'}</span>
      </Link>
      <FollowButton userId={user._id} size="sm" />
    </div>
  );
}

export default function Profile() {
  const { refreshProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stories, setStories] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setError('');
        const profileResponse = await getCurrentUserProfile();
        const currentProfile = profileResponse.data;
        const [storiesResponse, followersResponse, followingResponse] = await Promise.all([
          getStoriesByUser(currentProfile._id || currentProfile.id),
          getFollowers(currentProfile._id || currentProfile.id),
          getFollowing(currentProfile._id || currentProfile.id),
        ]);
        setProfile(currentProfile);
        setProfileForm({ name: currentProfile.name || '', email: currentProfile.email || '' });
        setStories(storiesResponse.data || []);
        setFollowers(followersResponse.data || []);
        setFollowing(followingResponse.data || []);
      } catch (requestError) {
        setError(extractErrorMessage(requestError, 'Unable to load the profile workspace.'));
      }
    };
    loadProfile();
  }, []);

  const handleProfileUpdate = async (event) => {
    event.preventDefault();
    try {
      setError('');
      const response = await updateCurrentUserProfile(profileForm);
      setProfile((current) => ({ ...current, ...response.data }));
      setStatus(response.message || 'Profile updated.');
      await refreshProfile().catch(() => null);
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Unable to update the profile.'));
    }
  };

  const handleProfilePictureUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setError('');
      await uploadProfilePicture(file);
      const refreshedUser = await refreshProfile();
      setProfile((current) => ({ ...current, profilePicture: refreshedUser?.profilePicture || current?.profilePicture }));
      setStatus('Profile picture updated.');
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Unable to upload the profile picture.'));
    }
  };

  if (!profile && !error) {
    return (
      <div className="glass-panel section-card skeleton" style={{ height: '200px' }} />
    );
  }

  return (
    <div className="page-shell">
      {error ? <div className="status-banner status-error">{error}</div> : null}
      {status ? <div className="status-banner status-success">{status}</div> : null}

      {profile ? (
        <section className="glass-panel section-card profile-hero">
          <div className="profile-hero-main">
            <div className="profile-avatar-large avatar">
              {profile.profilePicture
                ? <img src={buildMediaUrl(profile.profilePicture)} alt={profile.name} />
                : getInitials(profile.name)}
            </div>
            <div className="stack" style={{ gap: '0.4rem' }}>
              <div className="chip">Profile workspace</div>
              <h1 className="text-gradient" style={{ fontSize: '2rem', fontWeight: 700 }}>{profile.name}</h1>
              <p className="muted">{profile.email}</p>
            </div>
          </div>
          <div className="profile-stats">
            <div>
              <strong>{profile.followersCount || followers.length || 0}</strong>
              <span className="muted">Followers</span>
            </div>
            <div>
              <strong>{profile.followingCount || following.length || 0}</strong>
              <span className="muted">Following</span>
            </div>
            <div>
              <strong>{stories.length}</strong>
              <span className="muted">Stories</span>
            </div>
          </div>
        </section>
      ) : null}

      <div className="split-layout">
        <section className="glass-panel section-card stack">
          <div className="section-heading">
            <h2>Edit profile</h2>
            <span className="muted chip">PUT /api/users/profile</span>
          </div>
          <form className="stack" onSubmit={handleProfileUpdate}>
            <div className="glass-input-wrapper">
              <User className="glass-input-icon" size={18} />
              <input
                id="profile-name"
                className="glass-input"
                placeholder="Display name"
                value={profileForm.name}
                onChange={(e) => setProfileForm((c) => ({ ...c, name: e.target.value }))}
              />
            </div>
            <div className="glass-input-wrapper">
              <Mail className="glass-input-icon" size={18} />
              <input
                id="profile-email"
                type="email"
                className="glass-input"
                placeholder="Email address"
                value={profileForm.email}
                onChange={(e) => setProfileForm((c) => ({ ...c, email: e.target.value }))}
              />
            </div>
            <Button type="submit">Save profile</Button>
          </form>
          <div style={{ marginTop: '1rem' }}>
            <p className="muted" style={{ marginBottom: '0.5rem' }}>Profile picture</p>
            <input id="profile-picture" type="file" accept="image/*" onChange={handleProfilePictureUpload} />
          </div>
        </section>

        <section className="card-grid" style={{ alignContent: 'start' }}>
          <div className="glass-panel section-card stack">
            <div className="section-heading">
              <h3>Followers</h3>
              <span className="chip">{followers.length}</span>
            </div>
            {followers.length
              ? followers.slice(0, 6).map((entry) => (
                  <UserListRow key={entry._id} user={entry.followerId} />
                ))
              : <span className="muted">No followers yet.</span>}
          </div>

          <div className="glass-panel section-card stack">
            <div className="section-heading">
              <h3>Following</h3>
              <span className="chip">{following.length}</span>
            </div>
            {following.length
              ? following.slice(0, 6).map((entry) => (
                  <UserListRow key={entry._id} user={entry.followingId} />
                ))
              : <span className="muted">Not following anyone yet.</span>}
          </div>
        </section>
      </div>

      {stories.length > 0 ? (
        <section className="glass-panel section-card stack">
          <div className="section-heading">
            <h2>Active Stories</h2>
            <span className="chip">{stories.length} live</span>
          </div>
          <div className="card-grid">
            {stories.map((story) => (
              <div key={story._id} className="glass-panel" style={{ overflow: 'hidden' }}>
                <div className="post-media-wrap">
                  <img src={buildMediaUrl(story.mediaUrl)} alt={story.caption || 'Story'} className="post-media" />
                </div>
                <div style={{ padding: '1rem' }}>
                  <strong>{story.caption || 'No caption'}</strong>
                  <div className="muted" style={{ marginTop: '0.3rem' }}>Likes: {story.likesCount || 0}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
