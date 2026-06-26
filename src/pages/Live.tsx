/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  subscribeFixtures, 
  subscribeTeams, 
  subscribeTournamentSettings 
} from '../firebase/services';
import { Fixture, Team, TournamentSettings, GoalEvent } from '../types';
import { Trophy, Activity, Sparkles, Volume2, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Live: React.FC = () => {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [settings, setSettings] = useState<TournamentSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // States for live overlays
  const [activeMatch, setActiveMatch] = useState<Fixture | null>(null);
  const [prevGoalsCount, setPrevGoalsCount] = useState<number>(0);
  const [goalAlert, setGoalAlert] = useState<{ scorer: string; teamName: string; teamLogo: string } | null>(null);

  useEffect(() => {
    const unsubTeams = subscribeTeams((tms) => setTeams(tms));
    const unsubSettings = subscribeTournamentSettings((setts) => setSettings(setts));
    const unsubFixtures = subscribeFixtures((fixs) => {
      setFixtures(fixs);
      setLoading(false);
    });

    return () => {
      unsubTeams();
      unsubSettings();
      unsubFixtures();
    };
  }, []);

  // Monitor the active live match for goals or status updates
  useEffect(() => {
    const liveMatch = fixtures.find((f) => f.status === 'live');
    const displayMatch = liveMatch || fixtures.find((f) => f.status === 'scheduled') || fixtures[0] || null;

    setActiveMatch(displayMatch);

    if (liveMatch) {
      const currentGoals = liveMatch.goals || [];
      // Trigger GOAL overlay if goal count increased
      if (currentGoals.length > prevGoalsCount && prevGoalsCount > 0) {
        const latestGoal = currentGoals[currentGoals.length - 1];
        const scoringTeam = teams.find((t) => t.id === latestGoal.teamId);
        
        setGoalAlert({
          scorer: latestGoal.scorer,
          teamName: scoringTeam?.teamName || 'Unknown Team',
          teamLogo: scoringTeam?.logo || ''
        });

        // Clear goal animation after 7 seconds
        setTimeout(() => {
          setGoalAlert(null);
        }, 7000);
      }
      setPrevGoalsCount(currentGoals.length);
    } else {
      setPrevGoalsCount(0);
    }
  }, [fixtures, teams]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black/40 flex items-center justify-center font-mono text-xs text-[#00E5FF] tracking-widest uppercase">
        CONNECTING OBS GRAPHICS LAYERS...
      </div>
    );
  }

  const homeTeam = teams.find((t) => t.id === activeMatch?.teamHomeId);
  const awayTeam = teams.find((t) => t.id === activeMatch?.teamAwayId);
  const isLive = activeMatch?.status === 'live';
  const isFinished = activeMatch?.status === 'finished';

  return (
    <div className="min-h-screen w-full bg-transparent overflow-hidden relative font-sans p-6 text-white selection:bg-transparent">
      {/* Dynamic Fullscreen Goal Overlay Alert */}
      <AnimatePresence>
        {goalAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md"
          >
            {/* Goal particle burst background */}
            <div className="absolute inset-0 bg-gradient-to-tr from-[#00E5FF]/20 via-[#00FF99]/15 to-transparent animate-pulse pointer-events-none" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(0,229,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,229,255,0.05)_1px,transparent_1px)] bg-[size:30px_30px]" />

            <motion.div
              initial={{ scale: 0.8, y: 50, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.8, y: -50, opacity: 0 }}
              transition={{ type: 'spring', damping: 15, stiffness: 120 }}
              className="text-center space-y-6 max-w-lg px-6"
            >
              {/* Animated Glowing Goal text */}
              <motion.h2 
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 1.2 }}
                className="text-6xl sm:text-8xl font-black italic tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-[#00E5FF] via-[#00FF99] to-[#00E5FF] uppercase drop-shadow-[0_0_35px_rgba(0,229,255,0.6)] font-mono"
              >
                GOOOAL!
              </motion.h2>

              <div className="flex flex-col items-center gap-4">
                {goalAlert.teamLogo ? (
                  <img src={goalAlert.teamLogo} alt="" className="w-24 h-24 object-contain rounded-xl bg-gray-900/60 p-2 border border-gray-800 shadow-[0_0_30px_rgba(0,255,153,0.2)] animate-bounce" />
                ) : (
                  <div className="w-20 h-20 rounded bg-gray-900 border border-gray-800 flex items-center justify-center font-black text-3xl text-[#00E5FF]">
                    {goalAlert.teamName.charAt(0)}
                  </div>
                )}
                
                <div className="space-y-1">
                  <h3 className="text-2xl sm:text-3xl font-black uppercase text-white tracking-tight">{goalAlert.scorer}</h3>
                  <p className="text-xs font-mono tracking-widest text-[#00FF99] uppercase">{goalAlert.teamName}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP BROADCAST SCORE BUG */}
      {activeMatch && (
        <div className="w-full flex justify-center">
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            className="flex items-center bg-[#0B1220]/95 border border-white/10 rounded-xl shadow-[0_0_30px_rgba(0,229,255,0.15)] overflow-hidden h-14 relative"
          >
            {/* Color Accent bar */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#00E5FF] via-[#00FF99] to-[#00E5FF]" />

            {/* Sponsor logo / title */}
            <div className="hidden sm:flex flex-col justify-center px-4 h-full border-r border-white/5 bg-white/5 text-left shrink-0">
              <span className="text-[9px] font-mono font-black tracking-widest text-[#00E5FF] leading-none uppercase italic">
                {settings?.title || "Championship"}
              </span>
              {settings?.sponsor && (
                <span className="text-[7px] font-mono text-white/40 uppercase tracking-wider -mt-0.5">
                  Powered by {settings.sponsor}
                </span>
              )}
            </div>

            {/* Home Team */}
            <div className="flex items-center gap-2.5 px-4 h-full font-sans">
              {homeTeam?.logo ? (
                <img src={homeTeam.logo} alt="" className="w-6 h-6 object-contain" />
              ) : (
                <div className="w-5 h-5 bg-white/5 border border-white/10 rounded flex items-center justify-center font-bold text-[8px] text-white/50 font-mono">
                  {homeTeam?.teamName.charAt(0) || activeMatch.teamHomePlaceholder?.charAt(0) || 'H'}
                </div>
              )}
              <span className="text-xs font-black uppercase tracking-wider text-white font-mono">
                {homeTeam?.teamName?.substring(0, 3) || activeMatch.teamHomePlaceholder || 'TBD'}
              </span>
            </div>

            {/* Scores Display */}
            <div className="flex items-center justify-center bg-black/40 border-x border-white/5 h-full px-4 font-mono font-black text-lg text-[#00E5FF] drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]">
              {isLive || isFinished ? (
                <span>
                  {activeMatch.scoreHome} - {activeMatch.scoreAway}
                </span>
              ) : (
                <span className="text-[10px] text-white/30 tracking-widest uppercase font-bold">VS</span>
              )}
            </div>

            {/* Away Team */}
            <div className="flex items-center gap-2.5 px-4 h-full font-sans">
              <span className="text-xs font-black uppercase tracking-wider text-white font-mono">
                {awayTeam?.teamName?.substring(0, 3) || activeMatch.teamAwayPlaceholder || 'TBD'}
              </span>
              {awayTeam?.logo ? (
                <img src={awayTeam.logo} alt="" className="w-6 h-6 object-contain" />
              ) : (
                <div className="w-5 h-5 bg-white/5 border border-white/10 rounded flex items-center justify-center font-bold text-[8px] text-white/50 font-mono">
                  {awayTeam?.teamName.charAt(0) || activeMatch.teamAwayPlaceholder?.charAt(0) || 'A'}
                </div>
              )}
            </div>

            {/* Game Clock timer */}
            <div className="flex items-center justify-center bg-black/60 px-4 h-full border-l border-white/5 font-mono text-xs text-[#00FF99] tracking-tight shrink-0 font-bold">
              {isLive ? (
                <span className="flex items-center gap-1 font-bold">
                  <span>{String(activeMatch.timerMinutes).padStart(2, '0')}:00</span>
                  <span className="text-[8px] text-rose-500 animate-pulse">●</span>
                </span>
              ) : isFinished ? (
                <span className="text-white/40 font-black uppercase text-[9px] tracking-wider">Full Time</span>
              ) : (
                <span className="text-[#00E5FF] font-black uppercase text-[9px] tracking-wider font-mono">{activeMatch.time}</span>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* LOWER THIRD CORNER GOALS TIMELINE CRAWL */}
      {activeMatch && activeMatch.goals && activeMatch.goals.length > 0 && (
        <div className="absolute bottom-12 left-10">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-[#0B1220]/95 backdrop-blur-md border border-white/10 p-4 rounded-xl shadow-2xl max-w-sm space-y-2.5"
          >
            <div className="flex items-center gap-2 border-b border-white/5 pb-1.5">
              <Activity className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span className="text-[10px] font-mono uppercase font-black text-[#00E5FF] tracking-widest italic">Scoring Log</span>
            </div>

            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {activeMatch.goals.map((g, idx) => {
                const isHome = g.teamId === activeMatch.teamHomeId;
                return (
                  <div key={idx} className="flex items-center justify-between gap-6 text-[10px] font-mono text-white/80 py-0.5">
                    <span className="truncate font-bold">{g.scorer}</span>
                    <span className="text-right shrink-0 text-[#00FF99] font-black">{g.minute}' ({isHome ? 'H' : 'A'})</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}

      {/* TOURNAMENT TICKER BOTTOM BAR */}
      <div className="absolute bottom-0 left-0 right-0 bg-[#0B1220] border-t border-white/10 h-10 flex items-center px-6 overflow-hidden">
        {/* Animated slide ticker */}
        <div className="flex items-center gap-1.5 uppercase font-mono text-[9px] text-[#00FF99] font-black shrink-0 border-r border-white/5 pr-4 mr-4 bg-[#0B1220] z-10 relative">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00FF99] animate-ping" />
          <span>BROADCAST TICKER</span>
        </div>

        <div className="flex-1 overflow-hidden relative">
          <motion.div 
            animate={{ x: ['100%', '-100%'] }}
            transition={{ repeat: Infinity, ease: 'linear', duration: 25 }}
            className="flex items-center gap-12 text-[10px] font-mono text-white/40 whitespace-nowrap"
          >
            <span>{settings?.title} DIRECT FEED ACTIVE</span>
            <span>•</span>
            <span>NEXT MATCH PREPARATION: A1 vs B2, A2 vs B1 SETUP COMPLETE</span>
            <span>•</span>
            <span>OBS PREVIEW PORT 3000 CONSOLE STABILIZED</span>
            <span>•</span>
            <span>SPONSORED BY: {settings?.sponsor || 'GLOBAL SPORTS'}</span>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
