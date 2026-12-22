'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { auth } from '../lib/firebase';
import { signInWithCustomToken, signOut } from 'firebase/auth';
import { setToken, clearToken } from '../lib/api';

export interface UserData {
  uid: string;
  name: string;
  phone: string;
  email?: string;
  age?: string | number | null;
  gender?: string;
  bloodGroup?: string;
  role?: string;
  token?: string;
  firebaseToken?: string | null;
  isSubscribed?: boolean;
  subscriptionExpiresAt?: string | null;
  referralCode?: string;
  homeAddress?: Record<string, string>;
  workAddress?: Record<string, string>;
  otherAddress?: Record<string, string>;
  defaultAddress?: string;
  savedLocation?: { lat: number; lng: number; address?: string };
}

interface AuthSessionPayload {
  token: string;
  user: Partial<UserData> & { uid: string };
  firebaseToken?: string | null;
}

interface AuthContextType {
  user: UserData | null;
  setUser: (u: UserData | null) => void;
  applyAuthSession: (payload: AuthSessionPayload) => Promise<UserData>;
  refreshUser: () => Promise<UserData | null>;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  applyAuthSession: async (p) => ({ ...p.user, name: p.user.name || 'Patient', phone: p.user.phone || '', token: p.token }),
  refreshUser: async () => null,
  loading: true,
  logout: async () => {},
});

function writeLocalUser(next: UserData) {
  try {
    const safeCopy = { ...next };
    // Keep lightweight cached user object for immediate UI paint
    localStorage.setItem('fm_user', JSON.stringify(safeCopy));
  } catch {
    // non-fatal
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const ensureFirebaseSession = useCallback(async (customToken?: string | null) => {
    if (typeof window === 'undefined' || !auth) return;
    try {
      if (customToken) {
        await signInWithCustomToken(auth, customToken);
        return;
      }
      if (!auth.currentUser) {
        const res = await fetch('/api/proxy/auth/firebase-token', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.firebaseToken) {
            await signInWithCustomToken(auth, data.firebaseToken);
          }
        }
      }
    } catch {
      // Non-fatal: REST booking & queue polling continue without Firestore client token
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<UserData | null> => {
    try {
      const res = await fetch('/api/proxy/auth/me', {
        method: 'GET',
        credentials: 'include',
        headers: localStorage.getItem('fm_token')
          ? { Authorization: `Bearer ${localStorage.getItem('fm_token')}` }
          : undefined,
      });
      if (!res.ok) {
        if (res.status === 401) {
          clearToken();
          setUserState(null);
        }
        return null;
      }
      const data = await res.json().catch(() => null);
      const meUser = data?.user;
      if (!meUser?.uid) return null;

      const token = localStorage.getItem('fm_token') || '';
      const merged: UserData = {
        uid: meUser.uid,
        name: meUser.name || 'Patient',
        phone: meUser.phone || '',
        email: meUser.email,
        age: meUser.age,
        gender: meUser.gender,
        bloodGroup: meUser.bloodGroup,
        role: meUser.role,
        isSubscribed: Boolean(meUser.isSubscribed),
        subscriptionExpiresAt: meUser.subscriptionExpiresAt || null,
        referralCode: meUser.referralCode,
        homeAddress: meUser.homeAddress,
        workAddress: meUser.workAddress,
        otherAddress: meUser.otherAddress,
        defaultAddress: meUser.defaultAddress,
        token: token || undefined,
      };
      writeLocalUser(merged);
      setUserState(merged);
      void ensureFirebaseSession(null);
      return merged;
    } catch {
      return null;
    }
  }, [ensureFirebaseSession]);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const storedUserRaw = localStorage.getItem('fm_user');
        const storedToken = localStorage.getItem('fm_token');
        if (storedUserRaw && storedToken) {
          const parsed = JSON.parse(storedUserRaw) as UserData;
          if (parsed?.uid && active) {
            setUserState({ ...parsed, token: storedToken });
            // Ensure cookie is present if localStorage was restored cleanly
            setToken(storedToken);
          }
        }
        // Always silently verify cookie / server session when mounted
        if (storedToken || (typeof document !== 'undefined' && document.cookie.includes('fm_token='))) {
          await refreshUser();
        }
      } catch {
        clearToken();
      } finally {
        if (active) setLoading(false);
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  const setUser = useCallback((u: UserData | null) => {
    setUserState(u);
    if (u) {
      if (u.token) setToken(u.token);
      writeLocalUser(u);
    } else {
      clearToken();
    }
  }, []);

  const applyAuthSession = useCallback(
    async (payload: AuthSessionPayload): Promise<UserData> => {
      const nextUser: UserData = {
        uid: payload.user.uid,
        name: payload.user.name || 'Patient',
        phone: payload.user.phone || '',
        email: payload.user.email,
        age: payload.user.age,
        gender: payload.user.gender,
        bloodGroup: payload.user.bloodGroup,
        role: payload.user.role || 'customer',
        isSubscribed: Boolean(payload.user.isSubscribed),
        subscriptionExpiresAt: payload.user.subscriptionExpiresAt || null,
        token: payload.token,
        firebaseToken: payload.firebaseToken || null,
      };
      setToken(payload.token);
      writeLocalUser(nextUser);
      setUserState(nextUser);
      await ensureFirebaseSession(payload.firebaseToken || null);
      return nextUser;
    },
    [ensureFirebaseSession],
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/proxy/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // non-fatal
    }
    try {
      if (auth) await signOut(auth);
    } catch {
      // non-fatal
    }
    clearToken();
    setUserState(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, applyAuthSession, refreshUser, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
