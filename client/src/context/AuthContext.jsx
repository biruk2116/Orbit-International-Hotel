import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [guest, setGuest] = useState(null);
  const [staff, setStaff] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('orbit_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      const data = res.data?.data || {};
      setUser(data.user || null);
      setGuest(data.guest || null);
      setStaff(data.staff || null);
      setPermissions(data.permissions || []);
    } catch {
      localStorage.removeItem('orbit_access_token');
      setUser(null);
      setGuest(null);
      setStaff(null);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const data = res.data.data;
    localStorage.setItem('orbit_access_token', data.accessToken);
    setUser(data.user);
    setGuest(data.guest || null);
    setStaff(data.staff || null);
    setPermissions(data.permissions || []);
    return data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const data = res.data.data;
    localStorage.setItem('orbit_access_token', data.accessToken);
    setUser(data.user);
    setGuest(data.guest || null);
    setStaff(null);
    setPermissions(data.permissions || []);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('orbit_access_token');
    setUser(null);
    setGuest(null);
    setStaff(null);
    setPermissions([]);
  };

  const hasPermission = (perm) => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    return permissions.includes(perm);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        guest,
        staff,
        permissions,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshSession: loadSession,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
