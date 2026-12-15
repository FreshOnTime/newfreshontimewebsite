'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { apiFetch } from '@/lib/api/client';
import { refreshSession } from '@/lib/api/authenticated-fetch';
import { scheduleIdleTask } from '@/lib/utils/idleCallback';

interface User {
  userId: string;
  firstName: string;
  lastName?: string;
  email?: string;
  phoneNumber: string;
  role: string;
  managedAuth?: boolean;
  sessionExpiresAt?: number;
  resumeBusinessOnboarding?: boolean;
  secondaryRoles?: string[];
  _id: string;
  registrationAddress?: {
    recipientName: string;
    streetAddress: string;
    streetAddress2?: string;
    town: string;
    city: string;
    state: string;
    postalCode: string;
    countryCode: string;
    phoneNumber: string;
    type: 'Home' | 'Business' | 'School' | 'Other';
  };
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  signup: (data: SignupData) => Promise<{ verificationRequired: boolean }>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

export interface ServerError extends Error {
  fieldErrors?: Record<string, string[]>;
}

interface SignupData {
  businessName?: string;
  firstName: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  password: string;
  registrationAddress?: {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    province: string;
    postalCode: string;
    country: string;
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

async function loadFirebaseAuth() {
  const [firebaseAuth, firebaseConfig] = await Promise.all([
    import('firebase/auth'),
    import('@/config/firebase'),
  ]);

  return { firebaseAuth, auth: firebaseConfig.auth };
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pathname = usePathname();

  const clearError = useCallback(() => setError(null), []);

  const refreshAuth = useCallback(async () => {
    try {
      const response = await refreshSession();

      if (response.ok) {
        const userResponse = await apiFetch('/api/auth/me');
        if (userResponse.ok) {
          const data = await userResponse.json();
          setUser(data.user);
        } else {
          setUser(null);
        }
      } else if ([400, 401, 403].includes(response.status)) {
        setUser(null);
        if (/^\/(admin|dashboard|profile|orders|checkout|bags|wishlist)(\/|$)/.test(window.location.pathname)) {
          const redirect = window.location.pathname + window.location.search;
          window.location.replace('/auth/login?expired=1&redirect=' + encodeURIComponent(redirect));
        }
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setLoading(false);
      return;
    }

    const checkAuth = async () => {
      try {
        setLoading(true);
        const response = await apiFetch('/api/auth/me');

        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        } else if (response.status === 401) {
          const data = await response.json().catch(() => null) as { canRefresh?: boolean } | null;
          if (data?.canRefresh) {
            await refreshAuth();
          } else {
            setUser(null);
          }
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        setLoading(false);
      }
    };

    const shouldCheckImmediately =
      pathname.startsWith('/admin') ||
      pathname.startsWith('/profile') ||
      pathname.startsWith('/orders') ||
      pathname.startsWith('/dashboard') ||
      pathname === '/join' ||
      pathname.startsWith('/bags') ||
      pathname.startsWith('/wishlist') ||
      pathname.startsWith('/checkout') ||
      pathname === '/saved' ||
      pathname === '/following' ||
      pathname.startsWith('/requests') ||
      pathname.startsWith('/claims') ||
      pathname.startsWith('/trade');

    if (shouldCheckImmediately) {
      checkAuth();
      return;
    }

    const deferredTask = scheduleIdleTask(checkAuth, {
      timeout: 4000,
      fallbackDelayMs: 2500,
    });

    return () => deferredTask.cancel();
  }, [pathname, refreshAuth, user]);

  useEffect(() => {
    if (!user?.userId) return;
    const check = () => { void refreshAuth(); };
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    const interval = window.setInterval(check, 5 * 60 * 1000);
    const deadline = user.sessionExpiresAt
      ? window.setTimeout(check, Math.max(0, user.sessionExpiresAt * 1000 - Date.now()) + 50)
      : undefined;
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      if (deadline !== undefined) window.clearTimeout(deadline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [user?.userId, user?.sessionExpiresAt, refreshAuth]);

  const login = useCallback(async (identifier: string, password: string, rememberMe = false) => {
    try {
      clearError();
      setLoading(true);

      const response = await apiFetch('/api/auth/signin', {
        method: 'POST',
        body: JSON.stringify({ identifier, password, rememberMe }),
      });

      const data = await response.json();
      if (response.ok) {
        setUser(data.user);
        return data.user;
      }

      setError(data.error || 'Login failed');
      throw new Error(data.error || 'Login failed');
    } catch (error) {
      if (error instanceof Error) setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [clearError]);

  const loginWithGoogle = useCallback(async () => {
    try {
      clearError();
      setLoading(true);

      const { firebaseAuth, auth } = await loadFirebaseAuth();
      const credential = await firebaseAuth.signInWithPopup(auth, new firebaseAuth.GoogleAuthProvider());
      const idToken = await credential.user.getIdToken();
      const response = await apiFetch('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Google sign-in failed');

      setUser(data.user);
      return data.user;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Google sign-in failed';
      setError(message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [clearError]);

  const signup = useCallback(async (data: SignupData) => {
    try {
      clearError();
      setLoading(true);

      const response = await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      const responseData = await response.json();

      if (response.ok) {
        if (responseData.verificationRequired) return { verificationRequired: true };
        setUser(responseData.user);
        return { verificationRequired: false };
      }

      const err = new Error(responseData.error || 'Signup failed') as ServerError;
      if (responseData.details) err.fieldErrors = responseData.details;
      if (responseData.errors) err.fieldErrors = { ...(err.fieldErrors || {}), ...responseData.errors };
      setError(responseData.error || 'Signup failed');
      throw err;
    } catch (error) {
      if (error instanceof Error) setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [clearError]);

  const logout = useCallback(async () => {
    try {
      setLoading(true);
      await apiFetch('/api/auth/logout', { method: 'POST' });
      if (!user?.managedAuth) {
        const { firebaseAuth, auth } = await loadFirebaseAuth();
        await firebaseAuth.signOut(auth);
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setLoading(false);
    }
  }, [user?.managedAuth]);

  const value = React.useMemo(() => ({
    user,
    loading,
    error,
    clearError,
    login,
    loginWithGoogle,
    signup,
    logout,
    refreshAuth,
  }), [user, loading, error, clearError, refreshAuth, login, loginWithGoogle, signup, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
