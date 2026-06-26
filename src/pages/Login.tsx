/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'motion/react';
import { Trophy, Lock, AlertCircle, RefreshCw, ArrowRight } from 'lucide-react';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await login(password);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Access Denied: Incorrect password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] flex items-center justify-center p-4 relative overflow-hidden text-gray-100 font-sans">
      {/* Background visual graphics */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#00E5FF]/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-45 -right-45 w-96 h-96 bg-[#00FF99]/10 rounded-full blur-[100px] pointer-events-none" />
      
      {/* Visual glowing grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,229,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(0,229,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md relative"
      >
        {/* Decorative corner glow lines */}
        <div className="absolute -top-1 -left-1 w-8 h-8 border-t-2 border-l-2 border-[#00E5FF] rounded-tl-lg" />
        <div className="absolute -top-1 -right-1 w-8 h-8 border-t-2 border-r-2 border-[#00FF99] rounded-tr-lg" />
        <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-2 border-l-2 border-[#00FF99] rounded-bl-lg" />
        <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-2 border-r-2 border-[#00E5FF] rounded-br-lg" />

        {/* Card Body */}
        <div className="bg-[#0B1220]/80 backdrop-blur-xl border border-gray-800 rounded-xl p-8 shadow-2xl relative overflow-hidden">
          {/* Logo Heading */}
          <div className="flex flex-col items-center mb-8">
            <div className="h-14 w-14 bg-gradient-to-tr from-[#00E5FF] to-[#00FF99] rounded-2xl flex items-center justify-center shadow-lg shadow-[#00E5FF]/20 mb-4 animate-pulse">
              <Trophy className="w-8 h-8 text-black" />
            </div>
            <h1 className="text-2xl font-black uppercase tracking-wider text-white text-center">
              Championship Engine
            </h1>
            <p className="text-xs text-[#00E5FF] font-mono tracking-widest mt-1 uppercase">
              Broadcast Control Console
            </p>
          </div>

          <form onSubmit={handleAction} className="space-y-5">
            {/* Alert Message */}
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 flex gap-2.5 items-start text-xs text-rose-400 font-mono">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span>{error}</span>
              </div>
            )}

            {/* Form Input fields */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-white/40 mb-2.5 tracking-wider font-bold">
                Operator Security Access Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-white/40">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter console password"
                  className="w-full pl-10 pr-4 py-3 rounded bg-black/40 border border-white/10 text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#00E5FF] transition font-mono tracking-widest"
                  autoFocus
                />
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded font-black text-xs text-black bg-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.4)] hover:opacity-95 flex items-center justify-center gap-2 cursor-pointer transition uppercase tracking-wider font-mono"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>INITIALIZE CONSOLE</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Locked status banner */}
          <div className="mt-8 pt-4 border-t border-white/5 text-center">
            <span className="text-[9px] font-mono text-white/30 uppercase tracking-widest">
              SECURE SESSION CHANNEL • PORT 3000
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

