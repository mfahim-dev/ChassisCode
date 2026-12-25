import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getCurrentUser,
  loginAccount,
  registerAccount,
  updateGaragePrivacy,
} from '../api/client.js';

const TOKEN_STORAGE_KEY = 'chassiscode_auth_token';

const AuthContext = createContext(null);

function readStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function writeStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures in restricted browser contexts.
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(readStoredToken()));

  useEffect(() => {
    let active = true;
    if (!token) {
      setUser(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    getCurrentUser(token)
      .then((data) => {
        if (active) setUser(data.user || null);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          writeStoredToken('');
          setToken('');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const register = useCallback(async (payload) => {
    const data = await registerAccount(payload);
    writeStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginAccount(payload);
    writeStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    writeStoredToken('');
    setToken('');
    setUser(null);
  }, []);

  const setGaragePublic = useCallback(
    async (garagePublic) => {
      if (!token) throw new Error('Authentication required');
      const data = await updateGaragePrivacy(token, garagePublic);
      setUser(data.user);
      return data.user;
    },
    [token]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      register,
      login,
      logout,
      setGaragePublic,
    }),
    [token, user, loading, register, login, logout, setGaragePublic]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
