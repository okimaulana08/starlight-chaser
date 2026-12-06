import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DAILY_ACTIVITY_MILESTONES,
  DAILY_COMMISSIONS,
  PERMANENT_COMMISSIONS,
  WEEKLY_ACTIVITY_MILESTONES,
  WEEKLY_COMMISSIONS,
  computeDailyActivityPoints,
  computeWeeklyActivityPoints,
  getCurrentWeekKey,
  type CommissionReward,
} from '../data/commissions';
import {
  STARFALL_CHECKIN_DAYS,
  resolveCheckInStatus,
  type CheckInDayDef,
} from '../data/checkIn';
import {
  WEEKLY_LABYRINTH_MILESTONES,
  generateLabyrinthRun,
  rollBlessingChoices,
} from '../data/labyrinth';
import {
  DAILY_RAID_ATTEMPTS,
  RAID_MEDAL_SHOP_OFFERS,
  WEEKLY_RAID_LADDER_REWARDS,
  WEEKLY_RAID_MILESTONES,
} from '../data/worldBoss';
import { HERO_TRIAL_FIRST_CLEAR_CRYSTALS } from '../data/heroTrial';
import {
  COLOSSEUM_BASE_RATING,
  COLOSSEUM_SHOP_OFFERS,
  COLOSSEUM_TIERS,
  DAILY_COLOSSEUM_TICKETS,
} from '../data/colosseum';
import {
  MAX_CONSTELLATION_LEVEL,
  getConstellationNodeCost,
} from '../data/constellations';
import {
  ARMAMENT_ROMAN,
  MAX_ARMAMENT_RANK,
  getArmamentUpgradeCost,
  getHeroArmamentDef,
} from '../data/astralArmaments';
import {
  getElevationRequirement,
} from '../data/elevationAndLinks';
import {
  SANCTUM_BASE_SLOTS,
  SANCTUM_MAX_SLOTS,
  computeResonanceSanctum,
  getSanctumUnlockSlotCost,
  resolveEffectiveHeroLevel,
} from '../data/resonanceSanctum';
import {
  MAX_SKILL_LEVEL,
  SKILL_MOD_UNLOCK_LEVEL,
  getHeroSkillLevels,
  getHeroSkillMods,
  getMaxSkillLevelForAwakening,
  getSkillEvolutionMods,
  getSkillUpgradeCost,
} from '../data/skillMastery';
import {
  STAR_KEYSTONE_MAP,
  STAR_STAT_CORE_MAP,
  getStarCoreImprintCost,
  getStarCoreSocketUnlockStatus,
  type StarCoreSocketKey,
} from '../data/starCores';
import {
  DAILY_DUNGEON_FREE_ENTRIES,
  buildDungeonStageDef,
  getDungeonTierStarKey,
} from '../data/dungeons';
import { createStarterEquipment, generateEquipment } from '../data/equipment';
import { HERO_MAP } from '../data/heroes';
import {
  SHOP_OFFERS,
  getAwakeningCost,
  getExpToNextLevel,
  getHeroLevelCap,
  getLevelUpCost,
  getRegionChestReward,
  getStageCombatHeroExp,
  getTranscendenceCost,
  type RegionChestRewardDef,
} from '../data/materials';
import {
  MAX_PET_LEVEL,
  MAX_PET_RANK,
  PET_MAP,
  getPetLevelUpCost,
} from '../data/pets';
import { RELIC_MAP } from '../data/relics';
import {
  encodeRegionChestKey,
  getCampaignStageById,
  getStagesByRegion,
} from '../data/stages';
import { computeHeroStats } from '../engine/CombatMath';
import {
  enhanceEquipmentItem,
  getEnhanceCost,
  getReforgeCost,
  getSalvageYield,
  rollReforgedSubStats,
} from '../systems/ForgeSystem';
import { executeGachaPulls, isURBanner } from '../systems/GachaSystem';
import type {
  AutoSalvageRarity,
  BannerDef,
  CampaignDifficulty,
  CombatLootSummary,
  DroppedRelicSummary,
  DungeonId,
  DungeonTierNumber,
  EquipmentInstance,
  EquipmentRarity,
  EquipmentSetId,
  EquipmentSlot,
  EquipmentSubStat,
  Faction,
  GachaHistoryEntry,
  GachaPullResult,
  GearLoadoutPreset,
  HeroBattleExpResult,
  OwnedHeroState,
  PartyPreset,
  PlayerSaveState,
  SkillModBranch,
  SkillSlotKey,
  StarKeystoneId,
  StarStatCoreId,
} from '../types/game';

export interface CodexMilestone {
  threshold: number;
  crystals: number;
  label: string;
}

export const CODEX_MILESTONES: CodexMilestone[] = [
  { threshold: 5, crystals: 120, label: 'Starlight Initiate (+1% ATK / +1% HP)' },
  { threshold: 10, crystals: 180, label: 'Lore Chronicler (+2% ATK / +2% HP)' },
  { threshold: 15, crystals: 280, label: 'Pillar Archivist (+3% ATK / +3% HP)' },
  { threshold: 20, crystals: 420, label: 'Shattered Sky Master (+4% ATK / +4% HP)' },
  { threshold: 30, crystals: 600, label: 'Aetheria Grand Sage (+6% ATK / +6% HP)' },
  { threshold: 40, crystals: 900, label: 'Complete Starfall Archive (+8% ATK / +8% HP)' },
];

export const DAILY_SUPPLY_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 hours
export const DAILY_CAMPAIGN_FREE_SWEEPS = 8;
export const STARTER_SWEEP_TICKETS = 5;
export const SHOP_RESTOCK_GOLD_COST = 18000;
export const MAX_DAILY_SHOP_RESTOCKS = 1;
export const MAX_RELIC_RANK = 5;

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function createOwnedHero(heroId: string, level = 1): OwnedHeroState {
  return {
    heroId,
    level,
    exp: 0,
    awakening: 0,
    constellation: 0,
    shards: 0,
    bondLevel: 1,
    equippedRelicId: null,
    equippedGear: {
      WEAPON: null,
      ARMOR: null,
      ACCESSORY: null,
      EMBLEM: null,
    },
  };
}

export function buildDefaultSaveState(): PlayerSaveState {
  const starterGear = createStarterEquipment();

  // Balanced clean starter state: 5 starter Chasers (Lv.8 ★0), ZERO free SSR Relics!
  // Relics are truly earned from Mini-Boss/Boss drops (Stage 1-4 guaranteed first Relic!) & Relic Vault.
  const vaelen = createOwnedHero('vaelen', 8);
  vaelen.equippedGear.WEAPON = 'starter_eq_1';

  const garrick = createOwnedHero('garrick', 8);
  garrick.equippedGear.ARMOR = 'starter_eq_2';
  garrick.equippedGear.EMBLEM = 'starter_eq_6';

  const clara = createOwnedHero('clara', 8);
  clara.equippedGear.ACCESSORY = 'starter_eq_3';

  const kael = createOwnedHero('kael', 8);
  const nyx = createOwnedHero('nyx', 8);
  nyx.equippedGear.EMBLEM = 'starter_eq_4';
  nyx.equippedGear.WEAPON = 'starter_eq_5';

  const fixedGear = starterGear.map((g) =>
    g.uid === 'starter_eq_1' ? { ...g, equippedHeroId: 'vaelen' } : g,
  );

  const defaultSquad: [string, string, string, string] = ['garrick', 'vaelen', 'nyx', 'clara'];
  const preset2Squad: [string, string, string, string] = ['garrick', 'vaelen', 'kael', 'clara'];
  const preset3Squad: [string, string, string, string] = ['vaelen', 'nyx', 'kael', 'clara'];

  const partyPresets: [PartyPreset, PartyPreset, PartyPreset] = [
    { id: 'preset_1', name: 'Vanguard', heroIds: [...defaultSquad] as [string, string, string, string], petId: null },
    { id: 'preset_2', name: 'Boss Raid', heroIds: preset2Squad, petId: null },
    { id: 'preset_3', name: 'Farm Squad', heroIds: preset3Squad, petId: null },
  ];

  return {
    commanderName: 'Chaser Commander',
    favoriteHeroId: 'vaelen',
    gold: 3500,
    starlightCrystals: 1600, // 10x starter gacha pulls
    starDust: 30,
    starlightTokens: 0,
    expPotions: 8,
    forgeStones: 10,
    starIronIngots: 0,
    astralAnvilCores: 0,
    starCores: 0,
    relicFragments: 0,
    factionEssences: {
      SOLARIS: 2,
      ASTRAL: 2,
      VERDANT: 2,
      ASHEN: 2,
    },
    bondGifts: 3,
    pityCounterUR: 0,
    pityCounterHero: 0,
    pityCounterRelic: 0,
    pityCounterPet: 0,
    guaranteedFeaturedUR: false,
    guaranteedFeaturedHero: false,
    guaranteedFeaturedRelic: false,
    guaranteedFeaturedPet: false,
    squadIds: defaultSquad,
    partyPresets,
    activePresetIndex: 0,
    roster: {
      vaelen,
      garrick,
      clara,
      kael,
      nyx,
    },
    ownedRelics: [],
    relicRanks: {},
    ownedPets: {},
    activePetId: null,
    equipmentInventory: fixedGear,
    unlockedCodexIds: ['vaelen', 'garrick', 'clara', 'kael', 'nyx'],
    claimedCodexMilestones: [],
    claimedRegionChests: [],
    clearedStages: [],
    selectedStageId: 'stage_1_1',
    selectedDifficulty: 'NORMAL',
    shopPurchases: {},
    shopResetDay: getTodayKey(),
    shopRestocksUsedToday: 0,
    lastDailySupplyAt: 0,
    dungeonTickets: 2,
    dungeonEntriesUsed: {},
    dungeonResetDay: getTodayKey(),
    dungeonBestStars: {},
    sweepTickets: STARTER_SWEEP_TICKETS,
    campaignSweepsUsedToday: 0,
    campaignSweepResetDay: getTodayKey(),
    spireHighestFloor: 0,
    spireLastSweepDay: '',
    commissionResetDay: getTodayKey(),
    dailyCommissionProgress: {},
    claimedDailyCommissions: [],
    claimedActivityMilestones: [],
    weeklyCommissionResetKey: getCurrentWeekKey(),
    weeklyCommissionProgress: {},
    claimedWeeklyCommissions: [],
    claimedWeeklyMilestones: [],
    claimedPermanentCommissions: [],
    checkInCycle: 1,
    checkInClaimedDays: [],
    checkInLastClaimDate: '',
    raidWeekKey: getCurrentWeekKey(),
    raidBestScoreByBoss: {},
    raidWeeklyBestScore: 0,
    raidAttemptsUsedToday: 0,
    raidAttemptsResetDay: getTodayKey(),
    claimedRaidMilestones: [],
    raidMedals: 0,
    raidShopWeekKey: getCurrentWeekKey(),
    raidShopPurchases: {},
    claimedRaidLadderRanks: [],
    gearLoadouts: [],
    gachaHistory: [],
    clearedHeroTrials: [],
    autoSalvageDungeonMaxRarity: 'NONE',
    labyrinthWeekKey: getCurrentWeekKey(),
    labyrinthRun: null,
    labyrinthWeeklyClears: 0,
    claimedLabyrinthMilestones: [],
    colosseumWeekKey: getCurrentWeekKey(),
    colosseumRating: COLOSSEUM_BASE_RATING,
    colosseumWins: 0,
    colosseumLosses: 0,
    colosseumStreak: 0,
    colosseumMatchesUsedToday: 0,
    colosseumResetDay: getTodayKey(),
    colosseumCoins: 0,
    colosseumDefensePresetIndex: 0,
    colosseumClaimedTiers: [],
    colosseumShopWeekKey: getCurrentWeekKey(),
    colosseumShopPurchases: {},
    colosseumRefreshSeed: 1,
    commanderAvatarHeroId: 'vaelen',
    commanderFrameId: 'frame_dawnlight',
    commanderTitleId: 'title_chaser',
    sanctumSyncedHeroIds: [],
    sanctumUnlockedSlots: SANCTUM_BASE_SLOTS,
    lifetimeLinkBursts: 0,
    lastManualSaveAt: 0,
  };
}

interface PlayerStore extends PlayerSaveState {
  setCommanderName: (name: string) => void;
  setCommanderAvatar: (heroId: string) => void;
  setCommanderFrame: (frameId: string) => void;
  setCommanderTitle: (titleId: string) => void;
  setFavoriteHero: (heroId: string) => void;
  setSelectedStage: (stageId: string) => void;
  setSelectedDifficulty: (difficulty: CampaignDifficulty) => void;
  getDungeonEntriesLeft: (dungeonId: DungeonId) => {
    freeLeft: number;
    tickets: number;
    canEnter: boolean;
  };
  getCampaignSweepsLeft: () => {
    freeLeft: number;
    maxFree: number;
    tickets: number;
    totalAvailable: number;
    canSweep: boolean;
  };
  sweepDungeonTier: (
    dungeonId: DungeonId,
    tier: DungeonTierNumber,
    opts?: { faction?: Faction; setId?: EquipmentSetId },
  ) => { ok: boolean; message: string; summary?: CombatLootSummary };
  sweepDungeonMulti: (
    dungeonId: DungeonId,
    tier: DungeonTierNumber,
    count: number,
    opts?: { faction?: Faction; setId?: EquipmentSetId },
  ) => { ok: boolean; count: number; message: string; summary?: CombatLootSummary };
  sweepCampaignStage: (
    stageId: string,
    count?: 1 | 5,
  ) => {
    ok: boolean;
    count: number;
    freeUsed?: number;
    ticketsUsed?: number;
    message: string;
    summary?: CombatLootSummary;
  };
  selectPreset: (presetIndex: 0 | 1 | 2) => void;
  renamePreset: (presetIndex: 0 | 1 | 2, name: string) => void;
  setSquadSlot: (slotIndex: number, heroId: string) => void;
  setPresetSlot: (presetIndex: 0 | 1 | 2, slotIndex: number, heroId: string) => void;
  swapPresetSlots: (presetIndex: 0 | 1 | 2, slotA: number, slotB: number) => void;
  autoFillPreset: (presetIndex: 0 | 1 | 2) => void;
  levelUpHero: (heroId: string, levels?: number) => { ok: boolean; message?: string };
  awakenHero: (heroId: string) => { ok: boolean; message?: string };
  upgradeConstellation: (
    heroId: string,
  ) => { ok: boolean; newLevel?: number; message: string };
  transcendHero: (heroId: string) => { ok: boolean; message: string };
  toggleHeroTranscendedVisual: (heroId: string) => void;
  upgradeHeroSkill: (
    heroId: string,
    slot: SkillSlotKey,
  ) => { ok: boolean; newLevel?: number; message: string };
  setHeroSkillMod: (
    heroId: string,
    slot: 's1' | 's2' | 'ult',
    branch: SkillModBranch,
  ) => { ok: boolean; message: string };
  toggleSanctumHero: (heroId: string) => { ok: boolean; synced?: boolean; message: string };
  unlockSanctumSlot: () => { ok: boolean; totalSlots?: number; message: string };
  imprintStarCore: (
    heroId: string,
    socket: StarCoreSocketKey,
    coreId: StarStatCoreId | StarKeystoneId | null,
  ) => { ok: boolean; message: string };
  upgradeHeroArmament: (heroId: string) => { ok: boolean; newRank?: number; message: string };
  elevateHeroRarity: (heroId: string) => { ok: boolean; newTier?: 'SR' | 'SSR'; message: string };
  equipPet: (petId: string | null) => void;
  levelUpPet: (petId: string, levels?: number) => { ok: boolean; message: string };
  giveBondGift: (heroId: string) => boolean;
  equipRelic: (heroId: string, relicId: string | null) => void;
  equipGear: (heroId: string, slot: EquipmentSlot, uid: string | null) => void;
  toggleGearLock: (uid: string) => void;
  saveGearLoadout: (name: string, heroId: string) => { ok: boolean; message: string };
  applyGearLoadout: (loadoutId: string, heroId: string) => { ok: boolean; message: string };
  deleteGearLoadout: (loadoutId: string) => void;
  setAutoSalvageDungeonMaxRarity: (rarity: AutoSalvageRarity) => void;
  autoEquipBestGear: (heroId: string) => {
    ok: boolean;
    changedSlots: number;
    powerBefore: number;
    powerAfter: number;
    message: string;
  };
  batchSalvageGear: (maxRarity: 'COMMON' | 'RARE' | 'EPIC') => {
    ok: boolean;
    count: number;
    gold: number;
    forgeStones: number;
    starIronIngots: number;
    astralAnvilCores: number;
    message: string;
  };
  enhanceGear: (uid: string) => { ok: boolean; succeeded: boolean; message: string };
  rollGearReforge: (
    uid: string,
    lockedIndex?: number | null,
  ) => {
    ok: boolean;
    message: string;
    candidateSubStats?: EquipmentSubStat[];
  };
  applyGearReforge: (
    uid: string,
    nextSubStats: EquipmentSubStat[],
  ) => { ok: boolean; message: string };
  salvageGear: (uid: string) => void;
  buyShopItem: (offerId: string) => { ok: boolean; message: string; droppedGear?: EquipmentInstance };
  buyHeroShards: (heroId: string) => { ok: boolean; message: string };
  restockShop: () => { ok: boolean; message: string };
  pullBanner: (
    banner: BannerDef,
    count: 1 | 10,
  ) => { ok: boolean; error?: string; results: GachaPullResult[] };
  sparkExchange: (kind: 'HERO' | 'RELIC' | 'PET', id: string) => boolean;
  claimCodexMilestone: (threshold: number) => boolean;
  claimAllCodexMilestones: () => { ok: boolean; count: number; totalCrystals: number; message: string };
  claimRegionChest: (
    regionId: string,
    difficulty?: CampaignDifficulty,
  ) => {
    ok: boolean;
    message: string;
    reward?: RegionChestRewardDef;
    droppedGear?: EquipmentInstance;
  };
  recordDefeatedEnemies: (enemyIds: string[]) => void;
  applyCombatRewards: (summary: CombatLootSummary) => void;
  claimDailySupply: () => { ok: boolean; message: string };
  sweepSpireDaily: () => {
    ok: boolean;
    message: string;
    rewards?: {
      gold: number;
      crystals: number;
      expPotions: number;
      forgeStones: number;
      starCores: number;
      relicFragments: number;
      astralAnvilCores?: number;
    };
  };
  claimDailyCommission: (id: string) => { ok: boolean; message: string };
  claimActivityMilestone: (points: number) => { ok: boolean; message: string };
  claimWeeklyCommission: (id: string) => { ok: boolean; message: string };
  claimWeeklyActivityMilestone: (points: number) => { ok: boolean; message: string };
  claimPermanentCommission: (id: string) => { ok: boolean; message: string };
  claimAllCommissions: () => { ok: boolean; count: number; message: string };
  getClaimableCommissionsCount: () => number;
  getCheckInStatus: () => {
    activeCycle: number;
    claimedInCycle: number[];
    claimedToday: boolean;
    nextClaimableDay: number | null;
    canClaimToday: boolean;
  };
  claimDailyCheckIn: () => {
    ok: boolean;
    message: string;
    dayDef?: CheckInDayDef;
    droppedGear?: EquipmentInstance;
  };
  getRaidAttemptsLeft: () => { left: number; max: number };
  claimRaidMilestone: (score: number) => { ok: boolean; message: string };
  claimAllRaidMilestones: () => { ok: boolean; count: number; message: string };
  buyRaidShopItem: (offerId: string) => { ok: boolean; message: string; droppedGear?: EquipmentInstance };
  claimRaidLadderReward: (rankCap: number) => { ok: boolean; message: string };
  startOrResetLabyrinthRun: (squadPower: number) => void;
  resolveLabyrinthNonCombatNode: (
    nodeId: string,
    restChoice?: 'HEAL' | 'REVIVE',
  ) => { ok: boolean; message: string };
  pickLabyrinthBlessing: (blessingId: string) => { ok: boolean; message: string };
  claimLabyrinthMilestone: (clears: number) => { ok: boolean; message: string };
  claimAllLabyrinthMilestones: () => { ok: boolean; count: number; message: string };
  getColosseumTicketsLeft: () => { left: number; max: number };
  setColosseumDefensePreset: (presetIndex: 0 | 1 | 2) => void;
  refreshColosseumRivals: () => void;
  claimColosseumTierReward: (tierId: string) => { ok: boolean; message: string };
  buyColosseumShopItem: (offerId: string) => {
    ok: boolean;
    message: string;
    droppedGear?: EquipmentInstance;
  };
  getEndgameNotificationCount: () => number;
  resetSave: () => void;
}

function addRelicToState(
  ownedRelics: string[],
  relicRanks: Record<string, number>,
  unlockedCodexIds: string[],
  relicFragments: number,
  relicId: string,
): {
  ownedRelics: string[];
  relicRanks: Record<string, number>;
  unlockedCodexIds: string[];
  relicFragments: number;
  isNew: boolean;
  newRank: number;
  bonusFragments: number;
} {
  const nextCodex = unlockedCodexIds.includes(relicId)
    ? unlockedCodexIds
    : [...unlockedCodexIds, relicId];

  if (!ownedRelics.includes(relicId)) {
    return {
      ownedRelics: [...ownedRelics, relicId],
      relicRanks: { ...relicRanks, [relicId]: 1 },
      unlockedCodexIds: nextCodex,
      relicFragments,
      isNew: true,
      newRank: 1,
      bonusFragments: 0,
    };
  }

  const curRank = relicRanks[relicId] ?? 1;
  if (curRank < MAX_RELIC_RANK) {
    return {
      ownedRelics,
      relicRanks: { ...relicRanks, [relicId]: curRank + 1 },
      unlockedCodexIds: nextCodex,
      relicFragments,
      isNew: false,
      newRank: curRank + 1,
      bonusFragments: 0,
    };
  }

  const bonusFrags = RELIC_MAP[relicId]?.tier === 'SSR' ? 20 : RELIC_MAP[relicId]?.tier === 'SR' ? 10 : 5;
  return {
    ownedRelics,
    relicRanks,
    unlockedCodexIds: nextCodex,
    relicFragments: relicFragments + bonusFrags,
    isNew: false,
    newRank: MAX_RELIC_RANK,
    bonusFragments: bonusFrags,
  };
}

function applyCommissionReward(
  state: PlayerSaveState,
  reward: CommissionReward,
): Partial<PlayerSaveState> {
  const patch: Partial<PlayerSaveState> = {};
  if (reward.gold) patch.gold = state.gold + reward.gold;
  if (reward.crystals) patch.starlightCrystals = state.starlightCrystals + reward.crystals;
  if (reward.expPotions) patch.expPotions = state.expPotions + reward.expPotions;
  if (reward.forgeStones) patch.forgeStones = state.forgeStones + reward.forgeStones;
  if (reward.starIronIngots) patch.starIronIngots = state.starIronIngots + reward.starIronIngots;
  if (reward.astralAnvilCores) {
    patch.astralAnvilCores = state.astralAnvilCores + reward.astralAnvilCores;
  }
  if (reward.starCores) patch.starCores = state.starCores + reward.starCores;
  if (reward.relicFragments) patch.relicFragments = state.relicFragments + reward.relicFragments;
  if (reward.bondGifts) patch.bondGifts = state.bondGifts + reward.bondGifts;
  if (reward.dungeonTickets) patch.dungeonTickets = (state.dungeonTickets ?? 0) + reward.dungeonTickets;
  if (reward.sweepTickets) {
    patch.sweepTickets = (state.sweepTickets ?? STARTER_SWEEP_TICKETS) + reward.sweepTickets;
  }
  if (reward.gearCrateRarity) {
    const gear = generateEquipment({ rarity: reward.gearCrateRarity });
    patch.equipmentInventory = [gear, ...state.equipmentInventory];
  }
  return patch;
}

function bumpDailyProgress(
  state: PlayerSaveState,
  increments: Record<string, number>,
): Pick<
  PlayerSaveState,
  'commissionResetDay' | 'dailyCommissionProgress' | 'claimedDailyCommissions' | 'claimedActivityMilestones'
> {
  const today = getTodayKey();
  const sameDay = state.commissionResetDay === today;
  const progress: Record<string, number> = sameDay ? { ...(state.dailyCommissionProgress ?? {}) } : {};
  const claimedDaily = sameDay ? [...(state.claimedDailyCommissions ?? [])] : [];
  const claimedMilestones = sameDay ? [...(state.claimedActivityMilestones ?? [])] : [];
  for (const [k, delta] of Object.entries(increments)) {
    if (delta > 0) {
      progress[k] = (progress[k] ?? 0) + delta;
    }
  }
  return {
    commissionResetDay: today,
    dailyCommissionProgress: progress,
    claimedDailyCommissions: claimedDaily,
    claimedActivityMilestones: claimedMilestones,
  };
}

function bumpWeeklyProgress(
  state: PlayerSaveState,
  increments: Record<string, number>,
): Pick<
  PlayerSaveState,
  | 'weeklyCommissionResetKey'
  | 'weeklyCommissionProgress'
  | 'claimedWeeklyCommissions'
  | 'claimedWeeklyMilestones'
> {
  const weekKey = getCurrentWeekKey();
  const sameWeek = state.weeklyCommissionResetKey === weekKey;
  const progress: Record<string, number> = sameWeek
    ? { ...(state.weeklyCommissionProgress ?? {}) }
    : {};
  const claimedWeekly = sameWeek ? [...(state.claimedWeeklyCommissions ?? [])] : [];
  const claimedMilestones = sameWeek ? [...(state.claimedWeeklyMilestones ?? [])] : [];
  for (const [k, delta] of Object.entries(increments)) {
    if (delta > 0) {
      progress[k] = (progress[k] ?? 0) + delta;
    }
  }
  return {
    weeklyCommissionResetKey: weekKey,
    weeklyCommissionProgress: progress,
    claimedWeeklyCommissions: claimedWeekly,
    claimedWeeklyMilestones: claimedMilestones,
  };
}

export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set, get) => ({
      ...buildDefaultSaveState(),

      setCommanderName: (name) => {
        const trimmed = name.trim().slice(0, 24);
        if (trimmed) set({ commanderName: trimmed });
      },

      setCommanderAvatar: (heroId) => {
        if (get().roster[heroId]) {
          set({ commanderAvatarHeroId: heroId });
        }
      },

      setCommanderFrame: (frameId) => {
        if (frameId) set({ commanderFrameId: frameId });
      },

      setCommanderTitle: (titleId) => {
        if (titleId) set({ commanderTitleId: titleId });
      },

      setFavoriteHero: (heroId) => {
        if (get().roster[heroId]) {
          set({ favoriteHeroId: heroId });
        }
      },

      setSelectedStage: (stageId) => set({ selectedStageId: stageId }),
      setSelectedDifficulty: (difficulty) => set({ selectedDifficulty: difficulty }),

      getDungeonEntriesLeft: (dungeonId) => {
        const state = get();
        const today = getTodayKey();
        const usedMap = state.dungeonResetDay === today ? (state.dungeonEntriesUsed ?? {}) : {};
        const used = usedMap[dungeonId] ?? 0;
        const freeLeft = Math.max(0, DAILY_DUNGEON_FREE_ENTRIES - used);
        const tickets = state.dungeonTickets ?? 0;
        return {
          freeLeft,
          tickets,
          canEnter: freeLeft > 0 || tickets > 0,
        };
      },

      getCampaignSweepsLeft: () => {
        const state = get();
        const today = getTodayKey();
        const used =
          state.campaignSweepResetDay === today ? (state.campaignSweepsUsedToday ?? 0) : 0;
        const freeLeft = Math.max(0, DAILY_CAMPAIGN_FREE_SWEEPS - used);
        const tickets = state.sweepTickets ?? STARTER_SWEEP_TICKETS;
        const totalAvailable = freeLeft + tickets;
        return {
          freeLeft,
          maxFree: DAILY_CAMPAIGN_FREE_SWEEPS,
          tickets,
          totalAvailable,
          canSweep: totalAvailable > 0,
        };
      },

      sweepDungeonTier: (dungeonId, tier, opts) => {
        const state = get();
        const starKey = getDungeonTierStarKey(dungeonId, tier);
        const bestStars = state.dungeonBestStars?.[starKey] ?? 0;
        if (bestStars < 3) {
          return {
            ok: false,
            message: 'Clear this Tier with 3 Stars (0 hero deaths) first to unlock Quick Sweep!',
          };
        }
        const entryInfo = get().getDungeonEntriesLeft(dungeonId);
        if (!entryInfo.canEnter) {
          return {
            ok: false,
            message: 'No daily entries or Rift Tickets left! Visit Shop or wait for daily reset.',
          };
        }

        const stage = buildDungeonStageDef(dungeonId, tier, opts);
        const randBetween = ([a, b]: [number, number]) =>
          Math.round(a + Math.random() * (b - a));
        const rollWeightedRarity = (weights: Record<EquipmentRarity, number>): EquipmentRarity => {
          const entries = Object.entries(weights) as Array<[EquipmentRarity, number]>;
          const total = entries.reduce((sum, [, w]) => sum + w, 0);
          let r = Math.random() * total;
          for (const [rarity, w] of entries) {
            r -= w;
            if (r <= 0) return rarity;
          }
          return 'RARE';
        };

        const droppedEquipment: EquipmentInstance[] = [];
        for (let i = 0; i < stage.rewards.equipmentDrops; i++) {
          const rarity = rollWeightedRarity(stage.rewards.rarityWeights);
          const setId = stage.rewards.targetSetIds[0];
          droppedEquipment.push(generateEquipment({ rarity, setId }));
        }

        const essencesEarned: Partial<Record<Faction, number>> = {};
        const primaryQty = randBetween(stage.rewards.primaryEssenceQty);
        if (primaryQty > 0) {
          essencesEarned[stage.rewards.primaryEssence] = primaryQty;
        }

        const droppedRelics: DroppedRelicSummary[] = [];
        if (
          stage.rewards.relicDropPool &&
          stage.rewards.relicDropPool.length > 0 &&
          Math.random() < (stage.rewards.relicDropChance ?? 0)
        ) {
          const picked =
            stage.rewards.relicDropPool[
              Math.floor(Math.random() * stage.rewards.relicDropPool.length)
            ];
          if (picked) {
            const alreadyOwned = state.ownedRelics.includes(picked);
            const curRank = state.relicRanks[picked] ?? 0;
            const nextRank = alreadyOwned ? Math.min(MAX_RELIC_RANK, curRank + 1) : 1;
            const isMaxed = alreadyOwned && curRank >= MAX_RELIC_RANK;
            droppedRelics.push({
              relicId: picked,
              isNew: !alreadyOwned,
              newRank: nextRank,
              bonusFragments: isMaxed ? 15 : undefined,
            });
          }
        }

        const baseHeroExp = Math.round(
          getStageCombatHeroExp(
            stage.chapter,
            stage.stageNumber,
            stage.isMiniBoss,
            stage.isBossStage,
          ) * (stage.combatExpMultiplier ?? 1.0),
        );
        const heroExpResults: Record<string, HeroBattleExpResult> = {};
        const damageByHero: Record<string, number> = {};
        const healingByHero: Record<string, number> = {};

        state.squadIds.forEach((hid, idx) => {
          const own = state.roster[hid];
          if (!own) return;
          const levelCap = getHeroLevelCap(own.awakening, Boolean(own.transcended));
          const prevLevel = own.level;
          const prevExp = own.exp ?? 0;
          const expGained = Math.round(baseHeroExp * (idx === 1 ? 1.15 : 1.0));
          let curLevel = prevLevel;
          let curExp = prevExp + expGained;
          let expToNext = getExpToNextLevel(curLevel);
          while (curLevel < levelCap && curExp >= expToNext) {
            curExp -= expToNext;
            curLevel += 1;
            expToNext = getExpToNextLevel(curLevel);
          }
          const atLevelCap = curLevel >= levelCap;
          if (atLevelCap) curExp = Math.min(curExp, expToNext);

          heroExpResults[hid] = {
            heroId: hid,
            expGained,
            prevLevel,
            newLevel: curLevel,
            levelsGained: curLevel - prevLevel,
            prevExp,
            newExp: curExp,
            expToNext,
            atLevelCap,
            levelCap,
          };
          damageByHero[hid] = 0;
          healingByHero[hid] = 0;
        });

        const summary: CombatLootSummary = {
          victory: true,
          stageId: stage.id,
          stageName: `${stage.code} ${stage.name}`,
          durationSec: 0,
          damageByHero,
          healingByHero,
          heroExpResults,
          goldEarned: randBetween(stage.rewards.gold),
          crystalsEarned: 0,
          expPotionsEarned: randBetween(stage.rewards.expPotions),
          forgeStonesEarned: randBetween(stage.rewards.forgeStones),
          starIronIngotsEarned: stage.rewards.starIronIngots
            ? randBetween(stage.rewards.starIronIngots)
            : 0,
          astralAnvilCoresEarned: stage.rewards.astralAnvilCores
            ? randBetween(stage.rewards.astralAnvilCores)
            : 0,
          starCoresEarned: stage.rewards.starCores ? randBetween(stage.rewards.starCores) : 0,
          relicFragmentsEarned: stage.rewards.relicFragments
            ? randBetween(stage.rewards.relicFragments)
            : 0,
          essencesEarned,
          bondGiftsEarned: stage.rewards.bondGiftsRange
            ? randBetween(stage.rewards.bondGiftsRange)
            : 0,
          isFirstClear: false,
          isDungeon: true,
          dungeonId,
          dungeonTier: tier,
          starsEarned: 3,
          droppedEquipment,
          droppedRelics,
        };

        get().applyCombatRewards(summary);
        return { ok: true, message: `Swept ${stage.name}!`, summary };
      },

      sweepDungeonMulti: (dungeonId, tier, count, opts) => {
        const entryInfo = get().getDungeonEntriesLeft(dungeonId);
        const maxRuns = Math.min(Math.max(1, count), 5, entryInfo.freeLeft + entryInfo.tickets);
        if (maxRuns <= 0) {
          return {
            ok: false,
            count: 0,
            message: 'No daily entries or Rift Tickets left!',
          };
        }

        let aggregated: CombatLootSummary | null = null;
        let completed = 0;

        for (let i = 0; i < maxRuns; i++) {
          const single = get().sweepDungeonTier(dungeonId, tier, opts);
          if (!single.ok || !single.summary) {
            if (completed === 0) {
              return { ok: false, count: 0, message: single.message };
            }
            break;
          }
          completed += 1;
          const s = single.summary;
          if (!aggregated) {
            aggregated = {
              ...s,
              essencesEarned: { ...s.essencesEarned },
              droppedEquipment: [...s.droppedEquipment],
              droppedRelics: [...s.droppedRelics],
              heroExpResults: s.heroExpResults ? { ...s.heroExpResults } : undefined,
            };
          } else {
            aggregated.goldEarned += s.goldEarned;
            aggregated.crystalsEarned += s.crystalsEarned;
            aggregated.expPotionsEarned += s.expPotionsEarned;
            aggregated.forgeStonesEarned += s.forgeStonesEarned;
            aggregated.starIronIngotsEarned += s.starIronIngotsEarned;
            aggregated.astralAnvilCoresEarned += s.astralAnvilCoresEarned;
            aggregated.starCoresEarned += s.starCoresEarned;
            aggregated.relicFragmentsEarned += s.relicFragmentsEarned;
            aggregated.bondGiftsEarned += s.bondGiftsEarned;
            for (const [fac, qty] of Object.entries(s.essencesEarned) as Array<[Faction, number]>) {
              if (qty > 0) {
                aggregated.essencesEarned[fac] = (aggregated.essencesEarned[fac] ?? 0) + qty;
              }
            }
            aggregated.droppedEquipment.push(...s.droppedEquipment);
            aggregated.droppedRelics.push(...s.droppedRelics);
            if (aggregated.heroExpResults && s.heroExpResults) {
              for (const [hid, cur] of Object.entries(s.heroExpResults)) {
                const prev = aggregated.heroExpResults[hid];
                if (prev) {
                  aggregated.heroExpResults[hid] = {
                    ...cur,
                    prevLevel: prev.prevLevel,
                    prevExp: prev.prevExp,
                    expGained: prev.expGained + cur.expGained,
                    levelsGained: cur.newLevel - prev.prevLevel,
                  };
                } else {
                  aggregated.heroExpResults[hid] = cur;
                }
              }
            }
          }
        }

        if (!aggregated) {
          return { ok: false, count: 0, message: 'Sweep failed.' };
        }
        aggregated.stageName = `${aggregated.stageName} (×${completed} Sweep)`;
        return {
          ok: true,
          count: completed,
          message: `Completed ${completed}× Quick Sweep!`,
          summary: aggregated,
        };
      },

      sweepCampaignStage: (stageId, count = 1) => {
        const state = get();
        const stage = getCampaignStageById(stageId);
        if (!stage) return { ok: false, count: 0, message: 'Stage not found.' };
        if (!state.clearedStages.includes(stageId)) {
          return {
            ok: false,
            count: 0,
            message: `Clear ${stage.code} in battle first to unlock Quick Sweep!`,
          };
        }

        const sweepInfo = get().getCampaignSweepsLeft();
        if (!sweepInfo.canSweep) {
          return {
            ok: false,
            count: 0,
            message:
              'No Free Daily Sweeps or Sweep Tickets left! Clear Campaign stages manually for Ticket drops, claim Daily Supply, or visit Shop.',
          };
        }

        const requested = count === 5 ? 5 : 1;
        const runs = Math.min(requested, sweepInfo.totalAvailable);
        const freeUsed = Math.min(runs, sweepInfo.freeLeft);
        const ticketsUsed = Math.max(0, runs - freeUsed);
        const randBetween = ([a, b]: [number, number]) =>
          Math.round(a + Math.random() * (b - a));
        const rollWeightedRarity = (weights: Record<EquipmentRarity, number>): EquipmentRarity => {
          const entries = Object.entries(weights) as Array<[EquipmentRarity, number]>;
          const total = entries.reduce((sum, [, w]) => sum + w, 0);
          let r = Math.random() * total;
          for (const [rarity, w] of entries) {
            r -= w;
            if (r <= 0) return rarity;
          }
          return 'RARE';
        };

        let goldEarned = 0;
        let crystalsEarned = 0;
        let expPotionsEarned = 0;
        let forgeStonesEarned = 0;
        let starIronIngotsEarned = 0;
        let astralAnvilCoresEarned = 0;
        let starCoresEarned = 0;
        let relicFragmentsEarned = 0;
        let bondGiftsEarned = 0;
        const essencesEarned: Partial<Record<Faction, number>> = {};
        const droppedEquipment: EquipmentInstance[] = [];
        const droppedRelics: DroppedRelicSummary[] = [];

        // Track virtual relic ranks across multi-runs so repeat drops refine cleanly
        const virtualOwnedRelics = new Set(state.ownedRelics);
        const virtualRelicRanks: Record<string, number> = { ...state.relicRanks };

        for (let r = 0; r < runs; r++) {
          goldEarned += randBetween(stage.rewards.gold);
          crystalsEarned += stage.repeatCrystals ?? 0; // Crystals are First-Clear only (no infinite repeat farming)
          expPotionsEarned += randBetween(stage.rewards.expPotions);
          forgeStonesEarned += randBetween(stage.rewards.forgeStones);
          if (stage.rewards.starIronIngots) starIronIngotsEarned += randBetween(stage.rewards.starIronIngots);
          if (stage.rewards.astralAnvilCores) astralAnvilCoresEarned += randBetween(stage.rewards.astralAnvilCores);
          if (stage.rewards.starCores) starCoresEarned += randBetween(stage.rewards.starCores);
          if (stage.rewards.relicFragments) relicFragmentsEarned += randBetween(stage.rewards.relicFragments);

          bondGiftsEarned += stage.rewards.bondGiftsRange
            ? randBetween(stage.rewards.bondGiftsRange)
            : stage.isBossStage
              ? 2
              : stage.isMiniBoss || Math.random() < 0.35
                ? 1
                : 0;

          const primaryQty = randBetween(stage.rewards.primaryEssenceQty);
          if (primaryQty > 0) {
            essencesEarned[stage.rewards.primaryEssence] =
              (essencesEarned[stage.rewards.primaryEssence] ?? 0) + primaryQty;
          }
          if (
            (stage.rewards.bonusRandomEssenceChance ?? 0) > 0 &&
            Math.random() < (stage.rewards.bonusRandomEssenceChance ?? 0)
          ) {
            const allFactions: Faction[] = ['SOLARIS', 'ASTRAL', 'VERDANT', 'ASHEN'];
            const others = allFactions.filter((f) => f !== stage.rewards.primaryEssence);
            const bonusFac = others[Math.floor(Math.random() * others.length)];
            essencesEarned[bonusFac] = (essencesEarned[bonusFac] ?? 0) + (stage.isBossStage ? 2 : 1);
          }

          const dropChance = stage.rewards.equipmentDropChance ?? 1.0;
          const rollCampaignGear = () => {
            const rarity = rollWeightedRarity(stage.rewards.rarityWeights);
            const setId =
              stage.rewards.targetSetIds.length > 0
                ? stage.rewards.targetSetIds[Math.floor(Math.random() * stage.rewards.targetSetIds.length)]
                : undefined;
            droppedEquipment.push(generateEquipment({ rarity, setId }));
          };
          for (let i = 0; i < stage.rewards.equipmentDrops; i++) {
            if (dropChance >= 1 || Math.random() < dropChance) {
              rollCampaignGear();
            }
          }
          if (
            (stage.rewards.bonusEquipmentDropChance ?? 0) > 0 &&
            Math.random() < (stage.rewards.bonusEquipmentDropChance ?? 0)
          ) {
            rollCampaignGear();
          }

          if (
            stage.rewards.relicDropPool &&
            stage.rewards.relicDropPool.length > 0 &&
            Math.random() < (stage.rewards.relicDropChance ?? 0)
          ) {
            const picked =
              stage.rewards.relicDropPool[Math.floor(Math.random() * stage.rewards.relicDropPool.length)];
            if (picked) {
              const alreadyOwned = virtualOwnedRelics.has(picked);
              const curRank = virtualRelicRanks[picked] ?? 0;
              const nextRank = alreadyOwned ? Math.min(MAX_RELIC_RANK, curRank + 1) : 1;
              const isMaxed = alreadyOwned && curRank >= MAX_RELIC_RANK;
              virtualOwnedRelics.add(picked);
              virtualRelicRanks[picked] = nextRank;
              droppedRelics.push({
                relicId: picked,
                isNew: !alreadyOwned,
                newRank: nextRank,
                bonusFragments: isMaxed ? 15 : undefined,
              });
            }
          }
        }

        // Squad Hero EXP across all runs
        const perRunHeroExp = Math.round(
          getStageCombatHeroExp(stage.chapter, stage.stageNumber, stage.isMiniBoss, stage.isBossStage) *
            (stage.combatExpMultiplier ?? 1.0),
        );
        const heroExpResults: Record<string, HeroBattleExpResult> = {};
        const damageByHero: Record<string, number> = {};
        const healingByHero: Record<string, number> = {};

        state.squadIds.forEach((hid, idx) => {
          const owned = state.roster[hid];
          if (!owned) return;
          const levelCap = getHeroLevelCap(owned.awakening, Boolean(owned.transcended));
          const prevLevel = owned.level;
          const prevExp = owned.exp ?? 0;
          const expGained = Math.round(perRunHeroExp * runs * (idx === 1 ? 1.15 : 1.0));
          let curLevel = prevLevel;
          let curExp = prevExp + expGained;
          let expToNext = getExpToNextLevel(curLevel);
          while (curLevel < levelCap && curExp >= expToNext) {
            curExp -= expToNext;
            curLevel += 1;
            expToNext = getExpToNextLevel(curLevel);
          }
          const atLevelCap = curLevel >= levelCap;
          if (atLevelCap) curExp = Math.min(curExp, expToNext);

          heroExpResults[hid] = {
            heroId: hid,
            expGained,
            prevLevel,
            newLevel: curLevel,
            levelsGained: curLevel - prevLevel,
            prevExp,
            newExp: curExp,
            expToNext,
            atLevelCap,
            levelCap,
          };
          damageByHero[hid] = 0;
          healingByHero[hid] = 0;
        });

        const summary: CombatLootSummary = {
          victory: true,
          stageId: stage.id,
          stageName: runs > 1 ? `${stage.code} ${stage.name} (×${runs} Sweep)` : `${stage.code} ${stage.name}`,
          difficulty: stage.difficulty,
          durationSec: 0,
          damageByHero,
          healingByHero,
          heroExpResults,
          goldEarned,
          crystalsEarned,
          expPotionsEarned,
          forgeStonesEarned,
          starIronIngotsEarned,
          astralAnvilCoresEarned,
          starCoresEarned,
          relicFragmentsEarned,
          essencesEarned,
          bondGiftsEarned,
          isFirstClear: false,
          isDungeon: false,
          starsEarned: 3,
          droppedEquipment,
          droppedRelics,
        };

        get().applyCombatRewards(summary);

        // Deduct daily free sweeps first, then Campaign Sweep Tickets
        const latest = get();
        const today = getTodayKey();
        const prevUsed =
          latest.campaignSweepResetDay === today ? (latest.campaignSweepsUsedToday ?? 0) : 0;
        const prevTickets = latest.sweepTickets ?? STARTER_SWEEP_TICKETS;
        set({
          campaignSweepResetDay: today,
          campaignSweepsUsedToday: prevUsed + freeUsed,
          sweepTickets: Math.max(0, prevTickets - ticketsUsed),
        });

        const costParts: string[] = [];
        if (freeUsed > 0) costParts.push(`${freeUsed} Free`);
        if (ticketsUsed > 0) {
          costParts.push(`${ticketsUsed} Ticket${ticketsUsed > 1 ? 's' : ''}`);
        }
        return {
          ok: true,
          count: runs,
          freeUsed,
          ticketsUsed,
          message: `Completed ${runs}× Quick Sweep on ${stage.code} (${costParts.join(' + ')})!`,
          summary,
        };
      },

      selectPreset: (presetIndex) => {
        const state = get();
        const preset = state.partyPresets[presetIndex];
        if (!preset) return;
        const presetPet =
          preset.petId !== undefined
            ? preset.petId && state.ownedPets?.[preset.petId]
              ? preset.petId
              : null
            : (state.activePetId ?? null);
        set({
          activePresetIndex: presetIndex,
          squadIds: [...preset.heroIds] as [string, string, string, string],
          activePetId: presetPet,
        });
      },

      renamePreset: (presetIndex, name) => {
        const trimmed = name.trim().slice(0, 18);
        if (!trimmed) return;
        const state = get();
        const nextPresets = state.partyPresets.map((p, i) =>
          i === presetIndex ? { ...p, name: trimmed } : p,
        ) as [PartyPreset, PartyPreset, PartyPreset];
        set({ partyPresets: nextPresets });
      },

      setSquadSlot: (slotIndex, heroId) => {
        const state = get();
        get().setPresetSlot(state.activePresetIndex, slotIndex, heroId);
      },

      setPresetSlot: (presetIndex, slotIndex, heroId) => {
        const state = get();
        if (!state.roster[heroId] || slotIndex < 0 || slotIndex > 3) return;
        const targetPreset = state.partyPresets[presetIndex];
        if (!targetPreset) return;

        const nextIds = [...targetPreset.heroIds] as [string, string, string, string];
        const existingIdx = nextIds.indexOf(heroId);
        if (existingIdx !== -1 && existingIdx !== slotIndex) {
          nextIds[existingIdx] = nextIds[slotIndex];
        }
        nextIds[slotIndex] = heroId;

        const nextPresets = state.partyPresets.map((p, i) =>
          i === presetIndex ? { ...p, heroIds: nextIds } : p,
        ) as [PartyPreset, PartyPreset, PartyPreset];

        set({
          partyPresets: nextPresets,
          squadIds:
            presetIndex === state.activePresetIndex
              ? nextIds
              : state.squadIds,
        });
      },

      swapPresetSlots: (presetIndex, slotA, slotB) => {
        const state = get();
        if (slotA === slotB || slotA < 0 || slotA > 3 || slotB < 0 || slotB > 3) return;
        const targetPreset = state.partyPresets[presetIndex];
        if (!targetPreset) return;

        const nextIds = [...targetPreset.heroIds] as [string, string, string, string];
        const tmp = nextIds[slotA];
        nextIds[slotA] = nextIds[slotB];
        nextIds[slotB] = tmp;

        const nextPresets = state.partyPresets.map((p, i) =>
          i === presetIndex ? { ...p, heroIds: nextIds } : p,
        ) as [PartyPreset, PartyPreset, PartyPreset];

        set({
          partyPresets: nextPresets,
          squadIds:
            presetIndex === state.activePresetIndex
              ? nextIds
              : state.squadIds,
        });
      },

      autoFillPreset: (presetIndex) => {
        const state = get();
        const ownedIds = Object.keys(state.roster);
        if (ownedIds.length < 4) return;

        const scored = ownedIds
          .map((id) => {
            const def = HERO_MAP[id];
            const own = state.roster[id];
            const stats = computeHeroStats(
              def,
              own,
              state.equipmentInventory,
              state.squadIds,
              state.unlockedCodexIds.length,
              state.relicRanks,
              {
                roster: state.roster,
                sanctumSyncedHeroIds: state.sanctumSyncedHeroIds,
              },
            );
            return { id, role: def.role, pwr: stats.powerRating };
          })
          .sort((a, b) => b.pwr - a.pwr);

        const picked: string[] = [];
        const pickRole = (role: string) => {
          const found = scored.find((s) => s.role === role && !picked.includes(s.id));
          if (found) picked.push(found.id);
        };

        // Balanced RPG comp: Slot 1 Tank, Slot 4 Healer, Slots 2-3 highest DPS
        pickRole('TANK');
        const bestHealer = scored.find((s) => s.role === 'HEALER' && !picked.includes(s.id));
        for (const s of scored) {
          if (picked.length >= (bestHealer ? 3 : 4)) break;
          if (!picked.includes(s.id) && s.id !== bestHealer?.id) {
            picked.push(s.id);
          }
        }
        if (bestHealer && picked.length < 4) picked.push(bestHealer.id);
        for (const s of scored) {
          if (picked.length >= 4) break;
          if (!picked.includes(s.id)) picked.push(s.id);
        }

        const nextIds = picked.slice(0, 4) as [string, string, string, string];
        // Promote the strongest UR (first priority) or SSR Leader into Slot 1 (Party Leader)!
        const leaderCandidateIdx = nextIds.reduce((bestIdx, id, idx) => {
          const def = HERO_MAP[id];
          if (!def?.leaderSkill || (def.tier !== 'UR' && def.tier !== 'SSR')) return bestIdx;
          if (bestIdx === -1) return idx;
          const bestDef = HERO_MAP[nextIds[bestIdx]];
          const tierScore = (t?: string) => (t === 'UR' ? 2 : t === 'SSR' ? 1 : 0);
          if (tierScore(def.tier) !== tierScore(bestDef?.tier)) {
            return tierScore(def.tier) > tierScore(bestDef?.tier) ? idx : bestIdx;
          }
          const curPwr = scored.find((s) => s.id === id)?.pwr ?? 0;
          const bestPwr = scored.find((s) => s.id === nextIds[bestIdx])?.pwr ?? 0;
          return curPwr > bestPwr ? idx : bestIdx;
        }, -1);
        if (leaderCandidateIdx > 0) {
          const tmp = nextIds[0];
          nextIds[0] = nextIds[leaderCandidateIdx];
          nextIds[leaderCandidateIdx] = tmp;
        }
        const nextPresets = state.partyPresets.map((p, i) =>
          i === presetIndex ? { ...p, heroIds: nextIds } : p,
        ) as [PartyPreset, PartyPreset, PartyPreset];

        set({
          partyPresets: nextPresets,
          squadIds:
            presetIndex === state.activePresetIndex
              ? nextIds
              : state.squadIds,
        });
      },

      levelUpHero: (heroId, levels = 1) => {
        const state = get();
        const hero = state.roster[heroId];
        if (!hero) return { ok: false, message: 'Hero not owned.' };
        const maxPossibleCap = hero.transcended ? 100 : 80;
        if (hero.level >= maxPossibleCap) {
          return { ok: false, message: `Already at Max Level ${maxPossibleCap}!` };
        }

        const cost = getLevelUpCost(hero.level, levels, hero.awakening, Boolean(hero.transcended));
        if (cost.atAwakenCap || cost.actualLevels <= 0) {
          return {
            ok: false,
            message: `Reached Lv.${cost.levelCap} cap! Awaken to ★${hero.awakening + 1} to unlock Lv.${cost.levelCap + 10}.`,
          };
        }
        if (state.expPotions < cost.potions) {
          return { ok: false, message: `Need ${cost.potions} EXP Elixirs (Have ${state.expPotions}).` };
        }
        if (state.gold < cost.gold) {
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }

        set({
          expPotions: state.expPotions - cost.potions,
          gold: state.gold - cost.gold,
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              level: hero.level + cost.actualLevels,
              exp: 0,
            },
          },
        });
        return { ok: true, message: `Leveled up to Lv.${hero.level + cost.actualLevels}!` };
      },

      awakenHero: (heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not found.' };
        const cost = getAwakeningCost(hero.awakening, def.tier);
        if (!cost) return { ok: false, message: 'Already Max Awakening ★6!' };

        const ownedEssence = state.factionEssences[def.faction] ?? 0;
        const canUseMaterials =
          ownedEssence >= cost.essences &&
          state.starCores >= cost.starCores &&
          state.gold >= cost.gold;

        if (!canUseMaterials) {
          if (ownedEssence < cost.essences) {
            return {
              ok: false,
              message: `Need ${cost.essences} ${def.faction} Essences (Have ${ownedEssence}).`,
            };
          }
          if (state.starCores < cost.starCores) {
            return {
              ok: false,
              message: `Need ${cost.starCores} Starlight Cores (Have ${state.starCores}).`,
            };
          }
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }

        set({
          gold: state.gold - cost.gold,
          starCores: state.starCores - cost.starCores,
          factionEssences: {
            ...state.factionEssences,
            [def.faction]: ownedEssence - cost.essences,
          },
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              awakening: hero.awakening + 1,
            },
          },
        });
        return {
          ok: true,
          message: `Awakened ★${cost.nextStar}! Max Lv.${cost.nextLevelCap} unlocked!`,
        };
      },

      upgradeConstellation: (heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not found.' };
        const current = hero.constellation ?? 0;
        if (current >= MAX_CONSTELLATION_LEVEL) {
          return { ok: false, message: `${def.name} is already at Max Constellation C6!` };
        }
        const nextLevel = current + 1;
        const cost = getConstellationNodeCost(def.tier, nextLevel);
        if (!cost) return { ok: false, message: 'Constellation node unavailable.' };
        if (hero.shards < cost.shards) {
          return {
            ok: false,
            message: `Need ${cost.shards} ${def.name} Shards (Have ${hero.shards}).`,
          };
        }
        if (state.gold < cost.gold) {
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }

        set({
          gold: state.gold - cost.gold,
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              shards: hero.shards - cost.shards,
              constellation: nextLevel,
            },
          },
        });
        return {
          ok: true,
          newLevel: nextLevel,
          message: `${def.name} ignited Constellation C${nextLevel}!`,
        };
      },

      transcendHero: (heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not found.' };
        if (def.tier !== 'UR' && def.tier !== 'SSR') {
          return { ok: false, message: 'Only UR and SSR Chasers can Transcend.' };
        }
        if (!def.transcendence?.enabled) {
          return { ok: false, message: `${def.name} Transcendence form coming soon!` };
        }
        if (hero.awakening < 6) {
          return { ok: false, message: 'Reach Maximum Awakening ★6 first to unlock Transcendence.' };
        }
        if (hero.transcended) {
          return { ok: false, message: `${def.name} has already Transcended!` };
        }
        const cost = getTranscendenceCost(def.tier);
        if (!cost) return { ok: false, message: 'Transcendence unavailable.' };

        const ownedEssence = state.factionEssences[def.faction] ?? 0;
        const canUseMaterials =
          ownedEssence >= cost.essences &&
          state.starCores >= cost.starCores &&
          state.astralAnvilCores >= cost.astralAnvilCores &&
          state.gold >= cost.gold;

        if (!canUseMaterials) {
          if (ownedEssence < cost.essences) {
            return { ok: false, message: `Need ${cost.essences} ${def.faction} Essences (Have ${ownedEssence}).` };
          }
          if (state.starCores < cost.starCores) {
            return { ok: false, message: `Need ${cost.starCores} Starlight Cores (Have ${state.starCores}).` };
          }
          if (state.astralAnvilCores < cost.astralAnvilCores) {
            return { ok: false, message: `Need ${cost.astralAnvilCores} Astral Anvil Cores (Have ${state.astralAnvilCores}).` };
          }
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }

        set({
          gold: state.gold - cost.gold,
          starCores: state.starCores - cost.starCores,
          astralAnvilCores: state.astralAnvilCores - cost.astralAnvilCores,
          factionEssences: {
            ...state.factionEssences,
            [def.faction]: ownedEssence - cost.essences,
          },
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              transcended: true,
              useTranscendedVisual: true,
            },
          },
        });
        return {
          ok: true,
          message: `${def.name} TRANSCENDED into ${def.transcendence.formTitle}! Max Lv.${def.transcendence.maxLevelCap} unlocked!`,
        };
      },

      toggleHeroTranscendedVisual: (heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        if (!hero || !hero.transcended) return;
        const current = hero.useTranscendedVisual ?? true;
        set({
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              useTranscendedVisual: !current,
            },
          },
        });
      },

      upgradeHeroSkill: (heroId, slot) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not found.' };
        const levels = getHeroSkillLevels(hero);
        const curLv = levels[slot];
        if (curLv >= MAX_SKILL_LEVEL) {
          return { ok: false, message: `Skill is already Max Lv.${MAX_SKILL_LEVEL}!` };
        }
        const awakenCap = getMaxSkillLevelForAwakening(hero.awakening);
        const cost = getSkillUpgradeCost(curLv, slot, def.tier);
        if (!cost) return { ok: false, message: 'Skill at maximum level.' };
        if (cost.nextLevel > awakenCap) {
          return {
            ok: false,
            message: `Awaken ${def.name} to ★${cost.requiredAwakening} first to unlock Skill Lv.${cost.nextLevel}!`,
          };
        }
        const ownedEssence = state.factionEssences[def.faction] ?? 0;
        if (state.gold < cost.gold) {
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }
        if (ownedEssence < cost.essenceQty) {
          return {
            ok: false,
            message: `Need ${cost.essenceQty} ${def.faction} Essences (Have ${ownedEssence}).`,
          };
        }
        if (state.forgeStones < cost.forgeStones) {
          return {
            ok: false,
            message: `Need ${cost.forgeStones} Forge Stones (Have ${state.forgeStones}).`,
          };
        }
        if (state.starCores < cost.starCores) {
          return {
            ok: false,
            message: `Need ${cost.starCores} Starlight Cores (Have ${state.starCores}).`,
          };
        }
        if (state.astralAnvilCores < cost.astralAnvilCores) {
          return {
            ok: false,
            message: `Need ${cost.astralAnvilCores} Astral Anvil Cores (Have ${state.astralAnvilCores}).`,
          };
        }

        const nextLevels = { ...levels, [slot]: cost.nextLevel };
        const curMods = getHeroSkillMods(hero);
        const nextMods = { ...curMods };
        let unlockedModNote = '';
        if (slot !== 'basic' && cost.nextLevel >= SKILL_MOD_UNLOCK_LEVEL && !nextMods[slot]) {
          nextMods[slot] = 'A';
          const [modA] = getSkillEvolutionMods(def, slot);
          unlockedModNote = ` Evolution Mod unlocked (${modA.name})!`;
        }

        const slotLabel =
          slot === 'basic'
            ? 'Basic Attack'
            : slot === 's1'
              ? def.skills[0].name
              : slot === 's2'
                ? def.skills[1].name
                : def.ultimate.name;

        set({
          gold: state.gold - cost.gold,
          forgeStones: state.forgeStones - cost.forgeStones,
          starCores: state.starCores - cost.starCores,
          astralAnvilCores: state.astralAnvilCores - cost.astralAnvilCores,
          factionEssences: {
            ...state.factionEssences,
            [def.faction]: ownedEssence - cost.essenceQty,
          },
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              skillLevels: nextLevels,
              skillMods: nextMods,
            },
          },
        });
        return {
          ok: true,
          newLevel: cost.nextLevel,
          message: `${slotLabel} upgraded to Lv.${cost.nextLevel}!${unlockedModNote}`,
        };
      },

      setHeroSkillMod: (heroId, slot, branch) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not found.' };
        const levels = getHeroSkillLevels(hero);
        if (levels[slot] < SKILL_MOD_UNLOCK_LEVEL) {
          return {
            ok: false,
            message: `Upgrade this skill to Lv.${SKILL_MOD_UNLOCK_LEVEL} first to unlock Evolution Mods.`,
          };
        }
        const [modA, modB] = getSkillEvolutionMods(def, slot);
        const chosen = branch === 'B' ? modB : modA;
        set({
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              skillMods: {
                ...getHeroSkillMods(hero),
                [slot]: branch,
              },
            },
          },
        });
        return {
          ok: true,
          message: `Switched to Mod ${branch}: ${chosen.name}!`,
        };
      },

      toggleSanctumHero: (heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not owned.' };

        const currentSynced = state.sanctumSyncedHeroIds ?? [];
        const purchasedSlots = state.sanctumUnlockedSlots ?? SANCTUM_BASE_SLOTS;
        const snap = computeResonanceSanctum(
          state.roster,
          currentSynced,
          purchasedSlots,
          state.clearedStages,
        );

        if (snap.pillarHeroIds.includes(heroId)) {
          return {
            ok: false,
            message: `${def.name} is one of your Top 4 Sanctum Pillars and drives the Sanctum Level.`,
          };
        }

        if (snap.syncedHeroIds.includes(heroId)) {
          const next = snap.syncedHeroIds.filter((id) => id !== heroId);
          set({ sanctumSyncedHeroIds: next });
          return {
            ok: true,
            synced: false,
            message: `${def.name} removed from Resonance Sanctum.`,
          };
        }

        if (snap.syncedHeroIds.length >= snap.totalSlots) {
          return {
            ok: false,
            message: `All ${snap.totalSlots} Sanctum Slots are occupied! Remove a hero or expand slots.`,
          };
        }

        const next = [...snap.syncedHeroIds, heroId];
        set({ sanctumSyncedHeroIds: next });
        return {
          ok: true,
          synced: true,
          message: `${def.name} harmonized to Sanctum Lv.${snap.sanctumLevel}!`,
        };
      },

      unlockSanctumSlot: () => {
        const state = get();
        const purchasedSlots = state.sanctumUnlockedSlots ?? SANCTUM_BASE_SLOTS;
        const snap = computeResonanceSanctum(
          state.roster,
          state.sanctumSyncedHeroIds ?? [],
          purchasedSlots,
          state.clearedStages,
        );
        if (snap.totalSlots >= SANCTUM_MAX_SLOTS) {
          return { ok: false, message: `Resonance Sanctum is already at max ${SANCTUM_MAX_SLOTS} slots!` };
        }
        const cost = getSanctumUnlockSlotCost(purchasedSlots);
        if (!cost) {
          return { ok: false, message: 'No more Sanctum slots available.' };
        }
        if (state.gold < cost.gold) {
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }
        if (state.starCores < cost.starCores) {
          return {
            ok: false,
            message: `Need ${cost.starCores} Starlight Cores (Have ${state.starCores}).`,
          };
        }
        const nextPurchased = purchasedSlots + 1;
        const nextSnap = computeResonanceSanctum(
          state.roster,
          state.sanctumSyncedHeroIds ?? [],
          nextPurchased,
          state.clearedStages,
        );
        set({
          gold: state.gold - cost.gold,
          starCores: state.starCores - cost.starCores,
          sanctumUnlockedSlots: nextPurchased,
        });
        return {
          ok: true,
          totalSlots: nextSnap.totalSlots,
          message: `Unlocked Resonance Sanctum Slot #${nextSnap.totalSlots}!`,
        };
      },

      imprintStarCore: (heroId, socket, coreId) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not found.' };

        const { effectiveLevel } = resolveEffectiveHeroLevel(
          hero,
          state.roster,
          state.sanctumSyncedHeroIds,
        );
        const unlock = getStarCoreSocketUnlockStatus(socket, effectiveLevel, hero.awakening);
        if (!unlock.unlocked) {
          return { ok: false, message: `${unlock.requirementLabel}.` };
        }

        const currentCores = hero.starCores ?? {};
        // Clearing / unequipping is always free
        if (coreId === null) {
          set({
            roster: {
              ...state.roster,
              [heroId]: {
                ...hero,
                starCores: { ...currentCores, [socket]: null },
              },
            },
          });
          return { ok: true, message: `Removed core from ${def.name}.` };
        }

        if (currentCores[socket] === coreId) {
          return { ok: false, message: 'This Star-Core is already imprinted in this socket.' };
        }

        if (socket === 'keystone') {
          const ks = STAR_KEYSTONE_MAP[coreId as StarKeystoneId];
          if (!ks) return { ok: false, message: 'Invalid Keystone.' };
        } else {
          const sc = STAR_STAT_CORE_MAP[coreId as StarStatCoreId];
          if (!sc) return { ok: false, message: 'Invalid Star-Core.' };
        }

        const cost = getStarCoreImprintCost(socket);
        const ownedEssence = state.factionEssences[def.faction] ?? 0;
        if (state.gold < cost.gold) {
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }
        if (ownedEssence < cost.essenceQty) {
          return {
            ok: false,
            message: `Need ${cost.essenceQty} ${def.faction} Essences (Have ${ownedEssence}).`,
          };
        }
        if (state.forgeStones < cost.forgeStones) {
          return {
            ok: false,
            message: `Need ${cost.forgeStones} Forge Stones (Have ${state.forgeStones}).`,
          };
        }
        if (state.starCores < cost.starCores) {
          return {
            ok: false,
            message: `Need ${cost.starCores} Starlight Cores (Have ${state.starCores}).`,
          };
        }

        const coreName =
          socket === 'keystone'
            ? STAR_KEYSTONE_MAP[coreId as StarKeystoneId].name
            : STAR_STAT_CORE_MAP[coreId as StarStatCoreId].name;

        set({
          gold: state.gold - cost.gold,
          forgeStones: state.forgeStones - cost.forgeStones,
          starCores: state.starCores - cost.starCores,
          factionEssences: {
            ...state.factionEssences,
            [def.faction]: ownedEssence - cost.essenceQty,
          },
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              starCores: {
                ...currentCores,
                [socket]: coreId,
              },
            },
          },
        });
        return {
          ok: true,
          message: `Imprinted ${coreName} on ${def.name}!`,
        };
      },

      upgradeHeroArmament: (heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not found.' };
        const curRank = hero.armamentRank ?? 0;
        if (curRank >= MAX_ARMAMENT_RANK) {
          return { ok: false, message: `Astral Armament is already Max Rank V!` };
        }
        const cost = getArmamentUpgradeCost(curRank);
        if (!cost) return { ok: false, message: 'Armament at max rank.' };

        if (state.gold < cost.gold) {
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }
        if (state.starIronIngots < cost.starIronIngots) {
          return {
            ok: false,
            message: `Need ${cost.starIronIngots} Star-Iron Ingots (Have ${state.starIronIngots}).`,
          };
        }
        if (state.astralAnvilCores < cost.astralAnvilCores) {
          return {
            ok: false,
            message: `Need ${cost.astralAnvilCores} Astral Anvil Cores (Have ${state.astralAnvilCores}).`,
          };
        }
        if (state.relicFragments < cost.relicFragments) {
          return {
            ok: false,
            message: `Need ${cost.relicFragments} Relic Fragments (Have ${state.relicFragments}).`,
          };
        }

        const armDef = getHeroArmamentDef(def);
        set({
          gold: state.gold - cost.gold,
          starIronIngots: state.starIronIngots - cost.starIronIngots,
          astralAnvilCores: state.astralAnvilCores - cost.astralAnvilCores,
          relicFragments: state.relicFragments - cost.relicFragments,
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              armamentRank: cost.nextRank,
            },
          },
        });
        const verb = curRank === 0 ? 'Forged' : 'Refined';
        const auraUnlock =
          cost.nextRank === 3
            ? ' Golden Aura unlocked!'
            : cost.nextRank === 5
              ? ' Empyrean Weapon Aura unlocked!'
              : '';
        return {
          ok: true,
          newRank: cost.nextRank,
          message: `${verb} ${armDef.name} to Rank ${ARMAMENT_ROMAN[cost.nextRank]}!${auraUnlock}`,
        };
      },

      elevateHeroRarity: (heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!hero || !def) return { ok: false, message: 'Hero not found.' };
        const req = getElevationRequirement(def, hero);
        if (!req) {
          return { ok: false, message: `${def.name} cannot be elevated any further.` };
        }
        if (hero.awakening < req.requiredAwakening) {
          return {
            ok: false,
            message: `Reach Awakening ★${req.requiredAwakening} first (Currently ★${hero.awakening}).`,
          };
        }
        if ((hero.constellation ?? 0) < req.requiredConstellation) {
          return {
            ok: false,
            message: `Reach Constellation C${req.requiredConstellation} first (Currently C${hero.constellation ?? 0}).`,
          };
        }
        const ownedEssence = state.factionEssences[def.faction] ?? 0;
        if (state.gold < req.gold) {
          return { ok: false, message: `Need ${req.gold.toLocaleString()} Gold.` };
        }
        if (state.starCores < req.starCores) {
          return {
            ok: false,
            message: `Need ${req.starCores} Starlight Cores (Have ${state.starCores}).`,
          };
        }
        if (ownedEssence < req.essenceQty) {
          return {
            ok: false,
            message: `Need ${req.essenceQty} ${def.faction} Essences (Have ${ownedEssence}).`,
          };
        }

        set({
          gold: state.gold - req.gold,
          starCores: state.starCores - req.starCores,
          factionEssences: {
            ...state.factionEssences,
            [def.faction]: ownedEssence - req.essenceQty,
          },
          roster: {
            ...state.roster,
            [heroId]: {
              ...hero,
              elevatedTier: req.nextTier,
            },
          },
        });
        const leaderMsg =
          req.nextTier === 'SSR' && req.unlocksLeaderSkill
            ? ` Unlocked SSR Leader Skill: ${req.unlocksLeaderSkill.name}!`
            : '';
        return {
          ok: true,
          newTier: req.nextTier,
          message: `✨ ${def.name} elevated to ${req.nextTier} Rarity!${leaderMsg}`,
        };
      },

      equipPet: (petId) => {
        const state = get();
        if (petId && !(state.ownedPets ?? {})[petId]) return;
        const nextPresets = state.partyPresets.map((p, i) =>
          i === state.activePresetIndex ? { ...p, petId } : p,
        ) as [PartyPreset, PartyPreset, PartyPreset];
        set({
          activePetId: petId,
          partyPresets: nextPresets,
        });
      },

      levelUpPet: (petId, levels = 1) => {
        const state = get();
        const pets = state.ownedPets ?? {};
        const owned = pets[petId];
        const def = PET_MAP[petId];
        if (!owned || !def) return { ok: false, message: 'Companion Pet not owned.' };
        if (owned.level >= MAX_PET_LEVEL) {
          return { ok: false, message: `${def.name} is already Max Lv.${MAX_PET_LEVEL}!` };
        }
        const cost = getPetLevelUpCost(owned.level, levels);
        if (cost.actualLevels <= 0) {
          return { ok: false, message: `${def.name} is at Max Level!` };
        }
        if (state.expPotions < cost.potions) {
          return { ok: false, message: `Need ${cost.potions} EXP Elixirs (Have ${state.expPotions}).` };
        }
        if (state.gold < cost.gold) {
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }
        const nextLevel = owned.level + cost.actualLevels;
        set({
          expPotions: state.expPotions - cost.potions,
          gold: state.gold - cost.gold,
          ownedPets: {
            ...pets,
            [petId]: { ...owned, level: nextLevel },
          },
        });
        return { ok: true, message: `${def.name} trained to Lv.${nextLevel}!` };
      },

      giveBondGift: (heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        if (!hero || hero.bondLevel >= 10 || state.bondGifts <= 0) return false;
        set({
          bondGifts: state.bondGifts - 1,
          roster: {
            ...state.roster,
            [heroId]: { ...hero, bondLevel: hero.bondLevel + 1 },
          },
        });
        return true;
      },

      equipRelic: (heroId, relicId) => {
        const state = get();
        const hero = state.roster[heroId];
        if (!hero) return;
        if (relicId && !state.ownedRelics.includes(relicId)) return;
        const nextRoster: Record<string, OwnedHeroState> = { ...state.roster };
        if (relicId) {
          for (const [otherId, otherHero] of Object.entries(nextRoster)) {
            if (otherHero.equippedRelicId === relicId && otherId !== heroId) {
              nextRoster[otherId] = { ...otherHero, equippedRelicId: null };
            }
          }
        }
        nextRoster[heroId] = { ...hero, equippedRelicId: relicId };
        set({ roster: nextRoster });
      },

      equipGear: (heroId, slot, uid) => {
        const state = get();
        const hero = state.roster[heroId];
        if (!hero) return;

        const nextRoster: Record<string, OwnedHeroState> = { ...state.roster };
        const prevUid = hero.equippedGear[slot];

        const nextInventory = state.equipmentInventory.map((item) => {
          if (prevUid && item.uid === prevUid) {
            return { ...item, equippedHeroId: null };
          }
          if (uid && item.uid === uid) {
            if (item.equippedHeroId && item.equippedHeroId !== heroId) {
              const prevOwner = nextRoster[item.equippedHeroId];
              if (prevOwner) {
                nextRoster[item.equippedHeroId] = {
                  ...prevOwner,
                  equippedGear: { ...prevOwner.equippedGear, [item.slot]: null },
                };
              }
            }
            return { ...item, equippedHeroId: heroId };
          }
          return item;
        });

        nextRoster[heroId] = {
          ...nextRoster[heroId],
          equippedGear: {
            ...nextRoster[heroId].equippedGear,
            [slot]: uid,
          },
        };

        set({ roster: nextRoster, equipmentInventory: nextInventory });
      },

      toggleGearLock: (uid) => {
        const state = get();
        set({
          equipmentInventory: state.equipmentInventory.map((item) =>
            item.uid === uid ? { ...item, locked: !item.locked } : item,
          ),
        });
      },

      saveGearLoadout: (name, heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        if (!hero) return { ok: false, message: 'Hero not found.' };
        const trimmed = name.trim().slice(0, 22);
        if (!trimmed) return { ok: false, message: 'Enter a loadout name first.' };
        const slots: Partial<Record<EquipmentSlot, string>> = {};
        let equippedCount = 0;
        (['WEAPON', 'ARMOR', 'ACCESSORY', 'EMBLEM'] as EquipmentSlot[]).forEach((slot) => {
          const uid = hero.equippedGear[slot];
          if (uid) {
            slots[slot] = uid;
            equippedCount += 1;
          }
        });
        if (equippedCount === 0) {
          return { ok: false, message: 'Equip at least 1 gear piece before saving a loadout.' };
        }
        const existing = state.gearLoadouts ?? [];
        const sameNameIdx = existing.findIndex(
          (l) => l.name.toLowerCase() === trimmed.toLowerCase(),
        );
        if (sameNameIdx === -1 && existing.length >= 6) {
          return { ok: false, message: 'Maximum 6 Gear Loadouts reached. Delete or overwrite one.' };
        }
        const nextLoadout: GearLoadoutPreset = {
          id: sameNameIdx >= 0 ? existing[sameNameIdx].id : `loadout_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          name: trimmed,
          slots,
          createdAt: Date.now(),
        };
        const nextList =
          sameNameIdx >= 0
            ? existing.map((l, i) => (i === sameNameIdx ? nextLoadout : l))
            : [nextLoadout, ...existing];
        set({ gearLoadouts: nextList });
        return {
          ok: true,
          message:
            sameNameIdx >= 0
              ? `Updated loadout "${trimmed}" (${equippedCount} pieces)!`
              : `Saved loadout "${trimmed}" (${equippedCount} pieces)!`,
        };
      },

      applyGearLoadout: (loadoutId, heroId) => {
        const state = get();
        const hero = state.roster[heroId];
        if (!hero) return { ok: false, message: 'Hero not found.' };
        const loadout = (state.gearLoadouts ?? []).find((l) => l.id === loadoutId);
        if (!loadout) return { ok: false, message: 'Loadout not found.' };

        const invById = new Map(state.equipmentInventory.map((item) => [item.uid, item]));
        const slots: EquipmentSlot[] = ['WEAPON', 'ARMOR', 'ACCESSORY', 'EMBLEM'];
        let appliedCount = 0;
        let missingCount = 0;

        for (const slot of slots) {
          const targetUid = loadout.slots[slot] ?? null;
          if (!targetUid) continue;
          const item = invById.get(targetUid);
          if (!item || item.slot !== slot) {
            missingCount += 1;
            continue;
          }
          get().equipGear(heroId, slot, targetUid);
          appliedCount += 1;
        }

        if (appliedCount === 0) {
          return {
            ok: false,
            message: 'None of the gear pieces in this loadout remain in your inventory.',
          };
        }
        return {
          ok: true,
          message:
            missingCount > 0
              ? `Equipped "${loadout.name}" (${appliedCount} pieces; ${missingCount} salvaged/missing).`
              : `Equipped loadout "${loadout.name}" (${appliedCount} pieces)!`,
        };
      },

      deleteGearLoadout: (loadoutId) => {
        const state = get();
        set({
          gearLoadouts: (state.gearLoadouts ?? []).filter((l) => l.id !== loadoutId),
        });
      },

      setAutoSalvageDungeonMaxRarity: (rarity) => {
        set({ autoSalvageDungeonMaxRarity: rarity });
      },

      autoEquipBestGear: (heroId) => {
        const state = get();
        const def = HERO_MAP[heroId];
        const owned = state.roster[heroId];
        if (!def || !owned) {
          return {
            ok: false,
            changedSlots: 0,
            powerBefore: 0,
            powerAfter: 0,
            message: 'Hero not found.',
          };
        }

        const powerBefore = computeHeroStats(
          def,
          owned,
          state.equipmentInventory,
          state.squadIds,
          state.unlockedCodexIds.length,
          state.relicRanks,
          {
            roster: state.roster,
            sanctumSyncedHeroIds: state.sanctumSyncedHeroIds,
          },
        ).powerRating;

        const preferredSetsByRole: Record<string, EquipmentSetId[]> = {
          TANK: ['AEGIS_BASTION', 'CHRONO'],
          HEALER: ['VERDANT_GRACE', 'CHRONO'],
          MAGE: ['ASTRAL_SURGE', 'ASHEN_FURY'],
          RANGER: ['ASHEN_FURY', 'VANGUARD'],
          ASSAULT: ['VANGUARD', 'ASHEN_FURY'],
        };
        const preferredSets = preferredSetsByRole[def.role] ?? ['VANGUARD', 'ASHEN_FURY'];
        const rarityScore: Record<EquipmentRarity, number> = {
          LEGENDARY: 4,
          EPIC: 3,
          RARE: 2,
          COMMON: 1,
        };

        const scoreItem = (item: EquipmentInstance): number => {
          let score = rarityScore[item.rarity] * 1000 + item.enhanceLevel * 90;
          if (item.setId === preferredSets[0]) score += 380;
          else if (item.setId === preferredSets[1]) score += 210;

          const statWeights = (stat: string): number => {
            if (def.role === 'TANK') {
              if (stat === 'DEF_PCT' || stat === 'HP_PCT') return 140;
              if (stat === 'CDR') return 90;
              return 40;
            }
            if (def.role === 'HEALER') {
              if (stat === 'HP_PCT' || stat === 'ATK_PCT' || stat === 'CDR') return 130;
              return 50;
            }
            if (stat === 'ATK_PCT' || stat === 'CRIT_RATE' || stat === 'CRIT_DMG' || stat === 'SKILL_DMG') {
              return 145;
            }
            if (stat === 'ATK_FLAT') return 95;
            return 40;
          };

          score += statWeights(item.mainStat.stat);
          for (const sub of item.subStats) {
            score += statWeights(sub.stat) * 0.45;
          }
          return score;
        };

        const slots: EquipmentSlot[] = ['WEAPON', 'ARMOR', 'ACCESSORY', 'EMBLEM'];
        let nextInv = [...state.equipmentInventory];
        const nextEquipped = { ...owned.equippedGear };
        let changedSlots = 0;

        for (const slot of slots) {
          const candidates = nextInv
            .filter(
              (item) =>
                item.slot === slot &&
                (item.equippedHeroId === null || item.equippedHeroId === heroId),
            )
            .sort((a, b) => scoreItem(b) - scoreItem(a));

          const best = candidates[0];
          if (!best || best.uid === nextEquipped[slot]) continue;

          const prevUid = nextEquipped[slot];
          nextInv = nextInv.map((item) => {
            if (prevUid && item.uid === prevUid) return { ...item, equippedHeroId: null };
            if (item.uid === best.uid) return { ...item, equippedHeroId: heroId };
            return item;
          });
          nextEquipped[slot] = best.uid;
          changedSlots += 1;
        }

        const nextRoster = {
          ...state.roster,
          [heroId]: { ...owned, equippedGear: nextEquipped },
        };

        if (changedSlots === 0) {
          return {
            ok: true,
            changedSlots: 0,
            powerBefore,
            powerAfter: powerBefore,
            message: `${def.name} already wears the best available gear!`,
          };
        }

        set({
          roster: nextRoster,
          equipmentInventory: nextInv,
          ...bumpDailyProgress(state, { daily_forge_gear: 1 }),
          ...bumpWeeklyProgress(state, { weekly_forge_mastery: 1 }),
        });
        const powerAfter = computeHeroStats(
          def,
          nextRoster[heroId],
          nextInv,
          state.squadIds,
          state.unlockedCodexIds.length,
          state.relicRanks,
          {
            roster: nextRoster,
            sanctumSyncedHeroIds: state.sanctumSyncedHeroIds,
          },
        ).powerRating;
        const delta = powerAfter - powerBefore;
        return {
          ok: true,
          changedSlots,
          powerBefore,
          powerAfter,
          message: `Auto-equipped ${changedSlots} slot${changedSlots > 1 ? 's' : ''} on ${def.name} (${delta >= 0 ? '+' : ''}${delta.toLocaleString()} PWR)!`,
        };
      },

      batchSalvageGear: (maxRarity) => {
        const state = get();
        const targets = state.equipmentInventory.filter((item) => {
          if (item.equippedHeroId || item.locked) return false;
          if (maxRarity === 'COMMON') return item.rarity === 'COMMON';
          if (maxRarity === 'RARE') return item.rarity === 'COMMON' || item.rarity === 'RARE';
          // EPIC mode: include Common/Rare + unenhanced (+0) Epic gear so leveled Epic pieces stay safe!
          return (
            item.rarity === 'COMMON' ||
            item.rarity === 'RARE' ||
            (item.rarity === 'EPIC' && item.enhanceLevel === 0)
          );
        });
        if (targets.length === 0) {
          const label =
            maxRarity === 'COMMON'
              ? 'Common'
              : maxRarity === 'RARE'
                ? 'Common/Rare'
                : 'Common/Rare/Epic (+0)';
          return {
            ok: false,
            count: 0,
            gold: 0,
            forgeStones: 0,
            starIronIngots: 0,
            astralAnvilCores: 0,
            message: `No unlocked, unequipped ${label} gear to salvage.`,
          };
        }

        let gold = 0;
        let forgeStones = 0;
        let starIronIngots = 0;
        let astralAnvilCores = 0;
        const removedIds = new Set<string>();

        for (const item of targets) {
          const y = getSalvageYield(item);
          gold += y.gold;
          forgeStones += y.forgeStones;
          starIronIngots += y.starIronIngots;
          astralAnvilCores += y.astralAnvilCores;
          removedIds.add(item.uid);
        }

        set({
          gold: state.gold + gold,
          forgeStones: state.forgeStones + forgeStones,
          starIronIngots: state.starIronIngots + starIronIngots,
          astralAnvilCores: state.astralAnvilCores + astralAnvilCores,
          equipmentInventory: state.equipmentInventory.filter((item) => !removedIds.has(item.uid)),
        });

        return {
          ok: true,
          count: targets.length,
          gold,
          forgeStones,
          starIronIngots,
          astralAnvilCores,
          message: `Salvaged ${targets.length} item${targets.length > 1 ? 's' : ''}: +${gold.toLocaleString()}g • +${forgeStones} Forge Stones${starIronIngots ? ` • +${starIronIngots} Ingots` : ''}!`,
        };
      },

      enhanceGear: (uid) => {
        const state = get();
        const target = state.equipmentInventory.find((i) => i.uid === uid);
        if (!target) return { ok: false, succeeded: false, message: 'Equipment not found.' };
        if (target.enhanceLevel >= 15) {
          return { ok: false, succeeded: false, message: 'Already at max +15.' };
        }
        const cost = getEnhanceCost(target);
        if (state.gold < cost.gold) {
          return { ok: false, succeeded: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }
        if (state.forgeStones < cost.forgeStones) {
          return { ok: false, succeeded: false, message: `Need ${cost.forgeStones} Forge Stones.` };
        }
        if (state.starIronIngots < cost.starIronIngots) {
          return {
            ok: false,
            succeeded: false,
            message: `Need ${cost.starIronIngots} Star-Iron Ingots (Ch.2+ / Boss / Shop).`,
          };
        }
        if (state.astralAnvilCores < cost.astralAnvilCores) {
          return {
            ok: false,
            succeeded: false,
            message: `Need ${cost.astralAnvilCores} Astral Anvil Cores (Ch.4+ / Boss / Shop).`,
          };
        }

        const { updated, succeeded, upgradedSubStat } = enhanceEquipmentItem(target);
        const nextInv = state.equipmentInventory.map((i) => (i.uid === uid ? updated : i));
        set({
          gold: state.gold - cost.gold,
          forgeStones: state.forgeStones - cost.forgeStones,
          starIronIngots: state.starIronIngots - cost.starIronIngots,
          astralAnvilCores: state.astralAnvilCores - cost.astralAnvilCores,
          equipmentInventory: nextInv,
          ...bumpDailyProgress(state, { daily_forge_gear: 1 }),
          ...bumpWeeklyProgress(state, { weekly_forge_mastery: 1 }),
        });

        if (!succeeded) {
          const nextChance = Math.min(
            100,
            Math.round((cost.baseSuccessRate + (updated.forgePity ?? 0)) * 100),
          );
          return {
            ok: true,
            succeeded: false,
            message: `Forge tempered! Gear safe (+${target.enhanceLevel}) • Blessing Pity raised rate to ${nextChance}%!`,
          };
        }

        return {
          ok: true,
          succeeded: true,
          message: upgradedSubStat
            ? `Enhanced to +${updated.enhanceLevel}! (${upgradedSubStat})`
            : `Enhanced to +${updated.enhanceLevel}!`,
        };
      },

      rollGearReforge: (uid, lockedIndex = null) => {
        const state = get();
        const target = state.equipmentInventory.find((i) => i.uid === uid);
        if (!target) return { ok: false, message: 'Equipment not found.' };
        const cost = getReforgeCost(target, lockedIndex);
        if (!cost.eligible) {
          return { ok: false, message: cost.reason ?? 'Cannot reforge this equipment.' };
        }
        if (state.gold < cost.gold) {
          return { ok: false, message: `Need ${cost.gold.toLocaleString()} Gold.` };
        }
        if (state.forgeStones < cost.forgeStones) {
          return { ok: false, message: `Need ${cost.forgeStones} Forge Stones.` };
        }
        if (state.starIronIngots < cost.starIronIngots) {
          return { ok: false, message: `Need ${cost.starIronIngots} Star-Iron Ingots.` };
        }
        if (state.astralAnvilCores < cost.astralAnvilCores) {
          return {
            ok: false,
            message: `Need ${cost.astralAnvilCores} Astral Anvil Cores (Ferrum Foundry TVII–TX / Boss / Shop).`,
          };
        }

        const candidateSubStats = rollReforgedSubStats(target, lockedIndex);
        set({
          gold: state.gold - cost.gold,
          forgeStones: state.forgeStones - cost.forgeStones,
          starIronIngots: state.starIronIngots - cost.starIronIngots,
          astralAnvilCores: state.astralAnvilCores - cost.astralAnvilCores,
          ...bumpDailyProgress(state, { daily_forge_gear: 1 }),
          ...bumpWeeklyProgress(state, { weekly_forge_mastery: 1 }),
        });
        return {
          ok: true,
          message: 'Substats reforged! Review and apply your preferred roll.',
          candidateSubStats,
        };
      },

      applyGearReforge: (uid, nextSubStats) => {
        const state = get();
        const target = state.equipmentInventory.find((i) => i.uid === uid);
        if (!target) return { ok: false, message: 'Equipment not found.' };
        if (!Array.isArray(nextSubStats) || nextSubStats.length === 0) {
          return { ok: false, message: 'Invalid substat roll.' };
        }
        set({
          equipmentInventory: state.equipmentInventory.map((item) =>
            item.uid === uid ? { ...item, subStats: nextSubStats.map((s) => ({ ...s })) } : item,
          ),
        });
        return { ok: true, message: `Applied new substats to ${target.name} +${target.enhanceLevel}!` };
      },

      salvageGear: (uid) => {
        const state = get();
        const item = state.equipmentInventory.find((i) => i.uid === uid);
        if (!item || item.equippedHeroId || item.locked) return;
        const y = getSalvageYield(item);
        set({
          gold: state.gold + y.gold,
          forgeStones: state.forgeStones + y.forgeStones,
          starIronIngots: state.starIronIngots + y.starIronIngots,
          astralAnvilCores: state.astralAnvilCores + y.astralAnvilCores,
          equipmentInventory: state.equipmentInventory.filter((i) => i.uid !== uid),
        });
      },

      buyShopItem: (offerId) => {
        const state = get();
        const today = getTodayKey();
        const purchases = state.shopResetDay === today ? state.shopPurchases : {};
        const offer = SHOP_OFFERS.find((o) => o.id === offerId);
        if (!offer) return { ok: false, message: 'Offer not found.' };

        const bought = purchases[offerId] ?? 0;
        if (offer.dailyLimit > 0 && bought >= offer.dailyLimit) {
          return { ok: false, message: 'Out of daily stock! Use Restock or return tomorrow.' };
        }

        // Check currency
        if (offer.currency === 'GOLD' && state.gold < offer.price) {
          return { ok: false, message: `Need ${offer.price.toLocaleString()} Gold.` };
        }
        if (offer.currency === 'STAR_DUST' && state.starDust < offer.price) {
          return { ok: false, message: `Need ${offer.price} Star Dust.` };
        }
        if (offer.currency === 'RELIC_FRAGMENTS' && state.relicFragments < offer.price) {
          return { ok: false, message: `Need ${offer.price} Relic Fragments.` };
        }
        if (offer.currency === 'CRYSTALS' && state.starlightCrystals < offer.price) {
          return { ok: false, message: `Need ${offer.price} Starlight Crystals.` };
        }

        const patch: Partial<PlayerSaveState> = {
          shopResetDay: today,
          shopPurchases: { ...purchases, [offerId]: bought + 1 },
        };

        if (offer.currency === 'GOLD') patch.gold = state.gold - offer.price;
        if (offer.currency === 'STAR_DUST') patch.starDust = state.starDust - offer.price;
        if (offer.currency === 'RELIC_FRAGMENTS') {
          patch.relicFragments = state.relicFragments - offer.price;
        }
        if (offer.currency === 'CRYSTALS') {
          patch.starlightCrystals = state.starlightCrystals - offer.price;
        }

        let msg = `Purchased ${offer.name}!`;
        let droppedGear: EquipmentInstance | undefined;

        if (offer.reward.kind === 'MATERIAL') {
          const { material, amount } = offer.reward;
          if (material.startsWith('essence_')) {
            const fac = material.replace('essence_', '') as Faction;
            patch.factionEssences = {
              ...state.factionEssences,
              [fac]: (state.factionEssences[fac] ?? 0) + amount,
            };
          } else if (material === 'expPotions') {
            patch.expPotions = state.expPotions + amount;
          } else if (material === 'bondGifts') {
            patch.bondGifts = state.bondGifts + amount;
          } else if (material === 'forgeStones') {
            patch.forgeStones = state.forgeStones + amount;
          } else if (material === 'starIronIngots') {
            patch.starIronIngots = state.starIronIngots + amount;
          } else if (material === 'astralAnvilCores') {
            patch.astralAnvilCores = state.astralAnvilCores + amount;
          } else if (material === 'starCores') {
            patch.starCores = state.starCores + amount;
          } else if (material === 'relicFragments') {
            patch.relicFragments = (patch.relicFragments ?? state.relicFragments) + amount;
          } else if (material === 'dungeonTickets') {
            patch.dungeonTickets = (state.dungeonTickets ?? 0) + amount;
          } else if (material === 'sweepTickets') {
            patch.sweepTickets = (state.sweepTickets ?? STARTER_SWEEP_TICKETS) + amount;
          }
        } else if (offer.reward.kind === 'OMNI_ESSENCE') {
          const amt = offer.reward.amountEach;
          patch.factionEssences = {
            SOLARIS: state.factionEssences.SOLARIS + amt,
            ASTRAL: state.factionEssences.ASTRAL + amt,
            VERDANT: state.factionEssences.VERDANT + amt,
            ASHEN: state.factionEssences.ASHEN + amt,
          };
        } else if (offer.reward.kind === 'GEAR_CRATE') {
          const rarity =
            offer.reward.minRarity === 'LEGENDARY'
              ? 'LEGENDARY'
              : Math.random() < 0.55
                ? 'EPIC'
                : 'RARE';
          const gear = generateEquipment({ rarity });
          droppedGear = gear;
          patch.equipmentInventory = [gear, ...state.equipmentInventory];
          msg = `Forged ${gear.rarity} ${gear.name}!`;
        } else if (offer.reward.kind === 'RELIC') {
          const curRelicRank = state.relicRanks[offer.reward.relicId] ?? 0;
          if (state.ownedRelics.includes(offer.reward.relicId) && curRelicRank >= MAX_RELIC_RANK) {
            return { ok: false, message: 'Relic is already Max Rank R5!' };
          }
          const added = addRelicToState(
            state.ownedRelics,
            state.relicRanks,
            state.unlockedCodexIds,
            patch.relicFragments ?? state.relicFragments,
            offer.reward.relicId,
          );
          patch.ownedRelics = added.ownedRelics;
          patch.relicRanks = added.relicRanks;
          patch.unlockedCodexIds = added.unlockedCodexIds;
          patch.relicFragments = added.relicFragments;
          msg = added.isNew
            ? `Crafted ${RELIC_MAP[offer.reward.relicId]?.name}!`
            : `Refined ${RELIC_MAP[offer.reward.relicId]?.name} to Rank ${added.newRank}!`;
        }

        set(patch);
        return { ok: true, message: msg, droppedGear };
      },

      buyHeroShards: (heroId) => {
        const state = get();
        const owned = state.roster[heroId];
        const def = HERO_MAP[heroId];
        if (!owned || !def) return { ok: false, message: 'Recruit this Chaser first.' };
        const dustCost =
          def.tier === 'UR' ? 30 : def.tier === 'SSR' ? 20 : def.tier === 'SR' ? 12 : 8;
        const shardsAmount = 5;
        if (state.starDust < dustCost) {
          return { ok: false, message: `Need ${dustCost} Star Dust.` };
        }
        set({
          starDust: state.starDust - dustCost,
          roster: {
            ...state.roster,
            [heroId]: { ...owned, shards: owned.shards + shardsAmount },
          },
        });
        return { ok: true, message: `Acquired +${shardsAmount} ${def.name} Shards!` };
      },

      restockShop: () => {
        const state = get();
        const today = getTodayKey();
        const usedToday =
          state.shopResetDay === today ? (state.shopRestocksUsedToday ?? 0) : 0;
        if (usedToday >= MAX_DAILY_SHOP_RESTOCKS) {
          return {
            ok: false,
            message: `Daily Restock limit reached (${MAX_DAILY_SHOP_RESTOCKS}/${MAX_DAILY_SHOP_RESTOCKS}). Return tomorrow!`,
          };
        }
        if (state.gold < SHOP_RESTOCK_GOLD_COST) {
          return { ok: false, message: `Need ${SHOP_RESTOCK_GOLD_COST.toLocaleString()} Gold to restock.` };
        }
        set({
          gold: state.gold - SHOP_RESTOCK_GOLD_COST,
          shopPurchases: {},
          shopResetDay: today,
          shopRestocksUsedToday: usedToday + 1,
        });
        return {
          ok: true,
          message: `Emporium stock refreshed! (${usedToday + 1}/${MAX_DAILY_SHOP_RESTOCKS} daily restock used)`,
        };
      },

      pullBanner: (banner, count) => {
        const state = get();
        const cost = count === 10 ? banner.tenCost : banner.singleCost;
        if (state.starlightCrystals < cost) {
          return { ok: false, error: 'Insufficient Starlight Crystals!', results: [] };
        }

        const isHero = banner.type === 'HERO';
        const isPet = banner.type === 'PET';
        const isUrHeroEvent = isHero && isURBanner(banner);
        const existingPets = state.ownedPets ?? {};
        const ownedSet = new Set(
          isHero
            ? Object.keys(state.roster)
            : isPet
              ? Object.keys(existingPets)
              : state.ownedRelics,
        );

        const out = executeGachaPulls(banner, count, {
          pityCounter: isUrHeroEvent
            ? (state.pityCounterUR ?? 0)
            : isHero
              ? state.pityCounterHero
              : isPet
                ? (state.pityCounterPet ?? 0)
                : state.pityCounterRelic,
          guaranteedFeatured: isUrHeroEvent
            ? Boolean(state.guaranteedFeaturedUR)
            : isHero
              ? state.guaranteedFeaturedHero
              : isPet
                ? Boolean(state.guaranteedFeaturedPet)
                : state.guaranteedFeaturedRelic,
          ownedIds: ownedSet,
        });

        const nextRoster = { ...state.roster };
        const nextPets = { ...existingPets };
        let nextActivePetId = state.activePetId ?? null;
        let nextRelics = [...state.ownedRelics];
        let nextRelicRanks = { ...state.relicRanks };
        let nextCodex = [...state.unlockedCodexIds];
        let nextRelicFragments = state.relicFragments;
        let dustGain = 0;

        for (const res of out.results) {
          if (!nextCodex.includes(res.id)) nextCodex.push(res.id);
          if (res.kind === 'HERO') {
            if (!nextRoster[res.id]) {
              nextRoster[res.id] = createOwnedHero(res.id, 1);
              dustGain += res.starDustGained;
            } else if ((nextRoster[res.id].constellation ?? 0) >= MAX_CONSTELLATION_LEVEL) {
              // Maxed C6 Surplus Dupe Conversion: 2× Star Dust to fuel SSR/UR Shard purchases in Shop!
              const bonusDust = res.starDustGained * 2;
              res.starDustGained = bonusDust;
              res.shardsGained = 0;
              res.isMaxConstellationSurplus = true;
              dustGain += bonusDust;
            } else {
              nextRoster[res.id] = {
                ...nextRoster[res.id],
                shards: nextRoster[res.id].shards + res.shardsGained,
              };
              dustGain += res.starDustGained;
            }
          } else if (res.kind === 'PET') {
            dustGain += res.starDustGained;
            const cur = nextPets[res.id];
            if (!cur) {
              nextPets[res.id] = { petId: res.id, level: 1, rank: 1 };
              res.petNewRank = 1;
              if (!nextActivePetId) nextActivePetId = res.id;
            } else {
              const nextRank = Math.min(MAX_PET_RANK, cur.rank + 1);
              nextPets[res.id] = { ...cur, rank: nextRank };
              res.petNewRank = nextRank;
            }
          } else {
            dustGain += res.starDustGained;
            const added = addRelicToState(
              nextRelics,
              nextRelicRanks,
              nextCodex,
              nextRelicFragments,
              res.id,
            );
            nextRelics = added.ownedRelics;
            nextRelicRanks = added.relicRanks;
            nextCodex = added.unlockedCodexIds;
            nextRelicFragments = added.relicFragments;
          }
        }

        const nextPresets =
          nextActivePetId && nextActivePetId !== state.activePetId
            ? (state.partyPresets.map((p, i) =>
                i === state.activePresetIndex ? { ...p, petId: nextActivePetId } : p,
              ) as [PartyPreset, PartyPreset, PartyPreset])
            : state.partyPresets;

        const nowTs = Date.now();
        const newHistoryEntries: GachaHistoryEntry[] = out.results
          .map((res, idx) => ({
            id: `pull_${nowTs}_${idx}_${Math.floor(Math.random() * 10000)}`,
            timestamp: nowTs + idx,
            bannerId: banner.id,
            bannerName: banner.name,
            kind: res.kind,
            itemId: res.id,
            itemName: res.name,
            tier: res.tier,
            isNew: res.isNew,
            isFeatured: res.isFeatured,
            pityAfter: out.nextPityCounter,
          }))
          .reverse();
        const nextGachaHistory = [...newHistoryEntries, ...(state.gachaHistory ?? [])].slice(0, 50);

        set({
          starlightCrystals: state.starlightCrystals - cost,
          starlightTokens: state.starlightTokens + count,
          starDust: state.starDust + dustGain,
          relicFragments: nextRelicFragments,
          pityCounterUR: isUrHeroEvent ? out.nextPityCounter : (state.pityCounterUR ?? 0),
          pityCounterHero: isHero && !isUrHeroEvent ? out.nextPityCounter : state.pityCounterHero,
          pityCounterRelic: !isHero && !isPet ? out.nextPityCounter : state.pityCounterRelic,
          pityCounterPet: isPet ? out.nextPityCounter : (state.pityCounterPet ?? 0),
          guaranteedFeaturedUR: isUrHeroEvent
            ? out.nextGuaranteedFeatured
            : Boolean(state.guaranteedFeaturedUR),
          guaranteedFeaturedHero:
            isHero && !isUrHeroEvent ? out.nextGuaranteedFeatured : state.guaranteedFeaturedHero,
          guaranteedFeaturedRelic:
            !isHero && !isPet ? out.nextGuaranteedFeatured : state.guaranteedFeaturedRelic,
          guaranteedFeaturedPet: isPet
            ? out.nextGuaranteedFeatured
            : Boolean(state.guaranteedFeaturedPet),
          roster: nextRoster,
          ownedPets: nextPets,
          activePetId: nextActivePetId,
          partyPresets: nextPresets,
          ownedRelics: nextRelics,
          relicRanks: nextRelicRanks,
          unlockedCodexIds: nextCodex,
          gachaHistory: nextGachaHistory,
          ...bumpDailyProgress(state, { daily_summon_or_supply: 1 }),
          ...bumpWeeklyProgress(state, { weekly_summon_dispatch: 1 }),
        });

        return { ok: true, results: out.results };
      },

      sparkExchange: (kind, id) => {
        const state = get();
        const isUrHero = kind === 'HERO' && HERO_MAP[id]?.tier === 'UR';
        const isPet = kind === 'PET';
        const sparkCost = isPet
          ? PET_MAP[id]?.tier === 'UR'
            ? 120
            : PET_MAP[id]?.tier === 'SSR'
              ? 80
              : 40
          : isUrHero
            ? 160
            : 120;
        if (state.starlightTokens < sparkCost) return false;
        const nextCodex = state.unlockedCodexIds.includes(id)
          ? state.unlockedCodexIds
          : [...state.unlockedCodexIds, id];

        if (kind === 'HERO') {
          if (!HERO_MAP[id]) return false;
          const nextRoster = { ...state.roster };
          if (nextRoster[id]) {
            nextRoster[id] = {
              ...nextRoster[id],
              shards: nextRoster[id].shards + (isUrHero ? 30 : 25),
            };
          } else {
            nextRoster[id] = createOwnedHero(id, 1);
          }
          set({
            starlightTokens: state.starlightTokens - sparkCost,
            roster: nextRoster,
            unlockedCodexIds: nextCodex,
          });
          return true;
        } else if (kind === 'PET') {
          if (!PET_MAP[id]) return false;
          const nextPets = { ...(state.ownedPets ?? {}) };
          const cur = nextPets[id];
          if (cur) {
            nextPets[id] = { ...cur, rank: Math.min(MAX_PET_RANK, cur.rank + 1) };
          } else {
            nextPets[id] = { petId: id, level: 1, rank: 1 };
          }
          const nextActivePetId = state.activePetId ?? id;
          set({
            starlightTokens: state.starlightTokens - sparkCost,
            ownedPets: nextPets,
            activePetId: nextActivePetId,
            unlockedCodexIds: nextCodex,
          });
          return true;
        } else {
          if (!RELIC_MAP[id]) return false;
          const added = addRelicToState(
            state.ownedRelics,
            state.relicRanks,
            nextCodex,
            state.relicFragments,
            id,
          );
          set({
            starlightTokens: state.starlightTokens - sparkCost,
            ownedRelics: added.ownedRelics,
            relicRanks: added.relicRanks,
            unlockedCodexIds: added.unlockedCodexIds,
            relicFragments: added.relicFragments,
          });
          return true;
        }
      },

      claimCodexMilestone: (threshold) => {
        const state = get();
        const m = CODEX_MILESTONES.find((x) => x.threshold === threshold);
        if (!m) return false;
        if (state.unlockedCodexIds.length < threshold) return false;
        if (state.claimedCodexMilestones.includes(threshold)) return false;
        set({
          starlightCrystals: state.starlightCrystals + m.crystals,
          claimedCodexMilestones: [...state.claimedCodexMilestones, threshold],
        });
        return true;
      },

      claimAllCodexMilestones: () => {
        const state = get();
        const unlocked = state.unlockedCodexIds.length;
        const ready = CODEX_MILESTONES.filter(
          (m) => unlocked >= m.threshold && !state.claimedCodexMilestones.includes(m.threshold),
        );
        if (ready.length === 0) {
          return { ok: false, count: 0, totalCrystals: 0, message: 'No Codex milestones ready to claim.' };
        }
        const totalCrystals = ready.reduce((sum, m) => sum + m.crystals, 0);
        set({
          starlightCrystals: state.starlightCrystals + totalCrystals,
          claimedCodexMilestones: [
            ...state.claimedCodexMilestones,
            ...ready.map((m) => m.threshold),
          ],
        });
        return {
          ok: true,
          count: ready.length,
          totalCrystals,
          message: `Claimed ${ready.length} Codex Milestone${ready.length > 1 ? 's' : ''} (+${totalCrystals.toLocaleString()} Crystals)!`,
        };
      },

      claimRegionChest: (regionId, difficulty = 'NORMAL') => {
        const state = get();
        const reward = getRegionChestReward(regionId, difficulty);
        if (!reward) return { ok: false, message: 'Region chest not found.' };
        const chestKey = encodeRegionChestKey(regionId, difficulty);
        const claimedList = state.claimedRegionChests ?? [];
        if (claimedList.includes(chestKey)) {
          return { ok: false, message: 'Region Reward Chest already claimed!' };
        }
        const regionStages = getStagesByRegion(regionId, difficulty);
        const clearedCount = regionStages.filter((s) => state.clearedStages.includes(s.id)).length;
        if (regionStages.length === 0 || clearedCount < regionStages.length) {
          return {
            ok: false,
            message: `Clear all ${regionStages.length} stages in this region (${clearedCount}/${regionStages.length}) to unlock!`,
          };
        }

        const droppedGear = generateEquipment({
          rarity: reward.gearRarity,
          setId: reward.gearSetId,
        });

        set({
          starlightCrystals: state.starlightCrystals + reward.crystals,
          gold: state.gold + reward.gold,
          expPotions: state.expPotions + reward.expPotions,
          forgeStones: state.forgeStones + reward.forgeStones,
          starIronIngots: state.starIronIngots + reward.starIronIngots,
          astralAnvilCores: state.astralAnvilCores + reward.astralAnvilCores,
          starCores: state.starCores + reward.starCores,
          relicFragments: state.relicFragments + reward.relicFragments,
          factionEssences: {
            ...state.factionEssences,
            [reward.essenceFaction]:
              (state.factionEssences[reward.essenceFaction] ?? 0) + reward.essenceQty,
          },
          equipmentInventory: [droppedGear, ...state.equipmentInventory],
          claimedRegionChests: [...claimedList, chestKey],
        });

        return {
          ok: true,
          message: `Claimed ${reward.title}!`,
          reward,
          droppedGear,
        };
      },

      recordDefeatedEnemies: (enemyIds) => {
        const state = get();
        const next = new Set(state.unlockedCodexIds);
        let changed = false;
        for (const id of enemyIds) {
          if (!next.has(id)) {
            next.add(id);
            changed = true;
          }
        }
        if (changed) {
          set({ unlockedCodexIds: Array.from(next) });
        }
      },

      applyCombatRewards: (summary) => {
        const state = get();

        // Starfall Colosseum 4v4 Arena: handles BOTH Victory & Defeat rating/coin updates!
        if (summary.isColosseum) {
          const today = getTodayKey();
          const weekKey = getCurrentWeekKey();
          const sameWeek = state.colosseumWeekKey === weekKey;
          const prevRating = sameWeek
            ? (state.colosseumRating ?? COLOSSEUM_BASE_RATING)
            : COLOSSEUM_BASE_RATING;
          const prevWins = sameWeek ? (state.colosseumWins ?? 0) : 0;
          const prevLosses = sameWeek ? (state.colosseumLosses ?? 0) : 0;
          const prevStreak = sameWeek ? (state.colosseumStreak ?? 0) : 0;
          const prevClaimed = sameWeek ? [...(state.colosseumClaimedTiers ?? [])] : [];
          const usedToday =
            state.colosseumResetDay === today ? (state.colosseumMatchesUsedToday ?? 0) : 0;

          const newRating = Math.max(
            COLOSSEUM_BASE_RATING,
            summary.colosseumNewRating ?? prevRating + (summary.colosseumRatingDelta ?? 0),
          );
          const coinsGain = summary.colosseumCoinsEarned ?? (summary.victory ? 45 : 18);

          set({
            gold: state.gold + (summary.victory ? summary.goldEarned : 0),
            expPotions: state.expPotions + (summary.victory ? summary.expPotionsEarned : 0),
            forgeStones: state.forgeStones + (summary.victory ? summary.forgeStonesEarned : 0),
            colosseumWeekKey: weekKey,
            colosseumRating: newRating,
            colosseumWins: prevWins + (summary.victory ? 1 : 0),
            colosseumLosses: prevLosses + (summary.victory ? 0 : 1),
            colosseumStreak: summary.victory ? prevStreak + 1 : 0,
            colosseumMatchesUsedToday: Math.min(DAILY_COLOSSEUM_TICKETS, usedToday + 1),
            colosseumResetDay: today,
            colosseumCoins: (state.colosseumCoins ?? 0) + coinsGain,
            colosseumClaimedTiers: prevClaimed,
            colosseumRefreshSeed: (state.colosseumRefreshSeed ?? 1) + 1,
            ...(summary.victory
              ? {
                  ...bumpDailyProgress(state, { daily_clear_battles: 1 }),
                  ...bumpWeeklyProgress(state, { weekly_clear_battles: 1 }),
                }
              : {}),
          });
          return;
        }

        if (!summary.victory || summary.isSandbox) return;

        // Hero Trial Stage: zero save mutation except one-time First Trial Clear (+50 Crystals)!
        if (summary.isTrial && summary.trialHeroId) {
          const clearedTrials = state.clearedHeroTrials ?? [];
          if (!clearedTrials.includes(summary.trialHeroId)) {
            const rewardCrystals = summary.crystalsEarned || HERO_TRIAL_FIRST_CLEAR_CRYSTALS;
            set({
              starlightCrystals: state.starlightCrystals + rewardCrystals,
              clearedHeroTrials: [...clearedTrials, summary.trialHeroId],
            });
          }
          return;
        }

        const cleared =
          summary.isDungeon || summary.isSpire || summary.isWorldBoss || summary.isLabyrinth
            ? state.clearedStages
            : state.clearedStages.includes(summary.stageId)
              ? state.clearedStages
              : [...state.clearedStages, summary.stageId];
        const nextSpireHighest =
          summary.isSpire && summary.spireFloor
            ? Math.max(state.spireHighestFloor ?? 0, summary.spireFloor)
            : (state.spireHighestFloor ?? 0);

        const today = getTodayKey();
        let nextDungeonEntriesUsed =
          state.dungeonResetDay === today ? { ...(state.dungeonEntriesUsed ?? {}) } : {};
        let nextDungeonResetDay = state.dungeonResetDay === today ? state.dungeonResetDay : today;
        let nextDungeonTickets = state.dungeonTickets ?? 0;
        let nextDungeonBestStars = { ...(state.dungeonBestStars ?? {}) };

        if (summary.isDungeon && summary.dungeonId) {
          const usedToday = nextDungeonEntriesUsed[summary.dungeonId] ?? 0;
          if (usedToday < DAILY_DUNGEON_FREE_ENTRIES) {
            nextDungeonEntriesUsed[summary.dungeonId] = usedToday + 1;
          } else if (nextDungeonTickets > 0) {
            nextDungeonTickets -= 1;
          }
          if (summary.dungeonTier) {
            const starKey = getDungeonTierStarKey(summary.dungeonId, summary.dungeonTier);
            const earned = summary.starsEarned ?? 3;
            nextDungeonBestStars[starKey] = Math.max(nextDungeonBestStars[starKey] ?? 0, earned);
          }
        }

        const nextEssences: Record<Faction, number> = { ...state.factionEssences };
        for (const [fac, qty] of Object.entries(summary.essencesEarned) as Array<[Faction, number]>) {
          if (qty > 0) nextEssences[fac] = (nextEssences[fac] ?? 0) + qty;
        }

        let nextRelics = [...state.ownedRelics];
        let nextRelicRanks = { ...state.relicRanks };
        let nextCodex = [...state.unlockedCodexIds];
        let nextFragments = state.relicFragments + summary.relicFragmentsEarned;

        for (const drop of summary.droppedRelics) {
          const added = addRelicToState(
            nextRelics,
            nextRelicRanks,
            nextCodex,
            nextFragments,
            drop.relicId,
          );
          nextRelics = added.ownedRelics;
          nextRelicRanks = added.relicRanks;
          nextCodex = added.unlockedCodexIds;
          nextFragments = added.relicFragments;
        }

        const nextRoster: Record<string, OwnedHeroState> = { ...state.roster };
        if (summary.heroExpResults) {
          for (const [hid, res] of Object.entries(summary.heroExpResults)) {
            const own = nextRoster[hid];
            if (!own) continue;
            nextRoster[hid] = {
              ...own,
              level: res.newLevel,
              exp: res.newExp,
            };
          }
        }

        const linkBurstsEarned = summary.battleReport?.linkBursts ?? 0;
        const bossBreaksEarned = summary.battleReport?.bossBreaks ?? 0;
        const dailyBump = bumpDailyProgress(state, {
          daily_clear_battles: 1,
          daily_boss_break: bossBreaksEarned,
          daily_link_burst: linkBurstsEarned,
          daily_spire_ascent: summary.isSpire ? 1 : 0,
        });
        const weeklyBump = bumpWeeklyProgress(state, {
          weekly_clear_battles: 1,
          weekly_dungeon_runs: summary.isDungeon ? 1 : 0,
          weekly_spire_climbs: summary.isSpire ? 1 : 0,
          weekly_tactical_combos: bossBreaksEarned + linkBurstsEarned,
        });

        // World Boss Raid weekly score & daily attempt tracking
        const weekKey = getCurrentWeekKey();
        const sameRaidWeek = state.raidWeekKey === weekKey;
        let nextRaidWeekKey = sameRaidWeek ? state.raidWeekKey : weekKey;
        let nextRaidBestByBoss = sameRaidWeek ? { ...(state.raidBestScoreByBoss ?? {}) } : {};
        let nextRaidWeeklyBest = sameRaidWeek ? (state.raidWeeklyBestScore ?? 0) : 0;
        let nextClaimedRaidMs = sameRaidWeek ? [...(state.claimedRaidMilestones ?? [])] : [];
        let nextRaidAttemptsUsed =
          state.raidAttemptsResetDay === today ? (state.raidAttemptsUsedToday ?? 0) : 0;
        let nextRaidAttemptsResetDay = today;

        if (summary.isWorldBoss && summary.worldBossId) {
          const score = Math.max(0, Math.round(summary.raidDamageScore ?? 0));
          const prevBossBest = nextRaidBestByBoss[summary.worldBossId] ?? 0;
          if (score > prevBossBest) nextRaidBestByBoss[summary.worldBossId] = score;
          if (score > nextRaidWeeklyBest) nextRaidWeeklyBest = score;
          nextRaidAttemptsUsed = Math.min(DAILY_RAID_ATTEMPTS, nextRaidAttemptsUsed + 1);
        }

        // Starlight Labyrinth node progression, carry-over HP & Blessing Draft trigger
        const sameLabWeek = state.labyrinthWeekKey === weekKey;
        let nextLabWeekKey = sameLabWeek ? state.labyrinthWeekKey : weekKey;
        let nextLabWeeklyClears = sameLabWeek ? (state.labyrinthWeeklyClears ?? 0) : 0;
        let nextClaimedLabMs = sameLabWeek ? [...(state.claimedLabyrinthMilestones ?? [])] : [];
        let nextLabRun = state.labyrinthRun ?? null;

        if (summary.isLabyrinth && summary.labyrinthNodeId && nextLabRun) {
          const clearedNode = nextLabRun.nodes.find((n) => n.id === summary.labyrinthNodeId);
          if (clearedNode) {
            const updatedNodes = nextLabRun.nodes.map((n) =>
              n.id === clearedNode.id ? { ...n, cleared: true } : n,
            );
            const nextHpRatios = {
              ...nextLabRun.heroHpRatios,
              ...(summary.labyrinthSurvivingHpRatios ?? {}),
            };
            const isBossClear = clearedNode.type === 'BOSS';
            if (isBossClear) {
              nextLabWeeklyClears += 1;
              nextLabRun = {
                ...nextLabRun,
                nodes: updatedNodes,
                availableNodeIds: [],
                pendingBlessingChoices: [],
                heroHpRatios: nextHpRatios,
                completed: true,
              };
            } else {
              const bias = clearedNode.type === 'ELITE' ? 'ELITE' : 'STANDARD';
              const choices = rollBlessingChoices(nextLabRun.activeBlessingIds, bias);
              nextLabRun = {
                ...nextLabRun,
                nodes: updatedNodes,
                currentDepth: Math.max(nextLabRun.currentDepth, clearedNode.depth),
                availableNodeIds: clearedNode.nextIds,
                pendingBlessingChoices: choices,
                heroHpRatios: nextHpRatios,
              };
            }
          }
        }

        // Optional Auto-Salvage for low-rarity Dungeon equipment drops
        const autoSalvagePref = state.autoSalvageDungeonMaxRarity ?? 'NONE';
        let keptEquipment = summary.droppedEquipment;
        let autoSalvagedCount = 0;
        let autoSalvagedGold = 0;
        let autoSalvagedStones = 0;
        let autoSalvagedIngots = 0;
        let autoSalvagedAnvils = 0;

        if (summary.isDungeon && autoSalvagePref !== 'NONE' && summary.droppedEquipment.length > 0) {
          const nextKept: EquipmentInstance[] = [];
          for (const eq of summary.droppedEquipment) {
            const shouldSalvage =
              eq.rarity === 'COMMON' || (autoSalvagePref === 'RARE' && eq.rarity === 'RARE');
            if (shouldSalvage) {
              const y = getSalvageYield(eq);
              autoSalvagedCount += 1;
              autoSalvagedGold += y.gold;
              autoSalvagedStones += y.forgeStones;
              autoSalvagedIngots += y.starIronIngots;
              autoSalvagedAnvils += y.astralAnvilCores;
            } else {
              nextKept.push(eq);
            }
          }
          keptEquipment = nextKept;
          if (autoSalvagedCount > 0) {
            summary.droppedEquipment = keptEquipment;
            summary.autoSalvagedCount = (summary.autoSalvagedCount ?? 0) + autoSalvagedCount;
            summary.autoSalvagedGold = (summary.autoSalvagedGold ?? 0) + autoSalvagedGold;
            summary.autoSalvagedStones = (summary.autoSalvagedStones ?? 0) + autoSalvagedStones;
          }
        }

        const nextRaidMedals =
          (state.raidMedals ?? 0) + (summary.isWorldBoss ? (summary.raidMedalsEarned ?? 0) : 0);

        set({
          gold: state.gold + summary.goldEarned + autoSalvagedGold,
          starlightCrystals: state.starlightCrystals + summary.crystalsEarned,
          expPotions: state.expPotions + summary.expPotionsEarned,
          forgeStones: state.forgeStones + summary.forgeStonesEarned + autoSalvagedStones,
          starIronIngots: state.starIronIngots + summary.starIronIngotsEarned + autoSalvagedIngots,
          astralAnvilCores:
            state.astralAnvilCores + summary.astralAnvilCoresEarned + autoSalvagedAnvils,
          starCores: state.starCores + summary.starCoresEarned,
          relicFragments: nextFragments,
          factionEssences: nextEssences,
          bondGifts: state.bondGifts + summary.bondGiftsEarned,
          equipmentInventory: [...keptEquipment, ...state.equipmentInventory],
          roster: nextRoster,
          ownedRelics: nextRelics,
          relicRanks: nextRelicRanks,
          unlockedCodexIds: nextCodex,
          clearedStages: cleared,
          dungeonTickets: nextDungeonTickets,
          dungeonEntriesUsed: nextDungeonEntriesUsed,
          dungeonResetDay: nextDungeonResetDay,
          dungeonBestStars: nextDungeonBestStars,
          sweepTickets:
            (state.sweepTickets ?? STARTER_SWEEP_TICKETS) + (summary.sweepTicketsEarned ?? 0),
          spireHighestFloor: nextSpireHighest,
          raidWeekKey: nextRaidWeekKey,
          raidBestScoreByBoss: nextRaidBestByBoss,
          raidWeeklyBestScore: nextRaidWeeklyBest,
          raidAttemptsUsedToday: nextRaidAttemptsUsed,
          raidAttemptsResetDay: nextRaidAttemptsResetDay,
          claimedRaidMilestones: nextClaimedRaidMs,
          raidMedals: nextRaidMedals,
          labyrinthWeekKey: nextLabWeekKey,
          labyrinthRun: nextLabRun,
          labyrinthWeeklyClears: nextLabWeeklyClears,
          claimedLabyrinthMilestones: nextClaimedLabMs,
          lifetimeLinkBursts: (state.lifetimeLinkBursts ?? 0) + linkBurstsEarned,
          ...dailyBump,
          ...weeklyBump,
        });
      },

      claimDailySupply: () => {
        const state = get();
        const now = Date.now();
        const elapsed = now - (state.lastDailySupplyAt ?? 0);
        if (elapsed < DAILY_SUPPLY_COOLDOWN_MS) {
          const remMin = Math.ceil((DAILY_SUPPLY_COOLDOWN_MS - elapsed) / 60000);
          const hrs = Math.floor(remMin / 60);
          const mins = remMin % 60;
          return {
            ok: false,
            message: `Next Supply Dispatch in ${hrs}h ${mins}m`,
          };
        }
        set({
          gold: state.gold + 1800,
          starlightCrystals: state.starlightCrystals + 40,
          expPotions: state.expPotions + 3,
          forgeStones: state.forgeStones + 4,
          dungeonTickets: (state.dungeonTickets ?? 0) + 1,
          sweepTickets: (state.sweepTickets ?? STARTER_SWEEP_TICKETS) + 1,
          factionEssences: {
            SOLARIS: state.factionEssences.SOLARIS + 1,
            ASTRAL: state.factionEssences.ASTRAL + 1,
            VERDANT: state.factionEssences.VERDANT + 1,
            ASHEN: state.factionEssences.ASHEN + 1,
          },
          lastDailySupplyAt: now,
          ...bumpDailyProgress(state, { daily_summon_or_supply: 1 }),
          ...bumpWeeklyProgress(state, { weekly_summon_dispatch: 1 }),
        });
        return {
          ok: true,
          message:
            'Claimed Supply! +1,800g • +40 Crystals • +3 EXP • +4 Stones • +1 All Essences • +1 Rift Ticket • +1 Sweep Ticket',
        };
      },

      sweepSpireDaily: () => {
        const state = get();
        const highest = state.spireHighestFloor ?? 0;
        if (highest < 1) {
          return { ok: false, message: 'Clear Astral Spire Floor 1 first to unlock Daily Spire Tribute!' };
        }
        const today = getTodayKey();
        if (state.spireLastSweepDay === today) {
          return { ok: false, message: 'Daily Spire Tribute already claimed today! Return tomorrow.' };
        }
        const rewards = {
          gold: Math.round(1400 + highest * 460 + (highest > 40 ? (highest - 40) * 280 : 0)),
          crystals: Math.min(200, 25 + Math.floor(highest / 8) * 12),
          expPotions: 2 + Math.floor(highest / 6),
          forgeStones: 3 + Math.floor(highest / 5),
          starCores: highest >= 15 ? Math.max(1, Math.floor(highest / 25)) : 0,
          relicFragments: 2 + Math.floor(highest / 6),
          astralAnvilCores: highest >= 50 ? 1 + Math.floor((highest - 50) / 30) : 0,
        };
        set({
          gold: state.gold + rewards.gold,
          starlightCrystals: state.starlightCrystals + rewards.crystals,
          expPotions: state.expPotions + rewards.expPotions,
          forgeStones: state.forgeStones + rewards.forgeStones,
          starCores: state.starCores + rewards.starCores,
          relicFragments: state.relicFragments + rewards.relicFragments,
          astralAnvilCores: state.astralAnvilCores + rewards.astralAnvilCores,
          spireLastSweepDay: today,
          ...bumpDailyProgress(state, { daily_spire_ascent: 1, daily_clear_battles: 1 }),
          ...bumpWeeklyProgress(state, { weekly_spire_climbs: 1, weekly_clear_battles: 1 }),
        });
        return {
          ok: true,
          message: `Daily Spire Tribute (Floor ${highest}): +${rewards.crystals} Crystals • +${rewards.gold.toLocaleString()}g • +${rewards.relicFragments} Relic Frags${rewards.astralAnvilCores > 0 ? ` • +${rewards.astralAnvilCores} Anvil Cores` : ''}!`,
          rewards,
        };
      },

      claimDailyCommission: (id) => {
        const state = get();
        const def = DAILY_COMMISSIONS.find((c) => c.id === id);
        if (!def) return { ok: false, message: 'Commission not found.' };
        const today = getTodayKey();
        const sameDay = state.commissionResetDay === today;
        const progress = sameDay ? (state.dailyCommissionProgress?.[id] ?? 0) : 0;
        const claimed = sameDay ? (state.claimedDailyCommissions ?? []) : [];
        if (claimed.includes(id)) return { ok: false, message: 'Already claimed today!' };
        if (progress < def.target) return { ok: false, message: `Progress ${progress}/${def.target} not complete yet.` };

        const rewardPatch = applyCommissionReward(state, def.reward);
        set({
          ...rewardPatch,
          commissionResetDay: today,
          dailyCommissionProgress: sameDay ? { ...(state.dailyCommissionProgress ?? {}) } : {},
          claimedDailyCommissions: [...claimed, id],
          claimedActivityMilestones: sameDay ? [...(state.claimedActivityMilestones ?? [])] : [],
        });
        return { ok: true, message: `Claimed ${def.title} (+${def.activityPoints} Activity Pts)!` };
      },

      claimActivityMilestone: (points) => {
        const state = get();
        const def = DAILY_ACTIVITY_MILESTONES.find((m) => m.points === points);
        if (!def) return { ok: false, message: 'Activity chest not found.' };
        const today = getTodayKey();
        const sameDay = state.commissionResetDay === today;
        const claimedDaily = sameDay ? (state.claimedDailyCommissions ?? []) : [];
        const claimedMilestones = sameDay ? (state.claimedActivityMilestones ?? []) : [];
        const currentPts = computeDailyActivityPoints(claimedDaily);
        if (claimedMilestones.includes(points)) return { ok: false, message: 'Activity chest already claimed!' };
        if (currentPts < points) return { ok: false, message: `Need ${points} Activity Points (Current: ${currentPts}).` };

        const rewardPatch = applyCommissionReward(state, def.reward);
        set({
          ...rewardPatch,
          commissionResetDay: today,
          claimedActivityMilestones: [...claimedMilestones, points],
        });
        return { ok: true, message: `Opened ${def.label} (${points} pts)!` };
      },

      claimWeeklyCommission: (id) => {
        const state = get();
        const def = WEEKLY_COMMISSIONS.find((c) => c.id === id);
        if (!def) return { ok: false, message: 'Weekly commission not found.' };
        const weekKey = getCurrentWeekKey();
        const sameWeek = state.weeklyCommissionResetKey === weekKey;
        const progress = sameWeek ? (state.weeklyCommissionProgress?.[id] ?? 0) : 0;
        const claimed = sameWeek ? (state.claimedWeeklyCommissions ?? []) : [];
        if (claimed.includes(id)) return { ok: false, message: 'Already claimed this week!' };
        if (progress < def.target) {
          return { ok: false, message: `Progress ${progress}/${def.target} not complete yet.` };
        }

        const rewardPatch = applyCommissionReward(state, def.reward);
        set({
          ...rewardPatch,
          weeklyCommissionResetKey: weekKey,
          weeklyCommissionProgress: sameWeek ? { ...(state.weeklyCommissionProgress ?? {}) } : {},
          claimedWeeklyCommissions: [...claimed, id],
          claimedWeeklyMilestones: sameWeek ? [...(state.claimedWeeklyMilestones ?? [])] : [],
        });
        return { ok: true, message: `Claimed Weekly: ${def.title} (+${def.activityPoints} Weekly Pts)!` };
      },

      claimWeeklyActivityMilestone: (points) => {
        const state = get();
        const def = WEEKLY_ACTIVITY_MILESTONES.find((m) => m.points === points);
        if (!def) return { ok: false, message: 'Weekly activity chest not found.' };
        const weekKey = getCurrentWeekKey();
        const sameWeek = state.weeklyCommissionResetKey === weekKey;
        const claimedWeekly = sameWeek ? (state.claimedWeeklyCommissions ?? []) : [];
        const claimedMilestones = sameWeek ? (state.claimedWeeklyMilestones ?? []) : [];
        const currentPts = computeWeeklyActivityPoints(claimedWeekly);
        if (claimedMilestones.includes(points)) {
          return { ok: false, message: 'Weekly chest already claimed!' };
        }
        if (currentPts < points) {
          return { ok: false, message: `Need ${points} Weekly Points (Current: ${currentPts}).` };
        }

        const rewardPatch = applyCommissionReward(state, def.reward);
        set({
          ...rewardPatch,
          weeklyCommissionResetKey: weekKey,
          claimedWeeklyMilestones: [...claimedMilestones, points],
        });
        return { ok: true, message: `Opened ${def.label} (${points} Weekly Pts)!` };
      },

      claimPermanentCommission: (id) => {
        const state = get();
        const def = PERMANENT_COMMISSIONS.find((c) => c.id === id);
        if (!def) return { ok: false, message: 'Milestone not found.' };
        const claimed = state.claimedPermanentCommissions ?? [];
        if (claimed.includes(id)) return { ok: false, message: 'Already claimed!' };
        const prog = def.getProgress(state);
        if (prog < def.target) return { ok: false, message: `Progress ${prog}/${def.target} not complete.` };

        const rewardPatch = applyCommissionReward(state, def.reward);
        set({
          ...rewardPatch,
          claimedPermanentCommissions: [...claimed, id],
        });
        return { ok: true, message: `Claimed Milestone: ${def.title}!` };
      },

      claimAllCommissions: () => {
        let count = 0;
        const today = getTodayKey();
        const weekKey = getCurrentWeekKey();
        for (const c of DAILY_COMMISSIONS) {
          const st = get();
          const sameDay = st.commissionResetDay === today;
          const prog = sameDay ? (st.dailyCommissionProgress?.[c.id] ?? 0) : 0;
          const claimed = sameDay ? (st.claimedDailyCommissions ?? []) : [];
          if (prog >= c.target && !claimed.includes(c.id)) {
            if (get().claimDailyCommission(c.id).ok) count += 1;
          }
        }
        for (const m of DAILY_ACTIVITY_MILESTONES) {
          const st = get();
          const sameDay = st.commissionResetDay === today;
          const claimedDaily = sameDay ? (st.claimedDailyCommissions ?? []) : [];
          const claimedMs = sameDay ? (st.claimedActivityMilestones ?? []) : [];
          if (computeDailyActivityPoints(claimedDaily) >= m.points && !claimedMs.includes(m.points)) {
            if (get().claimActivityMilestone(m.points).ok) count += 1;
          }
        }
        for (const w of WEEKLY_COMMISSIONS) {
          const st = get();
          const sameWeek = st.weeklyCommissionResetKey === weekKey;
          const prog = sameWeek ? (st.weeklyCommissionProgress?.[w.id] ?? 0) : 0;
          const claimed = sameWeek ? (st.claimedWeeklyCommissions ?? []) : [];
          if (prog >= w.target && !claimed.includes(w.id)) {
            if (get().claimWeeklyCommission(w.id).ok) count += 1;
          }
        }
        for (const m of WEEKLY_ACTIVITY_MILESTONES) {
          const st = get();
          const sameWeek = st.weeklyCommissionResetKey === weekKey;
          const claimedWeekly = sameWeek ? (st.claimedWeeklyCommissions ?? []) : [];
          const claimedMs = sameWeek ? (st.claimedWeeklyMilestones ?? []) : [];
          if (computeWeeklyActivityPoints(claimedWeekly) >= m.points && !claimedMs.includes(m.points)) {
            if (get().claimWeeklyActivityMilestone(m.points).ok) count += 1;
          }
        }
        for (const p of PERMANENT_COMMISSIONS) {
          const st = get();
          if (
            p.getProgress(st) >= p.target &&
            !(st.claimedPermanentCommissions ?? []).includes(p.id)
          ) {
            if (get().claimPermanentCommission(p.id).ok) count += 1;
          }
        }
        if (count === 0) return { ok: false, count: 0, message: 'No completed commissions ready to claim.' };
        return { ok: true, count, message: `Claimed ${count} commission reward${count > 1 ? 's' : ''}!` };
      },

      getClaimableCommissionsCount: () => {
        const st = get();
        const today = getTodayKey();
        const weekKey = getCurrentWeekKey();
        const sameDay = st.commissionResetDay === today;
        const claimedDaily = sameDay ? (st.claimedDailyCommissions ?? []) : [];
        const claimedMs = sameDay ? (st.claimedActivityMilestones ?? []) : [];
        const sameWeek = st.weeklyCommissionResetKey === weekKey;
        const claimedWeekly = sameWeek ? (st.claimedWeeklyCommissions ?? []) : [];
        const claimedWMs = sameWeek ? (st.claimedWeeklyMilestones ?? []) : [];
        let total = 0;
        for (const c of DAILY_COMMISSIONS) {
          const prog = sameDay ? (st.dailyCommissionProgress?.[c.id] ?? 0) : 0;
          if (prog >= c.target && !claimedDaily.includes(c.id)) total += 1;
        }
        const pts = computeDailyActivityPoints(claimedDaily);
        for (const m of DAILY_ACTIVITY_MILESTONES) {
          if (pts >= m.points && !claimedMs.includes(m.points)) total += 1;
        }
        for (const w of WEEKLY_COMMISSIONS) {
          const prog = sameWeek ? (st.weeklyCommissionProgress?.[w.id] ?? 0) : 0;
          if (prog >= w.target && !claimedWeekly.includes(w.id)) total += 1;
        }
        const wPts = computeWeeklyActivityPoints(claimedWeekly);
        for (const m of WEEKLY_ACTIVITY_MILESTONES) {
          if (wPts >= m.points && !claimedWMs.includes(m.points)) total += 1;
        }
        for (const p of PERMANENT_COMMISSIONS) {
          if (
            p.getProgress(st) >= p.target &&
            !(st.claimedPermanentCommissions ?? []).includes(p.id)
          ) {
            total += 1;
          }
        }
        return total;
      },

      getCheckInStatus: () => {
        const st = get();
        return resolveCheckInStatus(
          st.checkInCycle,
          st.checkInClaimedDays,
          st.checkInLastClaimDate,
          getTodayKey(),
        );
      },

      claimDailyCheckIn: () => {
        const st = get();
        const today = getTodayKey();
        const status = resolveCheckInStatus(
          st.checkInCycle,
          st.checkInClaimedDays,
          st.checkInLastClaimDate,
          today,
        );
        if (!status.canClaimToday || status.nextClaimableDay === null) {
          return { ok: false, message: 'Today’s Starfall Check-In already claimed! Return tomorrow.' };
        }
        const dayDef = STARFALL_CHECKIN_DAYS.find((d) => d.day === status.nextClaimableDay);
        if (!dayDef) {
          return { ok: false, message: 'Check-In reward not found.' };
        }

        const rewardPatch = applyCommissionReward(st, dayDef.reward);
        let droppedGear: EquipmentInstance | undefined;
        if (dayDef.reward.gearCrateRarity && rewardPatch.equipmentInventory) {
          droppedGear = rewardPatch.equipmentInventory[0];
        }

        if (dayDef.allFactionEssences && dayDef.allFactionEssences > 0) {
          const q = dayDef.allFactionEssences;
          rewardPatch.factionEssences = {
            SOLARIS: (st.factionEssences.SOLARIS ?? 0) + q,
            ASTRAL: (st.factionEssences.ASTRAL ?? 0) + q,
            VERDANT: (st.factionEssences.VERDANT ?? 0) + q,
            ASHEN: (st.factionEssences.ASHEN ?? 0) + q,
          };
        }

        set({
          ...rewardPatch,
          checkInCycle: status.activeCycle,
          checkInClaimedDays: [...status.claimedInCycle, dayDef.day],
          checkInLastClaimDate: today,
        });
        return {
          ok: true,
          message: `Day ${dayDef.day} Check-In Claimed — ${dayDef.title}!`,
          dayDef,
          droppedGear,
        };
      },

      getRaidAttemptsLeft: () => {
        const st = get();
        const today = getTodayKey();
        const used = st.raidAttemptsResetDay === today ? (st.raidAttemptsUsedToday ?? 0) : 0;
        return {
          left: Math.max(0, DAILY_RAID_ATTEMPTS - used),
          max: DAILY_RAID_ATTEMPTS,
        };
      },

      claimRaidMilestone: (score) => {
        const st = get();
        const weekKey = getCurrentWeekKey();
        const sameWeek = st.raidWeekKey === weekKey;
        const best = sameWeek ? (st.raidWeeklyBestScore ?? 0) : 0;
        const claimed = sameWeek ? (st.claimedRaidMilestones ?? []) : [];
        const def = WEEKLY_RAID_MILESTONES.find((m) => m.score === score);
        if (!def) return { ok: false, message: 'Raid milestone not found.' };
        if (claimed.includes(score)) return { ok: false, message: 'Weekly Raid reward already claimed!' };
        if (best < score) {
          return {
            ok: false,
            message: `Reach ${score.toLocaleString()} Weekly Raid Score first (Current: ${best.toLocaleString()}).`,
          };
        }
        const rewardPatch = applyCommissionReward(st, def.reward);
        const bonusMedals = 35;
        set({
          ...rewardPatch,
          raidMedals: (st.raidMedals ?? 0) + bonusMedals,
          raidWeekKey: weekKey,
          claimedRaidMilestones: [...claimed, score],
        });
        return {
          ok: true,
          message: `Claimed ${def.rankLabel} Raid Milestone (+${bonusMedals} Raid Medals)!`,
        };
      },

      claimAllRaidMilestones: () => {
        let count = 0;
        const weekKey = getCurrentWeekKey();
        for (const ms of WEEKLY_RAID_MILESTONES) {
          const st = get();
          const sameWeek = st.raidWeekKey === weekKey;
          const best = sameWeek ? (st.raidWeeklyBestScore ?? 0) : 0;
          const claimed = sameWeek ? (st.claimedRaidMilestones ?? []) : [];
          if (best >= ms.score && !claimed.includes(ms.score)) {
            if (get().claimRaidMilestone(ms.score).ok) count += 1;
          }
        }
        for (const lr of WEEKLY_RAID_LADDER_REWARDS) {
          const st = get();
          const sameWeek = st.raidWeekKey === weekKey;
          const best = sameWeek ? (st.raidWeeklyBestScore ?? 0) : 0;
          const claimedRanks = sameWeek ? (st.claimedRaidLadderRanks ?? []) : [];
          if (best >= lr.minScore && !claimedRanks.includes(lr.rankCap)) {
            if (get().claimRaidLadderReward(lr.rankCap).ok) count += 1;
          }
        }
        if (count === 0) return { ok: false, count: 0, message: 'No Raid milestones ready to claim.' };
        return {
          ok: true,
          count,
          message: `Claimed ${count} Weekly Raid reward${count > 1 ? 's' : ''}!`,
        };
      },

      buyRaidShopItem: (offerId) => {
        const st = get();
        const weekKey = getCurrentWeekKey();
        const offer = RAID_MEDAL_SHOP_OFFERS.find((o) => o.id === offerId);
        if (!offer) return { ok: false, message: 'Raid Shop offer not found.' };
        const sameWeek = st.raidShopWeekKey === weekKey;
        const purchases = sameWeek ? { ...(st.raidShopPurchases ?? {}) } : {};
        const bought = purchases[offerId] ?? 0;
        if (offer.weeklyLimit > 0 && bought >= offer.weeklyLimit) {
          return { ok: false, message: 'Weekly stock depleted! Resets Monday.' };
        }
        const medals = st.raidMedals ?? 0;
        if (medals < offer.medalCost) {
          return {
            ok: false,
            message: `Need ${offer.medalCost} Raid Medals (Have ${medals}). Challenge World Bosses to earn more!`,
          };
        }

        const patch: Partial<PlayerSaveState> = {
          raidMedals: medals - offer.medalCost,
          raidShopWeekKey: weekKey,
          raidShopPurchases: { ...purchases, [offerId]: bought + 1 },
        };

        let msg = `Exchanged ${offer.name}!`;
        let droppedGear: EquipmentInstance | undefined;

        if (offer.reward.kind === 'GEAR_CRATE') {
          const gear = generateEquipment({ rarity: offer.reward.rarity });
          droppedGear = gear;
          patch.equipmentInventory = [gear, ...st.equipmentInventory];
          msg = `Forged ${gear.rarity} ${gear.name}!`;
        } else if (offer.reward.kind === 'STAR_DUST') {
          patch.starDust = st.starDust + offer.reward.amount;
        } else if (offer.reward.kind === 'MATERIAL') {
          const { material, amount } = offer.reward;
          if (material === 'astralAnvilCores') patch.astralAnvilCores = st.astralAnvilCores + amount;
          else if (material === 'starCores') patch.starCores = st.starCores + amount;
          else if (material === 'dungeonTickets') patch.dungeonTickets = (st.dungeonTickets ?? 0) + amount;
          else if (material === 'relicFragments') patch.relicFragments = st.relicFragments + amount;
          else if (material === 'bondGifts') patch.bondGifts = st.bondGifts + amount;
        }

        set(patch);
        return { ok: true, message: msg, droppedGear };
      },

      claimRaidLadderReward: (rankCap) => {
        const st = get();
        const weekKey = getCurrentWeekKey();
        const sameWeek = st.raidWeekKey === weekKey;
        const best = sameWeek ? (st.raidWeeklyBestScore ?? 0) : 0;
        const claimed = sameWeek ? (st.claimedRaidLadderRanks ?? []) : [];
        const def = WEEKLY_RAID_LADDER_REWARDS.find((r) => r.rankCap === rankCap);
        if (!def) return { ok: false, message: 'Ladder tier reward not found.' };
        if (claimed.includes(rankCap)) return { ok: false, message: 'Ladder reward already claimed this week!' };
        if (best < def.minScore) {
          return {
            ok: false,
            message: `Score ${def.minScore.toLocaleString()}+ PTS to reach ${def.label}.`,
          };
        }
        set({
          raidWeekKey: weekKey,
          raidMedals: (st.raidMedals ?? 0) + def.medals,
          starlightCrystals: st.starlightCrystals + def.crystals,
          claimedRaidLadderRanks: [...claimed, rankCap],
        });
        return {
          ok: true,
          message: `Claimed ${def.label} Ladder Bonus: +${def.medals} Raid Medals & +${def.crystals} Crystals!`,
        };
      },

      startOrResetLabyrinthRun: (squadPower) => {
        const st = get();
        const weekKey = getCurrentWeekKey();
        const sameWeek = st.labyrinthWeekKey === weekKey;
        const freshRun = generateLabyrinthRun(weekKey, squadPower);
        set({
          labyrinthWeekKey: weekKey,
          labyrinthWeeklyClears: sameWeek ? (st.labyrinthWeeklyClears ?? 0) : 0,
          claimedLabyrinthMilestones: sameWeek ? (st.claimedLabyrinthMilestones ?? []) : [],
          labyrinthRun: freshRun,
        });
      },

      resolveLabyrinthNonCombatNode: (nodeId, restChoice = 'HEAL') => {
        const st = get();
        const run = st.labyrinthRun;
        if (!run) return { ok: false, message: 'Start a Labyrinth Expedition first.' };
        if (run.pendingBlessingChoices.length > 0) {
          return { ok: false, message: 'Pick your pending Astral Blessing first!' };
        }
        if (!run.availableNodeIds.includes(nodeId)) {
          return { ok: false, message: 'This Labyrinth node is not currently reachable.' };
        }
        const node = run.nodes.find((n) => n.id === nodeId);
        if (!node) return { ok: false, message: 'Node not found.' };

        const updatedNodes = run.nodes.map((n) => (n.id === nodeId ? { ...n, cleared: true } : n));

        if (node.type === 'ALTAR') {
          const bias = node.depth >= 4 ? 'MYTHIC' : 'ELITE';
          const choices = rollBlessingChoices(run.activeBlessingIds, bias);
          set({
            labyrinthRun: {
              ...run,
              nodes: updatedNodes,
              currentDepth: Math.max(run.currentDepth, node.depth),
              availableNodeIds: node.nextIds,
              pendingBlessingChoices: choices,
            },
          });
          return { ok: true, message: 'Astral Altar resonated! Choose 1 of 3 Astral Blessings.' };
        }

        if (node.type === 'REST') {
          const nextRatios: Record<string, number> = { ...run.heroHpRatios };
          if (restChoice === 'REVIVE') {
            let revivedName: string | null = null;
            for (const hid of st.squadIds) {
              const cur = nextRatios[hid] ?? 1;
              if (cur <= 0 && !revivedName) {
                nextRatios[hid] = 0.65;
                revivedName = HERO_MAP[hid]?.name ?? hid;
              } else if (cur > 0) {
                nextRatios[hid] = Math.min(1, cur + 0.25);
              }
            }
            set({
              labyrinthRun: {
                ...run,
                nodes: updatedNodes,
                currentDepth: Math.max(run.currentDepth, node.depth),
                availableNodeIds: node.nextIds,
                heroHpRatios: nextRatios,
              },
            });
            return {
              ok: true,
              message: revivedName
                ? `Revived ${revivedName} (65% HP) & healed allies +25% HP!`
                : 'Restored all allies +25% HP at Celestial Spring!',
            };
          } else {
            for (const hid of st.squadIds) {
              const cur = nextRatios[hid] ?? 1;
              if (cur > 0) {
                nextRatios[hid] = Math.min(1, cur + 0.55);
              }
            }
            set({
              labyrinthRun: {
                ...run,
                nodes: updatedNodes,
                currentDepth: Math.max(run.currentDepth, node.depth),
                availableNodeIds: node.nextIds,
                heroHpRatios: nextRatios,
              },
            });
            return { ok: true, message: 'Celestial Spring restored +55% Max HP to all living allies!' };
          }
        }

        if (node.type === 'TREASURE') {
          const choices = rollBlessingChoices(run.activeBlessingIds, 'STANDARD');
          set({
            gold: st.gold + 8500,
            forgeStones: st.forgeStones + 8,
            relicFragments: st.relicFragments + 6,
            starCores: st.starCores + 1,
            labyrinthRun: {
              ...run,
              nodes: updatedNodes,
              currentDepth: Math.max(run.currentDepth, node.depth),
              availableNodeIds: node.nextIds,
              pendingBlessingChoices: choices,
            },
          });
          return {
            ok: true,
            message: 'Opened Star Vault! +8,500g • ×8 Stones • ×6 Relic Frags • ×1 Star Core + Bonus Blessing!',
          };
        }

        return { ok: false, message: 'Deploy into combat to clear this node.' };
      },

      pickLabyrinthBlessing: (blessingId) => {
        const st = get();
        const run = st.labyrinthRun;
        if (!run || !run.pendingBlessingChoices.includes(blessingId)) {
          return { ok: false, message: 'Blessing choice unavailable.' };
        }
        set({
          labyrinthRun: {
            ...run,
            activeBlessingIds: [...run.activeBlessingIds, blessingId],
            pendingBlessingChoices: [],
          },
        });
        return { ok: true, message: 'Astral Blessing bound to your Expedition Squad!' };
      },

      claimLabyrinthMilestone: (clears) => {
        const st = get();
        const weekKey = getCurrentWeekKey();
        const sameWeek = st.labyrinthWeekKey === weekKey;
        const count = sameWeek ? (st.labyrinthWeeklyClears ?? 0) : 0;
        const claimed = sameWeek ? (st.claimedLabyrinthMilestones ?? []) : [];
        const def = WEEKLY_LABYRINTH_MILESTONES.find((m) => m.clears === clears);
        if (!def) return { ok: false, message: 'Labyrinth milestone not found.' };
        if (claimed.includes(clears)) return { ok: false, message: 'Already claimed this week!' };
        if (count < clears) {
          return { ok: false, message: `Clear ${clears} Labyrinth Run(s) this week (Current: ${count}).` };
        }
        const rewardPatch = applyCommissionReward(st, def.reward);
        set({
          ...rewardPatch,
          labyrinthWeekKey: weekKey,
          claimedLabyrinthMilestones: [...claimed, clears],
        });
        return { ok: true, message: `Claimed Labyrinth Milestone: ${def.label}!` };
      },

      claimAllLabyrinthMilestones: () => {
        let count = 0;
        const weekKey = getCurrentWeekKey();
        for (const ms of WEEKLY_LABYRINTH_MILESTONES) {
          const st = get();
          const sameWeek = st.labyrinthWeekKey === weekKey;
          const clears = sameWeek ? (st.labyrinthWeeklyClears ?? 0) : 0;
          const claimed = sameWeek ? (st.claimedLabyrinthMilestones ?? []) : [];
          if (clears >= ms.clears && !claimed.includes(ms.clears)) {
            if (get().claimLabyrinthMilestone(ms.clears).ok) count += 1;
          }
        }
        if (count === 0) return { ok: false, count: 0, message: 'No Labyrinth milestones ready to claim.' };
        return {
          ok: true,
          count,
          message: `Claimed ${count} Labyrinth reward${count > 1 ? 's' : ''}!`,
        };
      },

      getColosseumTicketsLeft: () => {
        const st = get();
        const today = getTodayKey();
        const used = st.colosseumResetDay === today ? (st.colosseumMatchesUsedToday ?? 0) : 0;
        return {
          left: Math.max(0, DAILY_COLOSSEUM_TICKETS - used),
          max: DAILY_COLOSSEUM_TICKETS,
        };
      },

      setColosseumDefensePreset: (presetIndex) => {
        set({ colosseumDefensePresetIndex: presetIndex });
      },

      refreshColosseumRivals: () => {
        const st = get();
        set({ colosseumRefreshSeed: (st.colosseumRefreshSeed ?? 1) + 1 });
      },

      claimColosseumTierReward: (tierId) => {
        const st = get();
        const weekKey = getCurrentWeekKey();
        const sameWeek = st.colosseumWeekKey === weekKey;
        const rating = sameWeek
          ? (st.colosseumRating ?? COLOSSEUM_BASE_RATING)
          : COLOSSEUM_BASE_RATING;
        const claimed = sameWeek ? (st.colosseumClaimedTiers ?? []) : [];
        const tier = COLOSSEUM_TIERS.find((t) => t.id === tierId);
        if (!tier) return { ok: false, message: 'Colosseum tier not found.' };
        if (claimed.includes(tierId)) return { ok: false, message: 'Already claimed this week!' };
        if (rating < tier.minRating) {
          return {
            ok: false,
            message: `Reach ${tier.minRating.toLocaleString()} Arena Rating to unlock ${tier.name}!`,
          };
        }
        const rewardPatch = applyCommissionReward(st, tier.reward);
        set({
          ...rewardPatch,
          colosseumWeekKey: weekKey,
          colosseumCoins: (st.colosseumCoins ?? 0) + (tier.reward.arenaCoins ?? 0),
          colosseumClaimedTiers: [...claimed, tierId],
        });
        return { ok: true, message: `Claimed ${tier.name} Tier Reward!` };
      },

      buyColosseumShopItem: (offerId) => {
        const st = get();
        const weekKey = getCurrentWeekKey();
        const purchases =
          st.colosseumShopWeekKey === weekKey ? { ...(st.colosseumShopPurchases ?? {}) } : {};
        const offer = COLOSSEUM_SHOP_OFFERS.find((o) => o.id === offerId);
        if (!offer) return { ok: false, message: 'Arena shop item not found.' };
        const bought = purchases[offerId] ?? 0;
        if (bought >= offer.weeklyLimit) {
          return { ok: false, message: 'Weekly stock sold out! Resets Monday.' };
        }
        const curCoins = st.colosseumCoins ?? 0;
        if (curCoins < offer.priceCoins) {
          return { ok: false, message: `Need ${offer.priceCoins} Arena Coins (Have ${curCoins}).` };
        }
        const patch: Partial<PlayerSaveState> = {
          colosseumCoins: curCoins - offer.priceCoins,
          colosseumShopWeekKey: weekKey,
          colosseumShopPurchases: { ...purchases, [offerId]: bought + 1 },
        };
        let droppedGear: EquipmentInstance | undefined;
        let msg = `Purchased ${offer.name}!`;
        if (offer.reward.kind === 'CRYSTALS') {
          patch.starlightCrystals = st.starlightCrystals + offer.reward.amount;
        } else if (offer.reward.kind === 'GOLD') {
          patch.gold = st.gold + offer.reward.amount;
        } else if (offer.reward.kind === 'MATERIAL') {
          const { material, amount } = offer.reward;
          if (material === 'sweepTickets') {
            patch.sweepTickets = (st.sweepTickets ?? STARTER_SWEEP_TICKETS) + amount;
          } else if (material === 'dungeonTickets') {
            patch.dungeonTickets = (st.dungeonTickets ?? 0) + amount;
          } else if (material === 'starCores') {
            patch.starCores = st.starCores + amount;
          } else if (material === 'astralAnvilCores') {
            patch.astralAnvilCores = st.astralAnvilCores + amount;
          } else if (material === 'forgeStones') {
            patch.forgeStones = st.forgeStones + amount;
          } else if (material === 'starIronIngots') {
            patch.starIronIngots = st.starIronIngots + amount;
          } else if (material === 'relicFragments') {
            patch.relicFragments = st.relicFragments + amount;
          } else if (material === 'expPotions') {
            patch.expPotions = st.expPotions + amount;
          } else if (material === 'bondGifts') {
            patch.bondGifts = st.bondGifts + amount;
          }
        } else if (offer.reward.kind === 'GEAR_CRATE') {
          const gear = generateEquipment({ rarity: offer.reward.minRarity });
          droppedGear = gear;
          patch.equipmentInventory = [gear, ...st.equipmentInventory];
          msg = `Forged ${gear.rarity} ${gear.name}!`;
        }
        set(patch);
        return { ok: true, message: msg, droppedGear };
      },

      getEndgameNotificationCount: () => {
        const st = get();
        const weekKey = getCurrentWeekKey();
        let total = 0;
        if (st.raidWeekKey === weekKey) {
          const best = st.raidWeeklyBestScore ?? 0;
          const claimed = st.claimedRaidMilestones ?? [];
          for (const m of WEEKLY_RAID_MILESTONES) {
            if (best >= m.score && !claimed.includes(m.score)) total += 1;
          }
          const claimedLadder = st.claimedRaidLadderRanks ?? [];
          for (const lr of WEEKLY_RAID_LADDER_REWARDS) {
            if (best >= lr.minScore && !claimedLadder.includes(lr.rankCap)) total += 1;
          }
        }
        if (st.labyrinthWeekKey === weekKey) {
          const clears = st.labyrinthWeeklyClears ?? 0;
          const claimed = st.claimedLabyrinthMilestones ?? [];
          for (const m of WEEKLY_LABYRINTH_MILESTONES) {
            if (clears >= m.clears && !claimed.includes(m.clears)) total += 1;
          }
        }
        const arenaRating =
          st.colosseumWeekKey === weekKey
            ? (st.colosseumRating ?? COLOSSEUM_BASE_RATING)
            : COLOSSEUM_BASE_RATING;
        const arenaClaimed = st.colosseumWeekKey === weekKey ? (st.colosseumClaimedTiers ?? []) : [];
        for (const t of COLOSSEUM_TIERS) {
          if (arenaRating >= t.minRating && !arenaClaimed.includes(t.id)) total += 1;
        }
        return total;
      },

      resetSave: () => set(buildDefaultSaveState()),
    }),
    {
      name: 'starlight-chasers-save-v3',
    },
  ),
);
