import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Clock,
  Crosshair,
  Crown,
  Film,
  Flame,
  Heart,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { FACTIONS } from '../data/factions';
import { audioManager } from '../engine/AudioManager';
import type {
  HeroDef,
  HeroLeaderSkillDef,
  OwnedHeroState,
  SkillDef,
  SkillEffectTag,
} from '../types/game';
import { CollectibleCard } from './CollectibleCard';
import { RarityCrest, RoleBadge } from './RoleBadge';
import { RpgProgressBar } from './RpgKit';

interface CodexHeroDetailProps {
  hero: HeroDef;
  owned?: OwnedHeroState;
  previewTranscended: boolean;
  onToggleTranscended: () => void;
  onClose: () => void;
}

type HeroDetailTab = 'SKILLS' | 'AURAS' | 'PROFILE';

const EFFECT_META: Record<SkillEffectTag, { label: string; color: string }> = {
  GATHER: { label: 'Gather', color: '#38e8ff' },
  PULL: { label: 'Pull', color: '#38e8ff' },
  STUN_CANCEL: { label: 'Stun / Cancel', color: '#fde047' },
  PROVOKE: { label: 'Taunt', color: '#fb923c' },
  SHIELD: { label: 'Shield', color: '#60a5fa' },
  HEAL: { label: 'Heal', color: '#34d399' },
  CLEANSE: { label: 'Cleanse', color: '#6ee7b7' },
  INVINCIBLE: { label: 'Invincible', color: '#fde047' },
  UNDYING: { label: 'Undying', color: '#fb7185' },
  BURN: { label: 'Burn', color: '#f97316' },
  BURN_DETONATE: { label: 'Detonate Burn', color: '#fb7185' },
  FREEZE: { label: 'Freeze', color: '#7dd3fc' },
  DEF_SHRED: { label: 'DEF Shred', color: '#f472b6' },
  ATK_BUFF: { label: 'ATK Up', color: '#fbbf24' },
  CRIT_BUFF: { label: 'CRIT Up', color: '#fde047' },
  DAMAGE_REDUCE: { label: 'DMG Reduce', color: '#93c5fd' },
  REFLECT: { label: 'Reflect', color: '#fb923c' },
  LIFESTEAL: { label: 'Lifesteal', color: '#fb7185' },
  EXECUTE: { label: 'Execute', color: '#f43f5e' },
  SP_GAIN: { label: '+SP Gain', color: '#38e8ff' },
  MULTI_HIT: { label: 'Multi-Hit', color: '#c084fc' },
};

function getLeaderBonusChips(
  bonuses: HeroLeaderSkillDef['bonuses'],
): Array<{ label: string; color: string }> {
  const chips: Array<{ label: string; color: string }> = [];
  if (bonuses.atkPct) chips.push({ label: `+${Math.round(bonuses.atkPct * 100)}% ATK`, color: '#fbbf24' });
  if (bonuses.hpPct) chips.push({ label: `+${Math.round(bonuses.hpPct * 100)}% HP`, color: '#34d399' });
  if (bonuses.defPct) chips.push({ label: `+${Math.round(bonuses.defPct * 100)}% DEF`, color: '#60a5fa' });
  if (bonuses.critRate) chips.push({ label: `+${Math.round(bonuses.critRate * 100)}% CRIT`, color: '#fde047' });
  if (bonuses.critDmg) chips.push({ label: `+${Math.round(bonuses.critDmg * 100)}% CRIT DMG`, color: '#f472b6' });
  if (bonuses.atkSpeedBonus) chips.push({ label: `+${Math.round(bonuses.atkSpeedBonus * 100)}% ATK SPD`, color: '#38e8ff' });
  if (bonuses.cdr) chips.push({ label: `+${Math.round(bonuses.cdr * 100)}% CDR`, color: '#a78bfa' });
  if (bonuses.skillDmgBonus) chips.push({ label: `+${Math.round(bonuses.skillDmgBonus * 100)}% Skill DMG`, color: '#38bdf8' });
  if (bonuses.ultDmgBonus) chips.push({ label: `+${Math.round(bonuses.ultDmgBonus * 100)}% ULT DMG`, color: '#e879f9' });
  if (bonuses.ultGaugeBonus) chips.push({ label: `+${Math.round(bonuses.ultGaugeBonus * 100)}% ULT Gain`, color: '#c084fc' });
  if (bonuses.breakDmgBonus) chips.push({ label: `+${Math.round(bonuses.breakDmgBonus * 100)}% Break DMG`, color: '#fb923c' });
  if (bonuses.healBonus) chips.push({ label: `+${Math.round(bonuses.healBonus * 100)}% Healing`, color: '#34d399' });
  if (bonuses.shieldPower) chips.push({ label: `+${Math.round(bonuses.shieldPower * 100)}% Shield`, color: '#60a5fa' });
  return chips;
}

function renderSkillGlyph(skill: SkillDef | null, kind: 'PASSIVE' | 'S1' | 'S2' | 'ULT') {
  if (kind === 'PASSIVE') return <Sparkles className="w-5 h-5 text-amber-300" />;
  if (kind === 'ULT') return <Crown className="w-5 h-5 text-fuchsia-200" />;
  const fx = skill?.effects ?? [];
  if (fx.includes('HEAL') || fx.includes('CLEANSE')) return <Heart className="w-5 h-5 text-emerald-300" />;
  if (fx.includes('SHIELD') || fx.includes('PROVOKE') || fx.includes('DAMAGE_REDUCE')) {
    return <Shield className="w-5 h-5 text-sky-300" />;
  }
  if (fx.includes('BURN') || fx.includes('BURN_DETONATE') || fx.includes('EXECUTE')) {
    return <Flame className="w-5 h-5 text-orange-300" />;
  }
  if (fx.includes('MULTI_HIT') || fx.includes('STUN_CANCEL')) {
    return <Zap className="w-5 h-5 text-cyan-300" />;
  }
  return <Swords className="w-5 h-5 text-cyan-300" />;
}

const SKILL_KIND_STYLE: Record<
  'PASSIVE' | 'S1' | 'S2' | 'ULT',
  { badge: string; accent: string; border: string; bg: string }
> = {
  PASSIVE: {
    badge: 'PASSIVE',
    accent: '#fbbf24',
    border: 'rgba(251,191,36,0.42)',
    bg: 'linear-gradient(135deg, rgba(251,191,36,0.12), rgba(10,14,32,0.92))',
  },
  S1: {
    badge: 'SKILL 1',
    accent: '#38e8ff',
    border: 'rgba(56,232,255,0.38)',
    bg: 'linear-gradient(135deg, rgba(56,232,255,0.1), rgba(10,14,32,0.92))',
  },
  S2: {
    badge: 'SKILL 2',
    accent: '#60a5fa',
    border: 'rgba(96,165,250,0.4)',
    bg: 'linear-gradient(135deg, rgba(96,165,250,0.11), rgba(10,14,32,0.92))',
  },
  ULT: {
    badge: 'ULTIMATE',
    accent: '#e879f9',
    border: 'rgba(232,121,249,0.52)',
    bg: 'linear-gradient(135deg, rgba(232,121,249,0.16), rgba(245,200,76,0.08), rgba(10,14,32,0.94))',
  },
};

export const CodexHeroDetail: React.FC<CodexHeroDetailProps> = ({
  hero,
  owned,
  previewTranscended,
  onToggleTranscended,
  onClose,
}) => {
  const hasAuras = Boolean(
    (hero.leaderSkill && (hero.tier === 'UR' || hero.tier === 'SSR')) ||
      hero.sovereignAura ||
      hero.transcendence?.enabled,
  );
  const [activeTab, setActiveTab] = useState<HeroDetailTab>('SKILLS');
  const [showUltVideo, setShowUltVideo] = useState(false);

  const factionDef = FACTIONS[hero.faction];
  const isTransPreview = Boolean(previewTranscended && hero.transcendence?.enabled);
  const displayCard = isTransPreview && hero.transcendence ? hero.transcendence.assets.card : hero.assets.card;
  const displayTitle = isTransPreview && hero.transcendence ? hero.transcendence.formTitle : hero.title;
  const displayQuote = isTransPreview && hero.transcendence ? hero.transcendence.quote : hero.quote;

  const leaderChips = useMemo(
    () => (hero.leaderSkill ? getLeaderBonusChips(hero.leaderSkill.bonuses) : []),
    [hero.leaderSkill],
  );

  const statRows = useMemo(
    () => [
      {
        label: 'Max HP',
        val: hero.baseStats.hp.toLocaleString(),
        num: hero.baseStats.hp,
        max: 2400,
        color: '#34d399',
        icon: <Heart className="w-3.5 h-3.5 text-emerald-300" />,
      },
      {
        label: 'Attack',
        val: hero.baseStats.atk.toLocaleString(),
        num: hero.baseStats.atk,
        max: 260,
        color: '#fbbf24',
        icon: <Swords className="w-3.5 h-3.5 text-amber-300" />,
      },
      {
        label: 'Defense',
        val: hero.baseStats.def.toLocaleString(),
        num: hero.baseStats.def,
        max: 145,
        color: '#60a5fa',
        icon: <Shield className="w-3.5 h-3.5 text-sky-300" />,
      },
      {
        label: 'Crit Rate',
        val: `${Math.round(hero.baseStats.critRate * 100)}%`,
        num: hero.baseStats.critRate * 100,
        max: 40,
        color: '#fde047',
        icon: <Crosshair className="w-3.5 h-3.5 text-yellow-300" />,
      },
      {
        label: 'Crit DMG',
        val: `${Math.round((hero.baseStats.critDmg ?? 1.5) * 100)}%`,
        num: (hero.baseStats.critDmg ?? 1.5) * 100,
        max: 220,
        color: '#f472b6',
        icon: <Flame className="w-3.5 h-3.5 text-pink-300" />,
      },
      {
        label: 'ATK Speed',
        val: `${hero.baseStats.atkSpeed.toFixed(2)}/s`,
        num: hero.baseStats.atkSpeed,
        max: 1.8,
        color: '#38e8ff',
        icon: <Activity className="w-3.5 h-3.5 text-cyan-300" />,
      },
    ],
    [hero.baseStats],
  );

  const skillEntries: Array<{
    kind: 'PASSIVE' | 'S1' | 'S2' | 'ULT';
    name: string;
    description: string;
    skill: SkillDef | null;
  }> = [
    {
      kind: 'PASSIVE',
      name: hero.passive.name,
      description: hero.passive.description,
      skill: null,
    },
    {
      kind: 'S1',
      name: hero.skills[0].name,
      description: hero.skills[0].description,
      skill: hero.skills[0],
    },
    {
      kind: 'S2',
      name: hero.skills[1].name,
      description: hero.skills[1].description,
      skill: hero.skills[1],
    },
    {
      kind: 'ULT',
      name: hero.ultimate.name,
      description: hero.ultimate.description,
      skill: hero.ultimate,
    },
  ];

  const activeSovereignAura =
    isTransPreview && hero.transcendence?.upgradedSovereignAura
      ? hero.transcendence.upgradedSovereignAura
      : hero.sovereignAura;

  return (
    <div className="flex flex-col md:flex-row ml:flex-row gap-4 sm:gap-5 ml:gap-2.5 flex-1 min-h-0 overflow-y-auto md:overflow-hidden ml:overflow-hidden">
      {/* LEFT COLUMN: Collectible Hero Showcase + Quick Actions */}
      <div className="md:w-[270px] lg:w-[295px] ml:w-[164px] flex flex-col gap-2.5 ml:gap-1.5 shrink-0 md:overflow-y-auto ml:overflow-y-auto no-scrollbar md:pr-1">
        <div className="max-w-[260px] md:max-w-none mx-auto w-full">
          <CollectibleCard
            kind="HERO"
            id={hero.id}
            src={displayCard}
            name={hero.name}
            subtitle={displayTitle}
            tier={hero.tier}
            role={hero.role}
            transcended={isTransPreview}
            interactive={false}
          />
        </div>

        {/* Owned / Roster Status Pill */}
        <div
          className={`rounded-xl ml:rounded-lg px-3 py-2 ml:px-2 ml:py-1 border text-[11px] ml:text-[9px] flex items-center justify-between gap-2 ml:gap-1 ${
            owned
              ? 'bg-emerald-950/35 border-emerald-400/45 text-emerald-200'
              : 'bg-slate-950/80 border-slate-700/80 text-slate-400'
          }`}
        >
          <span className="font-display font-black uppercase tracking-wider text-[10px] ml:text-[8px]">
            {owned ? '✓ Recruited' : 'Unowned'}
          </span>
          {owned ? (
            <span className="font-mono font-bold text-amber-200 truncate">
              Lv.{owned.level} • ★{owned.awakening}
            </span>
          ) : (
            <span className="font-mono text-[10px] ml:text-[8px] text-slate-500">Archive</span>
          )}
        </div>

        {/* Transcendence Preview Toggle */}
        {hero.transcendence?.enabled && (
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              onToggleTranscended();
            }}
            className={`w-full py-2 px-3 ml:py-1.5 ml:px-2 rounded-xl ml:rounded-lg text-[10px] ml:text-[9px] font-display font-black uppercase tracking-wider border transition flex items-center justify-center gap-1.5 ml:gap-1 ${
              isTransPreview
                ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-fuchsia-300 text-slate-950 border-white shadow-[0_0_16px_rgba(253,224,71,0.65)]'
                : 'bg-slate-950/85 border-amber-300/55 text-amber-200 hover:bg-amber-400/15'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 ml:w-3 ml:h-3 shrink-0" />
            <span className="truncate">{isTransPreview ? 'Transcended' : 'Preview Transcend'}</span>
          </button>
        )}

        {/* Ultimate Cut-In Video Button */}
        {hero.assets.cutInVideo && (
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('ult_chime');
              setShowUltVideo((v) => !v);
            }}
            className={`w-full py-2 px-3 ml:py-1.5 ml:px-2 rounded-xl ml:rounded-lg text-[10px] ml:text-[9px] font-display font-black uppercase tracking-wider border transition flex items-center justify-center gap-1.5 ml:gap-1 ${
              showUltVideo
                ? 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-100'
                : 'bg-gradient-to-r from-amber-500/15 via-fuchsia-500/15 to-cyan-500/15 border-fuchsia-300/55 text-amber-200 hover:border-amber-200'
            }`}
          >
            <Film className="w-3.5 h-3.5 ml:w-3 ml:h-3 text-amber-300 shrink-0" />
            <span className="truncate">{showUltVideo ? 'Hide Video' : 'Watch Ult Cut-In'}</span>
          </button>
        )}
      </div>

      {/* RIGHT COLUMN: Clean Identity Header + Visual Tabs (Zero Wall of Text!) */}
      <div className="flex-1 min-w-0 flex flex-col md:min-h-0 md:overflow-hidden ml:min-h-0 ml:overflow-hidden gap-3 ml:gap-1.5">
        {/* Identity Header */}
        <div className="shrink-0 space-y-2.5 ml:space-y-1.5 pb-2.5 ml:pb-1.5 border-b border-white/10">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1.5 ml:space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 ml:gap-1">
                <RarityCrest tier={hero.tier} size="md" />
                <RoleBadge role={hero.role} variant="pill" size="md" />
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 ml:px-1.5 ml:py-0 rounded-full text-[10px] ml:text-[9px] font-display font-black uppercase tracking-wider border"
                  style={{
                    backgroundColor: `${factionDef.color}1c`,
                    borderColor: `${factionDef.color}66`,
                    color: factionDef.color,
                  }}
                >
                  ✦ {factionDef.name}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-display text-2xl sm:text-3xl ml:text-lg font-black text-white tracking-wide leading-none">
                  {hero.name}
                </h2>
                <span className="text-xs ml:text-[10px] font-serif-italic italic text-amber-200/90">
                  {displayTitle}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                onClose();
              }}
              className="p-2 ml:p-1.5 rounded-xl ml:rounded-lg bg-slate-900/90 border border-slate-700 text-slate-300 hover:text-amber-300 hover:border-amber-400/60 transition shrink-0"
              title="Close Hero Archive"
            >
              <X className="w-4 h-4 ml:w-3.5 ml:h-3.5" />
            </button>
          </div>

          {/* 4-Pill Quick Base Stat Strip */}
          <div className="grid grid-cols-4 gap-1.5 ml:gap-1">
            <div className="rounded-lg bg-slate-950/85 border border-emerald-400/25 px-2 py-1.5 ml:px-1.5 ml:py-1 flex items-center gap-1.5 ml:gap-1">
              <Heart className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                  HP
                </div>
                <div className="text-xs font-mono font-black text-white leading-tight">
                  {hero.baseStats.hp.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-amber-400/25 px-2 py-1.5 flex items-center gap-1.5">
              <Swords className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                  ATK
                </div>
                <div className="text-xs font-mono font-black text-amber-200 leading-tight">
                  {hero.baseStats.atk}
                </div>
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-400/25 px-2 py-1.5 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                  DEF
                </div>
                <div className="text-xs font-mono font-black text-sky-200 leading-tight">
                  {hero.baseStats.def}
                </div>
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-yellow-400/25 px-2 py-1.5 flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                  CRIT
                </div>
                <div className="text-xs font-mono font-black text-yellow-200 leading-tight">
                  {Math.round(hero.baseStats.critRate * 100)}%
                </div>
              </div>
            </div>
          </div>

          {/* Segmented Visual Sub-Tabs */}
          <div className="flex items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                setActiveTab('SKILLS');
              }}
              className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-display font-black uppercase tracking-wider border transition flex items-center justify-center gap-1.5 ${
                activeTab === 'SKILLS'
                  ? 'bg-gradient-to-r from-cyan-500/25 to-blue-500/20 border-cyan-300/80 text-white shadow-[0_0_14px_rgba(56,232,255,0.22)]'
                  : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
              }`}
            >
              <Swords className="w-3.5 h-3.5 text-cyan-300" />
              <span>Combat Kit</span>
            </button>
            {hasAuras && (
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  setActiveTab('AURAS');
                }}
                className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-display font-black uppercase tracking-wider border transition flex items-center justify-center gap-1.5 ${
                  activeTab === 'AURAS'
                    ? 'bg-gradient-to-r from-amber-500/25 to-fuchsia-500/25 border-amber-300/85 text-white shadow-[0_0_14px_rgba(245,200,76,0.25)]'
                    : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>Leader &amp; Auras</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                setActiveTab('PROFILE');
              }}
              className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-display font-black uppercase tracking-wider border transition flex items-center justify-center gap-1.5 ${
                activeTab === 'PROFILE'
                  ? 'bg-gradient-to-r from-amber-500/20 to-emerald-500/15 border-amber-300/75 text-white shadow-[0_0_14px_rgba(245,200,76,0.2)]'
                  : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-300" />
              <span>Stats &amp; Lore</span>
            </button>
          </div>
        </div>

        {/* Optional Inline Ultimate Cut-In Video Preview */}
        {showUltVideo && hero.assets.cutInVideo && (
          <div
            className="relative shrink-0 rounded-xl overflow-hidden border-2 bg-black shadow-[0_0_24px_rgba(245,200,76,0.3)]"
            style={{ borderColor: hero.themeColor }}
          >
            <video
              src={hero.assets.cutInVideo}
              poster={hero.assets.cutIn}
              autoPlay
              loop
              muted
              playsInline
              className="w-full max-h-44 object-cover"
            />
            <button
              type="button"
              onClick={() => setShowUltVideo(false)}
              className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/80 border border-white/25 text-white hover:text-amber-300 transition"
              title="Close Video Preview"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="absolute bottom-1.5 left-2 px-2 py-0.5 rounded bg-black/80 border border-amber-300/45 text-[9px] font-display font-black uppercase tracking-widest text-amber-200">
              ✦ {hero.ultimate.name}
            </div>
          </div>
        )}

        {/* TAB CONTENT AREA (Scrollable cleanly with visual cards!) */}
        <div className="md:flex-1 md:min-h-0 md:overflow-y-auto pr-1.5 pb-4 space-y-2.5">
          {activeTab === 'SKILLS' && (
            <>
              {skillEntries.map((entry) => {
                const st = SKILL_KIND_STYLE[entry.kind];
                const sk = entry.skill;
                return (
                  <div
                    key={entry.kind}
                    className="rounded-xl p-3 border transition"
                    style={{
                      borderColor: st.border,
                      background: st.bg,
                    }}
                  >
                    <div className="flex items-start gap-3">
                      {/* Visual Skill Emblem Icon */}
                      <div
                        className="w-10 h-10 rounded-xl border-2 flex items-center justify-center shrink-0 mt-0.5 shadow-inner"
                        style={{
                          borderColor: `${st.accent}99`,
                          background: `radial-gradient(circle, ${st.accent}2c 0%, rgba(7,10,24,0.96) 80%)`,
                          boxShadow: `0 0 14px ${st.accent}24`,
                        }}
                      >
                        {renderSkillGlyph(sk, entry.kind)}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        {/* Skill Title + Cost / CD / Multiplier Pills */}
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-display font-black uppercase tracking-wider border shrink-0"
                              style={{
                                backgroundColor: `${st.accent}22`,
                                borderColor: `${st.accent}66`,
                                color: st.accent,
                              }}
                            >
                              {st.badge}
                            </span>
                            <span className="font-display font-black text-sm text-white leading-tight">
                              {entry.name}
                            </span>
                          </div>

                          {sk && (
                            <div className="flex items-center gap-1 text-[9px] font-mono font-bold shrink-0 flex-wrap">
                              {sk.multiplier > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200">
                                  {Math.round(sk.multiplier * 100)}% {sk.scalesWithDef ? 'DEF' : 'ATK'}
                                </span>
                              )}
                              {entry.kind === 'ULT' ? (
                                <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-400/45 text-fuchsia-200">
                                  {sk.gaugeCost ?? 90} ULT
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
                                  {sk.spCost} SP
                                </span>
                              )}
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-700 text-slate-300">
                                <Clock className="w-2.5 h-2.5" /> {sk.cooldown}s
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Visual Effect Tag Chips */}
                        {sk && sk.effects.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {sk.effects.map((tag) => {
                              const meta = EFFECT_META[tag];
                              if (!meta) return null;
                              return (
                                <span
                                  key={tag}
                                  className="px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide border"
                                  style={{
                                    backgroundColor: `${meta.color}16`,
                                    borderColor: `${meta.color}4d`,
                                    color: meta.color,
                                  }}
                                >
                                  {meta.label}
                                </span>
                              );
                            })}
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono uppercase bg-slate-900/80 border border-slate-700/80 text-slate-400">
                              {sk.aimType}
                            </span>
                          </div>
                        )}

                        <p className="text-[11.5px] text-slate-200/95 leading-relaxed">
                          {entry.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {activeTab === 'AURAS' && (
            <div className="space-y-2.5">
              {/* Party Leader Skill Card */}
              {hero.leaderSkill && (hero.tier === 'UR' || hero.tier === 'SSR') && (
                <div
                  className={`rounded-xl p-3.5 border space-y-2.5 ${
                    hero.tier === 'UR'
                      ? 'bg-gradient-to-br from-fuchsia-500/16 via-amber-500/14 to-slate-950/95 border-amber-300/70'
                      : 'bg-gradient-to-br from-amber-500/14 to-slate-950/95 border-amber-400/55'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl border-2 border-amber-300/80 bg-amber-500/20 flex items-center justify-center shrink-0">
                      <Crown className="w-5 h-5 text-amber-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[9px] font-display font-black uppercase tracking-wider">
                          {hero.tier} PARTY LEADER • SLOT 1
                        </span>
                      </div>
                      <h4 className="font-display font-black text-base text-white mt-0.5">
                        {hero.leaderSkill.name}
                      </h4>
                    </div>
                  </div>

                  {leaderChips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {leaderChips.map((chip) => (
                        <span
                          key={chip.label}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border"
                          style={{
                            backgroundColor: `${chip.color}1c`,
                            borderColor: `${chip.color}66`,
                            color: chip.color,
                          }}
                        >
                          {chip.label}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-slate-200 leading-relaxed">
                    {hero.leaderSkill.description}
                  </p>
                </div>
              )}

              {/* UR Sovereign Authority Card */}
              {activeSovereignAura && (
                <div className="rounded-xl p-3.5 border border-fuchsia-300/65 bg-gradient-to-br from-fuchsia-500/16 via-cyan-500/12 to-slate-950/95 space-y-2.5">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl border-2 border-fuchsia-300/80 bg-fuchsia-500/20 flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5 text-fuchsia-200" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-300/60 text-fuchsia-200 text-[9px] font-display font-black uppercase tracking-wider">
                        ❖ UR SOVEREIGN AUTHORITY {isTransPreview ? '(TRANSCENDED)' : ''}
                      </span>
                      <h4 className="font-display font-black text-base text-white mt-0.5">
                        {activeSovereignAura.name}
                      </h4>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black bg-amber-500/15 border border-amber-300/55 text-amber-200">
                      +{Math.round(activeSovereignAura.squadFinalDmgBonus * 100)}% Final DMG
                    </span>
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black bg-pink-500/15 border border-pink-300/55 text-pink-200">
                      +{Math.round(activeSovereignAura.squadCritDmgBonus * 100)}% Squad Crit DMG
                    </span>
                    {activeSovereignAura.squadBreakDmgBonus && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black bg-orange-500/15 border border-orange-300/55 text-orange-200">
                        +{Math.round(activeSovereignAura.squadBreakDmgBonus * 100)}% Break DMG
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black bg-cyan-500/15 border border-cyan-300/55 text-cyan-200">
                      +{Math.round(activeSovereignAura.linkBurstBonus * 100)}% Link Burst
                    </span>
                    {hero.sovereignAura?.wildcardFaction && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-display font-black uppercase bg-fuchsia-500/20 border border-fuchsia-300/60 text-fuchsia-200">
                        ✦ Wildcard Faction
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-200 leading-relaxed">
                    {activeSovereignAura.description}
                  </p>
                </div>
              )}

              {/* Transcendence Ascension Surge Card */}
              {hero.transcendence?.enabled && (
                <div className="rounded-xl p-3.5 border border-amber-300/55 bg-gradient-to-br from-amber-500/12 via-yellow-500/8 to-slate-950/95 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-gradient-to-r from-amber-300 to-fuchsia-300 text-slate-950 text-[9px] font-display font-black uppercase tracking-wider">
                      ✦ Celestial Transcendence (Lv.{hero.transcendence.maxLevelCap})
                    </span>
                    <span className="text-[10px] font-mono font-bold text-amber-200">
                      +{Math.round(hero.transcendence.statSurge.baseStatMultBonus * 100)}% Base Stats • +
                      {Math.round(hero.transcendence.statSurge.critRateBonus * 100)}% CRIT
                    </span>
                  </div>
                  <div className="font-display font-black text-sm text-amber-200">
                    {hero.transcendence.formTitle}
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {hero.transcendence.summary}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'PROFILE' && (
            <div className="space-y-3">
              {/* Visual Base Stat Bars */}
              <div className="rounded-xl p-3 bg-slate-950/85 border border-white/10 space-y-2">
                <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-cyan-300">
                  Base Combat Attributes (Lv.1 Reference)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                  {statRows.map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 font-bold text-slate-300">
                          {row.icon}
                          {row.label}
                        </span>
                        <span className="font-mono font-black text-white">{row.val}</span>
                      </div>
                      <RpgProgressBar
                        value={Math.min(row.max, row.num)}
                        max={row.max}
                        heightClass="h-1.5"
                        gradient={`linear-gradient(90deg, ${row.color}aa, ${row.color})`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Hero Signature Quote */}
              <div
                className="rounded-xl px-3.5 py-2.5 border-l-4 bg-slate-950/80 border border-white/10"
                style={{ borderLeftColor: hero.themeColor }}
              >
                <div className="text-[9px] font-display font-black uppercase tracking-[0.2em] text-amber-300 mb-0.5">
                  Battle Oath
                </div>
                <p className="text-xs font-serif-italic italic text-amber-100 leading-relaxed">
                  “{displayQuote}”
                </p>
              </div>

              {/* Chronicle Lore */}
              <div className="rounded-xl p-3.5 bg-slate-950/80 border border-white/10 space-y-1">
                <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-slate-400">
                  Aetheria Archive Record
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{hero.lore}</p>
              </div>

              {/* Bond Story */}
              {hero.bondStory && (
                <div className="rounded-xl p-3.5 bg-rose-950/20 border border-rose-400/30 space-y-1">
                  <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-rose-300 flex items-center gap-1.5">
                    <Heart className="w-3 h-3 fill-rose-400" /> Chaser Bond Memory
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{hero.bondStory}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
