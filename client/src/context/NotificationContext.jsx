import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getUnreadNotificationCount,
  getUserNotifications,
  markAllNotificationsAsRead,
  markAsRead,
} from '../api/notificationApi.js';
import useAuth from '../hooks/useAuth.js';

const NotificationContext = createContext(null);

const POLL_INTERVAL_MS = 60_000; // Poll the unread-count endpoint every minute.

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const pollRef = useRef(null);

  const recomputeUnread = useCallback((list) => {
    const next = (list || []).reduce((acc, n) => acc + (n.isRead ? 0 : 1), 0);
    setUnreadCount(next);
  }, []);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const response = await getUserNotifications();
      const list = response?.data || [];
      setNotifications(list);
      recomputeUnread(list);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load notifications.');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, recomputeUnread]);

  const refreshCountOnly = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const response = await getUnreadNotificationCount();
      const count = response?.data?.count;
      if (typeof count === 'number') setUnreadCount(count);
    } catch {
      /* non-critical — next full refresh will correct it */
    }
  }, [isAuthenticated]);

  // Full load on sign-in, full clear on sign-out.
  useEffect(() => {
    if (isAuthenticated) {
      refresh();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated, refresh]);

  // Cheap polling of the unread count while signed in.
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    pollRef.current = setInterval(refreshCountOnly, POLL_INTERVAL_MS);
    const onFocus = () => refreshCountOnly();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(pollRef.current);
      window.removeEventListener('focus', onFocus);
    };
  }, [isAuthenticated, refreshCountOnly]);

  const markOne = useCallback(async (notificationId) => {
    // Optimistic toggle
    setNotifications((current) =>
      current.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await markAsRead(notificationId);
    } catch (err) {
      // Roll back
      await refresh();
      throw err;
    }
  }, [refresh]);

  const markAll = useCallback(async () => {
    const previous = notifications;
    setNotifications((current) => current.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsAsRead();
    } catch (err) {
      setNotifications(previous);
      recomputeUnread(previous);
      throw err;
    }
  }, [notifications, recomputeUnread]);

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    isLoading,
    error,
    refresh,
    markOne,
    markAll,
  }), [error, isLoading, markAll, markOne, notifications, refresh, unreadCount]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside <NotificationProvider>');
  }
  return ctx;
}
