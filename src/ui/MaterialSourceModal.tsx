import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Compass, ShoppingBag, Sparkles, Swords, X } from 'lucide-react';
import { DUNGEON_MAP } from '../data/dungeons';
import { FACTIONS } from '../data/factions';
import { MATERIAL_META, type ShopCategory } from '../data/materials';
import { audioManager } from '../engine/AudioManager';
import { usePlayerStore } from '../store/usePlayerStore';
import type { DungeonId, Faction, MaterialKey } from '../types/game';
import { GameIcon, MaterialIcon } from './GameIcon';
import { CornerFiligree, RpgButton } from './RpgKit';

export type FarmableResourceKey = MaterialKey | 'gold';

interface ResourceSourceConfig {
  name: string;
  subtitle: string;
  accentColor: string;
  dungeonId?: DungeonId;
  dungeonFaction?: Faction;
  shopTab?: ShopCategory;
  extraHints: string[];
}

const RESOURCE_SOURCE_MAP: Record<FarmableResourceKey, ResourceSourceConfig> = {
  gold: {
    name: 'Starlight Gold',
    subtitle: 'Primary currency for Leveling, Awakening, Forge Enhancement & Emporium Stock.',
    accentColor: '#f5c84c',
    dungeonId: 'GOLD_VAULT',
    shopTab: 'GROWTH',
    extraHints: [
      'Campaign stages, Daily Supply Dispatch, and Salvaging unneeded Common/Rare gear.',
    ],
  },
  expPotions: {
    name: MATERIAL_META.expPotions.name,
    subtitle: MATERIAL_META.expPotions.description,
    accentColor: MATERIAL_META.expPotions.color,
    dungeonId: 'EXP_CRUCIBLE',
    shopTab: 'GROWTH',
    extraHints: ['Campaign clears, Astral Spire Tribute, and Daily Commissions.'],
  },
  bondGifts: {
    name: MATERIAL_META.bondGifts.name,
    subtitle: MATERIAL_META.bondGifts.description,
    accentColor: MATERIAL_META.bondGifts.color,
    dungeonId: 'EXP_CRUCIBLE',
    shopTab: 'GROWTH',
    extraHints: ['Campaign Boss clears, World Boss Raid Medal Shop, and Daily Commissions.'],
  },
  forgeStones: {
    name: MATERIAL_META.forgeStones.name,
    subtitle: MATERIAL_META.forgeStones.description,
    accentColor: MATERIAL_META.forgeStones.color,
    dungeonId: 'FORGE_FOUNDRY',
    shopTab: 'FORGE',
    extraHints: ['Batch-salvaging extra gear in Forge and Astral Spire Daily Tribute.'],
  },
  starIronIngots: {
    name: MATERIAL_META.starIronIngots.name,
    subtitle: MATERIAL_META.starIronIngots.description,
    accentColor: MATERIAL_META.starIronIngots.color,
    dungeonId: 'FORGE_FOUNDRY',
    shopTab: 'FORGE',
    extraHints: ['Campaign Chapter 2+ Bosses, Hard/Hell Campaign, and Epic gear salvage.'],
  },
  astralAnvilCores: {
    name: MATERIAL_META.astralAnvilCores.name,
    subtitle: MATERIAL_META.astralAnvilCores.description,
    accentColor: MATERIAL_META.astralAnvilCores.color,
    dungeonId: 'FORGE_FOUNDRY',
    shopTab: 'FORGE',
    extraHints: ['Ferrum Foundry T7–T10, World Boss Raid Medal Shop, and Astral Spire F40+.'],
  },
  starCores: {
    name: MATERIAL_META.starCores.name,
    subtitle: MATERIAL_META.starCores.description,
    accentColor: MATERIAL_META.starCores.color,
    dungeonId: 'AWAKEN_SANCTUM',
    shopTab: 'AWAKEN',
    extraHints: ['World Boss Raid Medal Shop, Starlight Labyrinth vaults, and Campaign Bosses.'],
  },
  relicFragments: {
    name: MATERIAL_META.relicFragments.name,
    subtitle: MATERIAL_META.relicFragments.description,
    accentColor: MATERIAL_META.relicFragments.color,
    dungeonId: 'RELIC_ABYSS',
    shopTab: 'RELIC',
    extraHints: ['Relic Abyss Boss Rush, World Boss Raid Medal Shop, and Astral Spire.'],
  },
  dungeonTickets: {
    name: MATERIAL_META.dungeonTickets.name,
    subtitle: MATERIAL_META.dungeonTickets.description,
    accentColor: MATERIAL_META.dungeonTickets.color,
    shopTab: 'GROWTH',
    extraHints: ['Daily Supply Dispatch, Weekly Commissions, and World Boss Raid Medal Shop.'],
  },
  sweepTickets: {
    name: MATERIAL_META.sweepTickets.name,
    subtitle: MATERIAL_META.sweepTickets.description,
    accentColor: MATERIAL_META.sweepTickets.color,
    shopTab: 'GROWTH',
    extraHints: [
      'Manual Campaign victories (100% drop on Mini-Boss & Boss stages; +2 on Hard/Hell Bosses).',
      '4h Daily Supply Dispatch (+2 Tickets), Daily/Weekly Quests & Starlight Emporium.',
    ],
  },
  essence_SOLARIS: {
    name: MATERIAL_META.essence_SOLARIS.name,
    subtitle: MATERIAL_META.essence_SOLARIS.description,
    accentColor: FACTIONS.SOLARIS.color,
    dungeonId: 'AWAKEN_SANCTUM',
    dungeonFaction: 'SOLARIS',
    shopTab: 'AWAKEN',
    extraHints: ['Awakening Sanctum (Solaris Selected) & Solaris Campaign chapters (Ch.1, Ch.5, Ch.9).'],
  },
  essence_ASTRAL: {
    name: MATERIAL_META.essence_ASTRAL.name,
    subtitle: MATERIAL_META.essence_ASTRAL.description,
    accentColor: FACTIONS.ASTRAL.color,
    dungeonId: 'AWAKEN_SANCTUM',
    dungeonFaction: 'ASTRAL',
    shopTab: 'AWAKEN',
    extraHints: ['Awakening Sanctum (Astral Selected) & Astral Campaign chapters (Ch.2, Ch.6, Ch.10).'],
  },
  essence_VERDANT: {
    name: MATERIAL_META.essence_VERDANT.name,
    subtitle: MATERIAL_META.essence_VERDANT.description,
    accentColor: FACTIONS.VERDANT.color,
    dungeonId: 'AWAKEN_SANCTUM',
    dungeonFaction: 'VERDANT',
    shopTab: 'AWAKEN',
    extraHints: ['Awakening Sanctum (Verdant Selected) & Verdant Campaign chapters (Ch.3, Ch.7).'],
  },
  essence_ASHEN: {
    name: MATERIAL_META.essence_ASHEN.name,
    subtitle: MATERIAL_META.essence_ASHEN.description,
    accentColor: FACTIONS.ASHEN.color,
    dungeonId: 'AWAKEN_SANCTUM',
    dungeonFaction: 'ASHEN',
    shopTab: 'AWAKEN',
    extraHints: ['Awakening Sanctum (Ashen Selected) & Ashen Campaign chapters (Ch.4, Ch.8).'],
  },
};

interface MaterialSourceModalProps {
  resourceKey: FarmableResourceKey | null;
  onClose: () => void;
  onOpenDungeon?: (dungeonId: DungeonId, faction?: Faction) => void;
  onOpenShop?: (tab: ShopCategory) => void;
}

export const MaterialSourceModal: React.FC<MaterialSourceModalProps> = ({
  resourceKey,
  onClose,
  onOpenDungeon,
  onOpenShop,
}) => {
  const player = usePlayerStore();

  const ownedAmount = (() => {
    if (!resourceKey) return 0;
    if (resourceKey === 'gold') return player.gold;
    if (resourceKey.startsWith('essence_')) {
      const fac = resourceKey.replace('essence_', '') as Faction;
      return player.factionEssences[fac] ?? 0;
    }
    if (resourceKey === 'expPotions') return player.expPotions;
    if (resourceKey === 'bondGifts') return player.bondGifts;
    if (resourceKey === 'forgeStones') return player.forgeStones;
    if (resourceKey === 'starIronIngots') return player.starIronIngots;
    if (resourceKey === 'astralAnvilCores') return player.astralAnvilCores;
    if (resourceKey === 'starCores') return player.starCores;
    if (resourceKey === 'relicFragments') return player.relicFragments;
    if (resourceKey === 'dungeonTickets') return player.dungeonTickets ?? 0;
    if (resourceKey === 'sweepTickets') return player.sweepTickets ?? 5;
    return 0;
  })();

  const cfg = resourceKey ? RESOURCE_SOURCE_MAP[resourceKey] : null;
  const dungeonDef = cfg?.dungeonId ? DUNGEON_MAP[cfg.dungeonId] : null;
  const entriesLeft = cfg?.dungeonId ? player.getDungeonEntriesLeft(cfg.dungeonId) : null;

  return (
    <AnimatePresence>
      {resourceKey && cfg && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-[#030510]/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 ml:p-1.5 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative rpg-panel w-full max-w-md ml:max-w-lg max-h-[92dvh] ml:max-h-[96dvh] flex flex-col overflow-hidden border-amber-400/55 shadow-[0_24px_70px_rgba(0,0,0,0.92)]"
          >
            <CornerFiligree color={cfg.accentColor} size={10} opacity={0.85} />

            {/* Header */}
            <div className="shrink-0 px-4 py-3.5 ml:px-3 ml:py-2 border-b border-white/10 bg-slate-950/85 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 ml:gap-2 min-w-0">
                <div
                  className="w-12 h-12 ml:w-9 ml:h-9 rounded-xl border-2 flex items-center justify-center shrink-0"
                  style={{
                    borderColor: `${cfg.accentColor}aa`,
                    background: `radial-gradient(circle, ${cfg.accentColor}30 0%, rgba(8,12,26,0.96) 78%)`,
                  }}
                >
                  {resourceKey === 'gold' ? (
                    <GameIcon name="gold" className="w-9 h-9 ml:w-7 ml:h-7" />
                  ) : (
                    <MaterialIcon material={resourceKey} className="w-9 h-9 ml:w-7 ml:h-7" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] ml:text-[8px] font-display font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1">
                    <Compass className="w-3 h-3 ml:w-2.5 ml:h-2.5" /> Acquisition &amp; Go Farm
                  </div>
                  <h3 className="font-display text-base sm:text-lg ml:text-sm font-black text-white truncate leading-tight">
                    {cfg.name}
                  </h3>
                  <div className="text-[11px] ml:text-[10px] font-mono font-bold text-cyan-300">
                    Owned: {ownedAmount.toLocaleString()}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  onClose();
                }}
                className="p-1.5 ml:p-1 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-amber-300 transition shrink-0"
              >
                <X className="w-4 h-4 ml:w-3.5 ml:h-3.5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 ml:p-2.5 space-y-3 ml:space-y-2">
              <p className="text-xs text-slate-300 leading-relaxed">{cfg.subtitle}</p>

              <div className="space-y-2">
                <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-slate-400">
                  Direct Farming Shortcuts
                </div>

                {/* Primary Rift Dungeon Shortcut */}
                {dungeonDef && cfg.dungeonId && onOpenDungeon && (
                  <div className="rounded-xl bg-slate-950/85 border border-cyan-400/40 p-3 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="text-xs font-display font-black uppercase"
                          style={{ color: dungeonDef.accentColor }}
                        >
                          {dungeonDef.name}
                        </span>
                        {cfg.dungeonFaction && (
                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-display font-black uppercase border bg-slate-900"
                            style={{
                              borderColor: FACTIONS[cfg.dungeonFaction].color,
                              color: FACTIONS[cfg.dungeonFaction].color,
                            }}
                          >
                            {cfg.dungeonFaction}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {dungeonDef.primaryRewardLabel}
                        {entriesLeft && (
                          <span className="ml-1.5 font-mono text-emerald-300">
                            • {entriesLeft.freeLeft} Free / {entriesLeft.tickets} Tickets
                          </span>
                        )}
                      </div>
                    </div>
                    <RpgButton
                      variant="cyan"
                      size="xs"
                      onClick={() => {
                        audioManager.playSfx('button');
                        onClose();
                        onOpenDungeon(cfg.dungeonId!, cfg.dungeonFaction);
                      }}
                      className="shrink-0 font-display font-black uppercase"
                    >
                      <Swords className="w-3.5 h-3.5" /> Go Farm <ArrowRight className="w-3 h-3" />
                    </RpgButton>
                  </div>
                )}

                {/* Emporium Shop Shortcut */}
                {cfg.shopTab && onOpenShop && (
                  <div className="rounded-xl bg-slate-950/85 border border-amber-400/40 p-3 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-display font-black uppercase text-amber-300">
                        Starlight Emporium ({cfg.shopTab} Stock)
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Direct Gold / Star Dust / Relic Fragment exchange
                      </div>
                    </div>
                    <RpgButton
                      variant="gold"
                      size="xs"
                      onClick={() => {
                        audioManager.playSfx('button');
                        onClose();
                        onOpenShop(cfg.shopTab!);
                      }}
                      className="shrink-0 font-display font-black uppercase"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" /> Shop <ArrowRight className="w-3 h-3" />
                    </RpgButton>
                  </div>
                )}

                {/* Bonus Drop Hints */}
                {cfg.extraHints.map((hint, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-slate-950/65 border border-white/10 px-3 py-2 text-[11px] text-slate-300 flex items-start gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                    <span>{hint}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
