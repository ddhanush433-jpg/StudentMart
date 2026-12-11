import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('sm_user') || 'null');
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('sm_token'));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('sm_token')));
  const { notify } = useToast();

  const persist = useCallback((nextToken, nextUser) => {
    localStorage.setItem('sm_token', nextToken);
    localStorage.setItem('sm_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('sm_token');
    localStorage.removeItem('sm_user');
    setToken(null);
    setUser(null);
  }, []);

  // Validate a stored token once on first load
  useEffect(() => {
    const storedToken = localStorage.getItem('sm_token');
    if (!storedToken) {
      setLoading(false);
      return;
    }

    let active = true;
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user);
        localStorage.setItem('sm_user', JSON.stringify(data.user));
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem('sm_token');
        localStorage.removeItem('sm_user');
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Log out automatically if the token expires mid-session
  useEffect(() => {
    const onUnauthorized = () => {
      if (!localStorage.getItem('sm_token')) return;
      clearSession();
      notify('Your session expired. Please log in again.', 'error');
    };
    window.addEventListener('sm:unauthorized', onUnauthorized);
    return () => window.removeEventListener('sm:unauthorized', onUnauthorized);
  }, [clearSession, notify]);

  const login = useCallback(
    async (email, password) => {
      const { data } = await api.post('/auth/login', { email, password });
      persist(data.token, data.user);
      return data.user;
    },
    [persist]
  );

  const register = useCallback(
    async (name, email, password) => {
      const { data } = await api.post('/auth/register', { name, email, password });
      persist(data.token, data.user);
      return data.user;
    },
    [persist]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const updateProfile = useCallback(
    async (payload) => {
      const { data } = await api.put('/auth/profile', payload);
      setUser(data.user);
      localStorage.setItem('sm_user', JSON.stringify(data.user));
      return data.user;
    },
    []
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, token, loading, login, register, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

export default AuthContext;
