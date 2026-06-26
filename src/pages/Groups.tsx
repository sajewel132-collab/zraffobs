/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  subscribeGroups, 
  subscribeTeams, 
  assignTeamToGroupSlot 
} from '../firebase/services';
import { Group, Team } from '../types';
import { 
  Trophy, 
  User, 
  Globe, 
  Plus, 
  X, 
  Zap, 
  Volume2, 
  Tv2, 
  Award,
  Sparkles,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Groups: React.FC = () => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  // Assignment selection state
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [announcement, setAnnouncement] = useState<{
    teamName: string;
    logo: string;
    groupName: string;
    slot: number;
  } | null>(null);

  useEffect(() => {
    const unsubTeams = subscribeTeams((tms) => setTeams(tms));
    const unsubGroups = subscribeGroups((gps) => {
      setGroups(gps);
      setLoading(false);
    });

    return () => {
      unsubTeams();
      unsubGroups();
    };
  }, []);

  // Find which teams are already assigned anywhere
  const assignedTeamIds = new Set<string>();
  groups.forEach((g) => {
    if (g.slot1) assignedTeamIds.add(g.slot1);
    if (g.slot2) assignedTeamIds.add(g.slot2);
  });

  // Unassigned teams list
  const unassignedTeams = teams.filter((t) => !assignedTeamIds.has(t.id));

  const handleAssign = async (groupId: string, slot: 1 | 2, teamId: string | null) => {
    if (!teamId && !window.confirm("Are you sure you want to clear this group slot?")) {
      return;
    }

    try {
      const team = teams.find((t) => t.id === teamId);
      const group = groups.find((g) => g.id === groupId);

      await assignTeamToGroupSlot(groupId, slot, teamId);

      // Trigger lower third announcement banner if a team is being assigned
      if (team && group) {
        setAnnouncement({
          teamName: team.teamName,
          logo: team.logo,
          groupName: group.groupName,
          slot: slot
        });
        
        // Auto dismiss announcement after 5 seconds
        setTimeout(() => {
          setAnnouncement(null);
        }, 5000);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to assign team to slot.");
    }
  };

  return (
    <div className="space-y-6 pb-12 relative">
      {/* Lower Third Announcement banner Overlay */}
      <AnimatePresence>
        {announcement && (
          <div className="fixed bottom-10 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 100, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              transition={{ type: 'spring', damping: 15, stiffness: 100 }}
              className="bg-slate-950/95 border-2 border-[#00E5FF] p-1.5 rounded-xl shadow-[0_0_30px_rgba(0,229,255,0.25)] max-w-2xl w-full flex items-center gap-4 relative overflow-hidden"
            >
              {/* Broadcast glow lines */}
              <div className="absolute top-0 left-0 w-2 h-full bg-[#00E5FF]" />
              <div className="absolute top-0 right-0 w-2 h-full bg-[#00FF99]" />
              
              {/* Animated ticker backdrop */}
              <div className="absolute top-0 right-10 flex gap-1 font-mono text-[8px] text-[#00E5FF]/20 tracking-widest uppercase animate-pulse">
                <span>OBS DRAW DIRECTFEED</span>
                <span>●</span>
                <span>LIVE OVERLAY</span>
              </div>

              {/* Logo block */}
              <div className="p-3 bg-gradient-to-tr from-[#00E5FF]/20 to-transparent rounded-lg border border-gray-800 shrink-0">
                {announcement.logo ? (
                  <img src={announcement.logo} alt="" className="w-10 h-10 object-contain" />
                ) : (
                  <Trophy className="w-10 h-10 text-[#00E5FF]" />
                )}
              </div>

              {/* Main Text details */}
              <div className="flex-1">
                <span className="text-[10px] uppercase font-mono tracking-widest text-[#00E5FF] font-bold flex items-center gap-1.5 animate-pulse">
                  <Zap className="w-3.5 h-3.5 fill-[#00E5FF]" />
                  <span>OFFICIAL TOURNAMENT DRAW</span>
                </span>
                <h4 className="text-lg font-black text-white uppercase tracking-tight -mt-0.5">
                  {announcement.teamName}
                </h4>
                <p className="text-xs text-gray-400 font-mono">
                  Drawn into <span className="text-[#00FF99] font-bold font-sans">{announcement.groupName}</span> • Slot {announcement.slot}
                </p>
              </div>

              {/* Draw badge icon */}
              <div className="pr-4 hidden sm:block shrink-0">
                <div className="px-3 py-1 bg-[#00FF99]/10 border border-[#00FF99]/20 rounded-lg text-[10px] text-[#00FF99] font-black uppercase tracking-wider">
                  Drawn
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Title section */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-white italic">Group Stage Draws</h2>
        <p className="text-xs text-white/40 font-mono">Exactly 8 Groups (Group A - H) with 2 active slots per group</p>
      </div>

      {/* Roster Allocation Desk */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2 pb-3 border-b border-white/5">
          <Award className="w-5 h-5 text-[#00E5FF]" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Roster Allocation Desk</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          {/* Team selector */}
          <div>
            <label className="block text-[10px] font-mono uppercase text-white/40 mb-1.5 tracking-wider">Select Available Team</label>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono"
            >
              <option value="" className="bg-[#0B1220]">-- Choose Roster ({unassignedTeams.length} Unallocated) --</option>
              {unassignedTeams.map((team) => (
                <option key={team.id} value={team.id} className="bg-[#0B1220]">
                  {team.teamName} {team.country ? `(${team.country})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Quick instructions indicator */}
          <div className="flex items-center gap-3 text-xs text-white/60 bg-black/20 p-3 rounded border border-white/10 h-[38px] md:h-[38px]">
            <Sparkles className="w-4 h-4 text-[#00FF99]" />
            <span className="truncate">Select a roster, then click "+ ASSIGN" on any open group slot below.</span>
          </div>
        </div>
      </div>

      {/* Group Grid Cards */}
      {loading ? (
        <div className="py-24 text-center">
          <Loader2 className="w-8 h-8 text-[#00E5FF] animate-spin mx-auto mb-3" />
          <span className="text-xs uppercase font-mono text-white/40 tracking-widest font-bold">CONNECTING TOURNAMENT DIRECTORY...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {groups.map((group) => {
            const team1 = teams.find((t) => t.id === group.slot1);
            const team2 = teams.find((t) => t.id === group.slot2);

            return (
              <div 
                key={group.id} 
                className="bg-white/5 border border-white/10 rounded-xl overflow-hidden shadow-lg hover:border-white/20 transition flex flex-col justify-between"
              >
                {/* Card header */}
                <div className="bg-white/5 px-4 py-3 border-b border-white/5 flex justify-between items-center">
                  <span className="font-bold text-xs text-white uppercase tracking-wider">{group.groupName}</span>
                  <div className="w-5 h-5 rounded-sm bg-white/10 border border-white/10 flex items-center justify-center text-[10px] font-mono text-white/60">
                    {group.id}
                  </div>
                </div>

                {/* Slots content */}
                <div className="p-4 space-y-4">
                  {/* Slot 1 details */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest block">Slot 1 Allocation</span>
                    {team1 ? (
                      <div className="flex items-center justify-between p-2 bg-black/20 border border-white/10 rounded group/slot">
                        <div className="flex items-center gap-2 overflow-hidden">
                          {team1.logo ? (
                            <img src={team1.logo} alt="" className="w-5 h-5 object-contain" />
                          ) : (
                            <div className="w-5 h-5 bg-white/10 rounded-sm flex items-center justify-center font-bold text-[8px] text-[#00E5FF]">
                              {team1.teamName.charAt(0)}
                            </div>
                          )}
                          <span className="text-xs font-semibold text-white truncate">{team1.teamName}</span>
                        </div>
                        <button
                          onClick={() => handleAssign(group.id, 1, null)}
                          className="p-1 rounded text-white/40 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          if (!selectedTeamId) {
                            alert("Please select a team from the Roster Allocation Desk first.");
                            return;
                          }
                          handleAssign(group.id, 1, selectedTeamId);
                          setSelectedTeamId(''); // Clear selection
                        }}
                        className="w-full py-2 border border-dashed border-white/10 rounded text-center text-[10px] font-mono text-white/40 hover:text-[#00E5FF] hover:border-[#00E5FF]/40 transition cursor-pointer font-bold"
                      >
                        + ASSIGN TO SLOT 1
                      </button>
                    )}
                  </div>

                  {/* Slot 2 details */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest block">Slot 2 Allocation</span>
                    {team2 ? (
                      <div className="flex items-center justify-between p-2 bg-black/20 border border-white/10 rounded group/slot">
                        <div className="flex items-center gap-2 overflow-hidden">
                          {team2.logo ? (
                            <img src={team2.logo} alt="" className="w-5 h-5 object-contain" />
                          ) : (
                            <div className="w-5 h-5 bg-white/10 rounded-sm flex items-center justify-center font-bold text-[8px] text-[#00E5FF]">
                              {team2.teamName.charAt(0)}
                            </div>
                          )}
                          <span className="text-xs font-semibold text-white truncate">{team2.teamName}</span>
                        </div>
                        <button
                          onClick={() => handleAssign(group.id, 2, null)}
                          className="p-1 rounded text-white/40 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          if (!selectedTeamId) {
                            alert("Please select a team from the Roster Allocation Desk first.");
                            return;
                          }
                          handleAssign(group.id, 2, selectedTeamId);
                          setSelectedTeamId(''); // Clear selection
                        }}
                        className="w-full py-2 border border-dashed border-white/10 rounded text-center text-[10px] font-mono text-white/40 hover:text-[#00E5FF] hover:border-[#00E5FF]/40 transition cursor-pointer font-bold"
                      >
                        + ASSIGN TO SLOT 2
                      </button>
                    )}
                  </div>
                </div>

                {/* Card footer summary of the fixture matchup */}
                <div className="px-4 py-2 bg-black/20 text-[10px] text-white/40 font-mono text-center border-t border-white/5">
                  {team1 && team2 ? (
                    <span className="text-[#00FF99] font-bold">MATCH SETUP READY</span>
                  ) : (
                    <span>MATCH PENDING</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
