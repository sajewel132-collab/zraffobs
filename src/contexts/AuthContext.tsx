/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in via password session
    const isAuthenticated = localStorage.getItem('championship_console_auth') === 'true';
    if (isAuthenticated) {
      setUser({
        uid: 'admin-operator',
        email: 'operator@championship.local',
        role: 'admin'
      });
    } else {
      setUser(null);
    }
    setLoading(false);
  }, []);

  const login = async (password: string) => {
    setLoading(true);
    try {
      if (password === 'Arabi45#') {
        const profile: UserProfile = {
          uid: 'admin-operator',
          email: 'operator@championship.local',
          role: 'admin'
        };
        localStorage.setItem('championship_console_auth', 'true');
        setUser(profile);
        return profile;
      } else {
        throw new Error('Access Denied: Incorrect operator access password.');
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      localStorage.removeItem('championship_console_auth');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

