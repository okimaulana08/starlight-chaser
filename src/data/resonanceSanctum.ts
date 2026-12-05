import type { OwnedHeroState } from '../types/game';

export const SANCTUM_BASE_SLOTS = 4;
export const SANCTUM_MAX_SLOTS = 12;

export interface SanctumSnapshot {
  /** Top 4 highest natural-level owned heroes driving the Sanctum Resonance Level */
  pillarHeroIds: string[];
  /** Lowest natural level among the Top 4 Pillars (or lowest owned if < 4 heroes) */
  sanctumLevel: number;
  /** Currently synced non-pillar hero IDs */
  syncedHeroIds: string[];
  /** Total unlocked slot capacity (base 4 + bonus campaign slots + purchased slots, capped at 12) */
  totalSlots: number;
}

export function computeSanctumSlotCapacity(
  purchasedSlots = SANCTUM_BASE_SLOTS,
  clearedStages: string[] = [],
): number {
  let bonus = 0;
  if (clearedStages.includes('stage_3_12')) bonus += 1;
  if (clearedStages.includes('stage_6_12')) bonus += 1;
  return Math.min(SANCTUM_MAX_SLOTS, Math.max(SANCTUM_BASE_SLOTS, purchasedSlots) + bonus);
}

export function getSanctumUnlockSlotCost(currentPurchasedSlots: number): {
  gold: number;
  starCores: number;
} | null {
  if (currentPurchasedSlots >= SANCTUM_MAX_SLOTS) return null;
  const step = Math.max(1, currentPurchasedSlots - SANCTUM_BASE_SLOTS + 1);
  return {
    gold: 6000 + step * 4500,
    starCores: 2 + step,
  };
}

export function computeResonanceSanctum(
  roster: Record<string, OwnedHeroState> | undefined,
  syncedHeroIds: string[] = [],
  purchasedSlots = SANCTUM_BASE_SLOTS,
  clearedStages: string[] = [],
): SanctumSnapshot {
  const totalSlots = computeSanctumSlotCapacity(purchasedSlots, clearedStages);
  if (!roster) {
    return { pillarHeroIds: [], sanctumLevel: 1, syncedHeroIds: [], totalSlots };
  }
  const owned = Object.values(roster).sort(
    (a, b) => b.level - a.level || b.awakening - a.awakening || a.heroId.localeCompare(b.heroId),
  );
  const pillars = owned.slice(0, 4);
  const pillarHeroIds = pillars.map((h) => h.heroId);
  const sanctumLevel = pillars.length > 0 ? pillars[pillars.length - 1].level : 1;

  const validSynced = syncedHeroIds
    .filter((id) => Boolean(roster[id]) && !pillarHeroIds.includes(id))
    .slice(0, totalSlots);

  return {
    pillarHeroIds,
    sanctumLevel,
    syncedHeroIds: validSynced,
    totalSlots,
  };
}

/**
 * Resolves a hero's effective combat & stat level (natural level vs Resonance Sanctum sync level).
 */
export function resolveEffectiveHeroLevel(
  owned: OwnedHeroState,
  roster?: Record<string, OwnedHeroState>,
  sanctumSyncedHeroIds?: string[],
): { effectiveLevel: number; isSynced: boolean; sanctumLevel: number } {
  if (!roster || !sanctumSyncedHeroIds || !sanctumSyncedHeroIds.includes(owned.heroId)) {
    return { effectiveLevel: owned.level, isSynced: false, sanctumLevel: owned.level };
  }
  const snap = computeResonanceSanctum(roster, sanctumSyncedHeroIds);
  if (snap.syncedHeroIds.includes(owned.heroId) && snap.sanctumLevel > owned.level) {
    return {
      effectiveLevel: Math.min(100, snap.sanctumLevel),
      isSynced: true,
      sanctumLevel: snap.sanctumLevel,
    };
  }
  return { effectiveLevel: owned.level, isSynced: false, sanctumLevel: snap.sanctumLevel };
}
