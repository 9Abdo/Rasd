import React, { useEffect, useState } from 'react';
import {
  login as loginRequest,
  logout as logoutRequest,
  me,
  updateAccount as updateAccountRequest,
} from '../api/auth';
import { AuthContext, type AuthUser } from './authTypes';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('rasd_auth_token');
    if (!token) {
      setLoading(false);
      return;
    }

    me()
      .then(setUser)
      .catch(() => localStorage.removeItem('rasd_auth_token'))
      .finally(() => setLoading(false));
  }, []);

  const login = async (username: string, password: string) => {
    const result = await loginRequest(username, password);
    localStorage.setItem('rasd_auth_token', result.token);
    setUser(result.user);
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } finally {
      localStorage.removeItem('rasd_auth_token');
      setUser(null);
    }
  };

  const updateAccount = async (
    username: string,
    currentPassword: string,
    password?: string,
  ) => {
    const updated = await updateAccountRequest({
      username,
      current_password: currentPassword,
      password: password || undefined,
      password_confirmation: password || undefined,
    });
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateAccount }}>
      {children}
    </AuthContext.Provider>
  );
};

