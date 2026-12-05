import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Crown,
  Flame,
  Gem,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Star,
  Sword,
  Zap,
} from 'lucide-react';
import {
  ARMAMENT_ROMAN,
  MAX_ARMAMENT_RANK,
  computeArmamentBonuses,
  getArmamentUpgradeCost,
  getHeroArmamentDef,
} from '../data/astralArmaments';
import {
  getEffectiveHeroTier,
  getEffectiveLeaderSkill,
  getElevationRequirement,
  getHeroFatedDuos,
} from '../data/elevationAndLinks';
import { TIER_STAT_MULTIPLIER } from '../data/constellations';
import { HERO_MAP, resolveHeroVisuals } from '../data/heroes';
import {
  STAR_KEYSTONES,
  STAR_KEYSTONE_MAP,
  STAR_STAT_CORES,
  STAR_STAT_CORE_MAP,
  getStarCoreImprintCost,
  getStarCoreSocketUnlockStatus,
  type StarCoreSocketKey,
} from '../data/starCores';
import { audioManager } from '../engine/AudioManager';
import { usePlayerStore } from '../store/usePlayerStore';
import type { HeroDef, OwnedHeroState } from '../types/game';
import { ArtImage } from './ArtImage';
import { CornerFiligree } from './RpgKit';
import { RarityCrest } from './RoleBadge';

interface HeroEmpowerPanelProps {
  hero: HeroDef;
  owned: OwnedHeroState;
  effectiveLevel: number;
  onFeedback?: (ok: boolean, message: string) => void;
}

type EmpowerSubTab = 'CORES' | 'ARMAMENT' | 'ASCEND';

export const HeroEmpowerPanel: React.FC<HeroEmpowerPanelProps> = ({
  hero,
  owned,
  effectiveLevel,
  onFeedback,
}) => {
  const [subTab, setSubTab] = useState<EmpowerSubTab>('CORES');
  const [selectedSocket, setSelectedSocket] = useState<StarCoreSocketKey>('statCore1');

  const gold = usePlayerStore((s) => s.gold);
  const forgeStones = usePlayerStore((s) => s.forgeStones);
  const starCores = usePlayerStore((s) => s.starCores);
  const starIronIngots = usePlayerStore((s) => s.starIronIngots);
  const astralAnvilCores = usePlayerStore((s) => s.astralAnvilCores);
  const relicFragments = usePlayerStore((s) => s.relicFragments);
  const factionEssences = usePlayerStore((s) => s.factionEssences);
  const roster = usePlayerStore((s) => s.roster);
  const squadIds = usePlayerStore((s) => s.squadIds);

  const imprintStarCore = usePlayerStore((s) => s.imprintStarCore);
  const upgradeHeroArmament = usePlayerStore((s) => s.upgradeHeroArmament);
  const elevateHeroRarity = usePlayerStore((s) => s.elevateHeroRarity);

  const ownedEssence = factionEssences[hero.faction] ?? 0;

  // Star-Core State
  const socketStatus1 = getStarCoreSocketUnlockStatus('statCore1', effectiveLevel, owned.awakening);
  const socketStatus2 = getStarCoreSocketUnlockStatus('statCore2', effectiveLevel, owned.awakening);
  const socketStatusK = getStarCoreSocketUnlockStatus('keystone', effectiveLevel, owned.awakening);
  const activeSocketStatus =
    selectedSocket === 'statCore1'
      ? socketStatus1
      : selectedSocket === 'statCore2'
        ? socketStatus2
        : socketStatusK;
  const activeSocketCost = getStarCoreImprintCost(selectedSocket);
  const canAffordCore =
    gold >= activeSocketCost.gold &&
    ownedEssence >= activeSocketCost.essenceQty &&
    forgeStones >= activeSocketCost.forgeStones &&
    starCores >= activeSocketCost.starCores;

  // Armament State
  const armDef = getHeroArmamentDef(hero);
  const armRank = owned.armamentRank ?? 0;
  const armBonuses = computeArmamentBonuses(hero, armRank);
  const armCost = getArmamentUpgradeCost(armRank);
  const canAffordArm =
    Boolean(armCost) &&
    gold >= (armCost?.gold ?? 0) &&
    starIronIngots >= (armCost?.starIronIngots ?? 0) &&
    astralAnvilCores >= (armCost?.astralAnvilCores ?? 0) &&
    relicFragments >= (armCost?.relicFragments ?? 0);

  // Elevation & Duos State
  const effTier = getEffectiveHeroTier(hero, owned);
  const elevReq = getElevationRequirement(hero, owned);
  const effLeaderSkill = getEffectiveLeaderSkill(hero, owned);
  const heroDuos = getHeroFatedDuos(hero.id);
  const meetsElevGate =
    Boolean(elevReq) &&
    owned.awakening >= (elevReq?.requiredAwakening ?? 6) &&
    (owned.constellation ?? 0) >= (elevReq?.requiredConstellation ?? 6);
  const canAffordElev =
    meetsElevGate &&
    gold >= (elevReq?.gold ?? 0) &&
    starCores >= (elevReq?.starCores ?? 0) &&
    ownedEssence >= (elevReq?.essenceQty ?? 0);

  const emit = (ok: boolean, msg: string) => {
    audioManager.playSfx(ok ? 'forge' : 'button');
    onFeedback?.(ok, msg);
  };

  return (
    <div className="flex-1 flex flex-col gap-2.5 ml:gap-2 min-h-0 overflow-hidden">
      {/* SUB-TAB SWITCHER */}
      <div className="shrink-0 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950/85 border border-slate-800/90">
        {(
          [
            { key: 'CORES' as const, label: 'Star-Cores', icon: Gem, accent: '#38e8ff' },
            {
              key: 'ARMAMENT' as const,
              label: armRank > 0 ? `Weapon R${ARMAMENT_ROMAN[armRank]}` : 'Armament',
              icon: Sword,
              accent: '#f5c84c',
            },
            {
              key: 'ASCEND' as const,
              label: elevReq ? 'Elevate & Duos' : 'Fated Duos',
              icon: Crown,
              accent: '#e879f9',
            },
          ]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setSubTab(tab.key);
                audioManager.playSfx('button');
              }}
              className={`px-2 py-1.5 ml:py-1 rounded-lg text-[10px] font-display font-black uppercase tracking-wider flex items-center justify-center gap-1 transition border ${
                active
                  ? 'bg-slate-900 text-white shadow-[0_0_14px_rgba(56,232,255,0.2)]'
                  : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200'
              }`}
              style={{ borderColor: active ? `${tab.accent}88` : undefined, color: active ? tab.accent : undefined }}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SCROLLABLE CONTENT BODY */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-2.5 ml:space-y-2">
        {/* ═══════════════ SUB-TAB 1: STAR-CORE IMPRINTING ═══════════════ */}
        {subTab === 'CORES' && (
          <>
            {/* 3 Crystalline Sockets Row */}
            <div className="grid grid-cols-3 gap-2 ml:gap-1.5">
              {(
                [
                  {
                    key: 'statCore1' as const,
                    title: 'Core I',
                    status: socketStatus1,
                    equipped: owned.starCores?.statCore1
                      ? STAR_STAT_CORE_MAP[owned.starCores.statCore1]
                      : null,
                    isKeystone: false,
                  },
                  {
                    key: 'statCore2' as const,
                    title: 'Core II',
                    status: socketStatus2,
                    equipped: owned.starCores?.statCore2
                      ? STAR_STAT_CORE_MAP[owned.starCores.statCore2]
                      : null,
                    isKeystone: false,
                  },
                  {
                    key: 'keystone' as const,
                    title: 'Keystone',
                    status: socketStatusK,
                    equipped: owned.starCores?.keystone
                      ? STAR_KEYSTONE_MAP[owned.starCores.keystone]
                      : null,
                    isKeystone: true,
                  },
                ]
              ).map((sock) => {
                const isSel = selectedSocket === sock.key;
                const accent = sock.equipped?.color ?? (sock.isKeystone ? '#e879f9' : '#38e8ff');
                return (
                  <button
                    key={sock.key}
                    onClick={() => {
                      setSelectedSocket(sock.key);
                      audioManager.playSfx('button');
                    }}
                    className={`rounded-xl p-2 ml:p-1.5 border text-left transition flex flex-col gap-1 ${
                      isSel
                        ? 'bg-slate-900/95 shadow-[0_0_18px_rgba(56,232,255,0.22)]'
                        : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                    }`}
                    style={{ borderColor: isSel ? accent : undefined }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-[9px] font-display font-black uppercase tracking-wider"
                        style={{ color: sock.status.unlocked ? accent : '#64748b' }}
                      >
                        {sock.title}
                      </span>
                      {sock.status.unlocked ? (
                        <Gem className="w-3 h-3" style={{ color: accent }} />
                      ) : (
                        <Lock className="w-3 h-3 text-slate-500" />
                      )}
                    </div>
                    <div className="text-[10.5px] font-bold text-white truncate">
                      {!sock.status.unlocked
                        ? sock.status.requirementLabel.replace('Unlocks at ', '')
                        : sock.equipped
                          ? sock.equipped.name.replace(' Core', '')
                          : 'Empty Socket'}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Imprint Cost & Lock Notice */}
            <div className="rounded-xl px-2.5 py-2 bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-300 font-bold">
                {!activeSocketStatus.unlocked
                  ? `🔒 ${activeSocketStatus.requirementLabel}`
                  : selectedSocket === 'keystone'
                    ? '❖ Prismatic Keystone Imprint Cost:'
                    : '✦ Stat Core Imprint Cost:'}
              </span>
              <div className="flex items-center gap-2 font-mono text-[10px]">
                <span className={gold >= activeSocketCost.gold ? 'text-amber-300' : 'text-rose-400'}>
                  {activeSocketCost.gold.toLocaleString()}g
                </span>
                <span className={ownedEssence >= activeSocketCost.essenceQty ? 'text-cyan-300' : 'text-rose-400'}>
                  {activeSocketCost.essenceQty} Ess
                </span>
                <span className={forgeStones >= activeSocketCost.forgeStones ? 'text-slate-200' : 'text-rose-400'}>
                  {activeSocketCost.forgeStones} Stones
                </span>
                {activeSocketCost.starCores > 0 && (
                  <span className={starCores >= activeSocketCost.starCores ? 'text-fuchsia-300' : 'text-rose-400'}>
                    {activeSocketCost.starCores} Cores
                  </span>
                )}
              </div>
            </div>

            {/* Gem / Keystone Picker */}
            {selectedSocket === 'keystone' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STAR_KEYSTONES.map((ks) => {
                  const isEquipped = owned.starCores?.keystone === ks.id;
                  return (
                    <div
                      key={ks.id}
                      className={`rounded-xl p-2.5 border flex flex-col justify-between gap-1.5 ${
                        isEquipped
                          ? 'bg-slate-900/95 shadow-[0_0_16px_rgba(232,121,249,0.25)]'
                          : 'bg-slate-950/75 border-slate-800'
                      }`}
                      style={{ borderColor: isEquipped ? ks.color : undefined }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-display font-black text-white">{ks.name}</span>
                          <span
                            className="px-1.5 py-0.5 rounded text-[8px] font-display font-black uppercase border"
                            style={{ borderColor: `${ks.color}66`, color: ks.color, backgroundColor: `${ks.color}18` }}
                          >
                            {ks.tag}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-300 leading-snug mt-1">{ks.summary}</p>
                        {ks.tradeoff && (
                          <p className="text-[9.5px] text-rose-300 font-semibold mt-0.5">⚠ {ks.tradeoff}</p>
                        )}
                      </div>
                      <button
                        disabled={!activeSocketStatus.unlocked || (!isEquipped && !canAffordCore)}
                        onClick={() => {
                          const res = imprintStarCore(hero.id, 'keystone', isEquipped ? null : ks.id);
                          emit(res.ok, res.message);
                        }}
                        className={`w-full py-1 rounded-lg text-[10px] font-display font-black uppercase tracking-wider border transition ${
                          isEquipped
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-rose-500/20 hover:border-rose-400/60 hover:text-rose-200'
                            : activeSocketStatus.unlocked && canAffordCore
                              ? 'bg-fuchsia-500/20 border-fuchsia-400/65 text-fuchsia-100 hover:bg-fuchsia-500/35'
                              : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? 'Active (Tap to Remove)' : 'Imprint Keystone'}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                {STAR_STAT_CORES.map((core) => {
                  const isEquipped = owned.starCores?.[selectedSocket] === core.id;
                  return (
                    <div
                      key={core.id}
                      className={`rounded-xl p-2 border flex flex-col justify-between gap-1.5 ${
                        isEquipped ? 'bg-slate-900/95' : 'bg-slate-950/75 border-slate-800'
                      }`}
                      style={{ borderColor: isEquipped ? core.color : undefined }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-white truncate">{core.name}</span>
                          <span
                            className="text-[8px] font-mono font-black px-1 rounded"
                            style={{ color: core.color, backgroundColor: `${core.color}1a` }}
                          >
                            {core.shortLabel}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-300 mt-0.5 leading-snug">{core.summary}</p>
                      </div>
                      <button
                        disabled={!activeSocketStatus.unlocked || (!isEquipped && !canAffordCore)}
                        onClick={() => {
                          const res = imprintStarCore(
                            hero.id,
                            selectedSocket,
                            isEquipped ? null : core.id,
                          );
                          emit(res.ok, res.message);
                        }}
                        className={`w-full py-1 rounded-lg text-[9.5px] font-display font-black uppercase tracking-wider border transition ${
                          isEquipped
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-rose-500/20 hover:border-rose-400/60 hover:text-rose-200'
                            : activeSocketStatus.unlocked && canAffordCore
                              ? 'bg-cyan-500/18 border-cyan-400/60 text-cyan-100 hover:bg-cyan-500/30'
                              : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isEquipped ? 'Equipped (Remove)' : 'Imprint'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ═══════════════ SUB-TAB 2: ASTRAL ARMAMENT ═══════════════ */}
        {subTab === 'ARMAMENT' && (
          <div
            className="relative rpg-ornate-card p-3 ml:p-2.5 space-y-2.5"
            style={{
              borderColor: `${armDef.accentColor}88`,
              background: `linear-gradient(145deg, rgba(9,14,34,0.96) 0%, ${armDef.accentColor}16 100%)`,
            }}
          >
            <CornerFiligree color={armDef.accentColor} size={9} opacity={0.8} />

            {/* Weapon Header & Aura Emblem */}
            <div className="flex items-center gap-3">
              <div
                className="relative w-14 h-14 ml:w-12 ml:h-12 rounded-2xl border-2 flex items-center justify-center shrink-0"
                style={{
                  borderColor: armDef.accentColor,
                  background: `radial-gradient(circle, ${armDef.accentColor}44 0%, rgba(6,10,24,0.95) 72%)`,
                  boxShadow:
                    armBonuses.auraTier >= 2
                      ? `0 0 28px ${armDef.accentColor}, inset 0 0 14px ${armDef.accentColor}88`
                      : armBonuses.auraTier >= 1
                        ? `0 0 18px ${armDef.accentColor}aa`
                        : undefined,
                }}
              >
                {hero.role === 'TANK' ? (
                  <Shield className="w-7 h-7 ml:w-6 ml:h-6" style={{ color: armDef.accentColor }} />
                ) : hero.role === 'HEALER' ? (
                  <Sparkles className="w-7 h-7 ml:w-6 ml:h-6" style={{ color: armDef.accentColor }} />
                ) : hero.role === 'MAGE' ? (
                  <Flame className="w-7 h-7 ml:w-6 ml:h-6" style={{ color: armDef.accentColor }} />
                ) : (
                  <Sword className="w-7 h-7 ml:w-6 ml:h-6" style={{ color: armDef.accentColor }} />
                )}
                {armRank > 0 && (
                  <span
                    className="absolute -bottom-1.5 px-1.5 rounded-full bg-slate-950 border text-[9px] font-display font-black"
                    style={{ borderColor: armDef.accentColor, color: armDef.accentColor }}
                  >
                    R{ARMAMENT_ROMAN[armRank]}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-[9px] font-display font-black uppercase tracking-[0.2em]" style={{ color: armDef.accentColor }}>
                  Exclusive Astral Armament • {armDef.weaponType}
                </div>
                <h3 className="font-display text-sm sm:text-base font-black text-white truncate">
                  {armDef.name}
                </h3>
                <div className="flex items-center gap-1 mt-1">
                  {Array.from({ length: MAX_ARMAMENT_RANK }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < armRank ? 'text-amber-300 fill-amber-300' : 'text-slate-700'
                      }`}
                    />
                  ))}
                  <span className="ml-1.5 text-[9.5px] font-mono font-bold text-slate-300">
                    {armRank === 0
                      ? 'Unforged'
                      : armRank >= 5
                        ? `❖ ${armDef.auraName} (EMPYREAN)`
                        : armRank >= 3
                          ? `✦ ${armDef.auraName} (ACTIVE)`
                          : `Aura unlocks at Rank III`}
                  </span>
                </div>
              </div>
            </div>

            {/* Passive & Live Stats */}
            <div className="rounded-xl bg-slate-950/80 border border-white/10 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-black uppercase tracking-wider text-amber-300">
                  ✦ Signature Passive: {armDef.passiveTitle}
                </span>
                <span className="text-[9.5px] font-mono font-bold text-emerald-300">
                  {armRank > 0 ? `+${armBonuses.powerBonus.toLocaleString()} PWR` : 'Forge to Activate'}
                </span>
              </div>
              <p className="text-[11px] text-slate-200 leading-relaxed">
                {armDef.passiveDesc(Math.max(1, armRank))}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {armBonuses.atkPct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 font-mono text-[10px] text-amber-200">
                    +{Math.round(armBonuses.atkPct * 100)}% ATK
                  </span>
                )}
                {armBonuses.defPct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/40 font-mono text-[10px] text-sky-200">
                    +{Math.round(armBonuses.defPct * 100)}% DEF
                  </span>
                )}
                {armBonuses.hpPct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 font-mono text-[10px] text-emerald-200">
                    +{Math.round(armBonuses.hpPct * 100)}% HP
                  </span>
                )}
                {armBonuses.finalDmgBonus > 0 && (
                  <span className="px-2 py-0.5 rounded bg-fuchsia-500/15 border border-fuchsia-400/40 font-mono text-[10px] text-fuchsia-200">
                    +{Math.round(armBonuses.finalDmgBonus * 100)}% Final DMG
                  </span>
                )}
                {armBonuses.critRate > 0 && (
                  <span className="px-2 py-0.5 rounded bg-orange-500/15 border border-orange-400/40 font-mono text-[10px] text-orange-200">
                    +{Math.round(armBonuses.critRate * 100)}% Crit
                  </span>
                )}
                {armBonuses.critDmg > 0 && (
                  <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/40 font-mono text-[10px] text-rose-200">
                    +{Math.round(armBonuses.critDmg * 100)}% Crit DMG
                  </span>
                )}
                {armBonuses.healBonus > 0 && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 font-mono text-[10px] text-emerald-200">
                    +{Math.round(armBonuses.healBonus * 100)}% Heal
                  </span>
                )}
                {armBonuses.shieldPower > 0 && (
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 font-mono text-[10px] text-cyan-200">
                    +{Math.round(armBonuses.shieldPower * 100)}% Shield
                  </span>
                )}
                {armRank === 0 && (
                  <span className="text-[10px] text-slate-400 italic">
                    100% Farmable — Forge using Forge Foundry & Relic Abyss materials!
                  </span>
                )}
              </div>
            </div>

            {/* Forge / Refine Action */}
            {armCost ? (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-mono">
                  <div className={`rounded-lg py-1 px-1.5 bg-slate-950/85 border ${gold >= armCost.gold ? 'border-amber-400/40 text-amber-200' : 'border-rose-500/50 text-rose-300'}`}>
                    <div className="text-[8px] text-slate-400 uppercase">Gold</div>
                    {armCost.gold.toLocaleString()}
                  </div>
                  <div className={`rounded-lg py-1 px-1.5 bg-slate-950/85 border ${starIronIngots >= armCost.starIronIngots ? 'border-cyan-400/40 text-cyan-200' : 'border-rose-500/50 text-rose-300'}`}>
                    <div className="text-[8px] text-slate-400 uppercase">Ingots</div>
                    {starIronIngots}/{armCost.starIronIngots}
                  </div>
                  <div className={`rounded-lg py-1 px-1.5 bg-slate-950/85 border ${astralAnvilCores >= armCost.astralAnvilCores ? 'border-fuchsia-400/40 text-fuchsia-200' : 'border-rose-500/50 text-rose-300'}`}>
                    <div className="text-[8px] text-slate-400 uppercase">Anvils</div>
                    {astralAnvilCores}/{armCost.astralAnvilCores}
                  </div>
                  <div className={`rounded-lg py-1 px-1.5 bg-slate-950/85 border ${relicFragments >= armCost.relicFragments ? 'border-emerald-400/40 text-emerald-200' : 'border-rose-500/50 text-rose-300'}`}>
                    <div className="text-[8px] text-slate-400 uppercase">Relic Frg</div>
                    {relicFragments}/{armCost.relicFragments}
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  disabled={!canAffordArm}
                  onClick={() => {
                    const res = upgradeHeroArmament(hero.id);
                    emit(res.ok, res.message);
                  }}
                  className={`w-full py-2 rounded-xl font-display text-xs font-black uppercase tracking-wider border transition ${
                    canAffordArm
                      ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 border-amber-200 shadow-[0_0_20px_rgba(245,200,76,0.4)] hover:brightness-110'
                      : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {armRank === 0
                    ? `Forge ${armDef.name} (Rank I)`
                    : `Refine to Rank ${ARMAMENT_ROMAN[armCost.nextRank]}`}
                </motion.button>
              </div>
            ) : (
              <div className="rounded-xl py-2 px-3 bg-emerald-500/15 border border-emerald-400/50 text-center text-xs font-display font-black uppercase tracking-wider text-emerald-200">
                ❖ Maximum Armament Rank V — Empyrean Weapon Aura Active!
              </div>
            )}
          </div>
        )}

        {/* ═══════════════ SUB-TAB 3: STARLIGHT ELEVATION & FATED DUOS ═══════════════ */}
        {subTab === 'ASCEND' && (
          <>
            {/* Starlight Elevation Card */}
            <div className="rounded-xl p-3 ml:p-2.5 bg-gradient-to-br from-amber-500/12 via-slate-900/95 to-fuchsia-500/12 border border-amber-400/45 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span className="font-display text-xs font-black uppercase tracking-wider text-amber-200">
                    Starlight Elevation
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <RarityCrest tier={effTier} size="xs" />
                  {elevReq && (
                    <>
                      <span className="text-amber-300 font-black text-xs">→</span>
                      <RarityCrest tier={elevReq.nextTier} size="xs" />
                    </>
                  )}
                </div>
              </div>

              {elevReq ? (
                <>
                  <p className="text-[11px] text-slate-200 leading-snug">
                    Promote <strong className="text-white">{hero.name}</strong> from{' '}
                    <strong className="text-amber-300">{elevReq.currentTier}</strong> to{' '}
                    <strong className="text-fuchsia-300">{elevReq.nextTier}</strong> — permanently upgrading Base Stat
                    Scaling ({TIER_STAT_MULTIPLIER[elevReq.currentTier]}× →{' '}
                    <strong className="text-emerald-300">{TIER_STAT_MULTIPLIER[elevReq.nextTier]}×</strong>)
                    {elevReq.unlocksLeaderSkill
                      ? ` and unlocking an exclusive SSR Party Leader Skill!`
                      : `!`}
                  </p>

                  {elevReq.unlocksLeaderSkill && (
                    <div className="rounded-lg p-2 bg-slate-950/80 border border-amber-400/35 text-[10.5px]">
                      <div className="font-display font-black uppercase text-amber-300">
                        👑 Unlocks SSR Leader: {elevReq.unlocksLeaderSkill.name}
                      </div>
                      <div className="text-slate-200 mt-0.5">{elevReq.unlocksLeaderSkill.description}</div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    <span
                      className={`px-2 py-0.5 rounded-full border font-bold flex items-center gap-1 ${
                        owned.awakening >= elevReq.requiredAwakening
                          ? 'bg-emerald-500/18 border-emerald-400/60 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {owned.awakening >= elevReq.requiredAwakening ? <Check className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      Awaken ★{owned.awakening}/{elevReq.requiredAwakening}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border font-bold flex items-center gap-1 ${
                        (owned.constellation ?? 0) >= elevReq.requiredConstellation
                          ? 'bg-emerald-500/18 border-emerald-400/60 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400'
                      }`}
                    >
                      {(owned.constellation ?? 0) >= elevReq.requiredConstellation ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Lock className="w-3 h-3" />
                      )}
                      Constellation C{owned.constellation ?? 0}/C{elevReq.requiredConstellation}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono bg-slate-950/75 rounded-lg px-2.5 py-1.5 border border-slate-800">
                    <span className={gold >= elevReq.gold ? 'text-amber-300' : 'text-rose-400'}>
                      {elevReq.gold.toLocaleString()} Gold
                    </span>
                    <span className={starCores >= elevReq.starCores ? 'text-fuchsia-300' : 'text-rose-400'}>
                      {starCores}/{elevReq.starCores} Star Cores
                    </span>
                    <span className={ownedEssence >= elevReq.essenceQty ? 'text-cyan-300' : 'text-rose-400'}>
                      {ownedEssence}/{elevReq.essenceQty} {hero.faction}
                    </span>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    disabled={!canAffordElev}
                    onClick={() => {
                      const res = elevateHeroRarity(hero.id);
                      emit(res.ok, res.message);
                    }}
                    className={`w-full py-2 rounded-xl font-display text-xs font-black uppercase tracking-wider border transition ${
                      canAffordElev
                        ? 'bg-gradient-to-r from-amber-400 via-fuchsia-400 to-cyan-300 text-slate-950 border-white shadow-[0_0_24px_rgba(232,121,249,0.45)]'
                        : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Elevate {hero.name} to {elevReq.nextTier} Rarity
                  </motion.button>
                </>
              ) : (
                <div className="text-[11px] text-slate-200 space-y-1">
                  <div className="text-emerald-300 font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    {owned.elevatedTier === 'SSR'
                      ? `${hero.name} has achieved Elevated SSR Pinnacle (${TIER_STAT_MULTIPLIER.SSR}× scaling)!`
                      : `${hero.name} is a natural ${hero.tier} Chaser at pinnacle Rarity.`}
                  </div>
                  {effLeaderSkill && owned.elevatedTier === 'SSR' && (
                    <div className="rounded-lg p-2 bg-slate-950/75 border border-amber-400/35 text-[10.5px]">
                      <span className="font-bold text-amber-300">👑 Active SSR Leader: {effLeaderSkill.name}</span> —{' '}
                      {effLeaderSkill.shortSummary}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Fated Duo Links Card */}
            <div className="rounded-xl p-3 ml:p-2.5 bg-slate-950/80 border border-rose-400/35 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs font-black uppercase tracking-wider text-rose-200 flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" /> Fated Duo Links
                </span>
                <span className="text-[9.5px] font-mono text-slate-400">CHAIN ULTS FOR COMBO</span>
              </div>

              {heroDuos.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  {hero.name} harmonizes universally with all Chasers during Starlight Link Bursts (+35% Nova & +1.5 SP).
                </p>
              ) : (
                <div className="space-y-2">
                  {heroDuos.map((duo) => {
                    const partnerId = duo.heroIds[0] === hero.id ? duo.heroIds[1] : duo.heroIds[0];
                    const partnerDef = HERO_MAP[partnerId];
                    if (!partnerDef) return null;
                    const partnerOwned = roster[partnerId];
                    const partnerVisuals = resolveHeroVisuals(partnerDef, partnerOwned);
                    const isActiveInSquad = squadIds.includes(hero.id) && squadIds.includes(partnerId);
                    return (
                      <div
                        key={duo.id}
                        className={`rounded-xl p-2 border flex items-center gap-2.5 ${
                          isActiveInSquad
                            ? 'bg-gradient-to-r from-amber-500/15 via-rose-500/12 to-slate-900/90 border-amber-300/70'
                            : 'bg-slate-900/75 border-slate-800'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-white/20 shrink-0">
                          <ArtImage
                            kind="HERO"
                            id={partnerId}
                            src={partnerVisuals.card}
                            alt={partnerDef.name}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-display font-black truncate" style={{ color: duo.color }}>
                              💞 {duo.title}
                            </span>
                            <span
                              className={`shrink-0 px-1.5 py-0.5 rounded text-[8px] font-display font-black uppercase border ${
                                isActiveInSquad
                                  ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                                  : partnerOwned
                                    ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-400'
                              }`}
                            >
                              {isActiveInSquad
                                ? 'ACTIVE IN SQUAD'
                                : partnerOwned
                                  ? `With ${partnerDef.name}`
                                  : `Need ${partnerDef.name}`}
                            </span>
                          </div>
                          <div className="text-[10px] text-amber-200 font-bold flex items-center gap-1 mt-0.5">
                            <Zap className="w-3 h-3 shrink-0" />
                            <span>{duo.shortBonus}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
