/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  subscribeTournamentSettings, 
  updateTournamentSettings, 
  resetTournamentData,
  exportTournamentJSON,
  importTournamentJSON
} from '../firebase/services';
import { TournamentSettings } from '../types';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { 
  Settings as SettingsIcon, 
  Save, 
  Upload, 
  X, 
  Download, 
  RefreshCcw, 
  ShieldAlert, 
  Copy, 
  Check, 
  Loader2,
  Sliders,
  Tv2,
  Database
} from 'lucide-react';
import { motion } from 'motion/react';

export const Settings: React.FC = () => {
  const [settings, setSettings] = useState<TournamentSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [title, setTitle] = useState('');
  const [sponsor, setSponsor] = useState('');
  const [themeColor, setThemeColor] = useState('#00E5FF');
  const [logoBase64, setLogoBase64] = useState('');
  const [sponsorLogoBase64, setSponsorLogoBase64] = useState('');
  const [obsTheme, setObsTheme] = useState<'premium' | 'transparent'>('premium');

  // Copy states
  const [copiedObs, setCopiedObs] = useState(false);
  const [copiedPublic, setCopiedPublic] = useState(false);

  // Dialog states
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeTournamentSettings((setts) => {
      setSettings(setts);
      setTitle(setts.title);
      setSponsor(setts.sponsor);
      setThemeColor(setts.themeColor || '#00E5FF');
      setLogoBase64(setts.logo || '');
      setSponsorLogoBase64(setts.sponsorLogo || '');
      setObsTheme(setts.obsTheme || 'premium');
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'logo' | 'sponsorLogo') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 256;
        const MAX_HEIGHT = 256;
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
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/png');
          if (target === 'logo') {
            setLogoBase64(compressed);
          } else {
            setSponsorLogoBase64(compressed);
          }
        }
      };
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await updateTournamentSettings({
        title: title.trim(),
        sponsor: sponsor.trim(),
        themeColor,
        logo: logoBase64,
        sponsorLogo: sponsorLogoBase64,
        obsTheme
      });
      setSuccess("Tournament branding profiles saved successfully!");
    } catch (err: any) {
      console.error(err);
      setError("Failed to save brand profiles.");
    } finally {
      setSubmitting(false);
    }
  };

  // Backups and restore handlers
  const handleExportBackup = async () => {
    try {
      const json = await exportTournamentJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title.toLowerCase().replace(/\s+/g, '-')}-backup.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("Failed to export JSON backup.");
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm("WARNING: Importing a JSON backup will completely overwrite your current teams, matches, brackets, and active configurations. Continue?")) {
      return;
    }

    setSubmitting(true);
    setError(null);
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const jsonContent = event.target?.result as string;
        await importTournamentJSON(jsonContent);
        setSuccess("Database restore completed successfully! Overwritten completed.");
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Failed to process backup document.");
      } finally {
        setSubmitting(false);
      }
    };
    reader.readAsText(file);
  };

  // Reset database handler
  const handleResetConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await resetTournamentData();
      setSuccess("Database cleaned completely! Restored standard template.");
    } catch (err) {
      console.error(err);
      setError("Failed to wipe tournament database.");
    } finally {
      setSubmitting(false);
    }
  };

  // Copy controllers
  const copyToClipboard = (text: string, type: 'obs' | 'public') => {
    navigator.clipboard.writeText(text);
    if (type === 'obs') {
      setCopiedObs(true);
      setTimeout(() => setCopiedObs(false), 2000);
    } else {
      setCopiedPublic(true);
      setTimeout(() => setCopiedPublic(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Loader2 className="w-8 h-8 text-[#00E5FF] animate-spin mx-auto mb-3" />
        <span className="text-xs uppercase font-mono text-gray-500 tracking-widest font-bold">Connecting settings schema...</span>
      </div>
    );
  }

  // Self URL mapping (using preview development urls or window origins)
  const currentOrigin = window.location.origin;
  const obsLink = `${currentOrigin}/live`;
  const publicLink = `${currentOrigin}/public`;

  return (
    <div className="space-y-6 pb-12">
      {/* Title block */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-white italic">System Settings Console</h2>
        <p className="text-xs text-white/40 font-mono">Control TV overlays, manage system integrations, download backups, or restore profiles</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Branding settings Form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveSettings} className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-6 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2 pb-3 border-b border-white/5">
              <Sliders className="w-5 h-5 text-[#00E5FF]" />
              <h3 className="text-xs font-black text-white uppercase tracking-wider">Tournament Identity Profiles</h3>
            </div>

            {error && (
              <div className="bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 p-3 rounded flex items-center gap-2 font-mono">
                <ShieldAlert className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="bg-[#00FF99]/10 border border-[#00FF99]/20 text-xs text-[#00FF99] p-3 rounded flex items-center gap-2 font-mono">
                <Check className="w-4 h-4" />
                <span>{success}</span>
              </div>
            )}

            {/* Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono uppercase text-white/40 mb-1.5 font-bold">Tournament Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Champions League"
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-white/40 mb-1.5 font-bold">Title Sponsor Name</label>
                <input
                  type="text"
                  value={sponsor}
                  onChange={(e) => setSponsor(e.target.value)}
                  placeholder="Nike Athletics"
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono"
                />
              </div>
            </div>

            {/* Images Logo uploads */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Tourney Logo */}
              <div className="space-y-2">
                <span className="block text-[10px] font-mono uppercase text-white/40 font-bold">Tournament Launcher Logo</span>
                <div className="border border-dashed border-white/10 p-4 rounded-xl flex items-center justify-between bg-black/20">
                  {logoBase64 ? (
                    <div className="flex items-center gap-3">
                      <img src={logoBase64} alt="" className="w-12 h-12 object-contain bg-black/40 border border-white/10 p-1 rounded" />
                      <button
                        type="button"
                        onClick={() => setLogoBase64('')}
                        className="text-xs text-rose-400 hover:underline flex items-center gap-1 cursor-pointer font-mono font-bold"
                      >
                        <X className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-white/50 hover:text-white transition">
                      <Upload className="w-4 h-4 text-[#00E5FF]" />
                      <span className="font-mono text-[11px] font-bold">Upload Tournament Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, 'logo')}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Sponsor Logo */}
              <div className="space-y-2">
                <span className="block text-[10px] font-mono uppercase text-white/40 font-bold">Sponsor Ribbon Banner Logo</span>
                <div className="border border-dashed border-white/10 p-4 rounded-xl flex items-center justify-between bg-black/20">
                  {sponsorLogoBase64 ? (
                    <div className="flex items-center gap-3">
                      <img src={sponsorLogoBase64} alt="" className="w-16 h-8 object-contain bg-black/40 border border-white/10 p-1 rounded" />
                      <button
                        type="button"
                        onClick={() => setSponsorLogoBase64('')}
                        className="text-xs text-rose-400 hover:underline flex items-center gap-1 cursor-pointer font-mono font-bold"
                      >
                        <X className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-white/50 hover:text-white transition">
                      <Upload className="w-4 h-4 text-[#00E5FF]" />
                      <span className="font-mono text-[11px] font-bold">Upload Sponsor Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, 'sponsorLogo')}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>

            {/* Hex Colors & OBS Themes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono uppercase text-white/40 mb-1.5 font-bold">Primary Theme Color Hex</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="h-10 w-12 rounded bg-transparent border-0 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    placeholder="#00E5FF"
                    className="flex-1 px-3 py-2 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-white/40 mb-1.5 font-bold">OBS Broadcast Canvas Overlay Theme</label>
                <select
                  value={obsTheme}
                  onChange={(e) => setObsTheme(e.target.value as any)}
                  className="w-full px-3 py-2.5 bg-black/40 border border-white/10 rounded text-xs text-white focus:outline-none focus:border-[#00E5FF] transition font-mono"
                >
                  <option value="premium" className="bg-[#0B1220]">Premium Glass Dark theme</option>
                  <option value="transparent" className="bg-[#0B1220]">Transparent Overlay friendly</option>
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-white/5 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-3 rounded font-extrabold text-xs text-black bg-[#00E5FF] shadow-[0_0_15px_rgba(0,229,255,0.4)] hover:opacity-95 transition flex items-center gap-1.5 cursor-pointer uppercase tracking-wider"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-black" />
                ) : (
                  <>
                    <Save className="w-4 h-4 text-black" />
                    <span>PUBLISH IDENTITY PROFILE</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Backups & System URLs */}
        <div className="space-y-6">
          
          {/* Integration URLs */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2 pb-2 border-b border-white/5">
              <Tv2 className="w-4.5 h-4.5 text-[#00E5FF]" />
              <h3 className="text-xs font-black text-white uppercase tracking-wider">OBS &amp; Broadcast Links</h3>
            </div>

            <div className="space-y-3 text-xs font-mono">
              <div>
                <span className="text-[9px] text-white/40 uppercase tracking-widest block mb-1 font-bold">OBS Studio Browser Source URL</span>
                <div className="flex gap-2 items-center bg-black/40 p-2 border border-white/10 rounded overflow-hidden">
                  <span className="truncate flex-1 text-[10px] text-white/80">{obsLink}</span>
                  <button
                    onClick={() => copyToClipboard(obsLink, 'obs')}
                    className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-[#00E5FF] border border-white/10 cursor-pointer transition shrink-0"
                  >
                    {copiedObs ? <Check className="w-3.5 h-3.5 text-[#00FF99]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[9px] text-white/40 uppercase tracking-widest block mb-1 font-bold">Spectator Public Portal URL</span>
                <div className="flex gap-2 items-center bg-black/40 p-2 border border-white/10 rounded overflow-hidden">
                  <span className="truncate flex-1 text-[10px] text-white/80">{publicLink}</span>
                  <button
                    onClick={() => copyToClipboard(publicLink, 'public')}
                    className="p-1.5 rounded bg-white/5 hover:bg-white/10 text-[#00FF99] border border-white/10 cursor-pointer transition shrink-0"
                  >
                    {copiedPublic ? <Check className="w-3.5 h-3.5 text-[#00FF99]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Backup Database backup */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4 shadow-xl backdrop-blur-md">
            <div className="flex items-center gap-2 pb-2 border-b border-white/5">
              <Database className="w-4.5 h-4.5 text-[#00FF99]" />
              <h3 className="text-xs font-black text-white uppercase tracking-wider">Database backups</h3>
            </div>

            <p className="text-[11px] text-white/40 leading-relaxed font-mono">
              Maintain backup profiles of rosters, match scores, standings, and stage schedules in lightweight JSON files.
            </p>

            <div className="space-y-2 pt-2">
              <button
                onClick={handleExportBackup}
                className="w-full py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white text-white/80 text-[10px] font-bold uppercase tracking-wider rounded flex items-center justify-center gap-1.5 transition cursor-pointer font-mono"
              >
                <Download className="w-4 h-4 text-[#00FF99]" />
                <span>Export JSON Backup</span>
              </button>

              <label className="w-full py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white text-white/80 text-[10px] font-bold uppercase tracking-wider rounded flex items-center justify-center gap-1.5 transition cursor-pointer font-mono">
                <Upload className="w-4 h-4 text-[#00E5FF]" />
                <span>Restore JSON Backup</span>
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={handleImportBackup}
                />
              </label>
            </div>
          </div>

          {/* Reset Tournament Danger zone */}
          <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-5 space-y-3">
            <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest">DANGER CONTROL ZONE</h4>
            <p className="text-[10px] text-white/40 leading-relaxed font-mono">
              Resetting tournament data will completely erase all registered teams, results, matches, and stages. This action is permanent and cannot be reversed.
            </p>
            <button
              onClick={() => setShowResetConfirm(true)}
              className="w-full py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20 text-[10px] font-bold uppercase tracking-wider rounded transition cursor-pointer shadow-[0_0_10px_rgba(239,68,68,0.1)]"
            >
              Reset Entire Tournament
            </button>
          </div>

        </div>

      </div>

      {/* Confirmation Dialog for wipes */}
      <ConfirmationDialog
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={handleResetConfirm}
        title="Confirm Tournament Wipe"
        message="Are you absolutely sure you want to completely wipe all tournament data? This action will permanently delete all registered teams, fixtures, live score logs, brackets, and restore the settings configuration back to factory default. It cannot be undone."
        confirmText="Confirm Wipe Out"
      />
    </div>
  );
};
