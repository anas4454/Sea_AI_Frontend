import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { loginApi, getCurrentUserApi, logoutApi } from '../api/authApi';
import { clearDashboardCache } from '../api/userApi';

const AuthContext = createContext(null);
const CACHED_USER_KEY = 'sea-ai-user';

const normalizeUser = (userData) => {
  if (!userData) return null;
  return {
    ...userData,
    role: typeof userData.role === 'object' ? userData.role?.name : userData.role,
  };
};

const readCachedUser = () => {
  if (!localStorage.getItem('token')) {
    localStorage.removeItem(CACHED_USER_KEY);
    return null;
  }

  try {
    const cachedUser = localStorage.getItem(CACHED_USER_KEY);
    return cachedUser ? normalizeUser(JSON.parse(cachedUser)) : null;
  } catch (error) {
    localStorage.removeItem(CACHED_USER_KEY);
    console.warn('Could not read the cached login session:', error);
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readCachedUser);
  const [loading, setLoading] = useState(
    () => Boolean(localStorage.getItem('token')) && !user,
  );
  const sessionCheckRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    if (!localStorage.getItem('token')) {
      localStorage.removeItem(CACHED_USER_KEY);
      return undefined;
    }

    if (!sessionCheckRef.current) {
      sessionCheckRef.current = getCurrentUserApi().then((response) => {
        if (!response?.success || !response.user) {
          throw new Error(response?.message || 'The current-user response is invalid.');
        }
        return normalizeUser(response.user);
      });
    }

    sessionCheckRef.current
      .then((currentUser) => {
        if (isMounted) {
          localStorage.setItem(CACHED_USER_KEY, JSON.stringify(currentUser));
          setUser(currentUser);
        }
      })
      .catch((error) => {
        if (isMounted) {
          localStorage.removeItem('token');
          localStorage.removeItem(CACHED_USER_KEY);
          clearDashboardCache();
          setUser(null);
          console.warn('Could not restore the saved login session:', error);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await loginApi(credentials);
    if (!response?.success || !response.token || !response.user) {
      throw new Error(response?.message || 'The login response did not include a user and token.');
    }

    const normalizedUser = normalizeUser(response.user);

    clearDashboardCache();
    localStorage.setItem('token', response.token);
    localStorage.setItem(CACHED_USER_KEY, JSON.stringify(normalizedUser));
    setUser(normalizedUser);
    return normalizedUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch (error) {
      console.warn('The logout request failed; the local session will still be cleared:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem(CACHED_USER_KEY);
      clearDashboardCache();
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    role: user?.role || null,
    login,
    logout,
    loading,
  }), [user, login, logout, loading]);

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
};