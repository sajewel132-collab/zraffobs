/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  subscribeFixtures, 
  subscribeTeams, 
  subscribeGroups,
  updateFixture, 
  generateKnockoutStage,
  subscribeTournamentSettings
} from '../firebase/services';
import { calculateGroupStandings } from '../utils/standings';
import { Fixture, Team, Group, GoalEvent, CardEvent, TournamentSettings } from '../types';
import { 
  CalendarDays, 
  Search, 
  Play, 
  Pause, 
  RotateCcw, 
  Edit, 
  X, 
  Save, 
  ChevronRight, 
  Loader2, 
  Plus, 
  Trash2, 
  User, 
  Clock, 
  Tv2,
  Tv,
  Award,
  CircleDot
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Fixtures: React.FC = () => {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [settings, setSettings] = useState<TournamentSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | 'group' | 'quarter' | 'semi' | 'final'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'scheduled' | 'live' | 'finished'>('all');

  // Active Editor state
  const [editingFixture, setEditingFixture] = useState<Fixture | null>(null);
  const [scoreHome, setScoreHome] = useState(0);
  const [scoreAway, setScoreAway] = useState(0);
  const [penaltiesHome, setPenaltiesHome] = useState<number | undefined>(undefined);
  const [penaltiesAway, setPenaltiesAway] = useState<number | undefined>(undefined);
  const [isExtraTime, setIsExtraTime] = useState(false);
  const [matchStatus, setMatchStatus] = useState<Fixture['status']>('scheduled');
  const [matchDate, setMatchDate] = useState('');
  const [matchTime, setMatchTime] = useState('');

  // Live Logger inputs
  const [newScorer, setNewScorer] = useState('');
  const [newScorerMin, setNewScorerMin] = useState(45);
  const [newScorerTeamId, setNewScorerTeamId] = useState('');

  const [newCardPlayer, setNewCardPlayer] = useState('');
  const [newCardMin, setNewCardMin] = useState(45);
  const [newCardTeamId, setNewCardTeamId] = useState('');
  const [newCardType, setNewCardType] = useState<'yellow' | 'red'>('yellow');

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

  // Live Timer listener local tick for active live editor
  useEffect(() => {
    if (!editingFixture || editingFixture.status !== 'live' || !editingFixture.timerRunning) return;

    const interval = setInterval(() => {
      // We don't write to Firestore *every single second* to avoid quota bloat,
      // but we update local display and sync to DB occasionally or during pause.
      // For this preview app, we can update local seconds easily!
      // But to sync properly, we can trigger a tick helper or let the admin click to adjust.
    }, 1000);

    return () => clearInterval(interval);
  }, [editingFixture]);

  // Open editor and load states
  const handleOpenEditor = (fixture: Fixture) => {
    setEditingFixture(fixture);
    setScoreHome(fixture.scoreHome);
    setScoreAway(fixture.scoreAway);
    setPenaltiesHome(fixture.penaltiesHome);
    setPenaltiesAway(fixture.penaltiesAway);
    setIsExtraTime(fixture.isExtraTime || false);
    setMatchStatus(fixture.status);
    setMatchDate(fixture.date);
    setMatchTime(fixture.time);

    // Default team ids for live loggers
    setNewScorerTeamId(fixture.teamHomeId || '');
    setNewCardTeamId(fixture.teamHomeId || '');
    setNewScorer('');
    setNewCardPlayer('');
  };

  const handleSaveEditor = async () => {
    if (!editingFixture) return;

    // Calculate winner ID if finished
    let winnerId: string | null = null;
    if (matchStatus === 'finished' && editingFixture.teamHomeId && editingFixture.teamAwayId) {
      if (scoreHome > scoreAway) {
        winnerId = editingFixture.teamHomeId;
      } else if (scoreAway > scoreHome) {
        winnerId = editingFixture.teamAwayId;
      } else if (penaltiesHome !== undefined && penaltiesAway !== undefined) {
        winnerId = penaltiesHome > penaltiesAway ? editingFixture.teamHomeId : editingFixture.teamAwayId;
      }
    }

    try {
      const updates: Partial<Fixture> = {
        scoreHome,
        scoreAway,
        penaltiesHome,
        penaltiesAway,
        isExtraTime,
        status: matchStatus,
        date: matchDate,
        time: matchTime,
        winnerId
      };

      await updateFixture(editingFixture.id, updates);
      
      // Update next round bracket references if this was a finished knockout match!
      if (matchStatus === 'finished' && editingFixture.stage !== 'group') {
        await updateNextKnockoutReferences(editingFixture, winnerId);
      }

      setEditingFixture(null);
    } catch (err) {
      console.error(err);
      alert("Failed to update fixture statistics.");
    }
  };

  // Helper to carry winner forward in bracket matches
  const updateNextKnockoutReferences = async (fixture: Fixture, winnerId: string | null) => {
    if (!winnerId) return;
    const winnerTeam = teams.find(t => t.id === winnerId);
    if (!winnerTeam) return;

    // Mapping match outputs to next slot placeholders
    // QF1 (9) -> Winner SF1 Home (13)
    // QF2 (10) -> Winner SF1 Away (13)
    // QF3 (11) -> Winner SF2 Home (14)
    // QF4 (12) -> Winner SF2 Away (14)
    // SF1 (13) -> Winner Final Home (15)
    // SF2 (14) -> Winner Final Away (15)

    if (fixture.matchNumber === 9) {
      await updateFixture('knockout-match-13', { teamHomeId: winnerId, teamHomePlaceholder: winnerTeam.teamName });
    } else if (fixture.matchNumber === 10) {
      await updateFixture('knockout-match-13', { teamAwayId: winnerId, teamAwayPlaceholder: winnerTeam.teamName });
    } else if (fixture.matchNumber === 11) {
      await updateFixture('knockout-match-14', { teamHomeId: winnerId, teamHomePlaceholder: winnerTeam.teamName });
    } else if (fixture.matchNumber === 12) {
      await updateFixture('knockout-match-14', { teamAwayId: winnerId, teamAwayPlaceholder: winnerTeam.teamName });
    } else if (fixture.matchNumber === 13) {
      await updateFixture('knockout-match-15', { teamHomeId: winnerId, teamHomePlaceholder: winnerTeam.teamName });
    } else if (fixture.matchNumber === 14) {
      await updateFixture('knockout-match-15', { teamAwayId: winnerId, teamAwayPlaceholder: winnerTeam.teamName });
    }
  };

  // Live Timer operations
  const handleTimerAction = async (action: 'start' | 'pause' | 'reset' | 'minute-up' | 'minute-down') => {
    if (!editingFixture) return;

    let timerRunning = editingFixture.timerRunning;
    let timerMinutes = editingFixture.timerMinutes;
    let timerSeconds = editingFixture.timerSeconds;

    if (action === 'start') {
      timerRunning = true;
    } else if (action === 'pause') {
      timerRunning = false;
    } else if (action === 'reset') {
      timerRunning = false;
      timerMinutes = 0;
      timerSeconds = 0;
    } else if (action === 'minute-up') {
      timerMinutes = Math.min(timerMinutes + 1, 120);
    } else if (action === 'minute-down') {
      timerMinutes = Math.max(timerMinutes - 1, 0);
    }

    try {
      const updates = { timerRunning, timerMinutes, timerSeconds };
      await updateFixture(editingFixture.id, updates);
      setEditingFixture({ ...editingFixture, ...updates });
    } catch (e) {
      console.error(e);
    }
  };

  // Adding events (goals, cards)
  const handleAddGoal = async () => {
    if (!editingFixture || !newScorer.trim()) return;

    const newGoal: GoalEvent = {
      scorer: newScorer.trim(),
      minute: newScorerMin,
      teamId: newScorerTeamId
    };

    const goals = [...(editingFixture.goals || []), newGoal];
    
    // Automatically update match scores
    let newHomeScore = scoreHome;
    let newAwayScore = scoreAway;
    if (newScorerTeamId === editingFixture.teamHomeId) {
      newHomeScore++;
      setScoreHome(newHomeScore);
    } else {
      newAwayScore++;
      setScoreAway(newAwayScore);
    }

    try {
      const updates = { goals, scoreHome: newHomeScore, scoreAway: newAwayScore };
      await updateFixture(editingFixture.id, updates);
      setEditingFixture({ ...editingFixture, ...updates });
      setNewScorer('');
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveGoal = async (idx: number) => {
    if (!editingFixture) return;
    const goals = [...(editingFixture.goals || [])];
    const removed = goals.splice(idx, 1)[0];

    // Readjust match scores
    let newHomeScore = scoreHome;
    let newAwayScore = scoreAway;
    if (removed.teamId === editingFixture.teamHomeId) {
      newHomeScore = Math.max(0, newHomeScore - 1);
      setScoreHome(newHomeScore);
    } else {
      newAwayScore = Math.max(0, newAwayScore - 1);
      setScoreAway(newAwayScore);
    }

    try {
      const updates = { goals, scoreHome: newHomeScore, scoreAway: newAwayScore };
      await updateFixture(editingFixture.id, updates);
      setEditingFixture({ ...editingFixture, ...updates });
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddCard = async () => {
    if (!editingFixture || !newCardPlayer.trim()) return;

    const newCard: CardEvent = {
      player: newCardPlayer.trim(),
      minute: newCardMin,
      type: newCardType,
      teamId: newCardTeamId
    };

    const cards = [...(editingFixture.cards || []), newCard];

    try {
      const updates = { cards };
      await updateFixture(editingFixture.id, updates);
      setEditingFixture({ ...editingFixture, ...updates });
      setNewCardPlayer('');
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveCard = async (idx: number) => {
    if (!editingFixture) return;
    const cards = [...(editingFixture.cards || [])];
    cards.splice(idx, 1);

    try {
      const updates = { cards };
      await updateFixture(editingFixture.id, updates);
      setEditingFixture({ ...editingFixture, ...updates });
    } catch (e) {
      console.error(e);
    }
  };

  // Generate brackets click handler
  const handleGenerateBracket = async () => {
    // Confirm group stages are done
    const groupMatches = fixtures.filter(f => f.stage === 'group');
    const incomplete = groupMatches.filter(f => f.status !== 'finished');
    
    if (incomplete.length > 0) {
      if (!window.confirm(`Warning: ${incomplete.length} Group stage matches are still incomplete. Generating brackets now may result in incomplete seeds. Continue?`)) {
        return;
      }
    } else {
      if (!window.confirm("Confirm: Generate single-elimination brackets (Quarterfinals, Semifinals, Grand Final) now?")) {
        return;
      }
    }

    setLoading(true);
    try {
      // Calculate standings for all groups
      const standings: Record<string, any[]> = {};
      for (const group of groups) {
        standings[group.id] = calculateGroupStandings(group, teams, fixtures);
      }
      
      await generateKnockoutStage(standings);
      alert("Knockout Stage generated successfully!");
    } catch (e: any) {
      console.error(e);
      alert(e.message || "Failed to generate knockout matchups.");
    } finally {
      setLoading(false);
    }
  };

  // Filter application
  const filteredFixtures = fixtures.filter((f) => {
    const homeTeam = teams.find((t) => t.id === f.teamHomeId);
    const awayTeam = teams.find((t) => t.id === f.teamAwayId);
    
    const searchMatch = 
      f.group.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (homeTeam?.teamName || f.teamHomePlaceholder || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (awayTeam?.teamName || f.teamAwayPlaceholder || '').toLowerCase().includes(searchQuery.toLowerCase());

    const stageMatch = stageFilter === 'all' || f.stage === stageFilter;
    const statusMatch = statusFilter === 'all' || f.status === statusFilter;

    return searchMatch && stageMatch && statusMatch;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-white italic">Fixture &amp; Broadcast Room</h2>
          <p className="text-xs text-white/40 font-mono">Control matches, operate scoresheets, log live stats, and trigger OBS overlays</p>
        </div>

        {groups.length > 0 && !settings?.knockoutGenerated && (
          <button
            onClick={handleGenerateBracket}
            className="px-4 py-2.5 rounded font-extrabold text-xs text-black bg-[#00FF99] shadow-[0_0_15px_rgba(0,255,153,0.3)] hover:opacity-95 transition flex items-center gap-1.5 cursor-pointer uppercase tracking-wider"
          >
            <Award className="w-4 h-4 text-black" />
            <span>GENERATE KNOCKOUT BRACKET</span>
          </button>
        )}
      </div>

      {/* Filter panel */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col md:flex-row gap-4 justify-between items-center shadow-xl backdrop-blur-md">
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute inset-y-0 left-3 my-auto w-4 h-4 text-white/40" />
          <input
            type="text"
            placeholder="Search fixtures, group, teams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono placeholder-white/30"
          />
        </div>

        {/* Stage selection */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <span className="text-[10px] font-mono uppercase text-white/40 mr-2 font-bold">Filter Stage:</span>
          {['all', 'group', 'quarter', 'semi', 'final'].map((stage) => (
            <button
              key={stage}
              onClick={() => setStageFilter(stage as any)}
              className={`px-3 py-1 rounded font-mono text-[10px] uppercase border tracking-wider transition cursor-pointer ${
                stageFilter === stage 
                  ? 'bg-[#00E5FF]/10 text-[#00E5FF] border-[#00E5FF]/30 font-bold' 
                  : 'bg-transparent text-white/50 border-white/10 hover:text-white hover:border-white/20'
              }`}
            >
              {stage === 'all' ? 'All Stages' : `${stage}s`}
            </button>
          ))}
        </div>

        {/* Status filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <span className="text-[10px] font-mono uppercase text-white/40 mr-2 font-bold">Status:</span>
          {['all', 'scheduled', 'live', 'finished'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st as any)}
              className={`px-3 py-1 rounded font-mono text-[10px] uppercase border tracking-wider transition cursor-pointer ${
                statusFilter === st 
                  ? 'bg-white/10 text-white border-white/20 font-bold' 
                  : 'bg-transparent text-white/40 border-white/5 hover:text-white hover:border-white/15'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main fixtures lists */}
      {loading ? (
        <div className="py-24 text-center">
          <Loader2 className="w-8 h-8 text-[#00E5FF] animate-spin mx-auto mb-3" />
          <span className="text-xs uppercase font-mono text-white/40 tracking-widest font-bold">Querying match listings...</span>
        </div>
      ) : filteredFixtures.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-white/10 rounded-xl bg-white/5">
          <CalendarDays className="w-8 h-8 text-white/20 mx-auto mb-3 animate-pulse" />
          <h4 className="text-sm font-semibold text-white/70">No Matches Registered</h4>
          <p className="text-xs text-white/40 mt-1">Generate groups stage pairings or adjust filter parameters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFixtures.map((fixture) => {
            const home = teams.find(t => t.id === fixture.teamHomeId);
            const away = teams.find(t => t.id === fixture.teamAwayId);
            const isLive = fixture.status === 'live';
            const isFinished = fixture.status === 'finished';

            return (
              <div 
                key={fixture.id} 
                className={`bg-white/5 border rounded-xl overflow-hidden shadow-lg transition flex flex-col justify-between hover:border-white/20 hover:shadow-[0_0_15px_rgba(0,229,255,0.05)] ${
                  isLive 
                    ? 'border-rose-500/50 shadow-[0_0_20px_rgba(255,77,77,0.15)] bg-rose-500/5' 
                    : 'border-white/10'
                }`}
              >
                {/* Card Top Details */}
                <div className="bg-white/5 px-4 py-2.5 border-b border-white/5 flex justify-between items-center text-[10px] font-mono">
                  <span className="text-white/40 uppercase tracking-widest font-bold">Match #{fixture.matchNumber} • {fixture.group}</span>
                  {isLive ? (
                    <span className="flex items-center gap-1 text-rose-400 font-bold animate-pulse uppercase tracking-wider bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      <span>LIVE {fixture.timerMinutes}'</span>
                    </span>
                  ) : isFinished ? (
                    <span className="text-white/60 font-semibold bg-white/10 px-2 py-0.5 rounded text-[9px] tracking-wider uppercase">
                      FINISHED
                    </span>
                  ) : (
                    <span className="text-white/40 font-bold bg-white/5 border border-white/10 px-2 py-0.5 rounded text-[9px] tracking-wider uppercase">
                      SCHEDULED
                    </span>
                  )}
                </div>

                {/* Match VS Block */}
                <div className="p-4 flex items-center justify-between">
                  {/* Home Team */}
                  <div className="w-5/12 flex flex-col items-center gap-2 text-center">
                    {home?.logo ? (
                      <img src={home.logo} alt="" className="w-10 h-10 object-contain rounded bg-black/20 p-0.5 border border-white/10" />
                    ) : (
                      <div className="w-10 h-10 bg-white/5 border border-white/10 rounded flex items-center justify-center font-black text-white/40 text-sm">
                        {home?.teamName.charAt(0) || fixture.teamHomePlaceholder?.charAt(0) || '?'}
                      </div>
                    )}
                    <span className="text-xs font-bold text-white truncate max-w-full uppercase tracking-tight font-mono">
                      {home?.teamName || fixture.teamHomePlaceholder || 'TBD'}
                    </span>
                  </div>

                  {/* VS Info display */}
                  <div className="w-2/12 flex flex-col items-center justify-center font-mono">
                    {isLive || isFinished ? (
                      <span className="text-sm font-black text-[#00E5FF] px-2.5 py-1 bg-black/40 border border-white/10 rounded-md shadow-inner">
                        {fixture.scoreHome} - {fixture.scoreAway}
                      </span>
                    ) : (
                      <span className="text-xs text-white/20 font-black tracking-widest animate-pulse">VS</span>
                    )}
                    {fixture.isExtraTime && (
                      <span className="text-[8px] font-mono text-[#00FF99] uppercase tracking-wider mt-1">AET</span>
                    )}
                    {fixture.penaltiesHome !== undefined && fixture.penaltiesAway !== undefined && (
                      <span className="text-[8px] font-mono text-[#FFA500] uppercase tracking-wider mt-0.5">
                        ({fixture.penaltiesHome}-{fixture.penaltiesAway})
                      </span>
                    )}
                  </div>

                  {/* Away Team */}
                  <div className="w-5/12 flex flex-col items-center gap-2 text-center">
                    {away?.logo ? (
                      <img src={away.logo} alt="" className="w-10 h-10 object-contain rounded bg-black/20 p-0.5 border border-white/10" />
                    ) : (
                      <div className="w-10 h-10 bg-white/5 border border-white/10 rounded flex items-center justify-center font-black text-white/40 text-sm">
                        {away?.teamName.charAt(0) || fixture.teamAwayPlaceholder?.charAt(0) || '?'}
                      </div>
                    )}
                    <span className="text-xs font-bold text-white truncate max-w-full uppercase tracking-tight font-mono">
                      {away?.teamName || fixture.teamAwayPlaceholder || 'TBD'}
                    </span>
                  </div>
                </div>

                {/* Card footer details & actions */}
                <div className="px-4 py-3 bg-white/5 border-t border-white/5 flex justify-between items-center">
                  <div className="text-[9px] font-mono text-white/40 space-y-0.5">
                    <p>DATE: {fixture.date}</p>
                    <p>TIME: {fixture.time}</p>
                  </div>

                  <button
                    onClick={() => handleOpenEditor(fixture)}
                    className="px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-white rounded text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1 transition cursor-pointer"
                  >
                    <Edit className="w-3 h-3 text-[#00E5FF]" />
                    <span>Control Panel</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Match Control Sheet Drawer / Modal Overlay */}
      <AnimatePresence>
        {editingFixture && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingFixture(null)}
              className="absolute inset-0 bg-black"
            />

            {/* Sliding control console drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="relative w-full max-w-lg bg-[#0B1220]/95 backdrop-blur-xl border-l border-white/10 p-6 flex flex-col justify-between overflow-y-auto h-full z-10 text-gray-100"
            >
              <div className="space-y-6">
                {/* Header Close */}
                <div className="flex justify-between items-center pb-3 border-b border-white/5">
                  <div>
                    <h3 className="text-sm font-black uppercase text-[#00E5FF] tracking-wider italic">
                      Broadcast Scoring Deck
                    </h3>
                    <p className="text-[10px] font-mono text-white/40">Match #{editingFixture.matchNumber} • {editingFixture.group}</p>
                  </div>
                  <button
                    onClick={() => setEditingFixture(null)}
                    className="p-1.5 rounded bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Game Clock controllers */}
                <div className="p-4 bg-black/30 border border-white/10 rounded-xl space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-1.5 font-bold">
                      <Clock className="w-3.5 h-3.5 text-[#00E5FF]" />
                      <span>Live Match Timer</span>
                    </span>
                    {editingFixture.status === 'live' && (
                      <span className="text-[9px] uppercase font-mono text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20 animate-pulse font-bold">Running</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="text-3xl font-black text-white font-mono tracking-tight flex items-baseline">
                      {String(editingFixture.timerMinutes).padStart(2, '0')}:00
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleTimerAction('minute-down')}
                        className="px-2.5 py-1.5 bg-white/5 text-white/60 hover:text-white border border-white/10 hover:border-white/20 text-xs rounded font-mono font-bold transition cursor-pointer"
                      >
                        -1m
                      </button>
                      <button
                        onClick={() => handleTimerAction('minute-up')}
                        className="px-2.5 py-1.5 bg-white/5 text-white/60 hover:text-white border border-white/10 hover:border-white/20 text-xs rounded font-mono font-bold transition cursor-pointer"
                      >
                        +1m
                      </button>
                      
                      {editingFixture.timerRunning ? (
                        <button
                          onClick={() => handleTimerAction('pause')}
                          className="p-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded transition cursor-pointer"
                          title="Pause Clock"
                        >
                          <Pause className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleTimerAction('start')}
                          className="p-1.5 bg-[#00FF99] text-black font-bold rounded hover:opacity-95 transition cursor-pointer"
                          title="Play Clock"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => handleTimerAction('reset')}
                        className="p-1.5 bg-white/5 border border-white/10 text-white/40 hover:text-rose-400 rounded transition cursor-pointer"
                        title="Reset Clock"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Core Status Selector & Score Entry */}
                <div className="space-y-4">
                  {/* Status */}
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-white/40 mb-1.5 tracking-wider font-bold">Match Phase Status</label>
                    <select
                      value={matchStatus}
                      onChange={(e) => setMatchStatus(e.target.value as any)}
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono"
                    >
                      <option value="scheduled" className="bg-[#0B1220]">Scheduled (Pre-match)</option>
                      <option value="live" className="bg-[#0B1220]">Live In Play</option>
                      <option value="finished" className="bg-[#0B1220]">Finished (Match Completed)</option>
                    </select>
                  </div>

                  {/* Manual Scores Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-white/40 mb-1 leading-tight truncate font-bold">
                        {teams.find(t=>t.id===editingFixture.teamHomeId)?.teamName || editingFixture.teamHomePlaceholder || 'Home'} Score
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={scoreHome}
                        onChange={(e) => setScoreHome(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-white/40 mb-1 leading-tight truncate font-bold">
                        {teams.find(t=>t.id===editingFixture.teamAwayId)?.teamName || editingFixture.teamAwayPlaceholder || 'Away'} Score
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={scoreAway}
                        onChange={(e) => setScoreAway(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] font-mono font-bold"
                      />
                    </div>
                  </div>

                  {/* Extra Time & Penalties shootouts (for knockout bracket support) */}
                  {editingFixture.stage !== 'group' && (
                    <div className="p-3 bg-black/30 border border-white/10 rounded-xl space-y-3">
                      <label className="flex items-center gap-2 text-xs font-semibold text-white/80 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isExtraTime}
                          onChange={(e) => setIsExtraTime(e.target.checked)}
                          className="rounded bg-black border-white/10 text-[#00E5FF] focus:ring-0"
                        />
                        <span>Match went to Extra Time (AET)</span>
                      </label>

                      {scoreHome === scoreAway && (
                        <div className="space-y-2 pt-2 border-t border-white/5">
                          <span className="text-[9px] font-mono uppercase text-white/40 block font-bold">Penalties Shootout Score</span>
                          <div className="grid grid-cols-2 gap-3">
                            <input
                              type="number"
                              min={0}
                              placeholder="Home Pens"
                              value={penaltiesHome ?? ''}
                              onChange={(e) => setPenaltiesHome(e.target.value ? parseInt(e.target.value) : undefined)}
                              className="px-2.5 py-1.5 bg-black/40 border border-white/10 rounded text-xs text-white font-mono font-bold"
                            />
                            <input
                              type="number"
                              min={0}
                              placeholder="Away Pens"
                              value={penaltiesAway ?? ''}
                              onChange={(e) => setPenaltiesAway(e.target.value ? parseInt(e.target.value) : undefined)}
                              className="px-2.5 py-1.5 bg-black/40 border border-white/10 rounded text-xs text-white font-mono font-bold"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Datetime schedulers */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-white/40 mb-1 font-bold">Match Date</label>
                      <input
                        type="date"
                        value={matchDate}
                        onChange={(e) => setMatchDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded text-xs font-mono text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-white/40 mb-1 font-bold">Match Time</label>
                      <input
                        type="time"
                        value={matchTime}
                        onChange={(e) => setMatchTime(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded text-xs font-mono text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Events Logger (Goals & Cards) */}
                {editingFixture.teamHomeId && editingFixture.teamAwayId && (
                  <div className="space-y-4 border-t border-white/5 pt-4">
                    <span className="text-xs font-bold text-white uppercase tracking-wider block">Game Log / Events Tracker</span>

                    {/* Adding Goals form */}
                    <div className="p-3 bg-black/30 border border-white/10 rounded-xl space-y-2.5">
                      <span className="text-[10px] font-mono uppercase text-[#00FF99] flex items-center gap-1 font-bold">
                        <CircleDot className="w-3.5 h-3.5" />
                        <span>Log Goal Scored</span>
                      </span>

                      <div className="grid grid-cols-12 gap-2">
                        <input
                          type="text"
                          placeholder="Scorer Name"
                          value={newScorer}
                          onChange={(e) => setNewScorer(e.target.value)}
                          className="col-span-6 px-2.5 py-1.5 bg-black/40 border border-white/10 rounded text-xs text-white font-mono"
                        />
                        <input
                          type="number"
                          placeholder="Min"
                          value={newScorerMin}
                          onChange={(e) => setNewScorerMin(parseInt(e.target.value) || 45)}
                          className="col-span-2 px-2.5 py-1.5 bg-black/40 border border-white/10 rounded text-xs font-mono text-white text-center font-bold"
                        />
                        <select
                          value={newScorerTeamId}
                          onChange={(e) => setNewScorerTeamId(e.target.value)}
                          className="col-span-3 px-2 py-1.5 bg-black/40 border border-white/10 rounded text-[11px] text-white truncate font-mono"
                        >
                          <option value={editingFixture.teamHomeId} className="bg-[#0B1220]">Home</option>
                          <option value={editingFixture.teamAwayId} className="bg-[#0B1220]">Away</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleAddGoal}
                          className="col-span-1 p-1.5 bg-[#00FF99] text-black font-extrabold rounded flex items-center justify-center transition cursor-pointer shadow-[0_0_10px_rgba(0,255,153,0.3)]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Display goals logged */}
                      {editingFixture.goals && editingFixture.goals.length > 0 && (
                        <div className="space-y-1.5 pt-1.5 border-t border-white/5 max-h-28 overflow-y-auto pr-1">
                          {editingFixture.goals.map((g, i) => {
                            const isHome = g.teamId === editingFixture.teamHomeId;
                            return (
                              <div key={i} className="flex justify-between items-center text-[10px] font-mono py-1 px-2 rounded bg-white/5 text-white/80 border border-white/5">
                                <span className="flex items-center gap-1.5">
                                  <CircleDot className="w-3 h-3 text-[#00FF99]" />
                                  <span className="font-bold">{g.scorer} ({g.minute}')</span>
                                  <span className="text-[8px] uppercase px-1 rounded bg-white/5 border border-white/10 text-white/60">{isHome ? 'Home' : 'Away'}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveGoal(i)}
                                  className="text-white/40 hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Adding Cards form */}
                    <div className="p-3 bg-black/30 border border-white/10 rounded-xl space-y-2.5">
                      <span className="text-[10px] font-mono uppercase text-[#FFA500] flex items-center gap-1 font-bold">
                        <Tv className="w-3.5 h-3.5 text-[#FFA500]" />
                        <span>Log Foul / Card</span>
                      </span>

                      <div className="grid grid-cols-12 gap-2">
                        <input
                          type="text"
                          placeholder="Player Name"
                          value={newCardPlayer}
                          onChange={(e) => setNewCardPlayer(e.target.value)}
                          className="col-span-5 px-2.5 py-1.5 bg-black/40 border border-white/10 rounded text-xs text-white font-mono"
                        />
                        <input
                          type="number"
                          placeholder="Min"
                          value={newCardMin}
                          onChange={(e) => setNewCardMin(parseInt(e.target.value) || 45)}
                          className="col-span-2 px-2.5 py-1.5 bg-black/40 border border-white/10 rounded text-xs font-mono text-white text-center font-bold"
                        />
                        <select
                          value={newCardType}
                          onChange={(e) => setNewCardType(e.target.value as any)}
                          className="col-span-2 px-1.5 py-1.5 bg-black/40 border border-white/10 rounded text-[11px] text-white font-mono"
                        >
                          <option value="yellow" className="bg-[#0B1220]">Yellow</option>
                          <option value="red" className="bg-[#0B1220]">Red</option>
                        </select>
                        <select
                          value={newCardTeamId}
                          onChange={(e) => setNewCardTeamId(e.target.value)}
                          className="col-span-2 px-1.5 py-1.5 bg-black/40 border border-white/10 rounded text-[11px] text-white truncate font-mono"
                        >
                          <option value={editingFixture.teamHomeId} className="bg-[#0B1220]">Home</option>
                          <option value={editingFixture.teamAwayId} className="bg-[#0B1220]">Away</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleAddCard}
                          className="col-span-1 p-1.5 bg-amber-500 text-black font-extrabold rounded flex items-center justify-center transition cursor-pointer shadow-[0_0_10px_rgba(245,158,11,0.3)]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Display cards logged */}
                      {editingFixture.cards && editingFixture.cards.length > 0 && (
                        <div className="space-y-1.5 pt-1.5 border-t border-white/5 max-h-28 overflow-y-auto pr-1">
                          {editingFixture.cards.map((c, i) => (
                            <div key={i} className="flex justify-between items-center text-[10px] font-mono py-1 px-2 rounded bg-white/5 text-white/80 border border-white/5">
                              <span className="flex items-center gap-1.5">
                                <span className={`w-2.5 h-3.5 rounded-sm inline-block shadow-sm shrink-0 ${c.type === 'yellow' ? 'bg-amber-400' : 'bg-red-500'}`} />
                                <span className="font-bold">{c.player} ({c.minute}')</span>
                                <span className="text-[8px] uppercase px-1 rounded bg-white/5 border border-white/10 text-white/60">{c.teamId === editingFixture.teamHomeId ? 'Home' : 'Away'}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveCard(i)}
                                className="text-white/40 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Commit Save Action */}
              <div className="pt-4 border-t border-white/5 flex gap-2.5 mt-6 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingFixture(null)}
                  className="flex-1 py-2.5 text-xs font-semibold text-white/60 bg-white/5 hover:bg-white/10 border border-white/10 rounded transition cursor-pointer font-mono"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditor}
                  className="flex-1 py-2.5 rounded font-extrabold text-xs text-black bg-[#00E5FF] hover:opacity-95 shadow-[0_0_15px_rgba(0,229,255,0.4)] transition flex items-center justify-center gap-1.5 cursor-pointer uppercase tracking-wider"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>PUBLISH MATCH DATA</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
