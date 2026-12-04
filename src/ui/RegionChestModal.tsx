import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Lock, Sparkles, X } from 'lucide-react';
import {
  EQUIPMENT_SETS,
  RARITY_COLORS,
  formatStatValue,
  getEnhancedMainStatValue,
} from '../data/equipment';
import {
  MATERIAL_META,
  factionToEssenceKey,
  getRegionChestReward,
} from '../data/materials';
import { CAMPAIGN_DIFFICULTY_MAP, encodeRegionChestKey } from '../data/stages';
import { audioManager } from '../engine/AudioManager';
import { usePlayerStore } from '../store/usePlayerStore';
import type { CampaignDifficulty, EquipmentInstance, RegionDef } from '../types/game';
import { EquipIcon, GameIcon, MaterialIcon } from './GameIcon';
import { CornerFiligree, RpgButton, RpgLootTile, RpgProgressBar } from './RpgKit';

interface RegionChestModalProps {
  open: boolean;
  region: RegionDef;
  difficulty?: CampaignDifficulty;
  clearedCount: number;
  onClose: () => void;
}

export const RegionChestModal: React.FC<RegionChestModalProps> = ({
  open,
  region,
  difficulty = 'NORMAL',
  clearedCount,
  onClose,
}) => {
  const { claimedRegionChests, claimRegionChest } = usePlayerStore();
  const [claimedGear, setClaimedGear] = useState<EquipmentInstance | null>(null);
  const [justClaimed, setJustClaimed] = useState(false);

  const reward = getRegionChestReward(region.id, difficulty);
  if (!reward) return null;

  const diffCfg = CAMPAIGN_DIFFICULTY_MAP[difficulty];
  const chestKey = encodeRegionChestKey(region.id, difficulty);
  const isAlreadyClaimed = (claimedRegionChests ?? []).includes(chestKey);
  const isUnlocked = clearedCount >= region.stageCount;
  const essenceKey = factionToEssenceKey(reward.essenceFaction);
  const essenceMeta = MATERIAL_META[essenceKey];

  const handleClaim = () => {
    if (!isUnlocked || isAlreadyClaimed) return;
    const res = claimRegionChest(region.id, difficulty);
    if (res.ok) {
      audioManager.playSfx('ssr_reveal');
      setClaimedGear(res.droppedGear ?? null);
      setJustClaimed(true);
    }
  };

  const handleClose = () => {
    setJustClaimed(false);
    setClaimedGear(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 bg-[#030510]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 ml:p-1.5 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative rpg-panel w-full max-w-xl ml:max-w-2xl max-h-[92dvh] ml:max-h-[96dvh] flex flex-col overflow-hidden border-amber-400/60 shadow-[0_24px_64px_rgba(0,0,0,0.9)]"
          >
            <CornerFiligree color={region.themeColor} size={11} opacity={0.85} />

            {/* Top Header */}
            <div className="shrink-0 px-4 sm:px-5 ml:px-3 pt-4 pb-3 ml:py-2 border-b border-amber-400/25 bg-slate-950/75 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 ml:gap-2 min-w-0">
                <div
                  className={`w-14 h-14 ml:w-10 ml:h-10 rounded-2xl ml:rounded-xl border-2 flex items-center justify-center shrink-0 ${
                    isUnlocked && !isAlreadyClaimed
                      ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_24px_rgba(245,200,76,0.5)] animate-pulse'
                      : 'border-slate-700 bg-slate-900/90'
                  }`}
                >
                  <GameIcon name="reward_chest" className="w-11 h-11 ml:w-8 ml:h-8" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="text-[10px] ml:text-[8.5px] font-display font-black uppercase tracking-[0.22em]"
                      style={{ color: region.themeColor }}
                    >
                      CHAPTER {region.chapter} COMPLETION REWARD
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[8px] font-display font-black uppercase tracking-wider border bg-black/75"
                      style={{ borderColor: diffCfg.themeColor, color: diffCfg.themeColor }}
                    >
                      {diffCfg.shortLabel} {diffCfg.label}
                    </span>
                  </div>
                  <h2 className="font-display text-lg sm:text-2xl ml:text-sm font-black text-white text-glow-gold truncate leading-tight">
                    {reward.title}
                  </h2>
                  <div className="text-xs ml:text-[10px] text-slate-300 truncate">{region.name}</div>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="p-2 ml:p-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-amber-300 transition shrink-0"
              >
                <X className="w-4 h-4 ml:w-3.5 ml:h-3.5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 sm:p-5 ml:p-2.5 space-y-4 ml:space-y-2">
              {/* Completion Progress */}
              <div className="rounded-xl bg-slate-950/80 border border-amber-400/25 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-bold uppercase tracking-wider text-slate-300">
                    Area Exploration Progress
                  </span>
                  <span
                    className={`font-mono font-black ${
                      isUnlocked ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {clearedCount} / {region.stageCount} Stages
                  </span>
                </div>
                <RpgProgressBar
                  value={clearedCount}
                  max={region.stageCount}
                  heightClass="h-2.5"
                  gradient={
                    isUnlocked
                      ? 'linear-gradient(90deg, #10b981 0%, #fde047 100%)'
                      : `linear-gradient(90deg, ${region.themeColor} 0%, #fde047 100%)`
                  }
                />
              </div>

              {/* Reward Contents Grid */}
              <div>
                <div className="text-[10px] font-display font-black uppercase tracking-[0.22em] text-amber-300 mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  {justClaimed ? 'Rewards Acquired!' : 'Chest Treasure Contents'}
                </div>

                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  <RpgLootTile color="#38e8ff" subLabel="Crystals" bottomLabel={`+${reward.crystals}`} index={0}>
                    <GameIcon name="crystal" className="w-8 h-8" />
                  </RpgLootTile>
                  <RpgLootTile color="#f5c84c" subLabel="Gold" bottomLabel={`+${reward.gold.toLocaleString()}`} index={1}>
                    <GameIcon name="gold" className="w-8 h-8" />
                  </RpgLootTile>
                  <RpgLootTile color="#34d399" subLabel="EXP" bottomLabel={`×${reward.expPotions}`} index={2}>
                    <MaterialIcon material="expPotions" className="w-8 h-8" />
                  </RpgLootTile>
                  <RpgLootTile color={essenceMeta.color} subLabel={essenceMeta.shortName} bottomLabel={`×${reward.essenceQty}`} index={3}>
                    <MaterialIcon material={essenceKey} className="w-8 h-8" />
                  </RpgLootTile>
                  <RpgLootTile color="#e879f9" subLabel="Star Core" bottomLabel={`×${reward.starCores}`} index={4}>
                    <MaterialIcon material="starCores" className="w-8 h-8" />
                  </RpgLootTile>
                  <RpgLootTile color="#a78bfa" subLabel="Stones" bottomLabel={`×${reward.forgeStones}`} index={5}>
                    <MaterialIcon material="forgeStones" className="w-8 h-8" />
                  </RpgLootTile>
                  <RpgLootTile color="#38bdf8" subLabel="Star-Iron" bottomLabel={`×${reward.starIronIngots}`} index={6}>
                    <MaterialIcon material="starIronIngots" className="w-8 h-8" />
                  </RpgLootTile>
                  {reward.astralAnvilCores > 0 && (
                    <RpgLootTile color="#f5c84c" subLabel="Anvil Core" bottomLabel={`×${reward.astralAnvilCores}`} index={7}>
                      <MaterialIcon material="astralAnvilCores" className="w-8 h-8" />
                    </RpgLootTile>
                  )}
                  <RpgLootTile color="#22d3ee" subLabel="Relic Frag" bottomLabel={`×${reward.relicFragments}`} index={8}>
                    <GameIcon name="relic" className="w-8 h-8" />
                  </RpgLootTile>
                  <RpgLootTile
                    color={RARITY_COLORS[reward.gearRarity]}
                    topTag={reward.gearRarity.slice(0, 3)}
                    bottomLabel={EQUIPMENT_SETS[reward.gearSetId].name.split(' ')[0]}
                    index={9}
                  >
                    <EquipIcon
                      slot={claimedGear?.slot ?? 'WEAPON'}
                      rarity={claimedGear?.rarity ?? reward.gearRarity}
                      className="w-9 h-9"
                    />
                  </RpgLootTile>
                </div>
              </div>

              {/* Newly Claimed Gear Spotlight */}
              {claimedGear && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rpg-ornate-card p-3 flex items-center gap-3 border-amber-300/75"
                  style={{ borderLeft: `4px solid ${RARITY_COLORS[claimedGear.rarity]}` }}
                >
                  <div
                    className="w-11 h-11 rounded-xl bg-slate-900 border-2 flex items-center justify-center shrink-0"
                    style={{ borderColor: RARITY_COLORS[claimedGear.rarity] }}
                  >
                    <EquipIcon slot={claimedGear.slot} rarity={claimedGear.rarity} className="w-8 h-8" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-display font-black uppercase text-emerald-300">
                      ★ GUARANTEED {claimedGear.rarity} SET EQUIPMENT RECEIVED!
                    </div>
                    <div className="font-display font-bold text-sm text-white truncate">
                      {claimedGear.name} ({EQUIPMENT_SETS[claimedGear.setId].name})
                    </div>
                    <div className="text-xs font-mono text-amber-200 flex flex-wrap gap-x-2.5">
                      <span>
                        {formatStatValue(
                          claimedGear.mainStat.stat,
                          getEnhancedMainStatValue(claimedGear),
                        )}
                      </span>
                      {claimedGear.subStats.map((s, i) => (
                        <span key={i} className="text-slate-300">
                          {formatStatValue(s.stat, s.value)}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Pinned Footer CTA */}
            <div className="shrink-0 px-4 sm:px-5 ml:px-3 py-3 ml:py-1.5 bg-slate-950/90 flex items-center justify-end gap-2 border-t border-white/10">
              <RpgButton variant="slate" size="md" onClick={handleClose} className="ml:py-1 ml:text-[11px]">
                Close
              </RpgButton>
              {isAlreadyClaimed ? (
                <span className="px-4 py-2 ml:px-3 ml:py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs ml:text-[11px] font-display font-black uppercase flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 ml:w-3.5 ml:h-3.5" /> Chest Claimed
                </span>
              ) : isUnlocked ? (
                <RpgButton
                  variant="gold"
                  size="md"
                  onClick={handleClaim}
                  className="font-display font-black uppercase tracking-wider px-6 ml:px-4 ml:py-1 ml:text-[11px]"
                >
                  <Sparkles className="w-4 h-4 ml:w-3.5 ml:h-3.5" /> Claim Reward Chest
                </RpgButton>
              ) : (
                <span className="px-4 py-2 ml:px-3 ml:py-1 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 text-xs ml:text-[11px] font-display font-bold uppercase flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> Clear {region.stageCount - clearedCount} More Stage
                  {region.stageCount - clearedCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
