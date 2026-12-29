import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('skillproof_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('skillproof_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('skillproof_token')));

  const saveSession = useCallback((accessToken, userObj) => {
    localStorage.setItem('skillproof_token', accessToken);
    localStorage.setItem('skillproof_user', JSON.stringify(userObj));
    setToken(accessToken);
    setUser(userObj);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('skillproof_token');
    localStorage.removeItem('skillproof_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function verifySession() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        if (active) {
          setUser(res.data);
          localStorage.setItem('skillproof_user', JSON.stringify(res.data));
        }
      } catch {
        if (active) logout();
      } finally {
        if (active) setLoading(false);
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = useCallback(
    async (email, password) => {
      const res = await api.post('/auth/login', { email, password });
      saveSession(res.data.access_token, res.data.user);
      return res.data.user;
    },
    [saveSession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register', payload);
      saveSession(res.data.access_token, res.data.user);
      return res.data.user;
    },
    [saveSession]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
