import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Film,
  HardDrive,
  Maximize2,
  Minimize2,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audioManager } from '../engine/AudioManager';
import { useFullscreen } from '../hooks/useFullscreen';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { usePlayerStore } from '../store/usePlayerStore';
import { useSettingsStore } from '../store/useSettingsStore';
import {
  applyImportedSave,
  buildSaveSummary,
  downloadSaveFile,
  exportSaveCode,
  getBackupSnapshotInfo,
  manualSaveAndBackup,
  parseAndValidateImport,
  resetAccountCompletely,
  restoreBackupSnapshot,
  type ImportValidationResult,
} from '../systems/SaveManager';
import { GameIcon } from './GameIcon';
import { CornerFiligree, RpgButton, RpgTabs } from './RpgKit';

type SettingsTab = 'SAVE' | 'PROFILE' | 'AUDIO' | 'COMBAT';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  combatOnlyMode?: boolean;
  onClose: () => void;
}

function formatTimestamp(ts?: number | string): string {
  if (!ts) return 'Auto-saved in browser';
  const d = typeof ts === 'number' ? new Date(ts) : new Date(ts);
  if (Number.isNaN(d.getTime())) return 'Auto-saved in browser';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialTab = 'SAVE',
  combatOnlyMode = false,
  onClose,
}) => {
  const player = usePlayerStore();
  const settings = useSettingsStore();
  const { isFullscreen, supported: fullscreenSupported, toggleFullscreen } = useFullscreen();
  const { isInstalled: pwaInstalled, hasNativePrompt, promptInstall } = usePwaInstall();

  const [tab, setTab] = useState<SettingsTab>(combatOnlyMode ? 'AUDIO' : initialTab);
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'warn' | 'err' } | null>(null);
  const [nameInput, setNameInput] = useState(player.commanderName);
  const [copiedCode, setCopiedCode] = useState(false);
  const [importText, setImportText] = useState('');
  const [importPreview, setImportPreview] = useState<ImportValidationResult | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetKeyword, setResetKeyword] = useState('');
  const [backupTick, setBackupTick] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const RESET_CONFIRM_PHRASE = 'delete-account';
  const isResetPhraseValid = resetKeyword.trim() === RESET_CONFIRM_PHRASE;

  useEffect(() => {
    setNameInput(player.commanderName);
  }, [player.commanderName]);

  useEffect(() => {
    if (!open) {
      setResetModalOpen(false);
      setResetKeyword('');
    }
  }, [open]);

  useEffect(() => {
    if (!resetModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setResetModalOpen(false);
        setResetKeyword('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetModalOpen]);

  const backupInfo = useMemo(
    () => getBackupSnapshotInfo(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, backupTick, player.lastManualSaveAt],
  );

  const currentSummary = useMemo(
    () => buildSaveSummary(player),
    [player],
  );

  const flashNotice = (text: string, tone: 'ok' | 'warn' | 'err' = 'ok') => {
    setNotice({ text, tone });
    window.setTimeout(() => setNotice(null), 3600);
  };

  const handleManualSave = () => {
    const res = manualSaveAndBackup();
    setBackupTick((t) => t + 1);
    audioManager.playSfx(res.ok ? 'forge' : 'button');
    flashNotice(res.message, res.ok ? 'ok' : 'err');
  };

  const handleRestoreBackup = () => {
    const res = restoreBackupSnapshot();
    setBackupTick((t) => t + 1);
    audioManager.playSfx(res.ok ? 'ssr_reveal' : 'button');
    flashNotice(res.message, res.ok ? 'ok' : 'err');
  };

  const handleDownloadJson = () => {
    const { filename } = downloadSaveFile();
    audioManager.playSfx('button');
    flashNotice(`Exported ${filename}`, 'ok');
  };

  const handleCopyCode = async () => {
    const code = exportSaveCode();
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      audioManager.playSfx('forge');
      flashNotice('Save Code copied to clipboard!', 'ok');
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      setImportText(code);
      flashNotice('Clipboard unavailable — Save Code placed in box below for manual copy.', 'warn');
    }
  };

  const handleValidateInput = (raw: string) => {
    setImportText(raw);
    if (!raw.trim()) {
      setImportPreview(null);
      return;
    }
    const res = parseAndValidateImport(raw);
    setImportPreview(res);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      handleValidateInput(content);
      audioManager.playSfx('button');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = () => {
    if (!importPreview?.ok || !importPreview.data) return;
    const res = applyImportedSave(importPreview.data);
    setBackupTick((t) => t + 1);
    if (res.ok) {
      audioManager.playSfx('ssr_reveal');
      setNameInput(importPreview.data.commanderName);
      setImportText('');
      setImportPreview(null);
      flashNotice(res.message, 'ok');
    } else {
      flashNotice(res.message, 'err');
    }
  };

  const handleSaveCommanderName = () => {
    const trimmed = nameInput.trim().slice(0, 24);
    if (!trimmed) {
      flashNotice('Commander Name cannot be empty.', 'warn');
      return;
    }
    player.setCommanderName(trimmed);
    audioManager.playSfx('forge');
    flashNotice(`Commander renamed to "${trimmed}"!`, 'ok');
  };

  const handleOpenResetModal = () => {
    audioManager.playSfx('button');
    setResetKeyword('');
    setResetModalOpen(true);
  };

  const handleCloseResetModal = () => {
    audioManager.playSfx('button');
    setResetModalOpen(false);
    setResetKeyword('');
  };

  const handleConfirmReset = () => {
    if (!isResetPhraseValid) {
      flashNotice(`Type "${RESET_CONFIRM_PHRASE}" exactly to confirm account reset.`, 'warn');
      return;
    }
    const res = resetAccountCompletely();
    setNameInput('Chaser Commander');
    setImportText('');
    setImportPreview(null);
    setResetModalOpen(false);
    setResetKeyword('');
    setBackupTick((t) => t + 1);
    audioManager.playSfx('button');
    flashNotice(res.message, res.ok ? 'warn' : 'err');
  };

  const tabItems: Array<{ key: SettingsTab; label: string; accent: 'gold' | 'cyan' }> = combatOnlyMode
    ? [
        { key: 'AUDIO', label: 'Audio & VFX', accent: 'cyan' },
        { key: 'COMBAT', label: 'Combat', accent: 'gold' },
      ]
    : [
        { key: 'SAVE', label: 'Save & Data', accent: 'gold' },
        { key: 'PROFILE', label: 'Profile', accent: 'gold' },
        { key: 'AUDIO', label: 'Audio & VFX', accent: 'cyan' },
        { key: 'COMBAT', label: 'Combat', accent: 'gold' },
      ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#030510]/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 ml:p-1.5 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative rpg-panel w-full max-w-2xl max-h-[90dvh] ml:max-h-[96dvh] flex flex-col overflow-hidden border-amber-400/55 shadow-[0_24px_72px_rgba(0,0,0,0.92)]"
          >
            <CornerFiligree color="#f5c84c" size={11} opacity={0.85} />

            {/* HEADER */}
            <div className="shrink-0 px-4 sm:px-5 ml:px-3 pt-3.5 pb-3 ml:py-2 border-b border-amber-400/25 bg-slate-950/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 ml:gap-2 min-w-0">
                <div className="w-10 h-10 ml:w-7 ml:h-7 rounded-xl ml:rounded-lg bg-amber-400/15 border border-amber-300/60 flex items-center justify-center shrink-0">
                  <Settings className="w-5 h-5 ml:w-4 ml:h-4 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="ls-hide text-[10px] font-display font-black uppercase tracking-[0.22em] text-amber-300">
                    COMMANDER SYSTEM CONSOLE
                  </div>
                  <h2 className="font-display text-lg sm:text-xl ml:text-sm font-black text-white leading-tight truncate">
                    Game Settings
                  </h2>
                </div>
              </div>
              <button
                onClick={() => {
                  audioManager.playSfx('button');
                  onClose();
                }}
                className="p-2 ml:p-1.5 rounded-xl ml:rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-amber-300 transition"
                aria-label="Close Settings"
              >
                <X className="w-4 h-4 ml:w-3.5 ml:h-3.5" />
              </button>
            </div>

            {/* TABS */}
            <div className="shrink-0 px-4 sm:px-5 ml:px-3 pt-3 pb-2 ml:py-1.5 bg-slate-950/45 border-b border-white/10 overflow-x-auto no-scrollbar">
              <RpgTabs<SettingsTab>
                layoutId="settings-modal-tabs"
                items={tabItems}
                value={tab}
                onChange={(t) => {
                  audioManager.playSfx('button');
                  setTab(t);
                }}
              />
            </div>

            {/* TOAST NOTICE */}
            {notice && (
              <div
                className={`mx-4 sm:mx-5 ml:mx-3 mt-3 ml:mt-1.5 px-3.5 py-2 ml:py-1 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                  notice.tone === 'ok'
                    ? 'bg-emerald-950/75 border-emerald-400/60 text-emerald-200'
                    : notice.tone === 'warn'
                      ? 'bg-amber-950/75 border-amber-400/60 text-amber-200'
                      : 'bg-rose-950/75 border-rose-400/60 text-rose-200'
                }`}
              >
                {notice.tone === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-300" />
                )}
                <span>{notice.text}</span>
              </div>
            )}

            {/* SCROLLABLE BODY */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 ml:px-3 py-4 ml:py-2.5 space-y-4 ml:space-y-2.5 no-scrollbar">
              {/* TAB 1: SAVE & DATA */}
              {tab === 'SAVE' && !combatOnlyMode && (
                <>
                  {/* Current Profile & Manual Save Card */}
                  <div className="rpg-ornate-card p-3.5 sm:p-4 space-y-3 border-emerald-400/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-emerald-300 flex items-center gap-1.5">
                          <HardDrive className="w-3.5 h-3.5" /> Local Progress & Manual Snapshot
                        </div>
                        <div className="text-xs text-slate-300 mt-0.5">
                          Last Manual Save:{' '}
                          <span className="font-mono text-amber-200 font-bold">
                            {formatTimestamp(player.lastManualSaveAt)}
                          </span>
                        </div>
                      </div>
                      <RpgButton
                        variant="emerald"
                        size="md"
                        onClick={handleManualSave}
                        className="font-display font-black uppercase tracking-wider"
                      >
                        <Save className="w-4 h-4" /> Save Now
                      </RpgButton>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/10 text-center">
                      <div className="rounded-xl bg-slate-950/75 border border-white/10 px-2 py-1.5">
                        <div className="text-[9px] uppercase text-slate-400 font-bold">Stages</div>
                        <div className="font-mono text-sm font-black text-cyan-300">
                          {currentSummary.clearedStagesCount} / 120
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-950/75 border border-white/10 px-2 py-1.5">
                        <div className="text-[9px] uppercase text-slate-400 font-bold">Heroes</div>
                        <div className="font-mono text-sm font-black text-amber-300">
                          {currentSummary.heroCount}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-950/75 border border-white/10 px-2 py-1.5">
                        <div className="text-[9px] uppercase text-slate-400 font-bold">Gold</div>
                        <div className="font-mono text-sm font-black text-amber-200 flex items-center justify-center gap-1">
                          <GameIcon name="gold" className="w-3.5 h-3.5" />
                          {currentSummary.gold.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-950/75 border border-white/10 px-2 py-1.5">
                        <div className="text-[9px] uppercase text-slate-400 font-bold">Crystals</div>
                        <div className="font-mono text-sm font-black text-sky-300 flex items-center justify-center gap-1">
                          <GameIcon name="crystal" className="w-3.5 h-3.5" />
                          {currentSummary.crystals.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {/* Local Backup Snapshot Restore */}
                    {backupInfo.exists && backupInfo.summary && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px]">
                        <div className="text-slate-300">
                          Backup Snapshot:{' '}
                          <span className="font-bold text-white">{backupInfo.summary.commanderName}</span>{' '}
                          • <span className="text-cyan-300 font-mono">{backupInfo.summary.clearedStagesCount} stages</span>{' '}
                          ({formatTimestamp(backupInfo.exportedAt)})
                        </div>
                        <button
                          onClick={handleRestoreBackup}
                          className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/50 text-sky-200 font-display font-bold text-[10px] uppercase tracking-wider hover:bg-sky-500/25 flex items-center gap-1 transition"
                        >
                          <RotateCcw className="w-3 h-3" /> Restore Backup
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Export Save */}
                  <div className="rpg-ornate-card p-3.5 sm:p-4 space-y-2.5 border-amber-400/35">
                    <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5" /> Export Save Data
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Back up your account or transfer progress to another device via a validated{' '}
                      <span className="text-amber-200 font-mono">.json</span> file or portable Save Code.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <RpgButton variant="gold" size="md" onClick={handleDownloadJson}>
                        <Download className="w-4 h-4" /> Export .JSON File
                      </RpgButton>
                      <RpgButton variant="cyan" size="md" onClick={handleCopyCode}>
                        {copiedCode ? <Check className="w-4 h-4" /> : <ClipboardCopy className="w-4 h-4" />}
                        {copiedCode ? 'Copied Save Code!' : 'Copy Save Code'}
                      </RpgButton>
                    </div>
                  </div>

                  {/* Import Save with Preview */}
                  <div className="rpg-ornate-card p-3.5 sm:p-4 space-y-3 border-cyan-400/35">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-cyan-300 flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" /> Import Save Data
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json,text/plain"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/60 text-cyan-200 text-[11px] font-display font-black uppercase tracking-wider hover:bg-cyan-500/25 flex items-center gap-1.5 transition"
                      >
                        <Upload className="w-3.5 h-3.5" /> Load .JSON File
                      </button>
                    </div>

                    <textarea
                      value={importText}
                      onChange={(e) => handleValidateInput(e.target.value)}
                      placeholder="Paste Save Code (SC3:...) or JSON save contents here..."
                      rows={3}
                      className="w-full rounded-xl bg-slate-950/90 border border-slate-700 focus:border-cyan-400 focus:outline-none p-2.5 text-[11px] font-mono text-slate-200 placeholder:text-slate-500 resize-none select-text"
                    />

                    {importPreview && !importPreview.ok && (
                      <div className="px-3 py-2 rounded-xl bg-rose-950/60 border border-rose-500/60 text-xs text-rose-200 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>{importPreview.error}</span>
                      </div>
                    )}

                    {importPreview?.ok && importPreview.summary && (
                      <div className="rounded-xl bg-emerald-950/35 border border-emerald-400/60 p-3 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-display font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> Valid Save Verified — Preview
                          </span>
                          <span className="font-mono text-[10px] text-slate-300">
                            {formatTimestamp(importPreview.exportedAt)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                          <div className="rounded-lg bg-slate-950/80 px-2 py-1.5">
                            <div className="text-[9px] text-slate-400 uppercase">Commander</div>
                            <div className="font-bold text-white truncate">
                              {importPreview.summary.commanderName}
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-950/80 px-2 py-1.5">
                            <div className="text-[9px] text-slate-400 uppercase">Cleared</div>
                            <div className="font-mono font-black text-cyan-300">
                              {importPreview.summary.clearedStagesCount} Stages
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-950/80 px-2 py-1.5">
                            <div className="text-[9px] text-slate-400 uppercase">Heroes / Relics</div>
                            <div className="font-mono font-black text-amber-300">
                              {importPreview.summary.heroCount}H • {importPreview.summary.relicCount}R
                            </div>
                          </div>
                          <div className="rounded-lg bg-slate-950/80 px-2 py-1.5">
                            <div className="text-[9px] text-slate-400 uppercase">Gold</div>
                            <div className="font-mono font-black text-amber-200">
                              {importPreview.summary.gold.toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[10px] text-emerald-200/80">
                            Your current save will be auto-backed up before overwriting.
                          </span>
                          <RpgButton
                            variant="emerald"
                            size="sm"
                            onClick={handleConfirmImport}
                            className="font-display font-black uppercase shrink-0"
                          >
                            Confirm Import
                          </RpgButton>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Danger Zone: Reset Account */}
                  <div className="rounded-2xl bg-rose-950/25 border border-rose-500/40 p-3.5 sm:p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-rose-300 flex items-center gap-1.5">
                          <Trash2 className="w-3.5 h-3.5" /> Danger Zone • Reset Account
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Permanently wipe all heroes, relics, gear, stages, currencies, and local backups to start fresh.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenResetModal}
                        className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/65 text-rose-200 text-[11px] font-display font-black uppercase tracking-wider hover:bg-rose-500/30 hover:border-rose-400 flex items-center gap-1.5 transition shrink-0 shadow-[0_0_16px_rgba(244,63,94,0.18)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Reset Account
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: COMMANDER PROFILE */}
              {tab === 'PROFILE' && !combatOnlyMode && (
                <div className="space-y-4">
                  <div className="rpg-ornate-card p-4 space-y-4">
                    <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" /> Commander Identity
                    </div>
                    <div className="space-y-2">
                      <label className="block text-xs text-slate-300 font-semibold">
                        Commander Name (shown in Lobby & Save Files)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          value={nameInput}
                          maxLength={24}
                          onChange={(e) => setNameInput(e.target.value)}
                          className="flex-1 min-w-[200px] rounded-xl bg-slate-950 border border-amber-400/40 focus:border-amber-300 focus:outline-none px-3.5 py-2 text-sm font-bold text-white select-text"
                        />
                        <RpgButton variant="gold" size="md" onClick={handleSaveCommanderName}>
                          <Check className="w-4 h-4" /> Save Name
                        </RpgButton>
                      </div>
                    </div>
                  </div>

                  {/* Account Management Danger Zone */}
                  <div className="rounded-2xl bg-rose-950/25 border border-rose-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-rose-300 flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5" /> Account Management
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Need a completely fresh playthrough? Reset this Commander account permanently.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenResetModal}
                      className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/65 text-rose-200 text-[11px] font-display font-black uppercase tracking-wider hover:bg-rose-500/30 hover:border-rose-400 flex items-center gap-1.5 transition shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Reset Account
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: AUDIO & VISUAL */}
              {tab === 'AUDIO' && (
                <div className="space-y-3.5">
                  <div className="rpg-ornate-card p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-cyan-300 flex items-center gap-1.5">
                        <Volume2 className="w-3.5 h-3.5" /> Sound & Music Mixing
                      </div>
                      <button
                        onClick={() => settings.toggleMuted()}
                        className={`px-3 py-1 rounded-lg border text-[11px] font-display font-black uppercase flex items-center gap-1.5 transition ${
                          settings.muted
                            ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                            : 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                        }`}
                      >
                        {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        {settings.muted ? 'Muted' : 'Sound On'}
                      </button>
                    </div>

                    {/* BGM Slider */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-slate-200">BGM Music Volume</span>
                        <span className="font-mono font-black text-amber-300">
                          {Math.round(settings.bgmVolume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(settings.bgmVolume * 100)}
                        onChange={(e) => settings.setBgmVolume(Number(e.target.value) / 100)}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    {/* SFX Slider */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-slate-200">Combat & UI SFX Volume</span>
                        <span className="font-mono font-black text-cyan-300">
                          {Math.round(settings.sfxVolume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(settings.sfxVolume * 100)}
                        onChange={(e) => settings.setSfxVolume(Number(e.target.value) / 100)}
                        onMouseUp={() => audioManager.playSfx('button')}
                        onTouchEnd={() => audioManager.playSfx('button')}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Visual & Performance Toggles */}
                  <div className="rpg-ornate-card p-4 space-y-3">
                    <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5" /> Visual & Performance
                    </div>

                    {/* 3-Mode Ultimate Cut-In Selector: FULL / 1x/BATTLE / OFF */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">Ultimate Cut-In Mode</div>
                        <div className="text-[11px] text-slate-400">
                          FULL plays complete videos to climax with True Battle Freeze &amp; Tap-to-Skip; 1×/BATTLE plays each hero’s first Ult in full then fast callouts; OFF uses fast callouts only.
                        </div>
                      </div>
                      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-white/10 shrink-0 self-start sm:self-center">
                        {(
                          [
                            { id: 'FULL', label: 'FULL', activeCls: 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-100 shadow-[0_0_12px_rgba(232,121,249,0.35)]' },
                            { id: 'ONCE', label: '1×/BATTLE', activeCls: 'bg-amber-500/25 border-amber-300 text-amber-100 shadow-[0_0_12px_rgba(245,200,76,0.35)]' },
                            { id: 'OFF', label: 'OFF', activeCls: 'bg-slate-700/60 border-slate-400 text-white' },
                          ] as const
                        ).map((opt) => {
                          const active =
                            (settings.ultCutInMode ?? (settings.enableUltCutIn === false ? 'OFF' : 'FULL')) ===
                            opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                audioManager.playSfx('button');
                                settings.setUltCutInMode(opt.id);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-display font-black uppercase tracking-wider transition ${
                                active
                                  ? opt.activeCls
                                  : 'bg-transparent border-transparent text-slate-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {[
                      {
                        label: 'SSR / UR 1080p Animated Ultimate Video Cut-Ins',
                        desc: 'When Ultimate Cut-In is FULL or 1×/BATTLE, turn OFF for lighter static Cut-Ins during fast farming',
                        value: settings.enableUltVideo,
                        onToggle: () => settings.setEnableUltVideo(!settings.enableUltVideo),
                      },
                      {
                        label: 'Combat Camera Shake & Impact Recoil',
                        desc: 'Dynamic screen shake on Criticals, Boss slams, and Ultimates',
                        value: settings.enableScreenShake,
                        onToggle: () => settings.setEnableScreenShake(!settings.enableScreenShake),
                      },
                      {
                        label: 'Floating Damage & Heal Numbers',
                        desc: 'Display live RPG damage popups on battlefield hits',
                        value: settings.enableDamageNumbers,
                        onToggle: () => settings.setEnableDamageNumbers(!settings.enableDamageNumbers),
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 py-2 border-t border-white/10"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">{row.label}</div>
                          <div className="text-[11px] text-slate-400">{row.desc}</div>
                        </div>
                        <button
                          onClick={() => {
                            audioManager.playSfx('button');
                            row.onToggle();
                          }}
                          className={`px-3 py-1.5 rounded-lg border text-[11px] font-display font-black uppercase tracking-wider shrink-0 transition ${
                            row.value
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {row.value ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    ))}

                    {/* Install Progressive Web App (PWA) Row */}
                    <div className="flex items-center justify-between gap-3 py-2 border-t border-white/10">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">
                          Install Starlight Chasers App (PWA)
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {pwaInstalled
                            ? 'Running as an installed Standalone App with offline art & audio cache'
                            : hasNativePrompt
                              ? '1-tap install to Home Screen or Desktop for true Fullscreen Landscape play'
                              : 'Add to Home Screen or Desktop for Fullscreen Landscape play & faster loading'}
                        </div>
                      </div>
                      {pwaInstalled ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-[10px] font-display font-black uppercase text-emerald-200 flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Installed</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            audioManager.playSfx('button');
                            promptInstall();
                          }}
                          className="px-3 py-1.5 rounded-lg border bg-cyan-500/20 border-cyan-300/80 hover:bg-cyan-500/30 text-cyan-100 text-[11px] font-display font-black uppercase tracking-wider shrink-0 transition flex items-center gap-1.5 shadow-[0_0_14px_rgba(56,232,255,0.28)]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Install App</span>
                        </button>
                      )}
                    </div>

                    {/* Fullscreen & Mobile Landscape Display Control */}
                    <div className="flex items-center justify-between gap-3 py-2 border-t border-white/10">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">
                          Fullscreen Landscape Mode
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {fullscreenSupported
                            ? 'Hide browser bars and lock landscape view for maximum mobile RPG screen space'
                            : 'On iOS Safari, tap Share → Add to Home Screen to play in Fullscreen Landscape'}
                        </div>
                      </div>
                      {fullscreenSupported ? (
                        <button
                          type="button"
                          onClick={() => {
                            audioManager.playSfx('button');
                            toggleFullscreen();
                          }}
                          className={`px-3 py-1.5 rounded-lg border text-[11px] font-display font-black uppercase tracking-wider shrink-0 transition flex items-center gap-1.5 ${
                            isFullscreen
                              ? 'bg-cyan-500/25 border-cyan-300 text-cyan-100'
                              : 'bg-slate-900 border-amber-400/60 text-amber-200 hover:bg-amber-500/15'
                          }`}
                        >
                          {isFullscreen ? (
                            <>
                              <Minimize2 className="w-3.5 h-3.5" />
                              <span>Exit Full</span>
                            </>
                          ) : (
                            <>
                              <Maximize2 className="w-3.5 h-3.5" />
                              <span>Fullscreen</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-400 shrink-0">
                          PWA Mode
                        </span>
                      )}
                    </div>

                    {/* Floating Damage Number Text Scale */}
                    <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-t border-white/10">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">Damage Number Size</div>
                        <div className="text-[11px] text-slate-400">
                          Tune floating crit &amp; hit number scale for maximum battle clarity
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(
                          [
                            { key: 'COMPACT', label: 'Compact' },
                            { key: 'NORMAL', label: 'Normal' },
                            { key: 'LARGE', label: 'Large' },
                          ] as const
                        ).map((opt) => {
                          const active = (settings.damageTextScale ?? 'NORMAL') === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              disabled={!settings.enableDamageNumbers}
                              onClick={() => {
                                audioManager.playSfx('button');
                                settings.setDamageTextScale(opt.key);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-display font-black uppercase tracking-wider transition disabled:opacity-40 ${
                                active
                                  ? 'bg-cyan-400/25 border-cyan-300 text-cyan-100 shadow-[0_0_12px_rgba(56,232,255,0.3)]'
                                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: COMBAT DEFAULTS */}
              {tab === 'COMBAT' && (
                <div className="rpg-ornate-card p-4 space-y-3.5">
                  <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" /> Default Battle Automation
                  </div>
                  <p className="text-xs text-slate-400">
                    Automatically applied whenever you deploy into Campaign stages or Rift Dungeons.
                  </p>

                  <div className="flex items-center justify-between gap-3 py-2 border-t border-white/10">
                    <div>
                      <div className="text-xs font-bold text-white">Default Battle Speed</div>
                      <div className="text-[11px] text-slate-400">Choose 1× tactical pace or 2× fast farm pace</div>
                    </div>
                    <div className="flex gap-1.5">
                      {([1, 2] as const).map((sp) => (
                        <button
                          key={sp}
                          onClick={() => {
                            audioManager.playSfx('button');
                            settings.setDefaultBattleSpeed(sp);
                          }}
                          className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-black transition ${
                            settings.defaultBattleSpeed === sp
                              ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {sp}×
                        </button>
                      ))}
                    </div>
                  </div>

                  {[
                    {
                      label: 'Auto-Skill On Deploy',
                      desc: 'Squad automatically casts Skills & Ultimates when SP / Gauge fills',
                      value: settings.defaultAutoSkill,
                      onToggle: () => settings.setDefaultAutoSkill(!settings.defaultAutoSkill),
                    },
                    {
                      label: 'Auto-Move On Deploy',
                      desc: 'Squad automatically advances and engages enemy formations',
                      value: settings.defaultAutoMove,
                      onToggle: () => settings.setDefaultAutoMove(!settings.defaultAutoMove),
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 py-2 border-t border-white/10"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{row.label}</div>
                        <div className="text-[11px] text-slate-400">{row.desc}</div>
                      </div>
                      <button
                        onClick={() => {
                          audioManager.playSfx('button');
                          row.onToggle();
                        }}
                        className={`px-3 py-1.5 rounded-lg border text-[11px] font-display font-black uppercase tracking-wider shrink-0 transition ${
                          row.value
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        {row.value ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  ))}

                  <div className="pt-2 border-t border-white/10 flex justify-end">
                    <button
                      onClick={() => {
                        audioManager.playSfx('button');
                        settings.resetSettings();
                        flashNotice('Restored default Audio, Visual & Combat preferences.', 'ok');
                      }}
                      className="text-[11px] font-bold text-slate-400 hover:text-amber-300 flex items-center gap-1 transition"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Reset Preferences to Defaults
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* FOOTER */}
            <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-white/10 bg-slate-950/80 flex items-center justify-end">
              <RpgButton variant="slate" size="md" onClick={onClose}>
                Done
              </RpgButton>
            </div>
          </motion.div>

          {/* DEDICATED RESET ACCOUNT CONFIRMATION MODAL BOX */}
          <AnimatePresence>
            {resetModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseResetModal();
                }}
                className="fixed inset-0 z-[60] bg-[#02040c]/85 backdrop-blur-md flex items-center justify-center p-4 ml:p-2"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 18 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: 12 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="reset-account-modal-title"
                  className="relative rpg-panel w-full max-w-md ml:max-w-lg max-h-[92dvh] ml:max-h-[96dvh] flex flex-col overflow-hidden border-rose-500/70 bg-gradient-to-b from-[#170914] via-[#0c0a18] to-[#080a16] shadow-[0_28px_80px_rgba(0,0,0,0.96),0_0_40px_rgba(244,63,94,0.22)]"
                >
                  <CornerFiligree color="#fb7185" size={11} opacity={0.9} />

                  {/* Modal Header */}
                  <div className="shrink-0 px-5 pt-4 pb-3.5 ml:px-3.5 ml:py-2 border-b border-rose-500/30 bg-rose-950/35 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 ml:gap-2 min-w-0">
                      <div className="w-10 h-10 ml:w-8 ml:h-8 rounded-xl bg-rose-500/20 border border-rose-400/70 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(244,63,94,0.35)]">
                        <AlertTriangle className="w-5 h-5 ml:w-4 ml:h-4 text-rose-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] ml:text-[8.5px] font-display font-black uppercase tracking-[0.22em] text-rose-300">
                          PERMANENT ACTION
                        </div>
                        <h3
                          id="reset-account-modal-title"
                          className="font-display text-lg ml:text-sm font-black text-white leading-tight"
                        >
                          Reset Account?
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCloseResetModal}
                      className="p-1.5 ml:p-1 rounded-lg bg-slate-900/90 border border-slate-700 text-slate-300 hover:text-rose-200 transition"
                      aria-label="Close Reset Confirmation"
                    >
                      <X className="w-4 h-4 ml:w-3.5 ml:h-3.5" />
                    </button>
                  </div>

                  {/* Modal Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-5 py-4 ml:px-3.5 ml:py-2 space-y-4 ml:space-y-2">
                    <div className="rounded-xl bg-rose-950/40 border border-rose-500/40 p-3 text-xs text-rose-100/90 leading-relaxed space-y-1.5">
                      <p className="font-bold text-rose-200">
                        This will permanently erase your account progress and cannot be undone:
                      </p>
                      <p className="text-[11px] text-rose-200/80">
                        All recruited Heroes, Relics, Forged Gear, Cleared Stages, Rift Dungeons, Currencies, Codex records, and Local Backup snapshots will be deleted. Export a{' '}
                        <span className="font-mono text-amber-200">.json</span> file first if you want a backup.
                      </p>
                    </div>

                    {/* Account Snapshot Being Deleted */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-slate-950/85 border border-white/10 px-2 py-2">
                        <div className="text-[9px] uppercase text-slate-400 font-bold">Commander</div>
                        <div className="text-xs font-bold text-white truncate mt-0.5">
                          {currentSummary.commanderName}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-950/85 border border-white/10 px-2 py-2">
                        <div className="text-[9px] uppercase text-slate-400 font-bold">Stages</div>
                        <div className="font-mono text-xs font-black text-cyan-300 mt-0.5">
                          {currentSummary.clearedStagesCount} / 120
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-950/85 border border-white/10 px-2 py-2">
                        <div className="text-[9px] uppercase text-slate-400 font-bold">Heroes / Relics</div>
                        <div className="font-mono text-xs font-black text-amber-300 mt-0.5">
                          {currentSummary.heroCount}H • {currentSummary.relicCount}R
                        </div>
                      </div>
                    </div>

                    {/* Confirmation Phrase Input */}
                    <div className="space-y-2">
                      <label
                        htmlFor="reset-account-confirm-input"
                        className="block text-xs text-slate-200 font-semibold"
                      >
                        To confirm, type{' '}
                        <span className="px-1.5 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/50 font-mono font-black text-rose-200 select-all">
                          {RESET_CONFIRM_PHRASE}
                        </span>{' '}
                        below:
                      </label>
                      <input
                        id="reset-account-confirm-input"
                        type="text"
                        autoFocus
                        autoComplete="off"
                        spellCheck={false}
                        value={resetKeyword}
                        onChange={(e) => setResetKeyword(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && isResetPhraseValid) {
                            e.preventDefault();
                            handleConfirmReset();
                          }
                        }}
                        placeholder={RESET_CONFIRM_PHRASE}
                        className={`w-full rounded-xl bg-slate-950/95 border px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none select-text transition ${
                          isResetPhraseValid
                            ? 'border-rose-400 ring-2 ring-rose-500/35'
                            : 'border-slate-700 focus:border-rose-400/70'
                        }`}
                      />
                      <div className="min-h-[16px] text-[11px] flex items-center gap-1.5">
                        {isResetPhraseValid ? (
                          <span className="text-rose-300 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />
                            Confirmation phrase matched. Ready to reset account.
                          </span>
                        ) : resetKeyword.length > 0 ? (
                          <span className="text-amber-300/90 font-medium">
                            Must match &ldquo;{RESET_CONFIRM_PHRASE}&rdquo; exactly (lowercase).
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            Confirm button unlocks once &ldquo;{RESET_CONFIRM_PHRASE}&rdquo; is entered.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="shrink-0 px-5 py-3.5 ml:px-3.5 ml:py-2 border-t border-white/10 bg-slate-950/85 flex items-center justify-end gap-2.5">
                    <RpgButton variant="slate" size="md" onClick={handleCloseResetModal}>
                      Cancel
                    </RpgButton>
                    <button
                      type="button"
                      disabled={!isResetPhraseValid}
                      onClick={handleConfirmReset}
                      className={`px-4 py-2 rounded-xl border font-display text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition ${
                        isResetPhraseValid
                          ? 'bg-gradient-to-b from-rose-500 to-rose-700 border-rose-300/80 text-white shadow-[0_0_22px_rgba(244,63,94,0.5)] hover:from-rose-400 hover:to-rose-600 cursor-pointer'
                          : 'bg-rose-950/40 border-rose-500/25 text-rose-300/40 cursor-not-allowed'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete &amp; Reset Account
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
