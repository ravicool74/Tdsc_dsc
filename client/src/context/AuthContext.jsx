import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('triveni_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [publicConfig, setPublicConfig] = useState({
    companyName: 'TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED',
    projectName: 'TRIVENI DSC Application Management System',
    mainWebsiteUrl: 'https://www.trivenidsc.com',
    portalUrl: 'https://apply.trivenidsc.com',
    supportEmail: 'support@trivenidsc.com',
    supportPhone: '+91-9876543210',
  });

  useEffect(() => {
    api
      .get('/system/public-config')
      .then((res) => {
        if (res.data?.data) setPublicConfig(res.data.data);
      })
      .catch(() => {});

    const token = localStorage.getItem('triveni_access_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        const u = res.data?.data?.user;
        if (u) {
          setUser(u);
          localStorage.setItem('triveni_user', JSON.stringify(u));
        }
      })
      .catch(() => {
        localStorage.removeItem('triveni_access_token');
        localStorage.removeItem('triveni_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { accessToken, user: loggedUser } = res.data.data;
    localStorage.setItem('triveni_access_token', accessToken);
    localStorage.setItem('triveni_user', JSON.stringify(loggedUser));
    setUser(loggedUser);
    return loggedUser;
  };

  const registerCustomer = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { accessToken, user: registeredUser } = res.data.data;
    localStorage.setItem('triveni_access_token', accessToken);
    localStorage.setItem('triveni_user', JSON.stringify(registeredUser));
    setUser(registeredUser);
    return registeredUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('triveni_access_token');
    localStorage.removeItem('triveni_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, publicConfig, login, registerCustomer, logout, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
