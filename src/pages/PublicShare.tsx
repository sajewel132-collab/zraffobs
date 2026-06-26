/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  subscribeFixtures, 
  subscribeTeams, 
  subscribeGroups,
  subscribeTournamentSettings 
} from '../firebase/services';
import { calculateGroupStandings } from '../utils/standings';
import { Fixture, Team, Group, TournamentSettings } from '../types';
import { Trophy, CalendarDays, Activity, Globe, Award, Sparkles, Clock, CircleDot } from 'lucide-react';
import { motion } from 'motion/react';

export const PublicShare: React.FC = () => {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [settings, setSettings] = useState<TournamentSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Tab filter
  const [activeTab, setActiveTab] = useState<'standings' | 'fixtures' | 'rosters'>('standings');

  useEffect(() => {
    const unsubTeams = subscribeTeams((tms) => setTeams(tms));
    const unsubGroups = subscribeGroups((gps) => setGroups(gps));
    const unsubSettings = subscribeTournamentSettings((setts) => setSettings(setts));
    const unsubFixtures = subscribeFixtures((fixs) => {
      setFixtures(fixs);
      setLoading(false);
    });

    return () => {
      unsubTeams();
      unsubGroups();
      unsubSettings();
      unsubFixtures();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1220] flex flex-col items-center justify-center gap-4 text-gray-100 font-mono">
        <Activity className="w-8 h-8 text-[#00E5FF] animate-spin" />
        <p className="text-xs tracking-widest uppercase">CONNECTING SPECTATOR DIRECTORY...</p>
      </div>
    );
  }

  const liveMatches = fixtures.filter(f => f.status === 'live');

  return (
    <div className="min-h-screen bg-[#0B1220] text-gray-100 font-sans pb-16 relative">
      {/* Background radial glow */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-gradient-to-br from-[#00E5FF]/5 to-transparent rounded-full blur-[120px] pointer-events-none" />

      {/* Public Header banner */}
      <header className="bg-gradient-to-b from-black to-[#0B1220] border-b border-white/10 px-4 py-8 sm:px-6 shadow-2xl text-center relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-full bg-[#00E5FF]/5 blur-3xl pointer-events-none" />
        
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono font-bold text-[#00FF99]">
            <Globe className="w-3.5 h-3.5" />
            <span className="tracking-widest">PUBLIC CHAMPIONSHIP PORTAL</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black uppercase text-white tracking-wider italic drop-shadow-[0_0_15px_rgba(0,229,255,0.2)]">
            {settings?.title || "FOOTBALL TOURNAMENT"}
          </h1>
          {settings?.sponsor && (
            <p className="text-xs font-mono uppercase text-white/40 tracking-widest">
              Sponsored by <span className="text-[#00E5FF] font-black">{settings.sponsor}</span>
            </p>
          )}
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 space-y-8">
        {/* Live score banner alert if matches are live! */}
        {liveMatches.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-rose-500 font-black animate-pulse flex items-center gap-1.5">
              <span className="w-2 h-2 bg-rose-500 rounded-full inline-block" />
              <span>LIVE SCORING STREAM</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveMatches.map((match) => {
                const home = teams.find(t => t.id === match.teamHomeId);
                const away = teams.find(t => t.id === match.teamAwayId);
                return (
                  <div key={match.id} className="bg-white/5 border border-rose-500/30 rounded-xl p-4 flex items-center justify-between shadow-lg relative overflow-hidden backdrop-blur-md">
                    <div>
                      <span className="text-[9px] font-mono uppercase text-white/40 font-bold">Match #{match.matchNumber} • {match.group}</span>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-sm font-black text-white uppercase font-mono">{home?.teamName || match.teamHomePlaceholder || 'TBD'}</span>
                        <span className="text-lg font-black text-rose-500 font-mono drop-shadow-[0_0_8px_rgba(244,63,94,0.4)]">{match.scoreHome} - {match.scoreAway}</span>
                        <span className="text-sm font-black text-white uppercase font-mono">{away?.teamName || match.teamAwayPlaceholder || 'TBD'}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-xs text-rose-500 font-black animate-pulse block">LIVE</span>
                      <span className="text-[10px] text-[#00FF99] font-bold block">{match.timerMinutes}'</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Custom Tabs controller */}
        <div className="flex justify-center border-b border-white/5">
          <div className="flex gap-1.5 px-1 py-1">
            {[
              { id: 'standings', label: 'Standings', icon: Trophy },
              { id: 'fixtures', label: 'Schedules & Results', icon: CalendarDays },
              { id: 'rosters', label: 'Roster Lists', icon: Award }
            ].map((t) => {
              const Icon = t.icon;
              const isSelected = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded text-xs font-black uppercase tracking-wider transition cursor-pointer ${
                    isSelected 
                      ? 'bg-white/5 text-[#00E5FF] border-b-2 border-[#00E5FF]' 
                      : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab contents */}
        <div className="mt-6">
          {/* Standings */}
          {activeTab === 'standings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {groups.map((group) => {
                const groupStandings = calculateGroupStandings(group, teams, fixtures);
                return (
                  <div key={group.id} className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4 shadow-2xl backdrop-blur-md">
                    <div className="flex justify-between items-center pb-2 border-b border-white/5">
                      <h3 className="font-black text-white uppercase tracking-wider text-sm italic">{group.groupName}</h3>
                      <span className="text-[9px] uppercase font-mono text-white/40 font-bold">Group stage</span>
                    </div>

                    {groupStandings.length === 0 ? (
                      <div className="py-8 text-center text-xs text-white/30 font-mono uppercase">
                        No Teams Allocated Yet
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-12 text-[9px] font-mono uppercase text-white/40 px-1 font-bold">
                          <div className="col-span-6">Team</div>
                          <div className="col-span-2 text-center">PL</div>
                          <div className="col-span-2 text-center">GD</div>
                          <div className="col-span-2 text-right">PTS</div>
                        </div>

                        {groupStandings.map((std, idx) => (
                          <div key={std.teamId} className="grid grid-cols-12 text-xs font-mono items-center py-2 px-1 rounded hover:bg-white/5 transition border border-transparent hover:border-white/5">
                            <div className="col-span-6 flex items-center gap-2 overflow-hidden">
                              <span className="text-[10px] text-white/30 w-3 font-bold">{idx + 1}</span>
                              {std.logo ? (
                                <img src={std.logo} alt="" className="w-5 h-5 object-contain" />
                              ) : (
                                <div className="w-5 h-5 bg-white/5 border border-white/10 rounded flex items-center justify-center font-bold text-[8px] text-[#00E5FF]">
                                  {std.teamName.charAt(0)}
                                </div>
                              )}
                              <span className="text-white truncate font-black">{std.teamName}</span>
                            </div>
                            <div className="col-span-2 text-center text-white/60">{std.played}</div>
                            <div className="col-span-2 text-center text-white/60">
                              {std.goalDifference > 0 ? `+${std.goalDifference}` : std.goalDifference}
                            </div>
                            <div className="col-span-2 text-right font-black text-[#00FF99] drop-shadow-[0_0_8px_rgba(0,255,153,0.3)]">{std.points}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Fixtures list */}
          {activeTab === 'fixtures' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {fixtures.map((match) => {
                const home = teams.find(t => t.id === match.teamHomeId);
                const away = teams.find(t => t.id === match.teamAwayId);
                const isLive = match.status === 'live';
                const isFinished = match.status === 'finished';

                return (
                  <div key={match.id} className={`bg-white/5 border rounded-xl overflow-hidden shadow-2xl backdrop-blur-md transition ${isLive ? 'border-rose-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)]' : 'border-white/10'}`}>
                    <div className="bg-black/20 px-4 py-2 border-b border-white/5 flex justify-between items-center text-[9px] font-mono font-bold text-white/40">
                      <span>MATCH #{match.matchNumber} • {match.group}</span>
                      {isLive ? (
                        <span className="text-rose-500 font-black animate-pulse">LIVE</span>
                      ) : isFinished ? (
                        <span className="text-white/40">FINISHED</span>
                      ) : (
                        <span className="text-[#00E5FF]">SCHEDULED</span>
                      )}
                    </div>

                    <div className="p-4 flex items-center justify-between">
                      {/* Home */}
                      <div className="w-5/12 flex flex-col items-center gap-1.5 text-center">
                        {home?.logo ? (
                          <img src={home.logo} alt="" className="w-8 h-8 object-contain" />
                        ) : (
                          <div className="w-8 h-8 bg-white/5 border border-white/10 rounded flex items-center justify-center font-bold text-white/50 font-mono">
                            {home?.teamName.charAt(0) || match.teamHomePlaceholder?.charAt(0) || '?'}
                          </div>
                        )}
                        <span className="text-xs font-black text-white truncate max-w-full uppercase font-mono">{home?.teamName || match.teamHomePlaceholder || 'TBD'}</span>
                      </div>

                      {/* Score */}
                      <div className="w-2/12 text-center font-mono font-black text-sm text-[#00E5FF]">
                        {isLive || isFinished ? (
                          <span className="drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]">{match.scoreHome} - {match.scoreAway}</span>
                        ) : (
                          <span className="text-[10px] text-white/20">VS</span>
                        )}
                      </div>

                      {/* Away */}
                      <div className="w-5/12 flex flex-col items-center gap-1.5 text-center">
                        {away?.logo ? (
                          <img src={away.logo} alt="" className="w-8 h-8 object-contain" />
                        ) : (
                          <div className="w-8 h-8 bg-white/5 border border-white/10 rounded flex items-center justify-center font-bold text-white/50 font-mono">
                            {away?.teamName.charAt(0) || match.teamAwayPlaceholder?.charAt(0) || '?'}
                          </div>
                        )}
                        <span className="text-xs font-black text-white truncate max-w-full uppercase font-mono">{away?.teamName || match.teamAwayPlaceholder || 'TBD'}</span>
                      </div>
                    </div>

                    <div className="bg-black/10 border-t border-white/5 px-4 py-2 text-[9px] font-mono text-white/40 flex justify-between font-bold">
                      <span>Date: {match.date}</span>
                      <span>Time: {match.time}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Rosters list */}
          {activeTab === 'rosters' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {teams.map((team) => (
                <div key={team.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col justify-between items-center text-center shadow-2xl backdrop-blur-md">
                  {team.logo ? (
                    <img src={team.logo} alt="" className="w-16 h-16 object-contain rounded bg-black/20 p-1 border border-white/10" />
                  ) : (
                    <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center font-black text-xl text-[#00E5FF]">
                      {team.teamName.charAt(0)}
                    </div>
                  )}

                  <div className="mt-3">
                    <h4 className="font-black text-white tracking-wider uppercase text-xs font-mono">{team.teamName}</h4>
                    <p className="text-[10px] text-white/40 font-mono mt-1 font-bold">Manager: {team.manager || 'No Roster'}</p>
                    <p className="text-[10px] text-white/40 font-mono font-bold">Region: {team.country || 'International'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
