import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { ENEMIES } from '../data/enemies';
import { FACTIONS, FACTION_LIST } from '../data/factions';
import { HEROES, resolveHeroVisuals } from '../data/heroes';
import { PETS } from '../data/pets';
import { RELICS } from '../data/relics';
import { audioManager } from '../engine/AudioManager';
import { CODEX_MILESTONES, usePlayerStore } from '../store/usePlayerStore';
import type { EnemyDef, HeroDef, PetDef, RelicDef, Tier } from '../types/game';
import { ArtImage } from './ArtImage';
import { CodexHeroDetail } from './CodexHeroDetail';
import { CollectibleCard } from './CollectibleCard';
import { GameIcon } from './GameIcon';
import {
  CornerFiligree,
  RpgBackButton,
  RpgButton,
  RpgTabs,
} from './RpgKit';
import { RarityCrest, RoleBadge } from './RoleBadge';
import { StarlightBackdrop } from './StarlightBackdrop';

interface CodexScreenProps {
  onBack: () => void;
}

type InspectItem =
  | { kind: 'HERO'; data: HeroDef }
  | { kind: 'PET'; data: PetDef }
  | { kind: 'RELIC'; data: RelicDef }
  | { kind: 'ENEMY'; data: EnemyDef };

const RARITY_GROUPS: Array<{
  tier: Tier;
  heroTitle: string;
  relicTitle: string;
  accent: string;
  border: string;
  bg: string;
}> = [
  {
    tier: 'UR',
    heroTitle: 'Celestial Sovereigns',
    relicTitle: 'Sovereign Relics',
    accent: '#e879f9',
    border: 'rgba(232,121,249,0.45)',
    bg: 'linear-gradient(90deg, rgba(232,121,249,0.18), rgba(245,200,76,0.08), transparent)',
  },
  {
    tier: 'SSR',
    heroTitle: 'Starlight Champions',
    relicTitle: 'Mythic Relics',
    accent: '#f5c84c',
    border: 'rgba(245,200,76,0.42)',
    bg: 'linear-gradient(90deg, rgba(245,200,76,0.16), rgba(245,200,76,0.02), transparent)',
  },
  {
    tier: 'SR',
    heroTitle: 'Vanguard Chasers',
    relicTitle: 'Astral Relics',
    accent: '#c084fc',
    border: 'rgba(192,132,252,0.4)',
    bg: 'linear-gradient(90deg, rgba(192,132,252,0.14), rgba(192,132,252,0.02), transparent)',
  },
  {
    tier: 'R',
    heroTitle: 'Frontier Chasers',
    relicTitle: 'Starlight Relics',
    accent: '#38bdf8',
    border: 'rgba(56,189,248,0.38)',
    bg: 'linear-gradient(90deg, rgba(56,189,248,0.13), rgba(56,189,248,0.02), transparent)',
  },
];

function getCreatedTime(createdAt?: string): number {
  if (!createdAt) return 0;
  const parsed = Date.parse(createdAt);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export const CodexScreen: React.FC<CodexScreenProps> = ({ onBack }) => {
  const {
    roster,
    unlockedCodexIds,
    claimedCodexMilestones,
    claimCodexMilestone,
    claimAllCodexMilestones,
  } = usePlayerStore();
  const [tab, setTab] = useState<'HEROES' | 'PETS' | 'RELICS' | 'BESTIARY' | 'WORLD'>('HEROES');
  const [inspect, setInspect] = useState<InspectItem | null>(null);
  const [previewTranscended, setPreviewTranscended] = useState(false);
  const [claimToast, setClaimToast] = useState<string | null>(null);

  const groupedHeroes = useMemo(
    () =>
      RARITY_GROUPS.map((group) => {
        const items = HEROES.filter((h) => h.tier === group.tier).sort(
          (a, b) => getCreatedTime(a.createdAt) - getCreatedTime(b.createdAt),
        );
        return { ...group, items };
      }).filter((g) => g.items.length > 0),
    [],
  );

  const groupedRelics = useMemo(
    () =>
      RARITY_GROUPS.map((group) => ({
        ...group,
        items: RELICS.filter((r) => r.tier === group.tier),
      })).filter((g) => g.items.length > 0),
    [],
  );

  const totalEntries = HEROES.length + PETS.length + RELICS.length + ENEMIES.length;
  const unlockedCount = unlockedCodexIds.length;
  const globalStatPct = Math.floor(unlockedCount / 5);
  const readyCodexMilestones = CODEX_MILESTONES.filter(
    (m) => unlockedCount >= m.threshold && !claimedCodexMilestones.includes(m.threshold),
  );
  const readyCodexCrystals = readyCodexMilestones.reduce((sum, m) => sum + m.crystals, 0);

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden select-none">
      <StarlightBackdrop variant="CODEX" accentColor="#c084fc" />
      {claimToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-950/95 border border-amber-400/75 text-amber-200 text-xs font-bold shadow-2xl">
          {claimToast}
        </div>
      )}

      {/* FLOATING TOP ARCHIVE BAR */}
      <div className="relative z-20 flex flex-wrap ml:flex-nowrap items-center justify-between gap-2 ml:gap-1.5 safe-x safe-top pb-2 ml:pb-1">
        <div className="flex items-center gap-2.5 ml:gap-1.5 shrink-0">
          <RpgBackButton onClick={onBack} />
          <GameIcon name="codex" className="w-7 h-7 sm:w-8 sm:h-8 ml:w-6 ml:h-6" />
          <div>
            <h1 className="font-display text-base sm:text-xl ml:text-sm font-black text-white tracking-[0.12em] sm:tracking-[0.16em] text-glow-gold leading-none">
              STARLIGHT CODEX
            </h1>
            <div className="text-[10px] sm:text-xs ml:text-[9px] text-slate-300 mt-0.5 ml:mt-0">
              Bonus:{' '}
              <span className="font-mono text-amber-300 font-bold">
                +{globalStatPct}% ATK/HP
              </span>{' '}
              • <span className="font-mono font-bold text-cyan-200">{unlockedCount}/{totalEntries}</span>
            </div>
          </div>
        </div>

        {/* Sculpted Sliding Category Ribbon */}
        <div className="overflow-x-auto no-scrollbar max-w-full pb-0.5 ml:pb-0">
          <RpgTabs
            layoutId="codex-main-tabs"
            value={tab}
            onChange={setTab}
            items={[
              { key: 'HEROES', label: `Heroes (${HEROES.length})` },
              { key: 'PETS', label: `🐾 Pets (${PETS.length})`, accent: 'cyan' },
              { key: 'RELICS', label: `Relics (${RELICS.length})`, accent: 'cyan' },
              { key: 'BESTIARY', label: `Bestiary (${ENEMIES.length})` },
              { key: 'WORLD', label: 'Lore' },
            ]}
          />
        </div>
      </div>

      {/* Milestone Rewards Strip + Quick Claim All */}
      <div className="relative z-20 safe-x py-1.5 ml:py-1 flex items-center gap-2 ml:gap-1.5 overflow-x-auto no-scrollbar">
        {readyCodexMilestones.length > 0 && (
          <RpgButton
            variant="gold"
            size="xs"
            onClick={() => {
              const res = claimAllCodexMilestones();
              if (res.ok) {
                audioManager.playSfx('ssr_reveal');
                setClaimToast(res.message);
                window.setTimeout(() => setClaimToast(null), 3000);
              }
            }}
            className="shrink-0 font-display font-black uppercase tracking-wider shadow-[0_0_18px_rgba(245,200,76,0.45)]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Claim All ({readyCodexMilestones.length}) +{readyCodexCrystals.toLocaleString()}
            </span>
          </RpgButton>
        )}
        {CODEX_MILESTONES.map((m) => {
          const reached = unlockedCount >= m.threshold;
          const claimed = claimedCodexMilestones.includes(m.threshold);
          return (
            <motion.button
              key={m.threshold}
              disabled={!reached || claimed}
              whileHover={reached && !claimed ? { y: -1.5, scale: 1.02 } : undefined}
              whileTap={reached && !claimed ? { scale: 0.95 } : undefined}
              onClick={() => {
                if (claimCodexMilestone(m.threshold)) audioManager.playSfx('ssr_reveal');
              }}
              className={`shrink-0 px-3 py-1.5 rounded-xl border text-left transition flex items-center gap-2 ${
                claimed
                  ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-300'
                  : reached
                    ? 'bg-gradient-to-r from-amber-500/25 to-amber-400/15 border-amber-300 text-amber-200 shadow-[0_0_16px_rgba(245,200,76,0.3)]'
                    : 'bg-slate-950/75 border-slate-700/70 text-slate-400'
              }`}
            >
              {claimed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <GameIcon name="supply" className="w-4 h-4" />
              )}
              <span className="text-[11px] font-bold">
                <span className="font-mono">{m.threshold}</span> Entries → <span className="font-mono text-amber-200">+{m.crystals}</span> Crystals
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* GALLERY CONTENT */}
      <main className="relative z-10 flex-1 safe-x pb-5 ml:pb-3 pt-2 ml:pt-1 overflow-y-auto no-scrollbar">
        {tab === 'HEROES' && (
          <div className="space-y-6">
            {groupedHeroes.map((group) => {
              const unlockedInGroup = group.items.filter((h) =>
                unlockedCodexIds.includes(h.id),
              ).length;
              return (
                <section key={group.tier} className="space-y-3">
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl border"
                    style={{
                      borderColor: group.border,
                      background: group.bg,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <RarityCrest tier={group.tier} size="sm" />
                      <h2
                        className="font-display text-sm sm:text-base font-black uppercase tracking-[0.14em]"
                        style={{ color: group.accent }}
                      >
                        {group.heroTitle}
                      </h2>
                      <span className="hidden sm:inline text-[10px] font-semibold text-slate-400">
                        • Oldest → Newest
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-950/75 border border-white/10 text-slate-200">
                      {unlockedInGroup}/{group.items.length} Unlocked
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                    {group.items.map((h) => {
                      const unlocked = unlockedCodexIds.includes(h.id);
                      const ownedHero = roster[h.id];
                      const visuals = resolveHeroVisuals(h, ownedHero);
                      return (
                        <CollectibleCard
                          key={h.id}
                          kind="HERO"
                          id={h.id}
                          src={visuals.card}
                          name={h.name}
                          subtitle={visuals.title}
                          tier={h.tier}
                          role={h.role}
                          transcended={Boolean(ownedHero?.transcended)}
                          locked={!unlocked}
                          onClick={() => {
                            audioManager.playSfx('button');
                            setPreviewTranscended(Boolean(ownedHero?.transcended));
                            setInspect({ kind: 'HERO', data: h });
                          }}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {tab === 'PETS' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-w-5xl">
            {PETS.map((p) => {
              const unlocked = unlockedCodexIds.includes(p.id);
              return (
                <CollectibleCard
                  key={p.id}
                  kind="PET"
                  id={p.id}
                  src={p.assets.card}
                  name={p.name}
                  subtitle={p.title}
                  tier={p.tier}
                  topBannerLabel={`🐾 ${p.petRole}`}
                  locked={!unlocked}
                  onClick={() => {
                    audioManager.playSfx('button');
                    setInspect({ kind: 'PET', data: p });
                  }}
                />
              );
            })}
          </div>
        )}

        {tab === 'RELICS' && (
          <div className="space-y-6 max-w-6xl">
            {groupedRelics.map((group) => {
              const unlockedInGroup = group.items.filter((r) =>
                unlockedCodexIds.includes(r.id),
              ).length;
              return (
                <section key={group.tier} className="space-y-3">
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl border"
                    style={{
                      borderColor: group.border,
                      background: group.bg,
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <RarityCrest tier={group.tier} size="sm" />
                      <h2
                        className="font-display text-sm sm:text-base font-black uppercase tracking-[0.14em]"
                        style={{ color: group.accent }}
                      >
                        {group.relicTitle}
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-950/75 border border-white/10 text-slate-200">
                      {unlockedInGroup}/{group.items.length} Unlocked
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {group.items.map((r) => {
                      const unlocked = unlockedCodexIds.includes(r.id);
                      return (
                        <CollectibleCard
                          key={r.id}
                          kind="RELIC"
                          id={r.id}
                          src={r.assetCard}
                          name={r.name}
                          subtitle={`${r.preferredRole} Starlight Relic`}
                          tier={r.tier}
                          role={r.preferredRole}
                          locked={!unlocked}
                          onClick={() => {
                            audioManager.playSfx('button');
                            setInspect({ kind: 'RELIC', data: r });
                          }}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {tab === 'BESTIARY' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ENEMIES.map((e) => (
              <motion.button
                key={e.id}
                whileHover={{ y: -3, scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                onClick={() => {
                  audioManager.playSfx('button');
                  setInspect({ kind: 'ENEMY', data: e });
                }}
                className="rpg-ornate-card p-3.5 text-left hover:border-amber-300/75 transition flex flex-col gap-3 overflow-hidden"
                style={{ borderColor: `${e.themeColor}45` }}
              >
                <CornerFiligree color={e.themeColor} size={8} opacity={0.6} />
                <div
                  className="aspect-square rounded-xl overflow-hidden border bg-slate-950/90"
                  style={{
                    borderColor: `${e.themeColor}44`,
                    background: `radial-gradient(circle at 50% 45%, ${e.themeColor}1c 0%, rgba(5, 8, 22, 0.98) 72%)`,
                  }}
                >
                  <ArtImage
                    kind="ENEMY"
                    id={e.id}
                    src={e.assetKey}
                    alt={e.name}
                    className="w-full h-full object-contain p-2.5 drop-shadow-[0_10px_18px_rgba(0,0,0,0.85)]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-base text-white truncate">
                      {e.name}
                    </span>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full font-display font-black shrink-0 border"
                      style={{
                        backgroundColor: `${e.themeColor}22`,
                        borderColor: `${e.themeColor}60`,
                        color: e.themeColor,
                      }}
                    >
                      {e.isBoss ? (e.chapter ? `CH.${e.chapter} BOSS` : 'BOSS') : e.isMiniBoss ? 'ELITE' : 'VOID'}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-amber-200/85 mt-0.5 truncate">
                    {e.title}
                  </div>
                  <p className="text-xs text-slate-300/85 mt-1 line-clamp-3 leading-relaxed">{e.lore}</p>
                </div>
              </motion.button>
            ))}
          </div>
        )}

        {tab === 'WORLD' && (
          <div className="max-w-4xl space-y-4">
            <div className="rpg-panel p-6 border-amber-400/35">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-amber-300 font-black mb-2">
                <Sparkles className="w-4 h-4" /> Chronicle of Aetheria
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white mb-2">
                The Starfall Shattering
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Beneath four ancient Star Pillars, Aetheria thrived in celestial harmony until{' '}
                <strong className="text-amber-300">The Starfall Shattering</strong> fractured the
                sky, tearing open Void Rifts and raining down mythic{' '}
                <strong className="text-cyan-300">Starlight Relics</strong>. As the Chaser
                Commander, unite champions of all four factions to reclaim every fallen star and
                uncover the hand that broke the heavens.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {FACTION_LIST.map((f) => (
                <div
                  key={f.id}
                  className="rpg-panel p-4 border-l-4"
                  style={{ borderLeftColor: f.color }}
                >
                  <div className="font-display font-bold text-lg" style={{ color: f.color }}>
                    {f.name}
                  </div>
                  <div className="text-xs text-white font-semibold">{f.chapterTitle}</div>
                  <div className="text-xs text-slate-400 mt-1">{f.biomeTheme}</div>
                  <div className="mt-2.5 pt-2 border-t border-slate-800 text-xs space-y-1">
                    <div>
                      <span className="text-slate-400">2-Hero:</span>{' '}
                      <span className="text-white font-semibold">{f.bonus2Desc}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">3-Hero:</span>{' '}
                      <span className="text-amber-300 font-semibold">{f.bonus3Desc}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* INSPECTOR MODAL */}
      <AnimatePresence>
      {inspect && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setInspect(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 ml:p-2"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative rpg-panel p-4 sm:p-6 ml:p-2.5 w-full border-amber-400/50 ${
              inspect.kind === 'HERO'
                ? 'max-w-4xl h-[88dvh] ml:h-[96dvh] max-h-[760px] flex flex-col overflow-hidden'
                : 'max-w-3xl max-h-[88dvh] ml:max-h-[95dvh] overflow-y-auto grid grid-cols-1 md:grid-cols-12 ml:grid-cols-12 gap-5 ml:gap-3'
            }`}
          >
            <CornerFiligree color="#f5c84c" size={11} opacity={0.7} />
            {inspect.kind === 'HERO' ? (
              <CodexHeroDetail
                key={inspect.data.id}
                hero={inspect.data}
                owned={roster[inspect.data.id]}
                previewTranscended={previewTranscended}
                onToggleTranscended={() => setPreviewTranscended((v) => !v)}
                onClose={() => setInspect(null)}
              />
            ) : (
              <>
            <div className="md:col-span-5 ml:col-span-5">
              {inspect.kind === 'ENEMY' ? (
                <div className="aspect-[3/4] ml:aspect-square overflow-hidden border-2 border-fuchsia-400/50 bg-slate-950 p-3 ml:p-2">
                  <ArtImage
                    kind="ENEMY"
                    id={inspect.data.id}
                    src={inspect.data.assetKey}
                    alt={inspect.data.name}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : inspect.kind === 'PET' ? (
                <CollectibleCard
                  kind="PET"
                  id={inspect.data.id}
                  src={inspect.data.assets.card}
                  name={inspect.data.name}
                  subtitle={inspect.data.title}
                  tier={inspect.data.tier}
                  topBannerLabel={`🐾 ${inspect.data.petRole}`}
                  interactive={false}
                />
              ) : (
                <CollectibleCard
                  kind={inspect.kind}
                  id={inspect.data.id}
                  src={inspect.data.assetCard}
                  name={inspect.data.name}
                  subtitle={`${inspect.data.preferredRole} Relic`}
                  tier={inspect.data.tier}
                  role={inspect.data.preferredRole}
                  interactive={false}
                />
              )}
            </div>
            <div className="md:col-span-7 ml:col-span-7 flex flex-col justify-between gap-4 ml:gap-2">
              {inspect.kind === 'PET' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <RarityCrest tier={inspect.data.tier} size="md" />
                    <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-300/60 text-xs font-display font-black uppercase text-cyan-200">
                      🐾 {inspect.data.petRole} COMPANION
                    </span>
                  </div>
                  <h2 className="font-display text-3xl font-black text-white">
                    {inspect.data.name}
                  </h2>
                  <div className="text-xs font-serif-italic italic text-amber-200">
                    “{inspect.data.quote}”
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{inspect.data.lore}</p>
                  <div className="bg-slate-950/80 border-l-2 border-l-amber-400 p-3 text-xs text-amber-100">
                    <strong className="text-amber-300 uppercase tracking-wider text-[10px] block mb-0.5">
                      Squad Companion Aura (Rank R1–R5)
                    </strong>
                    {inspect.data.auraDesc}
                  </div>
                  <div className="bg-slate-950/80 border-l-2 border-l-cyan-400 p-3 text-xs text-cyan-100">
                    <strong className="text-cyan-300 uppercase tracking-wider text-[10px] block mb-0.5">
                      Combat Auto-Skill — {inspect.data.activeSkill.name} ({inspect.data.activeSkill.cooldown}s CD)
                    </strong>
                    {inspect.data.activeSkill.description}
                  </div>
                </div>
              )}
              {inspect.kind === 'RELIC' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <RarityCrest tier={inspect.data.tier} size="md" />
                    <RoleBadge role={inspect.data.preferredRole} variant="pill" size="md" />
                  </div>
                  <h2 className="font-display text-3xl font-black text-white">
                    {inspect.data.name}
                  </h2>
                  <div className="bg-slate-950/80 border-l-2 border-l-cyan-400 p-3 text-xs text-cyan-200">
                    <strong>Passive:</strong> {inspect.data.passiveDesc}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{inspect.data.lore}</p>
                </div>
              )}
              {inspect.kind === 'ENEMY' && (
                <div className="space-y-3">
                  <span
                    className="inline-block px-2.5 py-0.5 text-xs font-black border"
                    style={{
                      backgroundColor: `${inspect.data.themeColor}22`,
                      borderColor: `${inspect.data.themeColor}66`,
                      color: inspect.data.themeColor,
                    }}
                  >
                    {inspect.data.isBoss
                      ? `CHAPTER ${inspect.data.chapter ?? 1} BOSS`
                      : inspect.data.isMiniBoss
                        ? 'ELITE CONSTRUCT'
                        : 'VOID ANOMALY'}
                  </span>
                  <h2 className="font-display text-3xl font-black text-white leading-tight">
                    {inspect.data.name}
                  </h2>
                  <div className="text-xs font-serif-italic italic font-bold text-amber-200/90 -mt-1">
                    {inspect.data.title}
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{inspect.data.lore}</p>
                </div>
              )}
              <div className="self-end">
                <RpgButton variant="slate" size="md" onClick={() => setInspect(null)}>
                  Close Archive
                </RpgButton>
              </div>
            </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
};
