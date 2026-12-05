import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Check,
  Crown,
  Edit3,
  Lock,
  Save,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  COLOSSEUM_BASE_RATING,
  getColosseumTierForRating,
} from '../data/colosseum';
import {
  COMMANDER_FRAMES,
  COMMANDER_TITLES,
  getCommanderFrameById,
  getCommanderTitleById,
} from '../data/commanderProfile';
import { HEROES, HERO_MAP, resolveHeroVisuals } from '../data/heroes';
import { PETS } from '../data/pets';
import { RELICS } from '../data/relics';
import { audioManager } from '../engine/AudioManager';
import { computeHeroStats } from '../engine/CombatMath';
import { usePlayerStore } from '../store/usePlayerStore';
import { ArtImage } from './ArtImage';
import { CornerFiligree, RpgButton } from './RpgKit';
import { RarityCrest } from './RoleBadge';

interface CommanderProfileModalProps {
  open: boolean;
  squadPower: number;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const CommanderProfileModal: React.FC<CommanderProfileModalProps> = ({
  open,
  squadPower,
  onClose,
  onOpenSettings,
}) => {
  const player = usePlayerStore();
  const [subTab, setSubTab] = useState<'AVATAR' | 'FRAMES' | 'TITLES'>('FRAMES');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(player.commanderName);

  const ownedHeroList = useMemo(
    () => HEROES.filter((h) => Boolean(player.roster[h.id])),
    [player.roster],
  );

  const avatarHeroId =
    player.commanderAvatarHeroId && player.roster[player.commanderAvatarHeroId]
      ? player.commanderAvatarHeroId
      : player.favoriteHeroId || player.squadIds[0] || 'vaelen';
  const avatarHero = HERO_MAP[avatarHeroId] ?? HERO_MAP.vaelen;
  const avatarVisuals = resolveHeroVisuals(avatarHero, player.roster[avatarHeroId]);
  const activeFrame = getCommanderFrameById(player.commanderFrameId);
  const activeTitle = getCommanderTitleById(player.commanderTitleId);

  const totalRosterPower = useMemo(() => {
    return ownedHeroList.reduce((sum, h) => {
      const own = player.roster[h.id];
      if (!own) return sum;
      return (
        sum +
        computeHeroStats(
          h,
          own,
          player.equipmentInventory,
          player.squadIds,
          player.unlockedCodexIds.length,
          player.relicRanks,
          { roster: player.roster, sanctumSyncedHeroIds: player.sanctumSyncedHeroIds },
        ).powerRating
      );
    }, 0);
  }, [
    ownedHeroList,
    player.roster,
    player.equipmentInventory,
    player.squadIds,
    player.unlockedCodexIds.length,
    player.relicRanks,
    player.sanctumSyncedHeroIds,
  ]);

  const totalCodexPool = HEROES.length + PETS.length + RELICS.length;
  const codexPct = Math.min(100, Math.round((player.unlockedCodexIds.length / Math.max(1, totalCodexPool)) * 100));
  const arenaRating = player.colosseumRating ?? COLOSSEUM_BASE_RATING;
  const arenaTier = getColosseumTierForRating(arenaRating);

  const handleSaveName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed) {
      player.setCommanderName(trimmed);
      audioManager.playSfx('forge');
    }
    setEditingName(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#030510]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 ml:p-1.5 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative rpg-panel w-full max-w-2xl ml:max-w-3xl max-h-[90dvh] ml:max-h-[96dvh] flex flex-col overflow-hidden border-amber-400/55 shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
          >
            <CornerFiligree color={activeFrame.borderColor} size={11} opacity={0.85} />

            {/* TOP COMMANDER BANNER */}
            <div className="px-4 sm:px-5 ml:px-3 py-4 ml:py-1.5 border-b border-white/10 bg-gradient-to-r from-slate-950/95 via-[#0e1535]/95 to-slate-950/95 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3.5 ml:gap-2 min-w-0">
                {/* Framed Commander Avatar */}
                <div
                  className="relative w-16 h-16 sm:w-20 sm:h-20 ml:w-12 ml:h-12 rounded-2xl ml:rounded-xl p-[3px] ml:p-[2px] shrink-0"
                  style={{
                    background: activeFrame.ringGradient,
                    boxShadow: `0 0 24px ${activeFrame.glowColor}`,
                  }}
                >
                  <div className="w-full h-full rounded-[13px] ml:rounded-[10px] overflow-hidden bg-slate-950 border border-black/50">
                    <ArtImage
                      kind="HERO"
                      id={avatarHero.id}
                      src={avatarVisuals.card}
                      alt={avatarHero.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <span
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 ml:px-1.5 ml:py-0 rounded-full bg-slate-950 border text-[8px] ml:text-[7px] font-display font-black uppercase tracking-wider whitespace-nowrap shadow-md"
                    style={{
                      borderColor: activeFrame.borderColor,
                      color: activeFrame.badgeColor,
                    }}
                  >
                    {activeFrame.name.split(' ')[0]}
                  </span>
                </div>

                <div className="min-w-0 space-y-1 ml:space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-display font-black uppercase tracking-wider border"
                      style={{
                        backgroundColor: `${activeTitle.color}1c`,
                        borderColor: `${activeTitle.color}66`,
                        color: activeTitle.color,
                      }}
                    >
                      ✦ {activeTitle.label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-[9px] font-mono text-slate-300">
                      {arenaTier.badgeText} • {arenaRating.toLocaleString()}
                    </span>
                  </div>

                  {editingName ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={nameDraft}
                        maxLength={24}
                        autoFocus
                        onChange={(e) => setNameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveName();
                          if (e.key === 'Escape') setEditingName(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-400/70 text-white text-sm font-display font-bold focus:outline-none w-44 sm:w-56"
                      />
                      <button
                        type="button"
                        onClick={handleSaveName}
                        className="p-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/35"
                        title="Save Name"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-xl sm:text-2xl font-black text-white truncate">
                        {player.commanderName}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setNameDraft(player.commanderName);
                          setEditingName(true);
                          audioManager.playSfx('button');
                        }}
                        className="p-1 rounded-lg bg-slate-900/90 border border-slate-700 text-slate-400 hover:text-amber-300 hover:border-amber-400/50 transition"
                        title="Rename Commander"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="text-[11px] font-mono text-cyan-300 font-bold">
                    Squad PWR {squadPower.toLocaleString()}{' '}
                    <span className="text-slate-500">•</span>{' '}
                    <span className="text-amber-200">
                      Total Roster {totalRosterPower.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  onClose();
                }}
                className="p-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-amber-300 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* SCROLLABLE BODY */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* 6-Card Account Stats Showcase */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div className="rounded-xl bg-slate-950/85 border border-white/10 p-2.5 flex items-center gap-2.5">
                  <Swords className="w-4 h-4 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase font-bold text-slate-400">Campaign</div>
                    <div className="text-xs font-mono font-black text-white">
                      {player.clearedStages.length} Cleared
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-white/10 p-2.5 flex items-center gap-2.5">
                  <Crown className="w-4 h-4 text-fuchsia-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase font-bold text-slate-400">Astral Spire</div>
                    <div className="text-xs font-mono font-black text-white">
                      Floor {player.spireHighestFloor ?? 0}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-white/10 p-2.5 flex items-center gap-2.5">
                  <Trophy className="w-4 h-4 text-orange-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase font-bold text-slate-400">Colosseum</div>
                    <div className="text-xs font-mono font-black text-white">
                      {player.colosseumWins ?? 0}W / {player.colosseumLosses ?? 0}L
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-white/10 p-2.5 flex items-center gap-2.5">
                  <User className="w-4 h-4 text-cyan-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase font-bold text-slate-400">Chasers</div>
                    <div className="text-xs font-mono font-black text-white">
                      {ownedHeroList.length} / {HEROES.length}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-white/10 p-2.5 flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-emerald-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase font-bold text-slate-400">Codex</div>
                    <div className="text-xs font-mono font-black text-white">
                      {player.unlockedCodexIds.length} ({codexPct}%)
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/85 border border-white/10 p-2.5 flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-yellow-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[9px] uppercase font-bold text-slate-400">Link Bursts</div>
                    <div className="text-xs font-mono font-black text-white">
                      {(player.lifetimeLinkBursts ?? 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Customization Tabs */}
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { key: 'FRAMES', label: 'Avatar Frames', icon: <Shield className="w-3.5 h-3.5" /> },
                    { key: 'AVATAR', label: 'Profile Avatar', icon: <User className="w-3.5 h-3.5" /> },
                    { key: 'TITLES', label: 'Titles', icon: <Award className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('button');
                      setSubTab(t.key);
                    }}
                    className={`flex-1 py-1.5 px-2.5 rounded-xl text-[11px] font-display font-black uppercase tracking-wider border transition flex items-center justify-center gap-1.5 ${
                      subTab === t.key
                        ? 'bg-amber-500/20 border-amber-300 text-amber-200'
                        : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.icon}
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>

              {subTab === 'FRAMES' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {COMMANDER_FRAMES.map((frame) => {
                    const unlocked = frame.isUnlocked(player);
                    const equipped = activeFrame.id === frame.id;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return;
                          player.setCommanderFrame(frame.id);
                          audioManager.playSfx('forge');
                        }}
                        className={`rounded-xl p-2.5 border text-left flex items-center gap-3 transition ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-300 shadow-[0_0_16px_rgba(245,200,76,0.2)]'
                            : unlocked
                              ? 'bg-slate-950/85 border-slate-800 hover:border-amber-400/55'
                              : 'bg-slate-950/50 border-slate-800/70 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <div
                          className="w-11 h-11 rounded-xl p-[2.5px] shrink-0"
                          style={{
                            background: frame.ringGradient,
                            boxShadow: unlocked ? `0 0 14px ${frame.glowColor}` : undefined,
                          }}
                        >
                          <div className="w-full h-full rounded-[9px] overflow-hidden bg-slate-950 flex items-center justify-center">
                            {unlocked ? (
                              <ArtImage
                                kind="HERO"
                                id={avatarHero.id}
                                src={avatarVisuals.card}
                                alt={frame.name}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <Lock className="w-4 h-4 text-slate-500" />
                            )}
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="text-xs font-display font-black truncate"
                              style={{ color: unlocked ? frame.badgeColor : '#94a3b8' }}
                            >
                              {frame.name}
                            </span>
                            {equipped && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[8px] font-black uppercase">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {frame.unlockHint}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {subTab === 'AVATAR' && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {ownedHeroList.map((h) => {
                    const selected = avatarHero.id === h.id;
                    const vis = resolveHeroVisuals(h, player.roster[h.id]);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          player.setCommanderAvatar(h.id);
                          audioManager.playSfx('button');
                        }}
                        className={`rounded-xl p-2 border flex flex-col items-center gap-1.5 transition ${
                          selected
                            ? 'bg-amber-500/18 border-amber-300'
                            : 'bg-slate-950/85 border-slate-800 hover:border-cyan-400/55'
                        }`}
                      >
                        <div
                          className="w-12 h-12 rounded-xl overflow-hidden border-2"
                          style={{ borderColor: h.themeColor }}
                        >
                          <ArtImage
                            kind="HERO"
                            id={h.id}
                            src={vis.card}
                            alt={h.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="text-[11px] font-bold text-white truncate max-w-full">
                          {h.name}
                        </div>
                        <RarityCrest tier={h.tier} size="xs" />
                      </button>
                    );
                  })}
                </div>
              )}

              {subTab === 'TITLES' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {COMMANDER_TITLES.map((t) => {
                    const unlocked = t.isUnlocked(player);
                    const equipped = activeTitle.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return;
                          player.setCommanderTitle(t.id);
                          audioManager.playSfx('forge');
                        }}
                        className={`rounded-xl p-3 border text-left flex items-center justify-between gap-2 transition ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-300'
                            : unlocked
                              ? 'bg-slate-950/85 border-slate-800 hover:border-amber-400/55'
                              : 'bg-slate-950/50 border-slate-800/70 opacity-60 cursor-not-allowed'
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className="text-xs font-display font-black uppercase tracking-wider flex items-center gap-1.5"
                            style={{ color: unlocked ? t.color : '#64748b' }}
                          >
                            {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
                            <span>✦ {t.label}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{t.unlockHint}</div>
                        </div>
                        {equipped && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[8px] font-black uppercase shrink-0">
                            Equipped
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* FOOTER */}
            <div className="px-4 sm:px-5 py-3 border-t border-white/10 bg-slate-950/85 flex items-center justify-between gap-2 shrink-0">
              <RpgButton
                variant="cyan"
                size="sm"
                onClick={() => {
                  audioManager.playSfx('button');
                  onClose();
                  onOpenSettings();
                }}
              >
                <Save className="w-3.5 h-3.5" /> Save Backup &amp; Export
              </RpgButton>
              <RpgButton variant="slate" size="sm" onClick={onClose}>
                Close Profile
              </RpgButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
