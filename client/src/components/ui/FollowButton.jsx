import React, { useState } from 'react';
import { UserPlus, UserCheck } from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import { useToast } from '../../context/ToastContext.jsx';
import { extractErrorMessage } from '../../utils/helpers.js';
import Button from './Button.jsx';

/**
 * Reusable follow / unfollow toggle. Hides itself when viewing your own
 * content, or when you're not signed in (unless `showWhenAnonymous` is true,
 * in which case it renders a ghost button that nudges to /login).
 */
export default function FollowButton({
  userId,
  size = 'md',
  className = '',
  onChange,
  showWhenAnonymous = false,
}) {
  const { user, isAuthenticated, isFollowing, follow, unfollow } = useAuth();
  const toast = useToast();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  // Never render a follow button for your own profile / posts
  if (!userId || (user && String(user._id) === String(userId))) {
    return null;
  }

  if (!isAuthenticated) {
    if (!showWhenAnonymous) return null;
    return (
      <Button variant="ghost" className={className} onClick={() => window.location.assign('/login')}>
        <UserPlus size={14} />
        Follow
      </Button>
    );
  }

  const following = isFollowing(userId);

  const handleClick = async () => {
    if (isBusy) return;
    setError('');
    setIsBusy(true);
    try {
      if (following) {
        await unfollow(userId);
        onChange?.('unfollowed');
      } else {
        await follow(userId);
        onChange?.('followed');
      }
    } catch (err) {
      const message = extractErrorMessage(err, 'Could not update follow status.');
      setError(message);
      toast.error(message);
    } finally {
      setIsBusy(false);
    }
  };

  const label = following ? 'Following' : 'Follow';
  const Icon = following ? UserCheck : UserPlus;
  const variant = following ? 'ghost' : 'primary';

  return (
    <span className={`follow-button-wrap ${size === 'sm' ? 'follow-button-sm' : ''} ${className}`}>
      <Button variant={variant} onClick={handleClick} disabled={isBusy} aria-pressed={following}>
        <Icon size={14} />
        {isBusy ? '...' : label}
      </Button>
      {error ? <span className="follow-button-error muted">{error}</span> : null}
    </span>
  );
}
