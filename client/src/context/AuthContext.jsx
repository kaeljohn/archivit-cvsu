import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchCurrentUser, loginUser, logoutUser } from '../api/auth.api';
import { fetchActionCounts, toggleSavedCapstone } from '../api/capstone.api';
import { AuthContext } from './authStore';

const EMPTY_COUNTS = { incomingRequests: 0, pendingCapstones: 0, fallbackRequests: 0 };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [actionCounts, setActionCounts] = useState(EMPTY_COUNTS);
  const [loading, setLoading] = useState(true);

  const refreshActionCounts = useCallback(async () => {
    try {
      const response = await fetchActionCounts();
      setActionCounts(response?.data || EMPTY_COUNTS);
    } catch {
      setActionCounts(EMPTY_COUNTS);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const response = await fetchCurrentUser();
      const currentUser = response?.data?.user || null;
      setUser(currentUser);
      if (currentUser?.isVerified) {
        refreshActionCounts();
      } else {
        setActionCounts(EMPTY_COUNTS);
      }
    } catch {
      setUser(null);
      setActionCounts(EMPTY_COUNTS);
    } finally {
      setLoading(false);
    }
  }, [refreshActionCounts]);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((response) => {
        if (!active) return;
        const currentUser = response?.data?.user || null;
        setUser(currentUser);
        if (currentUser?.isVerified) {
          fetchActionCounts()
            .then((countsRes) => {
              if (active) setActionCounts(countsRes?.data || EMPTY_COUNTS);
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
          setActionCounts(EMPTY_COUNTS);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials);
    const loggedInUser = response?.data?.user || null;
    setUser(loggedInUser);
    if (loggedInUser?.isVerified) {
      refreshActionCounts();
    }
    return loggedInUser;
  }, [refreshActionCounts]);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setActionCounts(EMPTY_COUNTS);
    }
  }, []);

  const toggleBookmark = useCallback(async (capstoneId) => {
    const response = await toggleSavedCapstone(capstoneId);
    const savedCapstones = response?.data?.savedCapstones || [];
    setUser((prev) => (prev ? { ...prev, savedCapstones } : prev));
    return Boolean(response?.data?.saved);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      actionCounts,
      isAuthenticated: Boolean(user),
      isVerified: Boolean(user?.isVerified),
      login,
      logout,
      refreshUser,
      refreshActionCounts,
      toggleBookmark,
    }),
    [user, loading, actionCounts, login, logout, refreshUser, refreshActionCounts, toggleBookmark]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
