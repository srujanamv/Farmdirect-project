import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, cartAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('farmdirect_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('farmdirect_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('farmdirect_token')));
  const [cartCount, setCartCount] = useState(0);

  const refreshCartCount = useCallback(async (currentUser) => {
    if (!currentUser || currentUser.role !== 'customer') {
      setCartCount(0);
      return;
    }
    try {
      const { data } = await cartAPI.getCart();
      const total = (data.cart?.items || []).reduce((sum, item) => sum + item.quantity, 0);
      setCartCount(total);
    } catch {
      setCartCount(0);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('farmdirect_token');
    localStorage.removeItem('farmdirect_user');
    setToken(null);
    setUser(null);
    setCartCount(0);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('farmdirect_token');
    if (!storedToken) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await authAPI.getMe();
      setUser(data.user);
      localStorage.setItem('farmdirect_user', JSON.stringify(data.user));
      await refreshCartCount(data.user);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout, refreshCartCount]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('farmdirect:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('farmdirect:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials);
    localStorage.setItem('farmdirect_token', data.token);
    localStorage.setItem('farmdirect_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    await refreshCartCount(data.user);
    return data;
  };

  const register = async (formData) => {
    const { data } = await authAPI.register(formData);
    localStorage.setItem('farmdirect_token', data.token);
    localStorage.setItem('farmdirect_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    await refreshCartCount(data.user);
    return data;
  };

  const getDashboardPath = (role = user?.role) => {
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'farmer') return '/farmer/dashboard';
    if (role === 'customer') return '/customer/dashboard';
    return '/';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        cartCount,
        setCartCount,
        refreshCartCount,
        refreshUser,
        login,
        register,
        logout,
        getDashboardPath
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
