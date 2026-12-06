import type { EquipmentInstance, EquipmentRarity, SubStatKey } from '../types/game';

export const MAX_ENHANCE_LEVEL = 15;

export interface EnhanceCost {
  gold: number;
  forgeStones: number;
  starIronIngots: number;
  astralAnvilCores: number;
  baseSuccessRate: number;
  effectiveSuccessRate: number;
}

export interface SalvageYield {
  gold: number;
  forgeStones: number;
  starIronIngots: number;
  astralAnvilCores: number;
}

/**
 * Rebalanced 3-Tier Blacksmith Enhancement Cost & Prestige Forging Odds:
 * - +1..+6: Gold + Forge Stones (100% guaranteed)
 * - +7..+9: + Star-Iron Ingots (Epic 85% / Legendary 75% / Rare 100%)
 * - +10..+12: + Astral Anvil Cores (+11+) (Epic 65% / Legendary 55% / Rare 85%)
 * - +13..+15: Endgame Masterwork (Epic 45% / Legendary 35% / Rare 70%)
 * Failed attempts NEVER downgrade or break gear; they grant +10% cumulative Blessing Pity!
 */
export function getEnhanceCost(item: EquipmentInstance): EnhanceCost {
  const rarityMult: Record<EquipmentRarity, number> = {
    COMMON: 0.7,
    RARE: 1.0,
    EPIC: 1.7,
    LEGENDARY: 2.65,
  };
  const nextLvl = item.enhanceLevel + 1;
  const rm = rarityMult[item.rarity];

  const gold = Math.round(((240 * nextLvl + nextLvl * nextLvl * 48) * rm) / 10) * 10;
  const forgeStones = Math.max(1, Math.ceil((1.0 + nextLvl * 0.85) * rm));
  const starIronIngots =
    nextLvl >= 6 ? Math.max(1, Math.ceil((nextLvl - 5) * 0.72 * rm)) : 0;
  const astralAnvilCores =
    nextLvl >= 11 ? Math.max(1, Math.ceil((nextLvl - 10) * 0.85 * rm)) : 0;

  let baseSuccessRate = 1.0;
  if (nextLvl >= 7 && nextLvl <= 9) {
    baseSuccessRate =
      item.rarity === 'LEGENDARY' ? 0.75 : item.rarity === 'EPIC' ? 0.85 : 1.0;
  } else if (nextLvl >= 10 && nextLvl <= 12) {
    baseSuccessRate =
      item.rarity === 'LEGENDARY' ? 0.55 : item.rarity === 'EPIC' ? 0.65 : 0.85;
  } else if (nextLvl >= 13) {
    baseSuccessRate =
      item.rarity === 'LEGENDARY' ? 0.35 : item.rarity === 'EPIC' ? 0.45 : 0.7;
  }
  const pityBonus = item.forgePity ?? 0;
  const effectiveSuccessRate = Math.min(1.0, Number((baseSuccessRate + pityBonus).toFixed(2)));

  return {
    gold,
    forgeStones,
    starIronIngots,
    astralAnvilCores,
    baseSuccessRate,
    effectiveSuccessRate,
  };
}

export function getSalvageYield(item: EquipmentInstance): SalvageYield {
  const baseStones =
    item.rarity === 'LEGENDARY'
      ? 5
      : item.rarity === 'EPIC'
        ? 3
        : item.rarity === 'RARE'
          ? 2
          : 1;
  const starIronIngots =
    item.rarity === 'LEGENDARY'
      ? 1 + Math.floor(item.enhanceLevel / 4)
      : item.rarity === 'EPIC' && item.enhanceLevel >= 4
        ? 1 + Math.floor((item.enhanceLevel - 4) / 5)
        : item.enhanceLevel >= 6
          ? 1
          : 0;
  // Anvil Cores only recover from enhanced +11+ Legendary gear (prevents free Anvil farming from +0 salvage!)
  const astralAnvilCores =
    item.rarity === 'LEGENDARY' && item.enhanceLevel >= 11
      ? 1 + Math.floor((item.enhanceLevel - 11) / 2)
      : 0;

  return {
    gold: 160 * (item.enhanceLevel + 1) * (item.rarity === 'LEGENDARY' ? 2 : 1),
    forgeStones: baseStones + Math.floor(item.enhanceLevel * 0.55),
    starIronIngots,
    astralAnvilCores,
  };
}

const ALL_SUBSTATS: SubStatKey[] = [
  'ATK_PCT',
  'HP_PCT',
  'DEF_PCT',
  'CRIT_RATE',
  'CRIT_DMG',
  'ATK_SPD',
  'CDR',
  'HEAL_PCT',
];

export function enhanceEquipmentItem(item: EquipmentInstance): {
  updated: EquipmentInstance;
  succeeded: boolean;
  upgradedSubStat?: string;
} {
  if (item.enhanceLevel >= MAX_ENHANCE_LEVEL) {
    return { updated: item, succeeded: false };
  }

  const cost = getEnhanceCost(item);
  const succeeded = cost.effectiveSuccessRate >= 1.0 || Math.random() < cost.effectiveSuccessRate;

  if (!succeeded) {
    const nextPity = Math.min(1.0, Number(((item.forgePity ?? 0) + 0.1).toFixed(2)));
    return {
      updated: {
        ...item,
        forgePity: nextPity,
      },
      succeeded: false,
    };
  }

  const nextLevel = item.enhanceLevel + 1;
  const subStats = item.subStats.map((s) => ({ ...s }));
  let upgradedSubStat: string | undefined;

  // Every 3 levels (+3, +6, +9, +12, +15), upgrade an existing substat or unlock up to 3
  if (nextLevel % 3 === 0) {
    const maxSubs = item.rarity === 'LEGENDARY' ? 3 : item.rarity === 'EPIC' ? 3 : 2;
    if (subStats.length < maxSubs) {
      const available = ALL_SUBSTATS.filter((k) => !subStats.some((s) => s.stat === k));
      const pick = available[Math.floor(Math.random() * available.length)] ?? 'ATK_PCT';
      const val = pick === 'CRIT_DMG' ? 0.065 : 0.035;
      subStats.push({ stat: pick, value: val });
      upgradedSubStat = `Unlocked ${pick}`;
    } else if (subStats.length > 0) {
      const target = subStats[Math.floor(Math.random() * subStats.length)];
      const bump = target.stat === 'CRIT_DMG' ? 0.045 : 0.022;
      target.value = Math.round((target.value + bump) * 1000) / 1000;
      upgradedSubStat = `Boosted ${target.stat}`;
    }
  }

  return {
    updated: {
      ...item,
      enhanceLevel: nextLevel,
      forgePity: 0,
      subStats,
    },
    succeeded: true,
    upgradedSubStat,
  };
}

export interface ReforgeCost {
  eligible: boolean;
  reason?: string;
  gold: number;
  forgeStones: number;
  starIronIngots: number;
  astralAnvilCores: number;
}

/**
 * Endgame Substat Reforge Cost (Epic & Legendary Equipment):
 * - Allows rerolling substats without losing enhanceLevel (+0..+15) or earned upgrade rolls!
 * - Optional Lock-1-Substat keeps your favorite roll intact for +1 Astral Anvil Core & +50% Gold.
 */
export function getReforgeCost(
  item: EquipmentInstance,
  lockedIndex: number | null = null,
): ReforgeCost {
  if (item.rarity !== 'EPIC' && item.rarity !== 'LEGENDARY') {
    return {
      eligible: false,
      reason: 'Only Epic & Legendary gear can be Reforged.',
      gold: 0,
      forgeStones: 0,
      starIronIngots: 0,
      astralAnvilCores: 0,
    };
  }
  const hasLock =
    lockedIndex !== null && lockedIndex >= 0 && lockedIndex < item.subStats.length;
  const isLeg = item.rarity === 'LEGENDARY';
  const baseGold = isLeg ? 5000 : 2500;
  return {
    eligible: true,
    gold: hasLock ? Math.round(baseGold * 1.5) : baseGold,
    forgeStones: isLeg ? 5 : 3,
    starIronIngots: isLeg ? 2 : 1,
    astralAnvilCores: (isLeg ? 2 : 1) + (hasLock ? 1 : 0),
  };
}

/**
 * Generates a fresh set of non-duplicate substats for an EPIC or LEGENDARY item,
 * optionally preserving 1 locked substat line and redistributing the item's
 * earned enhancement bonus rolls (+3/+6/+9/+12/+15) cleanly across unlocked lines.
 */
export function rollReforgedSubStats(
  item: EquipmentInstance,
  lockedIndex: number | null = null,
): EquipmentInstance['subStats'] {
  const maxSubs = item.rarity === 'LEGENDARY' ? 3 : 3;
  const targetCount = Math.min(
    maxSubs,
    Math.max(item.subStats.length, item.rarity === 'LEGENDARY' ? 3 : 2),
  );
  const validLock =
    lockedIndex !== null && lockedIndex >= 0 && lockedIndex < item.subStats.length
      ? lockedIndex
      : null;

  const result: Array<{ stat: SubStatKey; value: number }> = [];
  const used = new Set<SubStatKey>();

  if (validLock !== null) {
    const locked = item.subStats[validLock];
    used.add(locked.stat);
  }

  const baseScale = item.rarity === 'LEGENDARY' ? 1.18 : 1.0;

  for (let i = 0; i < targetCount; i++) {
    if (validLock !== null && i === validLock) {
      result.push({ ...item.subStats[validLock] });
      continue;
    }
    const pool = ALL_SUBSTATS.filter((k) => !used.has(k));
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? 'ATK_PCT';
    used.add(pick);
    const baseMin = pick === 'CRIT_DMG' ? 0.055 : 0.028;
    const baseMax = pick === 'CRIT_DMG' ? 0.085 : 0.046;
    const rolled = (baseMin + Math.random() * (baseMax - baseMin)) * baseScale;
    result.push({
      stat: pick,
      value: Math.round(rolled * 1000) / 1000,
    });
  }

  // Redistribute earned +3/+6/+9/+12/+15 substat upgrade rolls onto unlocked lines
  // (accounting for any extra lines already unlocked at +3 on Epic items)
  const initialBaseLines = item.rarity === 'LEGENDARY' ? 3 : 2;
  const unlockStepsConsumed = Math.max(0, targetCount - initialBaseLines);
  const totalEnhanceProcs = Math.max(
    0,
    Math.floor(item.enhanceLevel / 3) - unlockStepsConsumed,
  );
  const unlockedIndices = result
    .map((_, idx) => idx)
    .filter((idx) => idx !== validLock);

  if (unlockedIndices.length > 0) {
    // If a substat was locked, keep roughly proportional rolls on the unlocked pool
    const procsToApply =
      validLock !== null ? Math.max(1, Math.ceil(totalEnhanceProcs * 0.7)) : totalEnhanceProcs;
    for (let r = 0; r < procsToApply; r++) {
      const idx = unlockedIndices[Math.floor(Math.random() * unlockedIndices.length)];
      const entry = result[idx];
      const bump = entry.stat === 'CRIT_DMG' ? 0.045 : 0.022;
      entry.value = Math.round((entry.value + bump) * 1000) / 1000;
    }
  }

  return result;
}
