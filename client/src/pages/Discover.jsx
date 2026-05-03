import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { searchUsers } from '../api/userApi.js';
import EmptyState from '../components/ui/EmptyState.jsx';
import FollowButton from '../components/ui/FollowButton.jsx';
import useAuth from '../hooks/useAuth.js';
import { buildMediaUrl, extractErrorMessage, getInitials } from '../utils/helpers.js';

const DEBOUNCE_MS = 260;

export default function Discover() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const requestIdRef = useRef(0);

  const currentUserId = user?._id || user?.id || null;

  const runSearch = useCallback(async (term) => {
    const trimmed = term.trim();
    if (!trimmed) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    // Tag every outgoing request so we can ignore stale responses
    const currentId = ++requestIdRef.current;
    setIsLoading(true);
    setError('');
    try {
      const response = await searchUsers(trimmed, 20, currentUserId);
      if (requestIdRef.current !== currentId) return;
      setResults(response?.data || []);
      setHasSearched(true);
    } catch (err) {
      if (requestIdRef.current !== currentId) return;
      setError(extractErrorMessage(err, 'Search is temporarily unavailable.'));
      setResults([]);
    } finally {
      if (requestIdRef.current === currentId) setIsLoading(false);
    }
  }, [currentUserId]);

  // Debounced effect so we don't hammer the API on every keystroke
  useEffect(() => {
    const handle = setTimeout(() => runSearch(query), DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [query, runSearch]);

  const hint = useMemo(() => {
    if (!query.trim()) return 'Try searching a name or email prefix.';
    if (isLoading) return 'Searching…';
    if (hasSearched && results.length === 0) return 'No matches — try a different term.';
    return `${results.length} result${results.length === 1 ? '' : 's'}`;
  }, [query, isLoading, hasSearched, results.length]);

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <div className="chip">Discover</div>
          <h1 className="text-gradient" style={{ fontSize: '2.2rem', marginTop: '0.8rem', fontWeight: 700 }}>
            Find your people.
          </h1>
          <p className="page-subtitle" style={{ marginTop: '0.6rem' }}>
            Search by name or email to follow creators you care about.
          </p>
        </div>
        <span className="chip"><Sparkles size={14} style={{ marginRight: 6 }} />Live search</span>
      </div>

      <div className="glass-panel section-card stack">
        <div className="glass-input-wrapper">
          <Search className="glass-input-icon" size={18} />
          <input
            className="glass-input"
            type="search"
            placeholder="Search users…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
        </div>
        <div className="muted" style={{ fontSize: '0.86rem' }}>{hint}</div>
      </div>

      {error ? <div className="status-banner status-error">{error}</div> : null}

      {isLoading && results.length === 0 ? (
        <div className="stack">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-panel section-card skeleton" style={{ height: '74px' }} />
          ))}
        </div>
      ) : null}

      {!isLoading && hasSearched && results.length === 0 && !error ? (
        <EmptyState
          title="No users match"
          description="Try a shorter search term, or a different spelling."
        />
      ) : null}

      {results.length > 0 ? (
        <div className="stack" style={{ gap: '0.5rem' }}>
          {results.map((entry) => (
            <div key={entry._id} className="glass-panel section-card user-row" style={{ padding: '1rem 1.25rem' }}>
              <Link to={`/u/${entry._id}`} className="user-row-main">
                <div className="avatar" style={{ width: '44px', height: '44px' }}>
                  {entry.profilePicture
                    ? <img src={buildMediaUrl(entry.profilePicture)} alt={entry.name} />
                    : getInitials(entry.name)}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <span className="user-row-name">{entry.name}</span>
                  <span className="muted" style={{ fontSize: '0.82rem' }}>
                    {entry.followersCount || 0} followers · {entry.followingCount || 0} following
                  </span>
                </div>
              </Link>
              <FollowButton userId={entry._id} size="sm" />
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
