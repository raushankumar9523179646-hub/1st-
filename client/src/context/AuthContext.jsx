import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { getUserProfile, loginUser, registerUser } from '../api/authApi.js';
import { followUser as apiFollow, getFollowing, unfollowUser as apiUnfollow } from '../api/followApi.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // Track which user IDs the signed-in user is following. Kept in a Set for O(1) lookup.
  const [followingIds, setFollowingIds] = useState(() => new Set());

  const loadFollowingIds = useCallback(async (userId) => {
    if (!userId) {
      setFollowingIds(new Set());
      return;
    }

    try {
      const response = await getFollowing(userId);
      const list = response?.data ?? [];
      const ids = new Set(
        list
          .map((entry) => entry?.followingId?._id || entry?.followingId)
          .filter(Boolean)
          .map(String)
      );
      setFollowingIds(ids);
    } catch {
      // Non-critical: fall back to empty set. Follow button will treat every user as "not followed".
      setFollowingIds(new Set());
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('token');

    if (!token) {
      setUser(null);
      setFollowingIds(new Set());
      setIsLoading(false);
      return null;
    }

    try {
      const response = await getUserProfile();
      setUser(response.data);
      loadFollowingIds(response.data?._id);
      return response.data;
    } catch (error) {
      localStorage.removeItem('token');
      setUser(null);
      setFollowingIds(new Set());
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [loadFollowingIds]);

  useEffect(() => {
    refreshProfile().catch(() => null);
  }, [refreshProfile]);

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials);
    localStorage.setItem('token', response.token);
    setUser(response.data);
    await refreshProfile().catch(() => response.data);
    return response;
  }, [refreshProfile]);

  const signup = useCallback(async (payload) => registerUser(payload), []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
    setFollowingIds(new Set());
  }, []);

  const isFollowing = useCallback(
    (userId) => (userId ? followingIds.has(String(userId)) : false),
    [followingIds]
  );

  const follow = useCallback(async (userId) => {
    if (!userId) return;
    const key = String(userId);
    // Optimistic update
    setFollowingIds((current) => {
      const next = new Set(current);
      next.add(key);
      return next;
    });
    try {
      await apiFollow(userId);
    } catch (error) {
      setFollowingIds((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
      throw error;
    }
  }, []);

  const unfollow = useCallback(async (userId) => {
    if (!userId) return;
    const key = String(userId);
    setFollowingIds((current) => {
      const next = new Set(current);
      next.delete(key);
      return next;
    });
    try {
      await apiUnfollow(userId);
    } catch (error) {
      setFollowingIds((current) => {
        const next = new Set(current);
        next.add(key);
        return next;
      });
      throw error;
    }
  }, []);

  const value = useMemo(() => ({
    user,
    isLoading,
    isAuthenticated: Boolean(user),
    login,
    signup,
    logout,
    refreshProfile,
    isFollowing,
    follow,
    unfollow,
  }), [follow, isFollowing, isLoading, login, logout, refreshProfile, signup, unfollow, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
