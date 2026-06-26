/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { subscribeTournamentSettings } from './firebase/services';
import { TournamentSettings } from './types';

// Layout
import { DashboardLayout } from './layouts/DashboardLayout';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Teams } from './pages/Teams';
import { Groups } from './pages/Groups';
import { Fixtures } from './pages/Fixtures';
import { Live } from './pages/Live';
import { PublicShare } from './pages/PublicShare';
import { Settings } from './pages/Settings';

// Loader indicator
import { Loader2 } from 'lucide-react';

// Private Route Guard Wrapper
const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1220] flex flex-col items-center justify-center gap-3 font-mono text-xs text-gray-500 uppercase tracking-widest">
        <Loader2 className="w-6 h-6 text-[#00E5FF] animate-spin" />
        <span>Authenticating operator access...</span>
      </div>
    );
  }

  return user ? <>{children}</> : <Navigate to="/login" replace />;
};

// Dashboard Layout wrapper to automatically stream settings updates
const DashboardWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<TournamentSettings | null>(null);

  useEffect(() => {
    return subscribeTournamentSettings((data) => setSettings(data));
  }, []);

  if (!settings) {
    return (
      <div className="min-h-screen bg-[#0B1220] flex flex-col items-center justify-center gap-3 font-mono text-xs text-gray-500 uppercase tracking-widest">
        <Loader2 className="w-6 h-6 text-[#00E5FF] animate-spin" />
        <span>Syncing layout parameters...</span>
      </div>
    );
  }

  return <DashboardLayout settings={settings}>{children}</DashboardLayout>;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication page */}
          <Route path="/login" element={<Login />} />

          {/* Completely Public Screens (No authentication required!) */}
          <Route path="/live" element={<Live />} />
          <Route path="/public" element={<PublicShare />} />

          {/* Authenticated Dashboard Management Routes */}
          <Route 
            path="/" 
            element={
              <PrivateRoute>
                <DashboardWrapper>
                  <Dashboard />
                </DashboardWrapper>
              </PrivateRoute>
            } 
          />
          <Route 
            path="/teams" 
            element={
              <PrivateRoute>
                <DashboardWrapper>
                  <Teams />
                </DashboardWrapper>
              </PrivateRoute>
            } 
          />
          <Route 
            path="/groups" 
            element={
              <PrivateRoute>
                <DashboardWrapper>
                  <Groups />
                </DashboardWrapper>
              </PrivateRoute>
            } 
          />
          <Route 
            path="/fixtures" 
            element={
              <PrivateRoute>
                <DashboardWrapper>
                  <Fixtures />
                </DashboardWrapper>
              </PrivateRoute>
            } 
          />
          <Route 
            path="/settings" 
            element={
              <PrivateRoute>
                <DashboardWrapper>
                  <Settings />
                </DashboardWrapper>
              </PrivateRoute>
            } 
          />

          {/* Fallback routing */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
