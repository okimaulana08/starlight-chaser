import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpCircle,
  Check,
  ChevronDown,
  Clock,
  Crosshair,
  Film,
  Flame,
  Heart,
  Lock,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { getEffectiveHeroTier, getEffectiveLeaderSkill } from '../data/elevationAndLinks';
import {
  MAX_SKILL_LEVEL,
  SKILL_MOD_UNLOCK_LEVEL,
  getHeroSkillLevels,
  getHeroSkillMods,
  getMaxSkillLevelForAwakening,
  getSkillEvolutionMods,
  getSkillLevelCdTrim,
  getSkillLevelScaleMult,
  getSkillUpgradeCost,
} from '../data/skillMastery';
import { audioManager } from '../engine/AudioManager';
import { usePlayerStore } from '../store/usePlayerStore';
import type {
  AimType,
  HeroDef,
  OwnedHeroState,
  SkillDef,
  SkillEffectTag,
  SkillSlotKey,
} from '../types/game';
import { CornerFiligree, RpgProgressBar } from './RpgKit';

interface SkillInspectorProps {
  hero: HeroDef;
  owned: OwnedHeroState;
}

type SkillTabKey = 'BASIC' | 'PASSIVE' | 'S1' | 'S2' | 'ULT';

const EFFECT_META: Record<
  SkillEffectTag,
  { label: string; color: string; icon: 'zap' | 'flame' | 'shield' | 'heart' | 'skull' | 'sparkle' | 'sword' | 'snow' }
> = {
  GATHER: { label: 'Gather', color: '#38e8ff', icon: 'sparkle' },
  PULL: { label: 'Pull', color: '#38e8ff', icon: 'sparkle' },
  STUN_CANCEL: { label: 'Stun • Cancel Cast', color: '#fbbf24', icon: 'zap' },
  PROVOKE: { label: 'Provoke', color: '#f97316', icon: 'shield' },
  SHIELD: { label: 'Shield', color: '#38bdf8', icon: 'shield' },
  HEAL: { label: 'Heal', color: '#34d399', icon: 'heart' },
  CLEANSE: { label: 'Cleanse', color: '#6ee7b7', icon: 'sparkle' },
  INVINCIBLE: { label: 'Invincible', color: '#fde047', icon: 'shield' },
  UNDYING: { label: 'Undying', color: '#fb7185', icon: 'shield' },
  BURN: { label: 'Burn DoT', color: '#fb923c', icon: 'flame' },
  BURN_DETONATE: { label: 'Burn Detonate', color: '#f97316', icon: 'flame' },
  FREEZE: { label: 'Freeze', color: '#7dd3fc', icon: 'snow' },
  DEF_SHRED: { label: 'DEF Shred', color: '#f43f5e', icon: 'sword' },
  ATK_BUFF: { label: 'ATK Up', color: '#f5c84c', icon: 'sword' },
  CRIT_BUFF: { label: 'Crit Up', color: '#fb923c', icon: 'zap' },
  DAMAGE_REDUCE: { label: 'DMG Reduce', color: '#60a5fa', icon: 'shield' },
  REFLECT: { label: 'Reflect', color: '#c084fc', icon: 'shield' },
  LIFESTEAL: { label: 'Lifesteal', color: '#f43f5e', icon: 'heart' },
  EXECUTE: { label: 'Execute Bonus', color: '#e879f9', icon: 'skull' },
  SP_GAIN: { label: 'SP Restore', color: '#38e8ff', icon: 'zap' },
  MULTI_HIT: { label: 'Multi-Hit', color: '#f5c84c', icon: 'sword' },
};

function renderMiniTagIcon(kind: string, cls = 'w-3 h-3') {
  switch (kind) {
    case 'zap':
      return <Zap className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'heart':
      return <Heart className={cls} />;
    case 'skull':
      return <Skull className={cls} />;
    case 'snow':
      return <Snowflake className={cls} />;
    case 'sword':
      return <Swords className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

function renderSkillCrestIcon(skill: SkillDef | null, isPassive: boolean, cls = 'w-5 h-5') {
  if (isPassive || !skill) return <Sparkles className={cls} />;
  if (skill.effects.includes('HEAL')) return <Heart className={cls} />;
  if (skill.effects.includes('FREEZE')) return <Snowflake className={cls} />;
  if (skill.effects.includes('BURN') || skill.effects.includes('BURN_DETONATE')) {
    return <Flame className={cls} />;
  }
  if (skill.effects.includes('SHIELD') || skill.effects.includes('PROVOKE') || skill.effects.includes('INVINCIBLE')) {
    return <Shield className={cls} />;
  }
  if (skill.effects.includes('STUN_CANCEL')) return <Zap className={cls} />;
  if (skill.effects.includes('EXECUTE')) return <Skull className={cls} />;
  if (skill.aimType === 'DASH') return <Wind className={cls} />;
  if (skill.aimType === 'LINE') return <Crosshair className={cls} />;
  return <Swords className={cls} />;
}

/**
 * Highlights numbers, multipliers, percentages, durations & key combat keywords in bright accents.
 */
function renderHighlightedText(text: string): React.ReactNode {
  const tokenRegex =
    /(\+?\d+(?:\.\d+)?%\s*(?:ATK|DEF|HP|Max HP|Crit Rate|Crit DMG|Bonus DMG|DMG|Shield|Heal|Speed|ATK Speed)?|\b\d+(?:\.\d+)?s\b|\b(?:Stun|Broken|Burn|Freeze|Shield|Provoke|Cleanse|Invincible|Undying|DEF Shred|Cancel Cast|Overdrive|Starfall Mark|Lunar Trace|Critical strikes?|Execute|executing)\b)/gi;

  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^\+?\d/.test(part)) {
      return (
        <span key={idx} className="font-mono font-bold text-amber-300">
          {part}
        </span>
      );
    }
    if (/^(?:Stun|Cancel Cast|Broken|Freeze)$/i.test(part)) {
      return (
        <span key={idx} className="font-bold text-cyan-300">
          {part}
        </span>
      );
    }
    if (/^(?:Burn|Execute|executing|DEF Shred)$/i.test(part)) {
      return (
        <span key={idx} className="font-bold text-orange-300">
          {part}
        </span>
      );
    }
    if (/^(?:Shield|Provoke|Cleanse|Invincible|Undying)$/i.test(part)) {
      return (
        <span key={idx} className="font-bold text-emerald-300">
          {part}
        </span>
      );
    }
    if (/^(?:Overdrive|Starfall Mark|Lunar Trace|Critical strikes?)$/i.test(part)) {
      return (
        <span key={idx} className="font-bold text-fuchsia-300">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Tiny Tactical Aim Pattern Diagram SVG showing how the skill lands in 2.5D combat.
 */
const AimDiagram: React.FC<{ aimType: AimType; color: string }> = ({ aimType, color }) => {
  return (
    <div
      className="flex flex-col items-center justify-center px-2 py-1.5 rounded-xl bg-slate-950/90 border shrink-0"
      style={{ borderColor: `${color}45` }}
      title={`Targeting Shape: ${aimType}`}
    >
      <svg viewBox="0 0 48 32" className="w-11 h-7">
        {/* Caster dot */}
        <circle cx="10" cy="16" r="3" fill="#fde047" />
        {aimType === 'CIRCLE' && (
          <>
            <line x1="13" y1="16" x2="24" y2="16" stroke={color} strokeWidth="1.2" strokeDasharray="2 2" opacity="0.65" />
            <ellipse cx="33" cy="16" rx="10" ry="8" fill={`${color}30`} stroke={color} strokeWidth="1.6" />
          </>
        )}
        {aimType === 'CONE' && (
          <path d="M 12 16 L 40 5 A 28 28 0 0 1 40 27 Z" fill={`${color}30`} stroke={color} strokeWidth="1.6" />
        )}
        {aimType === 'LINE' && (
          <rect x="14" y="12" width="29" height="8" rx="3" fill={`${color}32`} stroke={color} strokeWidth="1.6" />
        )}
        {aimType === 'DASH' && (
          <>
            <path d="M 13 16 L 35 16" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M 30 10 L 38 16 L 30 22" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {aimType === 'SELF' && (
          <circle cx="10" cy="16" r="10" fill={`${color}28`} stroke={color} strokeWidth="1.6" strokeDasharray="3 2" />
        )}
      </svg>
      <span className="text-[8px] font-display font-black uppercase tracking-widest" style={{ color }}>
        {aimType}
      </span>
    </div>
  );
};

export const SkillInspector: React.FC<SkillInspectorProps> = ({ hero, owned }) => {
  const [selected, setSelected] = useState<SkillTabKey>('S1');
  const [bondExpanded, setBondExpanded] = useState(false);
  const [aurasExpanded, setAurasExpanded] = useState(false);
  const [playingUltVideo, setPlayingUltVideo] = useState(false);
  const [skillToast, setSkillToast] = useState<{ ok: boolean; text: string } | null>(null);
  const detailScrollRef = useRef<HTMLDivElement | null>(null);

  const gold = usePlayerStore((s) => s.gold);
  const forgeStones = usePlayerStore((s) => s.forgeStones);
  const starCores = usePlayerStore((s) => s.starCores);
  const astralAnvilCores = usePlayerStore((s) => s.astralAnvilCores);
  const factionEssences = usePlayerStore((s) => s.factionEssences);
  const upgradeHeroSkill = usePlayerStore((s) => s.upgradeHeroSkill);
  const setHeroSkillMod = usePlayerStore((s) => s.setHeroSkillMod);

  const skillLevels = getHeroSkillLevels(owned);
  const skillMods = getHeroSkillMods(owned);
  const ownedEssence = factionEssences[hero.faction] ?? 0;
  const awakenSkillCap = getMaxSkillLevelForAwakening(owned.awakening);

  const pushToast = (ok: boolean, text: string) => {
    setSkillToast({ ok, text });
    audioManager.playSfx(ok ? 'forge' : 'button');
    window.setTimeout(() => setSkillToast(null), 2400);
  };

  const slots: Array<{
    key: SkillTabKey;
    short: string;
    costLabel: string;
    accent: string;
    skill: SkillDef | null;
    name: string;
    masterySlot?: SkillSlotKey;
  }> = [
    {
      key: 'BASIC',
      short: 'ATK',
      costLabel: `Lv.${skillLevels.basic}`,
      accent: '#fb923c',
      skill: null,
      name: 'Basic Attack',
      masterySlot: 'basic',
    },
    {
      key: 'PASSIVE',
      short: 'PAS',
      costLabel: 'TRAIT',
      accent: '#f5c84c',
      skill: null,
      name: hero.passive.name,
    },
    {
      key: 'S1',
      short: 'S1',
      costLabel: `Lv.${skillLevels.s1}`,
      accent: '#38e8ff',
      skill: hero.skills[0],
      name: hero.skills[0].name,
      masterySlot: 's1',
    },
    {
      key: 'S2',
      short: 'S2',
      costLabel: `Lv.${skillLevels.s2}`,
      accent: '#60a5fa',
      skill: hero.skills[1],
      name: hero.skills[1].name,
      masterySlot: 's2',
    },
    {
      key: 'ULT',
      short: 'ULT',
      costLabel: `Lv.${skillLevels.ult}`,
      accent: '#e879f9',
      skill: hero.ultimate,
      name: hero.ultimate.name,
      masterySlot: 'ult',
    },
  ];

  const activeSlot = slots.find((s) => s.key === selected) ?? slots[2];
  const activeSkill = activeSlot.skill;
  const activeMasterySlot = activeSlot.masterySlot;
  const activeMasteryLv = activeMasterySlot ? skillLevels[activeMasterySlot] : 1;
  const activeMasteryScale = activeMasterySlot
    ? getSkillLevelScaleMult(activeMasterySlot, activeMasteryLv)
    : 1;
  const activeCdTrim =
    activeMasterySlot === 's1' || activeMasterySlot === 's2'
      ? getSkillLevelCdTrim(activeMasteryLv)
      : 0;
  const upgradeCost = activeMasterySlot
    ? getSkillUpgradeCost(activeMasteryLv, activeMasterySlot, hero.tier)
    : null;
  const blockedByAwakening = Boolean(upgradeCost && upgradeCost.nextLevel > awakenSkillCap);
  const canAffordUpgrade =
    Boolean(upgradeCost) &&
    !blockedByAwakening &&
    gold >= (upgradeCost?.gold ?? 0) &&
    ownedEssence >= (upgradeCost?.essenceQty ?? 0) &&
    forgeStones >= (upgradeCost?.forgeStones ?? 0) &&
    starCores >= (upgradeCost?.starCores ?? 0) &&
    astralAnvilCores >= (upgradeCost?.astralAnvilCores ?? 0);

  const modSlot: 's1' | 's2' | 'ult' | null =
    activeMasterySlot === 's1' || activeMasterySlot === 's2' || activeMasterySlot === 'ult'
      ? activeMasterySlot
      : null;
  const modPair = modSlot ? getSkillEvolutionMods(hero, modSlot) : null;
  const activeModBranch = modSlot ? skillMods[modSlot] : undefined;
  const modUnlocked = modSlot ? skillLevels[modSlot] >= SKILL_MOD_UNLOCK_LEVEL : false;

  const bondBonusPct = ((owned.bondLevel - 1) * 1.5).toFixed(1);
  const effectiveTier = getEffectiveHeroTier(hero, owned);
  const effectiveLeaderSkill = getEffectiveLeaderSkill(hero, owned);
  const isTranscendedAura = Boolean(owned.transcended && hero.transcendence?.upgradedSovereignAura);
  const activeAura = isTranscendedAura
    ? hero.transcendence!.upgradedSovereignAura!
    : hero.sovereignAura;

  return (
    <div className="flex-1 flex flex-col gap-2 ml:gap-1.5 min-h-0 overflow-hidden">
      {/* 1. PINNED 5-MEDALLION SKILL SELECTOR BAR (ALWAYS VISIBLE AT TOP — COMPACT ON MOBILE LANDSCAPE!) */}
      <div className="shrink-0 grid grid-cols-5 gap-1.5 ml:gap-1">
        {slots.map((slot) => {
          const isSel = selected === slot.key;
          const isUlt = slot.key === 'ULT';
          const slotModTag =
            slot.masterySlot &&
            slot.masterySlot !== 'basic' &&
            skillLevels[slot.masterySlot] >= SKILL_MOD_UNLOCK_LEVEL &&
            skillMods[slot.masterySlot]
              ? `M${skillMods[slot.masterySlot]}`
              : null;
          return (
            <motion.button
              key={slot.key}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setSelected(slot.key);
                setPlayingUltVideo(false);
                audioManager.playSfx('button');
                detailScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative rounded-2xl ml:rounded-xl py-1.5 px-1 ml:py-1 ml:px-0.5 flex flex-col items-center gap-0.5 ml:gap-0 border transition overflow-hidden ${
                isSel
                  ? 'bg-slate-900/95 shadow-[0_8px_22px_rgba(0,0,0,0.65)]'
                  : 'bg-slate-950/75 border-slate-800/90 hover:border-slate-600'
              }`}
              style={{
                borderColor: isSel ? slot.accent : undefined,
                boxShadow: isSel ? `0 0 18px ${slot.accent}38, inset 0 0 14px ${slot.accent}1a` : undefined,
              }}
            >
              {isSel && (
                <motion.span
                  layoutId="skill-medallion-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="pointer-events-none absolute inset-0 rounded-2xl ml:rounded-xl border-2"
                  style={{ borderColor: slot.accent }}
                />
              )}

              {/* Sculpted Hex/Diamond Medallion */}
              <div
                className={`relative w-9 h-9 sm:w-10 sm:h-10 ml:w-7 ml:h-7 rounded-xl ml:rounded-lg flex items-center justify-center border transition ${
                  isUlt ? 'rotate-3' : ''
                }`}
                style={{
                  borderColor: `${slot.accent}${isSel ? 'ee' : '66'}`,
                  background: `radial-gradient(circle at 35% 30%, ${slot.accent}${isSel ? '44' : '22'} 0%, rgba(7,10,24,0.96) 75%)`,
                  color: slot.accent,
                  boxShadow: isSel ? `0 0 14px ${slot.accent}66` : undefined,
                }}
              >
                {slot.key === 'BASIC' ? (
                  <Swords className="w-4 h-4 ml:w-3.5 ml:h-3.5" />
                ) : (
                  renderSkillCrestIcon(slot.skill, slot.key === 'PASSIVE', 'w-4 h-4 ml:w-3.5 ml:h-3.5')
                )}
                <span
                  className="absolute -top-1.5 -right-1.5 ml:-top-1 ml:-right-1 px-1 rounded text-[7.5px] ml:text-[6.5px] font-display font-black bg-slate-950 border leading-tight"
                  style={{ borderColor: `${slot.accent}99`, color: slot.accent }}
                >
                  {slot.short}
                </span>
                {slotModTag && (
                  <span className="absolute -bottom-1.5 -left-1.5 ml:-bottom-1 ml:-left-1 px-1 rounded text-[7px] ml:text-[6.5px] font-mono font-black bg-amber-400 text-slate-950 leading-tight">
                    {slotModTag}
                  </span>
                )}
              </div>

              <div className="text-[9.5px] ml:hidden font-bold text-white truncate max-w-full leading-tight mt-0.5">
                {slot.name.split(' ')[0]}
              </div>
              <span
                className="text-[8px] ml:text-[7.5px] ml:mt-0.5 font-mono font-bold uppercase px-1.5 ml:px-1 py-0.2 rounded-full bg-slate-950/90 border leading-tight"
                style={{ borderColor: `${slot.accent}45`, color: slot.accent }}
              >
                {slot.costLabel}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* SCROLLABLE SKILL DETAIL & MASTERY AREA (IMMEDIATELY VISIBLE BELOW PINNED BAR!) */}
      <div
        ref={detailScrollRef}
        className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-2.5 ml:space-y-1.5"
      >
        {skillToast && (
          <div
            className={`px-3 py-1.5 ml:py-1 rounded-xl border text-[11px] ml:text-[10px] font-bold text-center ${
              skillToast.ok
                ? 'bg-emerald-500/18 border-emerald-400/60 text-emerald-200'
                : 'bg-rose-500/18 border-rose-400/60 text-rose-200'
            }`}
          >
            {skillToast.text}
          </div>
        )}

      {/* 2. ANIMATED SKILL SPOTLIGHT CARD */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${hero.id}_${selected}`}
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="relative rpg-ornate-card p-3.5 sm:p-4 ml:p-2 space-y-3 ml:space-y-1.5 overflow-hidden"
          style={{
            borderColor: `${activeSlot.accent}88`,
            borderLeft: `4px solid ${activeSlot.accent}`,
            background: `linear-gradient(145deg, rgba(11,16,38,0.96) 0%, ${activeSlot.accent}14 100%)`,
          }}
        >
          <CornerFiligree color={activeSlot.accent} size={9} opacity={0.75} />

          {/* Header: Big Emblem + Skill Title + Aim Diagram */}
          <div className="flex items-start justify-between gap-2.5 ml:gap-1.5">
            <div className="flex items-center gap-3 ml:gap-2 min-w-0">
              <div
                className="w-12 h-12 ml:w-9 ml:h-9 rounded-2xl ml:rounded-xl border-2 flex items-center justify-center shrink-0"
                style={{
                  borderColor: activeSlot.accent,
                  color: activeSlot.accent,
                  background: `radial-gradient(circle, ${activeSlot.accent}33 0%, rgba(5,8,22,0.95) 75%)`,
                  boxShadow: `0 0 22px ${activeSlot.accent}45`,
                }}
              >
                {selected === 'BASIC' ? (
                  <Swords className="w-6 h-6 ml:w-4 ml:h-4" />
                ) : (
                  renderSkillCrestIcon(activeSkill, selected === 'PASSIVE', 'w-6 h-6 ml:w-4 ml:h-4')
                )}
              </div>
              <div className="min-w-0">
                <div
                  className="text-[9px] ml:text-[8px] font-display font-black uppercase tracking-[0.22em] ml:tracking-[0.14em]"
                  style={{ color: activeSlot.accent }}
                >
                  {selected === 'BASIC'
                    ? `BASIC ATTACK MASTERY • LV.${activeMasteryLv}/${MAX_SKILL_LEVEL}`
                    : selected === 'PASSIVE'
                      ? 'INNATE PASSIVE TRAIT'
                      : selected === 'ULT'
                        ? `CELESTIAL ULTIMATE • LV.${activeMasteryLv}/${MAX_SKILL_LEVEL}`
                        : `ACTIVE SKILL ${selected === 'S1' ? '1' : '2'} • LV.${activeMasteryLv}/${MAX_SKILL_LEVEL}`}
                </div>
                <h3 className="font-display text-base sm:text-lg ml:text-sm font-black text-white leading-tight truncate mt-0.5 ml:mt-0">
                  {activeSlot.name}
                </h3>
                {/* Metric Chips */}
                {selected === 'BASIC' ? (
                  <div className="flex flex-wrap items-center gap-1.5 ml:gap-1 mt-1.5 ml:mt-0.5">
                    <span className="px-2 py-0.5 ml:px-1.5 rounded-lg bg-amber-400/15 border border-amber-400/45 font-mono text-[10px] ml:text-[9px] font-black text-amber-200">
                      {Math.round(100 * activeMasteryScale)}% ATK
                    </span>
                    <span className="px-2 py-0.5 ml:px-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/40 font-mono text-[10px] ml:text-[9px] font-bold text-cyan-200">
                      +0.1 SP / Hit
                    </span>
                  </div>
                ) : activeSkill ? (
                  <div className="flex flex-wrap items-center gap-1.5 ml:gap-1 mt-1.5 ml:mt-0.5">
                    {activeSkill.multiplier > 0 && (
                      <span className="px-2 py-0.5 ml:px-1.5 rounded-lg bg-amber-400/15 border border-amber-400/45 font-mono text-[10px] ml:text-[9px] font-black text-amber-200">
                        {Math.round(activeSkill.multiplier * activeMasteryScale * 100)}%{' '}
                        {activeSkill.scalesWithDef ? 'DEF' : 'ATK'}
                      </span>
                    )}
                    {activeSkill.hitCount && activeSkill.hitCount > 1 && (
                      <span className="px-2 py-0.5 ml:px-1.5 rounded-lg bg-fuchsia-500/15 border border-fuchsia-400/45 font-mono text-[10px] ml:text-[9px] font-black text-fuchsia-200">
                        {activeSkill.hitCount}× HITS
                      </span>
                    )}
                    <span className="px-2 py-0.5 ml:px-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/40 font-mono text-[10px] ml:text-[9px] font-bold text-cyan-200">
                      {selected === 'ULT'
                        ? `${activeSkill.gaugeCost ?? 40} Gauge`
                        : `${activeSkill.spCost} SP`}
                    </span>
                    {activeSkill.cooldown > 0 && (
                      <span className="px-2 py-0.5 ml:px-1.5 rounded-lg bg-slate-900/90 border border-slate-700 font-mono text-[10px] ml:text-[9px] font-bold text-slate-300 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5 text-slate-400" />
                        {Math.max(1.2, Number((activeSkill.cooldown - activeCdTrim).toFixed(1)))}s
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="mt-1 ml:mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 ml:px-1.5 rounded-lg bg-amber-400/15 border border-amber-400/40 text-[10px] ml:text-[9px] font-bold text-amber-200">
                    <Sparkles className="w-3 h-3" /> Always Active in Combat
                  </div>
                )}
              </div>
            </div>

            {activeSkill && (
              <div className="ml:scale-90 ml:origin-top-right shrink-0">
                <AimDiagram aimType={activeSkill.aimType} color={activeSlot.accent} />
              </div>
            )}
          </div>

          {/* Tactical Effect Tag Pills */}
          {activeSkill && activeSkill.effects.length > 0 && (
            <div className="flex flex-wrap gap-1.5 ml:gap-1">
              {activeSkill.effects.map((tag) => {
                const meta = EFFECT_META[tag];
                if (!meta) return null;
                return (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 ml:px-1.5 ml:py-0 rounded-full text-[10px] ml:text-[9px] font-bold border"
                    style={{
                      borderColor: `${meta.color}66`,
                      backgroundColor: `${meta.color}18`,
                      color: meta.color,
                    }}
                  >
                    {renderMiniTagIcon(meta.icon, 'w-3 h-3 ml:w-2.5 ml:h-2.5')}
                    {meta.label}
                  </span>
                );
              })}
            </div>
          )}

          {/* Highlighted Scannable Description */}
          <div className="rounded-xl ml:rounded-lg bg-slate-950/75 border border-white/10 p-3 ml:p-2 text-xs sm:text-[13px] ml:text-[11px] text-slate-200 leading-relaxed ml:leading-snug">
            {renderHighlightedText(
              selected === 'BASIC'
                ? `Auto-attack strikes with ${Math.round(100 * activeMasteryScale)}% ATK scaling (+4% per Mastery Level) and restores +0.1 SP and +0.45 Ultimate Gauge per hit.`
                : activeSkill
                  ? activeSkill.description
                  : hero.passive.description,
            )}
          </div>

          {/* PHASE 1A: SKILL MASTERY LEVEL UPGRADE BAR (Lv.1 -> Lv.10) */}
          {activeMasterySlot && (
            <div className="rounded-xl ml:rounded-lg bg-slate-950/85 border border-cyan-400/35 p-2.5 ml:p-2 space-y-2 ml:space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <ArrowUpCircle className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="text-[10px] ml:text-[9.5px] font-display font-black uppercase tracking-wider text-cyan-200">
                    Skill Mastery Lv.{activeMasteryLv} / {awakenSkillCap}
                    {awakenSkillCap < MAX_SKILL_LEVEL && (
                      <span className="text-slate-400 font-mono text-[8.5px] ml-1">
                        (Max {MAX_SKILL_LEVEL} @★6)
                      </span>
                    )}
                  </span>
                </div>
                <span className="text-[10px] ml:text-[9.5px] font-mono font-bold text-emerald-300">
                  +{Math.round((activeMasteryScale - 1) * 100)}% Potency
                  {activeCdTrim > 0 ? ` • -${activeCdTrim.toFixed(1)}s CD` : ''}
                </span>
              </div>

              {upgradeCost ? (
                <div className="flex flex-wrap ml:flex-nowrap items-center justify-between gap-2 ml:gap-1">
                  <div className="flex flex-wrap items-center gap-2 ml:gap-1.5 font-mono text-[10px] ml:text-[8.5px] min-w-0">
                    <span className={gold >= upgradeCost.gold ? 'text-amber-300' : 'text-rose-400'}>
                      {upgradeCost.gold.toLocaleString()}g
                    </span>
                    <span className={ownedEssence >= upgradeCost.essenceQty ? 'text-cyan-300' : 'text-rose-400'}>
                      {ownedEssence}/{upgradeCost.essenceQty} {hero.faction.slice(0, 3)}
                    </span>
                    <span className={forgeStones >= upgradeCost.forgeStones ? 'text-slate-200' : 'text-rose-400'}>
                      {forgeStones}/{upgradeCost.forgeStones} <span className="ml:hidden">Stones</span><span className="hidden ml:inline">Stn</span>
                    </span>
                    {upgradeCost.starCores > 0 && (
                      <span className={starCores >= upgradeCost.starCores ? 'text-fuchsia-300' : 'text-rose-400'}>
                        {starCores}/{upgradeCost.starCores} <span className="ml:hidden">Cores</span><span className="hidden ml:inline">Cor</span>
                      </span>
                    )}
                    {upgradeCost.astralAnvilCores > 0 && (
                      <span className={astralAnvilCores >= upgradeCost.astralAnvilCores ? 'text-amber-200' : 'text-rose-400'}>
                        {astralAnvilCores}/{upgradeCost.astralAnvilCores} <span className="ml:hidden">Anvils</span><span className="hidden ml:inline">Anv</span>
                      </span>
                    )}
                  </div>
                  <button
                    disabled={!canAffordUpgrade}
                    onClick={() => {
                      const res = upgradeHeroSkill(hero.id, activeMasterySlot);
                      pushToast(res.ok, res.message);
                    }}
                    className={`shrink-0 whitespace-nowrap px-3 py-1 ml:px-2 ml:py-0.5 rounded-lg text-[10px] ml:text-[9px] font-display font-black uppercase tracking-wider ml:tracking-normal border transition ${
                      canAffordUpgrade
                        ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 border-cyan-200 shadow-[0_0_14px_rgba(56,232,255,0.4)] hover:brightness-110'
                        : blockedByAwakening
                          ? 'bg-amber-950/50 border-amber-500/45 text-amber-300/80 cursor-not-allowed'
                          : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {blockedByAwakening
                      ? `Need ★${upgradeCost.requiredAwakening}`
                      : `Upgrade → Lv.${upgradeCost.nextLevel}`}
                  </button>
                </div>
              ) : (
                <div className="text-[10px] font-display font-bold uppercase tracking-wider text-emerald-300">
                  ✦ Maximum Skill Mastery Reached!
                </div>
              )}
            </div>
          )}

          {/* PHASE 1B: BRANCHING SKILL EVOLUTION MODS (MOD A vs MOD B — UNLOCKS AT LV.5, FREE SWITCH!) */}
          {modSlot && modPair && (
            <div className="rounded-xl ml:rounded-lg bg-slate-950/80 border border-amber-400/35 p-2.5 ml:p-2 space-y-2 ml:space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] ml:text-[9.5px] font-display font-black uppercase tracking-wider text-amber-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  Skill Evolution Branch
                </span>
                <span
                  className={`text-[9px] ml:text-[8.5px] font-mono font-bold px-1.5 py-0.5 rounded-full border ${
                    modUnlocked
                      ? 'bg-emerald-500/18 border-emerald-400/60 text-emerald-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  {modUnlocked ? 'FREE SWITCH ACTIVE' : `UNLOCKS AT LV.${SKILL_MOD_UNLOCK_LEVEL}`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 ml:grid-cols-2 gap-2 ml:gap-1.5">
                {modPair.map((mod) => {
                  const isActive = modUnlocked && activeModBranch === mod.branch;
                  return (
                    <button
                      key={mod.branch}
                      onClick={() => {
                        const res = setHeroSkillMod(hero.id, modSlot, mod.branch);
                        pushToast(res.ok, res.message);
                      }}
                      className={`rounded-xl p-2 border text-left transition flex flex-col justify-between gap-1 ${
                        isActive
                          ? 'bg-slate-900/95 shadow-[0_0_16px_rgba(245,200,76,0.25)]'
                          : modUnlocked
                            ? 'bg-slate-950/75 border-slate-800 hover:border-slate-500'
                            : 'bg-slate-950/55 border-slate-800/70 opacity-75'
                      }`}
                      style={{ borderColor: isActive ? mod.color : undefined }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-display font-black text-white flex items-center gap-1">
                          {isActive ? (
                            <Check className="w-3 h-3" style={{ color: mod.color }} />
                          ) : !modUnlocked ? (
                            <Lock className="w-3 h-3 text-slate-500" />
                          ) : null}
                          <span>
                            Mod {mod.branch}: {mod.name}
                          </span>
                        </span>
                        <span
                          className="shrink-0 px-1.5 py-0.2 rounded text-[7.5px] font-display font-black uppercase border"
                          style={{
                            borderColor: `${mod.color}66`,
                            color: mod.color,
                            backgroundColor: `${mod.color}18`,
                          }}
                        >
                          {mod.tag}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">{mod.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Awakening Skill Bonus Hint (★3 & ★6 Milestones) */}
          {(selected === 'S1' || selected === 'S2' || selected === 'ULT') && (
            <div className="flex items-center justify-between text-[10px] px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className="text-slate-400">
                {selected === 'ULT' ? '★6 Awakening Mastery' : '★3 Awakening Mastery'}
              </span>
              <span
                className={`font-bold ${
                  (selected === 'ULT' ? owned.awakening >= 6 : owned.awakening >= 3)
                    ? 'text-emerald-300'
                    : 'text-slate-500'
                }`}
              >
                {selected === 'ULT'
                  ? owned.awakening >= 6
                    ? 'ACTIVE (+15% ULT DMG)'
                    : 'Unlock at ★6 (+15% ULT DMG)'
                  : owned.awakening >= 3
                    ? 'ACTIVE (+10% Skill DMG)'
                    : 'Unlock at ★3 (+10% Skill DMG)'}
              </span>
            </div>
          )}

          {/* Transcendence Combat Empowerment Strip */}
          {owned.transcended && hero.transcendence && (selected === 'PASSIVE' || selected === 'ULT') && (
            <div className="flex items-start justify-between gap-2 text-[10px] px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500/15 via-fuchsia-500/15 to-cyan-500/15 border border-amber-300/60">
              <span className="font-display font-black uppercase tracking-wider text-amber-200 shrink-0">
                ❖ Empyrean Empowered
              </span>
              <span className="text-right font-bold text-amber-100 leading-snug">
                {hero.id === 'sylphael'
                  ? selected === 'PASSIVE'
                    ? '4-Stack Tempest Volley (260% ATK + Verdant Bloom + 0.5 SP)'
                    : '12s Empyrean Gale Domain (+32% Squad AtkSpd + Twin Ricochet Arrows)'
                  : hero.id === 'ignara'
                    ? selected === 'PASSIVE'
                      ? 'Eternal Embers (+15% Squad Crit DMG vs Burn + 130% Cinder Echo True DMG, 3.5s CD)'
                      : '12s Empyrean Pyre Avatar (0.9s Rapid Crimson Phoenix Flames 105% ATK + Burn Refresh)'
                    : hero.id === 'veridion'
                  ? selected === 'PASSIVE'
                    ? '2-Charge Empyrean Rebirth (50% HP + 30% Barrier + 1.5s Invincible)'
                    : '11s Empyrean World-Tree Dome (520% ATK + 2.5s Invincible + 2.0 SP + Star-Petal Strikes)'
                  : hero.id === 'astraea'
                  ? selected === 'PASSIVE'
                    ? '4-Stack Six-Star Barrage (340% True DMG + 0.8 SP)'
                    : '12s Empyrean Domain (0.9s rapid 108% starfall bolts + Twin Ascension Lances)'
                  : hero.id === 'velaris'
                    ? selected === 'PASSIVE'
                      ? '2-Hit Singularity Edge (240% True Slash + Boss Break)'
                      : '12s Empyrean Zero Meridian Rift (0.9s True Blade Echoes)'
                    : hero.id === 'malakhia'
                      ? selected === 'PASSIVE'
                        ? '4-Stack Infernal Counter-Wave (220% DEF AoE + Burn + ATK↓)'
                        : '11s Empyrean Ashen Eclipse Domain (0.9s Chained Hellfire Pillars)'
                      : hero.transcendence.summary}
              </span>
            </div>
          )}

          {/* SSR Animated Ultimate Cut-In Preview Theater */}
          {selected === 'ULT' && hero.assets.cutInVideo && (
            <div>
              {!playingUltVideo ? (
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    audioManager.playSfx('ult_chime');
                    setPlayingUltVideo(true);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-fuchsia-500/25 via-amber-400/20 to-cyan-500/25 border border-fuchsia-400/65 hover:border-amber-300 text-amber-200 text-xs font-display font-black uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-[0_0_18px_rgba(232,121,249,0.22)]"
                >
                  <Film className="w-4 h-4 text-fuchsia-300" />
                  <span>Preview 1080p {hero.tier} Ultimate Cut-In</span>
                </motion.button>
              ) : (
                <div
                  className="relative rounded-xl overflow-hidden border-2 bg-black shadow-[0_0_24px_rgba(232,121,249,0.35)]"
                  style={{ borderColor: hero.themeColor }}
                >
                  <video
                    src={hero.assets.cutInVideo}
                    poster={hero.assets.cutIn}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full aspect-video object-cover"
                  />
                  <button
                    onClick={() => setPlayingUltVideo(false)}
                    className="absolute top-2 right-2 p-1 rounded-full bg-black/80 border border-white/25 text-white hover:text-amber-300 transition"
                    title="Close Cut-In Preview"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/80 border border-amber-300/45 text-[9px] font-display font-black uppercase tracking-widest text-amber-200">
                    ✦ {hero.ultimate.name}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* 3. COMPACT COLLAPSIBLE PARTY LEADER & UR SOVEREIGN AUTHORITY BAR */}
      {(effectiveLeaderSkill || activeAura) && (
        <div className="rounded-xl bg-gradient-to-r from-amber-500/12 via-fuchsia-500/12 to-cyan-500/12 border border-amber-300/45 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              setAurasExpanded((v) => !v);
              audioManager.playSfx('button');
            }}
            className="w-full px-3 py-2 ml:px-2.5 ml:py-1.5 flex items-center justify-between gap-2 hover:bg-amber-400/10 transition text-left"
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span className="font-display font-black text-[10px] uppercase tracking-wider text-amber-200 truncate">
                {activeAura
                  ? `👑 Leader & ❖ ${isTranscendedAura ? 'Empyrean' : 'Sovereign'} Aura`
                  : `👑 ${effectiveTier} Party Leader — ${effectiveLeaderSkill?.name}`}
              </span>
              {activeAura && (
                <span className="px-1.5 py-0.2 rounded bg-fuchsia-500/25 border border-fuchsia-300/60 text-[8px] font-display font-black uppercase text-amber-200 shrink-0">
                  {isTranscendedAura ? 'EMPYREAN' : 'UR AUTHORITY'}
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-amber-300 shrink-0 transition-transform ${
                aurasExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {aurasExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="px-3 pb-2.5 pt-1.5 ml:px-2.5 ml:pb-2 border-t border-amber-300/25 space-y-2">
                  {effectiveLeaderSkill && (effectiveTier === 'UR' || effectiveTier === 'SSR') && (
                    <div className="rounded-lg p-2 bg-slate-950/75 border border-amber-400/40">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[10px] font-display font-black uppercase tracking-wider text-amber-200">
                          👑 {effectiveTier} Party Leader (Slot 1) — {effectiveLeaderSkill.name}
                        </div>
                        <span className="shrink-0 px-1.5 py-0.5 rounded text-[8px] font-display font-black uppercase border bg-amber-400/20 border-amber-300/60 text-amber-200">
                          {effectiveTier === 'UR'
                            ? 'UR SUPERIOR'
                            : owned.elevatedTier === 'SSR'
                              ? 'ELEVATED SSR'
                              : 'SSR LEADER'}
                        </span>
                      </div>
                      <p className="text-[11px] ml:text-[10.5px] text-amber-50/95 leading-snug mt-1">
                        {renderHighlightedText(effectiveLeaderSkill.description)}
                      </p>
                    </div>
                  )}

                  {activeAura && (
                    <div className="rounded-lg p-2 bg-slate-950/75 border border-fuchsia-400/45">
                      <div className="text-[10px] font-display font-black uppercase tracking-wider text-fuchsia-200">
                        {isTranscendedAura
                          ? `❖ Transcended Sovereign — ${activeAura.name}`
                          : `❖ UR Sovereign Authority — ${activeAura.name}`}
                      </div>
                      <p className="text-[11px] ml:text-[10.5px] text-fuchsia-100/90 leading-snug mt-1">
                        {renderHighlightedText(activeAura.description)}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 4. COMPACT COLLAPSIBLE BOND RESONANCE BAR */}
      <div className="rounded-xl bg-slate-950/75 border border-rose-500/30 overflow-hidden">
        <button
          onClick={() => {
            setBondExpanded((b) => !b);
            audioManager.playSfx('button');
          }}
          className="w-full px-3 py-2 ml:px-2.5 ml:py-1.5 flex items-center justify-between gap-2 hover:bg-rose-500/10 transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400 shrink-0" />
            <span className="font-display font-bold text-xs ml:text-[11px] text-rose-200">
              Bond Lv.{owned.bondLevel}/10
            </span>
            <span className="text-[10px] font-mono text-emerald-300 font-bold">
              (+{bondBonusPct}% All Stats)
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-16 sm:w-24">
              <RpgProgressBar
                value={owned.bondLevel}
                max={10}
                heightClass="h-1.5"
                gradient="linear-gradient(90deg, #e11d48 0%, #fb7185 100%)"
                glowColor="rgba(251,113,133,0.55)"
              />
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-rose-300 transition-transform ${
                bondExpanded ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        <AnimatePresence initial={false}>
          {bondExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-3 pb-3 pt-1 border-t border-rose-500/20 text-xs text-slate-300 italic leading-relaxed">
                "{hero.bondStory}"
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      </div>
    </div>
  );
};
