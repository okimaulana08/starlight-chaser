import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Lock, Plus, Sparkles, Unlock, X } from 'lucide-react';
import { HERO_MAP, resolveHeroVisuals } from '../data/heroes';
import {
  SANCTUM_BASE_SLOTS,
  SANCTUM_MAX_SLOTS,
  computeResonanceSanctum,
  getSanctumUnlockSlotCost,
} from '../data/resonanceSanctum';
import { getEffectiveHeroTier } from '../data/elevationAndLinks';
import { audioManager } from '../engine/AudioManager';
import { usePlayerStore } from '../store/usePlayerStore';
import { ArtImage } from './ArtImage';
import { CornerFiligree, RpgButton } from './RpgKit';
import { RarityCrest, RoleBadge } from './RoleBadge';

interface ResonanceSanctumModalProps {
  onClose: () => void;
}

export const ResonanceSanctumModal: React.FC<ResonanceSanctumModalProps> = ({ onClose }) => {
  const roster = usePlayerStore((s) => s.roster);
  const sanctumSyncedHeroIds = usePlayerStore((s) => s.sanctumSyncedHeroIds ?? []);
  const sanctumUnlockedSlots = usePlayerStore((s) => s.sanctumUnlockedSlots ?? SANCTUM_BASE_SLOTS);
  const clearedStages = usePlayerStore((s) => s.clearedStages);
  const gold = usePlayerStore((s) => s.gold);
  const starCores = usePlayerStore((s) => s.starCores);
  const toggleSanctumHero = usePlayerStore((s) => s.toggleSanctumHero);
  const unlockSanctumSlot = usePlayerStore((s) => s.unlockSanctumSlot);

  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const snap = computeResonanceSanctum(
    roster,
    sanctumSyncedHeroIds,
    sanctumUnlockedSlots,
    clearedStages,
  );
  const unlockCost =
    snap.totalSlots < SANCTUM_MAX_SLOTS ? getSanctumUnlockSlotCost(sanctumUnlockedSlots) : null;

  const nonPillarHeroes = Object.values(roster)
    .filter((h) => !snap.pillarHeroIds.includes(h.heroId) && Boolean(HERO_MAP[h.heroId]))
    .sort((a, b) => {
      const aSynced = snap.syncedHeroIds.includes(a.heroId) ? 1 : 0;
      const bSynced = snap.syncedHeroIds.includes(b.heroId) ? 1 : 0;
      if (bSynced !== aSynced) return bSynced - aSynced;
      return b.level - a.level || a.heroId.localeCompare(b.heroId);
    });

  const showFeedback = (ok: boolean, text: string) => {
    setToast({ ok, text });
    audioManager.playSfx(ok ? 'forge' : 'button');
    window.setTimeout(() => setToast(null), 2600);
  };

  const handleToggle = (heroId: string) => {
    const res = toggleSanctumHero(heroId);
    showFeedback(res.ok, res.message);
  };

  const handleUnlockSlot = () => {
    const res = unlockSanctumSlot();
    showFeedback(res.ok, res.message);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 ml:p-2"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl max-h-[92dvh] ml:max-h-[94dvh] rpg-ornate-card border-cyan-400/60 bg-gradient-to-b from-[#0a132c]/98 via-[#070d20]/98 to-[#050917]/98 flex flex-col overflow-hidden shadow-[0_0_60px_rgba(56,232,255,0.22)]"
      >
        <CornerFiligree color="#38e8ff" size={12} opacity={0.85} />

        {/* HEADER */}
        <div className="shrink-0 px-4 py-2.5 ml:px-3.5 ml:py-2 border-b border-cyan-400/25 bg-gradient-to-r from-cyan-500/15 via-slate-900/80 to-indigo-500/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 ml:w-8 ml:h-8 rounded-xl bg-cyan-500/20 border border-cyan-300/65 flex items-center justify-center shadow-[0_0_18px_rgba(56,232,255,0.35)] shrink-0">
              <Sparkles className="w-5 h-5 ml:w-4 ml:h-4 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm sm:text-lg ml:text-sm font-black uppercase tracking-wider text-white truncate">
                  Resonance Sanctum
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-300/70 font-mono text-[10px] font-black text-cyan-200 shrink-0">
                  SYNC Lv.{snap.sanctumLevel}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs ml:text-[10px] text-slate-300 truncate">
                Top 4 Pillars harmonize slotted Chasers to Sanctum Lv.{snap.sanctumLevel} instantly — zero EXP cost.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-cyan-400 text-slate-300 hover:text-white flex items-center justify-center transition shrink-0"
            aria-label="Close Resonance Sanctum"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* TOAST */}
        {toast && (
          <div
            className={`shrink-0 mx-4 mt-2 ml:mx-3 ml:mt-1.5 px-3 py-1.5 rounded-xl border text-xs ml:text-[11px] font-bold text-center ${
              toast.ok
                ? 'bg-emerald-500/18 border-emerald-400/60 text-emerald-200'
                : 'bg-rose-500/18 border-rose-400/60 text-rose-200'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* 2-PANE BODY */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 ml:grid-cols-12 overflow-hidden">
          {/* LEFT PANE: TOP 4 PILLARS & SANCTUM CORE */}
          <div className="md:col-span-5 ml:col-span-5 border-b md:border-b-0 md:border-r ml:border-b-0 ml:border-r border-slate-800/90 p-3.5 ml:p-2.5 flex flex-col gap-2.5 ml:gap-2 overflow-y-auto min-h-0">
            <div className="shrink-0 rounded-2xl p-3 ml:p-2 bg-gradient-to-br from-cyan-500/15 via-slate-900/90 to-indigo-500/15 border border-cyan-300/45 text-center relative overflow-hidden">
              <div className="text-[9px] font-display font-black uppercase tracking-[0.24em] text-cyan-300">
                Harmonic Resonance Level
              </div>
              <div className="font-display text-3xl ml:text-xl font-black text-white mt-0.5 leading-tight drop-shadow-[0_0_16px_rgba(56,232,255,0.6)]">
                Lv. {snap.sanctumLevel}
              </div>
              <div className="text-[10px] ml:text-[9px] text-slate-300 mt-0.5 leading-snug">
                Determined by the lowest level among your Top 4 Pillars
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-display font-black uppercase tracking-widest text-amber-300 flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" /> Sanctum Pillars (Top 4)
                </span>
                <span className="text-[9px] font-mono text-slate-400">AUTO-SELECTED</span>
              </div>

              <div className="grid grid-cols-2 gap-2 ml:gap-1.5">
                {snap.pillarHeroIds.map((hid, idx) => {
                  const def = HERO_MAP[hid];
                  const owned = roster[hid];
                  if (!def || !owned) return null;
                  const visuals = resolveHeroVisuals(def, owned);
                  const effTier = getEffectiveHeroTier(def, owned);
                  const isAnchor = idx === snap.pillarHeroIds.length - 1;
                  return (
                    <div
                      key={hid}
                      className={`rounded-xl p-2 ml:p-1.5 border flex items-center gap-2 ${
                        isAnchor
                          ? 'bg-cyan-500/12 border-cyan-300/70 shadow-[0_0_16px_rgba(56,232,255,0.2)]'
                          : 'bg-slate-900/85 border-slate-700/80'
                      }`}
                    >
                      <div className="relative w-10 h-10 ml:w-9 ml:h-9 rounded-lg overflow-hidden border border-white/20 shrink-0">
                        <ArtImage
                          kind="HERO"
                          id={hid}
                          src={visuals.card}
                          alt={def.name}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <RarityCrest tier={effTier} size="xs" />
                          <span className="text-xs ml:text-[11px] font-bold text-white truncate">
                            {def.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="font-mono text-[10px] font-black text-amber-300">
                            Lv.{owned.level}
                          </span>
                          {isAnchor && (
                            <span className="px-1 py-0.2 rounded bg-cyan-400/20 border border-cyan-300/60 text-[8px] font-display font-black text-cyan-200 uppercase">
                              ANCHOR
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Free Bonus Slot Milestones */}
            <div className="rounded-xl p-2.5 ml:p-2 bg-slate-950/75 border border-slate-800 text-[10px] space-y-1">
              <div className="font-display font-bold uppercase tracking-wider text-slate-300">
                Campaign Free Slot Milestones
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Clear Stage 3-12</span>
                <span className={clearedStages.includes('stage_3_12') ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                  {clearedStages.includes('stage_3_12') ? 'UNLOCKED (+1 Slot)' : 'Locked (+1 Slot)'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Clear Stage 6-12</span>
                <span className={clearedStages.includes('stage_6_12') ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                  {clearedStages.includes('stage_6_12') ? 'UNLOCKED (+1 Slot)' : 'Locked (+1 Slot)'}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT PANE: ACTIVE SYNC SLOTS + ROSTER PICKER */}
          <div className="md:col-span-7 ml:col-span-7 p-3.5 ml:p-2.5 flex flex-col gap-3 ml:gap-2 overflow-y-auto min-h-0">
            {/* Active Sync Slots Bar */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-display font-black uppercase tracking-widest text-cyan-300">
                  Synced Chamber Slots ({snap.syncedHeroIds.length} / {snap.totalSlots})
                </span>
                {unlockCost ? (
                  <button
                    onClick={handleUnlockSlot}
                    disabled={gold < unlockCost.gold || starCores < unlockCost.starCores}
                    className={`px-2.5 py-1 rounded-lg border text-[10px] font-display font-black uppercase tracking-wider flex items-center gap-1 transition ${
                      gold >= unlockCost.gold && starCores >= unlockCost.starCores
                        ? 'bg-amber-400/18 border-amber-300/70 text-amber-200 hover:bg-amber-400/28'
                        : 'bg-slate-900/80 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Unlock className="w-3 h-3" />
                    <span>
                      +1 Slot ({unlockCost.gold.toLocaleString()}g • {unlockCost.starCores} Cores)
                    </span>
                  </button>
                ) : (
                  <span className="text-[9px] font-mono font-bold text-emerald-300">MAX SLOTS (12/12)</span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 ml:grid-cols-3 gap-1.5">
                {Array.from({ length: snap.totalSlots }).map((_, idx) => {
                  const hid = snap.syncedHeroIds[idx];
                  if (!hid || !roster[hid] || !HERO_MAP[hid]) {
                    return (
                      <div
                        key={`empty_${idx}`}
                        className="rounded-xl p-2 ml:p-1.5 border border-dashed border-cyan-500/35 bg-slate-950/60 flex items-center justify-center gap-1.5 text-[10px] text-slate-500 min-h-[54px] ml:min-h-[46px]"
                      >
                        <Plus className="w-3.5 h-3.5 text-cyan-400/60" />
                        <span>Empty Slot #{idx + 1}</span>
                      </div>
                    );
                  }
                  const def = HERO_MAP[hid];
                  const owned = roster[hid];
                  const visuals = resolveHeroVisuals(def, owned);
                  const syncedUp = snap.sanctumLevel > owned.level;
                  return (
                    <button
                      key={hid}
                      onClick={() => handleToggle(hid)}
                      className="group rounded-xl p-2 ml:p-1.5 border border-cyan-400/60 bg-gradient-to-r from-cyan-500/14 to-slate-900/90 hover:border-rose-400/70 flex items-center gap-2 text-left transition min-h-[54px] ml:min-h-[46px]"
                      title="Tap to remove from Sanctum"
                    >
                      <div className="w-9 h-9 ml:w-8 ml:h-8 rounded-lg overflow-hidden border border-cyan-300/60 shrink-0">
                        <ArtImage
                          kind="HERO"
                          id={hid}
                          src={visuals.card}
                          alt={def.name}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-white truncate">{def.name}</div>
                        <div className="text-[10px] font-mono font-black text-cyan-300 truncate">
                          {syncedUp ? `Lv.${owned.level} → ${snap.sanctumLevel}` : `Lv.${owned.level} SYNC`}
                        </div>
                      </div>
                      <X className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-300 shrink-0" />
                    </button>
                  );
                })}
                {snap.totalSlots < SANCTUM_MAX_SLOTS && (
                  <button
                    onClick={handleUnlockSlot}
                    className="rounded-xl p-2 ml:p-1.5 border border-dashed border-amber-400/35 bg-amber-500/5 hover:bg-amber-500/12 flex items-center justify-center gap-1 text-[10px] font-bold text-amber-300/80 transition min-h-[54px] ml:min-h-[46px]"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Expand</span>
                  </button>
                )}
              </div>
            </div>

            {/* Roster Picker */}
            <div>
              <div className="text-[10px] font-display font-black uppercase tracking-widest text-slate-300 mb-1.5">
                Select Chasers to Synchronize ({nonPillarHeroes.length} Available)
              </div>
              {nonPillarHeroes.length === 0 ? (
                <div className="rounded-xl p-4 border border-slate-800 bg-slate-950/60 text-center text-xs text-slate-400">
                  Recruit more than 4 Chasers to synchronize additional roster members!
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 ml:grid-cols-3 gap-1.5">
                  {nonPillarHeroes.map((owned) => {
                    const def = HERO_MAP[owned.heroId];
                    if (!def) return null;
                    const visuals = resolveHeroVisuals(def, owned);
                    const effTier = getEffectiveHeroTier(def, owned);
                    const isSynced = snap.syncedHeroIds.includes(owned.heroId);
                    return (
                      <button
                        key={owned.heroId}
                        onClick={() => handleToggle(owned.heroId)}
                        className={`rounded-xl p-2 ml:p-1.5 border flex items-center gap-2 text-left transition ${
                          isSynced
                            ? 'bg-cyan-500/18 border-cyan-300/75 shadow-[0_0_12px_rgba(56,232,255,0.22)]'
                            : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="w-9 h-9 ml:w-8 ml:h-8 rounded-lg overflow-hidden border border-white/15 shrink-0">
                          <ArtImage
                            kind="HERO"
                            id={owned.heroId}
                            src={visuals.card}
                            alt={def.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <RarityCrest tier={effTier} size="xs" />
                            <span className="text-[11px] font-bold text-white truncate">
                              {def.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            <RoleBadge role={def.role} size="sm" className="scale-75 origin-left -mr-1" />
                            <span
                              className={`text-[9.5px] font-mono font-bold ${
                                isSynced ? 'text-cyan-300' : 'text-slate-400'
                              }`}
                            >
                              {isSynced ? `SYNC Lv.${snap.sanctumLevel}` : `Lv.${owned.level}`}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="shrink-0 px-4 py-2 ml:px-3 ml:py-1.5 border-t border-slate-800/90 bg-slate-950/90 flex items-center justify-between gap-2 text-[10px] text-slate-400">
          <span>
            Owned Gold: <strong className="text-amber-300 font-mono">{gold.toLocaleString()}</strong> • Star Cores:{' '}
            <strong className="text-fuchsia-300 font-mono">{starCores}</strong>
          </span>
          <RpgButton variant="cyan" size="sm" onClick={onClose}>
            Done
          </RpgButton>
        </div>
      </motion.div>
    </div>
  );
};
