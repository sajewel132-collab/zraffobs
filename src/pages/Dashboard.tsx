/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  subscribeTournamentSettings, 
  subscribeTeams, 
  subscribeGroups, 
  subscribeFixtures 
} from '../firebase/services';
import { calculateGroupStandings } from '../utils/standings';
import { Team, Group, Fixture, TournamentSettings, GroupStanding } from '../types';
import { 
  Trophy, 
  Users, 
  Layers, 
  Tv2, 
  CalendarDays, 
  TrendingUp, 
  Sparkles,
  Play,
  ArrowRight,
  Activity
} from 'lucide-react';
import { motion } from 'motion/react';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<TournamentSettings | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubSettings = subscribeTournamentSettings((setts) => setSettings(setts));
    const unsubTeams = subscribeTeams((tms) => setTeams(tms));
    const unsubGroups = subscribeGroups((gps) => setGroups(gps));
    const unsubFixtures = subscribeFixtures((fixs) => {
      setFixtures(fixs);
      setLoading(false);
    });

    return () => {
      unsubSettings();
      unsubTeams();
      unsubGroups();
      unsubFixtures();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Activity className="w-8 h-8 text-[#00E5FF] animate-spin" />
        <p className="text-xs font-mono uppercase text-gray-500 tracking-widest">LOADING CONTROL ROOM DATABASE...</p>
      </div>
    );
  }

  // Calculate statistics
  const totalTeams = teams.length;
  const assignedSlots = groups.reduce((acc, g) => {
    let count = 0;
    if (g.slot1) count++;
    if (g.slot2) count++;
    return acc + count;
  }, 0);
  
  const liveMatches = fixtures.filter(f => f.status === 'live');
  const finishedMatches = fixtures.filter(f => f.status === 'finished');
  const totalMatches = fixtures.length;

  const themeColor = settings?.themeColor || '#00E5FF';

  return (
    <div className="space-y-8 pb-12">
      {/* Visual Header Banner */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-white/5 to-transparent border border-white/10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-full bg-gradient-to-l from-[#00E5FF]/5 to-transparent pointer-events-none" />
        
        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/5 border border-white/10 text-xs font-mono font-bold text-[#00FF99]">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>TV BROADCAST DECK ACTIVE</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black uppercase text-white tracking-tight italic">
            {settings?.title}
          </h2>
          <p className="text-sm text-white/60 max-w-xl">
            Manage your rosters, run automated group matchmaking, control live clocks/scores, and output instant graphics directly to OBS Studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
          <button
            onClick={() => navigate('/live')}
            className="px-5 py-2.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white uppercase tracking-wider transition flex items-center gap-2 cursor-pointer"
          >
            <Tv2 className="w-4 h-4 text-[#00E5FF]" />
            <span>OBS Source Screen</span>
          </button>
          
          <button
            onClick={() => navigate('/fixtures')}
            className="px-5 py-2.5 rounded text-black font-extrabold text-xs bg-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.4)] hover:bg-[#00E5FF]/90 transition uppercase tracking-wider flex items-center gap-2 cursor-pointer"
          >
            <span>Live Scoring Room</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Cards Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Teams Registered', val: `${totalTeams}/16`, icon: Users, sub: `${16 - totalTeams} Slots Remaining`, col: '#00E5FF' },
          { title: 'Groups Allocation', val: `${assignedSlots}/16`, icon: Layers, sub: `${assignedSlots} Slots Filled`, col: '#00FF99' },
          { title: 'Live Fixtures', val: liveMatches.length, icon: Play, sub: `${liveMatches.length} matches active`, col: '#FF4D4D' },
          { title: 'Matches Completed', val: `${finishedMatches.length}/${totalMatches}`, icon: CalendarDays, sub: `${totalMatches - finishedMatches.length} remaining`, col: '#FFA500' }
        ].map((s, idx) => (
          <div key={idx} className="bg-white/5 border border-white/10 rounded-xl p-5 flex items-center justify-between shadow-lg relative group overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: s.col }} />
            <div className="space-y-1 relative z-10">
              <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-white/40 block">{s.title}</span>
              <p className="text-2xl font-black text-white">{s.val}</p>
              <span className="text-[10px] text-white/50 font-mono">{s.sub}</span>
            </div>
            <div className="p-3 rounded bg-white/5 border border-white/5 text-white/60 group-hover:text-white transition">
              <s.icon className="w-5 h-5" style={{ color: s.col }} />
            </div>
          </div>
        ))}
      </div>

      {/* Main split grid: Standings summary & Upcoming/Live Ticker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column (2 cols span): Groups Standings Summary */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#00E5FF]" />
              <h3 className="text-base font-black text-white uppercase tracking-wider italic">Group Standings Summary</h3>
            </div>
            <button
              onClick={() => navigate('/groups')}
              className="text-[10px] text-[#00E5FF] font-mono font-bold uppercase tracking-wider hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>MANAGE GROUPS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((group) => {
              const groupStandings = calculateGroupStandings(group, teams, fixtures);
              return (
                <div key={group.id} className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3 shadow-md relative">
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">{group.groupName}</span>
                    <span className="text-[9px] uppercase font-mono font-bold text-[#00E5FF] bg-[#00E5FF]/10 px-2 py-0.5 rounded border border-[#00E5FF]/20">Active</span>
                  </div>

                  {groupStandings.length === 0 ? (
                    <div className="py-6 text-center text-xs text-white/40 font-mono uppercase">
                      No Teams Allocated
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-12 text-[9px] font-mono uppercase text-white/30 px-1 font-bold">
                        <div className="col-span-6">Roster</div>
                        <div className="col-span-2 text-center">PL</div>
                        <div className="col-span-2 text-center">GD</div>
                        <div className="col-span-2 text-right">PTS</div>
                      </div>

                      {groupStandings.map((std, idx) => (
                        <div key={std.teamId} className="grid grid-cols-12 text-xs font-mono items-center py-1.5 px-1 rounded hover:bg-white/5 transition">
                          <div className="col-span-6 flex items-center gap-2 overflow-hidden">
                            <span className="text-[10px] text-white/35 w-3 font-semibold">
                              {idx + 1}
                            </span>
                            {std.logo ? (
                              <img src={std.logo} alt="" className="w-4.5 h-4.5 object-contain rounded-sm" />
                            ) : (
                              <div className="w-4.5 h-4.5 bg-white/10 rounded-sm flex items-center justify-center font-bold text-[8px] text-[#00E5FF]">
                                {std.teamName.charAt(0)}
                              </div>
                            )}
                            <span className="text-white/80 font-medium truncate">{std.teamName}</span>
                          </div>
                          <div className="col-span-2 text-center text-white/50">{std.played}</div>
                          <div className="col-span-2 text-center text-white/50">
                            {std.goalDifference > 0 ? `+${std.goalDifference}` : std.goalDifference}
                          </div>
                          <div className="col-span-2 text-right font-bold text-[#00E5FF]">{std.points}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right column: Upcoming & Live Match Feed */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#FF4D4D]" />
              <h3 className="text-base font-black text-white uppercase tracking-wider italic">Live &amp; Upcoming</h3>
            </div>
            <button
              onClick={() => navigate('/fixtures')}
              className="text-[10px] text-white/40 font-mono font-bold uppercase tracking-wider hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>ALL SCHEDULES</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {fixtures.slice(0, 5).map((match) => {
              const homeTeam = teams.find((t) => t.id === match.teamHomeId);
              const awayTeam = teams.find((t) => t.id === match.teamAwayId);
              const isLive = match.status === 'live';
              const isFinished = match.status === 'finished';

              return (
                <div 
                  key={match.id} 
                  className={`border rounded-xl p-4 space-y-3 relative overflow-hidden transition ${
                    isLive 
                      ? 'border-[#FF4D4D]/40 bg-gradient-to-r from-[#FF4D4D]/10 to-transparent shadow-[0_0_15px_rgba(255,77,77,0.1)]' 
                      : 'border-white/10 bg-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9px] font-mono uppercase">
                    <span className="text-white/40">Match #{match.matchNumber} • {match.group}</span>
                    {isLive ? (
                      <span className="flex items-center gap-1 text-[#FF4D4D] font-bold animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D4D]" />
                        <span>LIVE {match.timerMinutes}'</span>
                      </span>
                    ) : isFinished ? (
                      <span className="text-white/40 font-semibold bg-white/10 px-1.5 py-0.5 rounded">
                        FINISHED
                      </span>
                    ) : (
                      <span className="text-[#00E5FF] font-semibold bg-[#00E5FF]/10 px-1.5 py-0.5 rounded border border-[#00E5FF]/20">
                        {match.time}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    {/* Home Team info */}
                    <div className="flex items-center gap-2 w-5/12 overflow-hidden">
                      {homeTeam?.logo ? (
                        <img src={homeTeam.logo} alt="" className="w-5 h-5 object-contain" />
                      ) : (
                        <div className="w-5 h-5 bg-white/10 rounded-sm flex items-center justify-center font-bold text-[8px] text-[#00E5FF]">
                          {homeTeam?.teamName?.charAt(0) || match.teamHomePlaceholder?.charAt(0) || 'H'}
                        </div>
                      )}
                      <span className="text-xs font-semibold text-white truncate">
                        {homeTeam?.teamName || match.teamHomePlaceholder || 'TBD'}
                      </span>
                    </div>

                    {/* Scores/VS Block */}
                    <div className="w-2/12 flex items-center justify-center text-center font-mono">
                      {isLive || isFinished ? (
                        <span className="text-xs font-bold text-white px-2 py-0.5 bg-black/40 border border-white/10 rounded">
                          {match.scoreHome} - {match.scoreAway}
                        </span>
                      ) : (
                        <span className="text-[10px] text-white/30 font-bold uppercase tracking-widest">VS</span>
                      )}
                    </div>

                    {/* Away Team info */}
                    <div className="flex items-center gap-2 w-5/12 justify-end overflow-hidden">
                      <span className="text-xs font-semibold text-white truncate text-right">
                        {awayTeam?.teamName || match.teamAwayPlaceholder || 'TBD'}
                      </span>
                      {awayTeam?.logo ? (
                        <img src={awayTeam.logo} alt="" className="w-5 h-5 object-contain" />
                      ) : (
                        <div className="w-5 h-5 bg-white/10 rounded-sm flex items-center justify-center font-bold text-[8px] text-[#00E5FF]">
                          {awayTeam?.teamName?.charAt(0) || match.teamAwayPlaceholder?.charAt(0) || 'A'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {fixtures.length === 0 && (
              <div className="py-12 border border-dashed border-white/10 rounded-xl text-center text-xs text-white/30 font-mono uppercase">
                No Fixtures Scheduled. Setup teams first.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
