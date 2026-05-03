import React, { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import { getPostById } from '../api/postApi.js';
import PostCard from '../components/feed/PostCard.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { extractErrorMessage } from '../utils/helpers.js';

// Trending page uses the public posts feed
// We import getPostById but the actual call is to a public listing endpoint
// Replace with getPublicFeed when it's added to postApi.js
import apiClient from '../api/axios.js';

const getPublicFeed = (page = 1, limit = 20) =>
  apiClient.get(`/posts/feed?page=${page}&limit=${limit}`).then((r) => r.data);

export default function Trending() {
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await getPublicFeed(1, 20);
        setPosts(response.data || []);
      } catch (requestError) {
        setError(extractErrorMessage(requestError, 'Unable to load trending posts.'));
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <div className="chip">Explore / Public</div>
          <h1 className="text-gradient" style={{ fontSize: '2.2rem', marginTop: '0.8rem', fontWeight: 700 }}>
            Trending posts.
          </h1>
          <p className="page-subtitle" style={{ marginTop: '0.6rem' }}>
            Public stream — no login required. Mapped to{' '}
            <code style={{ color: 'var(--accent-light)', fontSize: '0.85rem' }}>/api/posts/feed</code>.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Flame size={22} style={{ color: 'var(--accent-light)' }} />
          {!isLoading ? <span className="chip">{posts.length} posts</span> : null}
        </div>
      </div>

      {error ? <div className="status-banner status-error">{error}</div> : null}

      {isLoading ? (
        <div className="card-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-panel section-card skeleton" style={{ height: '260px' }} />
          ))}
        </div>
      ) : null}

      {!isLoading && posts.length === 0 ? (
        <EmptyState
          title="Nothing trending yet"
          description="Once people publish content it will show up here for everyone to discover."
        />
      ) : null}

      {!isLoading && posts.length > 0 ? (
        <div className="card-grid">
          {posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
