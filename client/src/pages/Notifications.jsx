import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import { buildMediaUrl, extractErrorMessage, formatRelativeDate, getInitials } from '../utils/helpers.js';

export default function Notifications() {
  const {
    notifications,
    unreadCount,
    isLoading,
    error: contextError,
    refresh,
    markOne,
    markAll,
  } = useNotifications();
  const [error, setError] = useState('');
  const [isBulkBusy, setIsBulkBusy] = useState(false);

  // Force a fresh load when the user opens the page
  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    setError(contextError || '');
  }, [contextError]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markOne(notificationId);
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Unable to mark notification as read.'));
    }
  };

  const handleMarkAll = async () => {
    if (isBulkBusy || unreadCount === 0) return;
    setIsBulkBusy(true);
    setError('');
    try {
      await markAll();
    } catch (requestError) {
      setError(extractErrorMessage(requestError, 'Unable to mark all notifications as read.'));
    } finally {
      setIsBulkBusy(false);
    }
  };

  const showInitialSkeleton = isLoading && notifications.length === 0;

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <div className="chip">Notifications</div>
          <h1 className="text-gradient" style={{ fontSize: '2.2rem', marginTop: '0.8rem', fontWeight: 700 }}>
            Activity center.
          </h1>
          <p className="page-subtitle" style={{ marginTop: '0.6rem' }}>
            Backed by <code style={{ color: 'var(--accent-light)', fontSize: '0.85rem' }}>/api/notifications</code>
            {' '}— likes, follows, and platform events appear here.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Bell size={20} style={{ color: unreadCount > 0 ? 'var(--accent-light)' : 'var(--text-muted)' }} />
          <span className="chip">{unreadCount} unread</span>
          {unreadCount > 0 ? (
            <Button variant="secondary" onClick={handleMarkAll} disabled={isBulkBusy}>
              <CheckCheck size={15} />
              {isBulkBusy ? 'Clearing...' : 'Mark all read'}
            </Button>
          ) : null}
        </div>
      </div>

      {error ? <div className="status-banner status-error">{error}</div> : null}

      {showInitialSkeleton ? (
        <div className="stack">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-panel section-card skeleton" style={{ height: '80px' }} />
          ))}
        </div>
      ) : null}

      {!showInitialSkeleton && notifications.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="New follow and like events will appear here after users interact with your content."
        />
      ) : null}

      {notifications.length > 0 ? (
        <div className="stack" style={{ gap: '0.75rem' }}>
          {notifications.map((notification) => {
            const sender = notification.senderId || {};
            return (
              <article
                key={notification._id}
                className={`glass-panel notification-card ${notification.isRead ? 'notification-read' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                  <div className="avatar" style={{ width: '36px', height: '36px', flexShrink: 0 }}>
                    {sender.profilePicture
                      ? <img src={buildMediaUrl(sender.profilePicture)} alt={sender.name} />
                      : getInitials(sender.name) || 'S'}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="notification-headline">
                      <strong>{sender.name || 'System'}</strong>
                      {!notification.isRead ? <span className="chip">New</span> : null}
                    </div>
                    <p style={{ marginTop: '0.3rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                      {notification.message}
                    </p>
                    <div className="muted" style={{ marginTop: '0.4rem', fontSize: '0.82rem' }}>
                      {formatRelativeDate(notification.createdAt)}
                    </div>
                  </div>
                </div>
                {!notification.isRead ? (
                  <Button variant="secondary" onClick={() => handleMarkAsRead(notification._id)}>
                    <CheckCheck size={15} />
                    Mark read
                  </Button>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
