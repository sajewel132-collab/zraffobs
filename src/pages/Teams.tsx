/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  subscribeTeams, 
  createTeam, 
  updateTeam, 
  deleteTeam 
} from '../firebase/services';
import { Team } from '../types';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Search, 
  User, 
  Globe, 
  Upload, 
  RefreshCw, 
  X, 
  ShieldAlert,
  Loader2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Teams: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Form States
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState('');
  const [manager, setManager] = useState('');
  const [country, setCountry] = useState('');
  const [logoBase64, setLogoBase64] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Deletion State
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState('');

  useEffect(() => {
    const unsubscribe = subscribeTeams((tms) => {
      setTeams(tms);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Handle client-side image compression & base64 conversion
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        // Create canvas to downscale
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 128;
        const MAX_HEIGHT = 128;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Fill transparent background or white if transparent? Transparent is better!
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png'); // Preserve transparent PNG files
          setLogoBase64(compressed);
        }
      };
    };
    reader.onerror = () => {
      setError("Failed to read image file.");
    };
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setEditingId(null);
    setTeamName('');
    setManager('');
    setCountry('');
    setLogoBase64('');
    setShowForm(false);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setError("Team Name is required.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (editingId) {
        await updateTeam(editingId, {
          teamName: teamName.trim(),
          manager: manager.trim(),
          country: country.trim(),
          logo: logoBase64
        });
      } else {
        await createTeam(
          teamName.trim(),
          logoBase64,
          manager.trim(),
          country.trim()
        );
      }
      resetForm();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to save team details.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (team: Team) => {
    setEditingId(team.id);
    setTeamName(team.teamName);
    setManager(team.manager);
    setCountry(team.country);
    setLogoBase64(team.logo);
    setShowForm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    try {
      await deleteTeam(deleteId);
      setDeleteId(null);
      setDeleteName('');
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to delete team.");
    }
  };

  // Filter list
  const filteredTeams = teams.filter((t) =>
    t.teamName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.manager.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.country.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-white italic">Roster Control Center</h2>
          <p className="text-xs text-white/40 font-mono">Total Teams Registered: {teams.length}/16</p>
        </div>
        
        {teams.length < 16 && (
          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="px-4 py-2 rounded font-extrabold text-xs text-black bg-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.4)] hover:bg-[#00E5FF]/90 flex items-center gap-1.5 transition cursor-pointer uppercase tracking-wider"
          >
            <Plus className="w-4 h-4" />
            <span>ADD NEW TEAM</span>
          </button>
        )}
      </div>

      {/* Add / Edit Form Overlay / Block */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4 shadow-2xl backdrop-blur-md">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h3 className="text-sm font-bold uppercase text-[#00E5FF] tracking-widest font-mono">
                  {editingId ? 'Edit Team Details' : 'Register New Team'}
                </h3>
                <button
                  type="button"
                  onClick={resetForm}
                  className="p-1 rounded bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {error && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 p-3 rounded-lg flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Team Logo drag / drop */}
                <div className="flex flex-col items-center justify-center border border-dashed border-white/10 rounded-xl p-4 bg-black/20 relative">
                  {logoBase64 ? (
                    <div className="relative group">
                      <img src={logoBase64} alt="Resized Logo" className="w-20 h-20 object-contain rounded p-1 border border-white/10" />
                      <button
                        type="button"
                        onClick={() => setLogoBase64('')}
                        className="absolute -top-1 -right-1 p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700 transition shadow-lg"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer py-4">
                      <Upload className="w-6 h-6 text-white/40 mb-2" />
                      <span className="text-[10px] uppercase font-mono text-white/60 font-bold">Upload Team Logo</span>
                      <span className="text-[9px] text-white/40 mt-0.5">JPEG / PNG (Auto-resizes)</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleLogoUpload}
                      />
                    </label>
                  )}
                </div>

                {/* Team Input Fields */}
                <div className="md:col-span-2 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-white/40 mb-1">Team Name *</label>
                      <input
                        type="text"
                        required
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        placeholder="Brazil"
                        className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-white/40 mb-1">Roster Manager</label>
                      <input
                        type="text"
                        value={manager}
                        onChange={(e) => setManager(e.target.value)}
                        placeholder="Adenor Leonardo Bacchi"
                        className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-white/40 mb-1">Country / Region</label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Brazil (CONMEBOL)"
                      className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-white/5">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-xs font-semibold text-white/60 bg-white/5 border border-white/10 rounded hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded font-extrabold text-xs text-black bg-[#00FF99] shadow-[0_0_15px_rgba(0,255,153,0.3)] hover:opacity-95 transition flex items-center gap-1.5 cursor-pointer uppercase tracking-wider"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <span>{editingId ? 'UPDATE REGISTER' : 'COMMIT REGISTRATION'}</span>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Roster list search and filters */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute inset-y-0 left-3 my-auto w-4 h-4 text-white/40" />
          <input
            type="text"
            placeholder="Search team, manager, region..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition placeholder-white/30 font-mono"
          />
        </div>
        
        <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest font-bold">
          Roster limit: {teams.length} of 16 filled
        </span>
      </div>

      {/* Teams Grid */}
      {loading ? (
        <div className="py-24 text-center">
          <Loader2 className="w-8 h-8 text-[#00E5FF] animate-spin mx-auto mb-3" />
          <span className="text-xs uppercase font-mono text-white/40 tracking-widest font-bold">QUERYING ROSTERS DATABASE...</span>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="py-24 border border-dashed border-white/10 rounded-xl text-center">
          <ShieldAlert className="w-10 h-10 text-white/20 mx-auto mb-3" />
          <p className="text-sm font-semibold text-white/70">No Rosters Found</p>
          <p className="text-xs text-white/40 mt-1">Add a new team to begin building the tournament matchups.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredTeams.map((team) => (
            <motion.div
              key={team.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col justify-between hover:border-white/20 transition shadow relative group"
            >
              <div className="space-y-4">
                {/* Card header with actions */}
                <div className="flex items-start justify-between">
                  {team.logo ? (
                    <img src={team.logo} alt={team.teamName} className="w-14 h-14 object-contain rounded bg-black/20 p-1 border border-white/10" />
                  ) : (
                    <div className="w-14 h-14 bg-white/5 border border-white/10 rounded flex items-center justify-center font-black text-[#00E5FF] text-lg">
                      {team.teamName.charAt(0)}
                    </div>
                  )}

                  <div className="flex gap-1.5 opacity-40 group-hover:opacity-100 transition duration-200">
                    <button
                      onClick={() => handleEditClick(team)}
                      className="p-1.5 rounded bg-white/5 border border-white/10 hover:bg-white/10 text-[#00E5FF] transition cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setDeleteId(team.id);
                        setDeleteName(team.teamName);
                      }}
                      className="p-1.5 rounded bg-white/5 border border-white/10 hover:bg-white/10 text-rose-400 hover:text-rose-500 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Team Info Details */}
                <div>
                  <h4 className="font-bold text-white tracking-tight uppercase text-sm leading-tight truncate">{team.teamName}</h4>
                  <div className="space-y-1 mt-2 text-[11px] text-white/60 font-mono">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3 h-3 text-white/40" />
                      <span className="truncate">{team.manager || 'No Manager'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Globe className="w-3 h-3 text-white/40" />
                      <span className="truncate">{team.country || 'International'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Timestamp block */}
              <div className="pt-3 mt-3 border-t border-white/5 flex justify-between items-center text-[9px] text-white/30 font-mono">
                <span>Roster ID: {team.id.substring(0, 6)}</span>
                <span className="text-[#00FF99]">Active</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Confirmation delete alert */}
      <ConfirmationDialog
        isOpen={deleteId !== null}
        onClose={() => {
          setDeleteId(null);
          setDeleteName('');
        }}
        onConfirm={handleDeleteConfirm}
        title="Confirm Roster Deletion"
        message={`Are you sure you want to delete ${deleteName}? This will instantly remove them from any allocated groups and recalculate group fixtures immediately.`}
        confirmText="Delete Roster"
      />
    </div>
  );
};
