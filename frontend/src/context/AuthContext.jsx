import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Hydrate user from /auth/me on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/auth/me')
        .then(({ data }) => setUser(data.user))
        .catch(() => localStorage.removeItem('token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (credentials) => {
    try {
      const { data } = await api.post('/auth/login', credentials);
      localStorage.setItem('token', data.token);
      // Hydrate full user profile
      const { data: meData } = await api.get('/auth/me');
      setUser(meData.user);
      return data;
    } catch (error) {
      throw error.response?.data?.error || error.response?.data?.message || 'Login failed';
    }
  };

  const signup = async (signupData) => {
    try {
      const { data } = await api.post('/auth/signup', signupData);
      if (data.token) {
        localStorage.setItem('token', data.token);
        const { data: meData } = await api.get('/auth/me');
        setUser(meData.user);
      }
      return data;
    } catch (error) {
      throw error.response?.data?.error || error.response?.data?.message || 'Signup failed';
    }
  };

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
    // Navigate to '/' is handled by the component that calls logout
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, isAuthenticated: !!user, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
