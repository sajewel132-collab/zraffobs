/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { TournamentSettings } from '../types';
import { 
  LayoutDashboard, 
  Users, 
  Layers, 
  CalendarDays, 
  Tv2, 
  Settings as SettingsIcon, 
  LogOut, 
  Menu, 
  X, 
  TrendingUp, 
  Bell, 
  Clock, 
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardLayoutProps {
  children: React.ReactNode;
  settings: TournamentSettings;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, settings }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const navigation = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Teams', path: '/teams', icon: Users },
    { name: 'Groups', path: '/groups', icon: Layers },
    { name: 'Fixtures & Scores', path: '/fixtures', icon: CalendarDays },
    { name: 'OBS Live Page', path: '/live', icon: Tv2, external: true },
    { name: 'Public Share Page', path: '/public', icon: Globe, external: true },
    { name: 'Tournament Settings', path: '/settings', icon: SettingsIcon },
  ];

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to log out?")) {
      await logout();
      navigate('/login');
    }
  };

  const activeColor = settings.themeColor || '#00E5FF';

  const controlNav = navigation.filter(n => !n.external);
  const productionNav = navigation.filter(n => n.external);

  return (
    <div className="h-screen w-screen bg-[#0B1220] text-white font-sans flex flex-col overflow-hidden selection:bg-[#00E5FF] selection:text-black relative">
      <div className="flex flex-1 relative overflow-hidden h-full">
        
        {/* Left Sidebar - Desktop */}
        <aside className="hidden md:flex flex-col w-64 bg-[#080D16] border-r border-white/10 shrink-0 h-full justify-between">
          <div className="flex flex-col flex-1 min-h-0">
            {/* Top Logo / Sponsor Brand block */}
            <div className="p-6 flex items-center gap-3 border-b border-white/5 bg-gradient-to-r from-[#00E5FF]/10 to-transparent shrink-0">
              {settings.logo ? (
                <img 
                  src={settings.logo} 
                  alt="" 
                  className="w-10 h-10 object-contain rounded bg-[#0B1220] p-1 border border-white/10 shadow-[0_0_15px_rgba(0,229,255,0.4)]" 
                />
              ) : (
                <div className="w-10 h-10 bg-[#00E5FF] rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(0,229,255,0.4)] shrink-0">
                  <svg className="w-6 h-6 text-[#0B1220]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/>
                  </svg>
                </div>
              )}
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-black tracking-widest text-[#00E5FF] font-mono leading-none">BROADCAST</span>
                <span className="text-sm font-bold uppercase tracking-tight truncate text-white">{settings.title || "CUP SUPREME"}</span>
              </div>
            </div>

            {/* Navigation Scroller */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              <div>
                <div className="px-3 pb-2 text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] font-mono">Tournament Control</div>
                <nav className="space-y-1">
                  {controlNav.map((item) => {
                    const isActive = location.pathname === item.path;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.name}
                        to={item.path}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition duration-200 relative ${
                          isActive 
                            ? 'text-white bg-white/5 border-l-2' 
                            : 'text-white/60 hover:text-white hover:bg-white/5'
                        }`}
                        style={{ borderLeftColor: isActive ? activeColor : 'transparent' }}
                      >
                        <Icon className="w-4 h-4" style={{ color: isActive ? activeColor : undefined }} />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div>
                <div className="px-3 pb-2 text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] font-mono">Live Production</div>
                <nav className="space-y-1">
                  {productionNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.name}
                        href={item.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 px-3 py-2 text-[#00FF99] hover:bg-[#00FF99]/10 rounded-lg text-sm font-bold transition-all"
                      >
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00FF99] opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00FF99]"></span>
                        </span>
                        <span>{item.name}</span>
                      </a>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>

          {/* Footer of Sidebar */}
          <div className="p-4 border-t border-white/5 bg-black/20 shrink-0">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 border border-white/10 flex items-center justify-center font-mono font-bold text-xs text-[#00E5FF]">
                {user?.email?.charAt(0).toUpperCase() || 'A'}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold truncate text-white">{user?.email?.split('@')[0]}</span>
                <span className="text-[10px] text-white/40 font-mono">v1.2.0-Production</span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full py-2 bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/20 rounded font-bold text-[10px] uppercase transition-all cursor-pointer"
            >
              Log Out Operator
            </button>
          </div>
        </aside>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              {/* Overlay */}
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.5 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 bg-black z-50 md:hidden"
              />
              
              {/* Drawer */}
              <motion.aside 
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'tween', duration: 0.25 }}
                className="fixed top-0 bottom-0 left-0 w-64 bg-[#080D16] border-r border-white/10 p-5 z-50 md:hidden flex flex-col justify-between h-full"
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 bg-gradient-to-br from-[#00E5FF] to-[#00FF99] rounded flex items-center justify-center font-bold text-black text-xs">
                        FT
                      </div>
                      <span className="font-bold text-white text-sm">FT MANAGER</span>
                    </div>
                    <button 
                      onClick={() => setMobileOpen(false)}
                      className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <nav className="space-y-1">
                    {navigation.map((item) => {
                      const isActive = location.pathname === item.path;
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.name}
                          to={item.path}
                          onClick={() => setMobileOpen(false)}
                          target={item.external ? '_blank' : undefined}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                            isActive 
                              ? 'text-white bg-white/5 border-l-2' 
                              : 'text-gray-400 hover:text-white hover:bg-white/5'
                          }`}
                          style={{ borderLeftColor: isActive ? activeColor : undefined }}
                        >
                          <Icon className="w-4 h-4" style={{ color: isActive ? activeColor : undefined }} />
                          <span>{item.name}</span>
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                <div className="space-y-3 pt-4 border-t border-white/5">
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log out</span>
                  </button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Right Content Column */}
        <div className="flex-1 flex flex-col bg-[#0B1220] relative h-full overflow-hidden">
          
          {/* Top Header Navigation */}
          <header className="h-16 border-b border-white/10 flex items-center justify-between px-4 sm:px-8 bg-[#0B1220]/50 backdrop-blur-xl shrink-0 z-10">
            <div className="flex items-center gap-3 sm:gap-6 min-w-0">
              <button 
                onClick={() => setMobileOpen(true)}
                className="md:hidden p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition"
              >
                <Menu className="w-6 h-6" />
              </button>

              <h1 className="text-base sm:text-lg font-black italic tracking-tighter uppercase text-white/90 truncate">
                {settings.title ? (
                  <>
                    {settings.title.split(' ')[0]} <span className="text-[#00E5FF]">{settings.title.split(' ').slice(1).join(' ')}</span>
                  </>
                ) : (
                  <>WORLD ELITE <span className="text-[#00E5FF]">CHAMPIONSHIP</span></>
                )}
              </h1>
              {settings.sponsor && (
                <>
                  <div className="h-4 w-px bg-white/10 hidden md:block" />
                  <div className="hidden md:flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono">Sponsor</span>
                    <div className="px-2 py-0.5 border border-white/20 rounded text-[10px] font-black uppercase text-[#00FF99]">
                      {settings.sponsor}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-4 shrink-0">
              {/* Notification system */}
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 text-gray-400 hover:text-white rounded bg-white/5 border border-white/10 relative transition cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-[#00FF99] rounded-full animate-pulse" />
                </button>
                
                <AnimatePresence>
                  {showNotifications && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute right-0 mt-2 w-72 bg-[#0B1220]/95 backdrop-blur-lg border border-white/10 rounded-xl shadow-2xl p-4 z-50 text-xs text-white"
                      >
                        <h3 className="font-semibold text-sm text-white mb-2 pb-1.5 border-b border-white/10 flex justify-between items-center">
                          <span>Broadcast Log</span>
                          <span className="text-[10px] text-[#00E5FF] uppercase font-mono font-bold">Real-time</span>
                        </h3>
                        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                          <div className="flex gap-2 text-gray-300">
                            <span className="text-[#00E5FF] font-semibold font-mono">●</span>
                            <div>
                              <p>Database synchronization connected.</p>
                              <span className="text-[9px] text-white/40">Just now</span>
                            </div>
                          </div>
                          <div className="flex gap-2 text-gray-300">
                            <span className="text-[#00FF99] font-semibold font-mono">●</span>
                            <div>
                              <p>OBS Engine connected on port 3000.</p>
                              <span className="text-[9px] text-white/40">2 minutes ago</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex flex-col items-end">
                <span className="text-[10px] text-white/40 font-bold uppercase leading-none font-mono">Live Status</span>
                <span className="text-xs font-mono text-[#00FF99]">STREAM ACTIVE</span>
              </div>
            </div>
          </header>

          {/* Scrollable Main Content Frame */}
          <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8 pb-16">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="max-w-7xl mx-auto"
            >
              {children}
            </motion.div>
          </main>

          {/* Bottom Status Bar */}
          <footer className="w-full h-8 bg-[#080D16] border-t border-white/10 flex items-center justify-between px-6 shrink-0 z-20">
            <div className="flex items-center gap-6">
               <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-[#00FF99] animate-pulse"></div>
                 <span className="text-[10px] font-bold uppercase text-white/60 tracking-wider font-mono">Firebase Cloud: Connected</span>
               </div>
               <div className="text-[10px] font-bold text-white/30 uppercase font-mono">Latency: 14ms</div>
            </div>
            <div className="flex items-center gap-4 text-[10px] font-mono text-white/40 uppercase">
               <span>Admin: {user?.email?.split('@')[0]}</span>
               <span className="text-white/10">|</span>
               <span>{new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
               <span className="text-white/10">|</span>
               <span className="text-[#00E5FF]">PROD-ENV-01</span>
            </div>
          </footer>
        </div>

      </div>
    </div>
  );
};
