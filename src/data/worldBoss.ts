import type { CommissionReward } from './commissions';
import type { Faction, RaidDifficultyTier, StageDef, WorldBossId } from '../types/game';

export const DAILY_RAID_ATTEMPTS = 3;
export const RAID_TIME_LIMIT_SEC = 90;

export interface RaidShopOfferDef {
  id: string;
  name: string;
  subtitle: string;
  medalCost: number;
  weeklyLimit: number;
  accentColor: string;
  badge?: string;
  reward:
    | { kind: 'GEAR_CRATE'; rarity: 'LEGENDARY' }
    | { kind: 'STAR_DUST'; amount: number }
    | {
        kind: 'MATERIAL';
        material:
          | 'astralAnvilCores'
          | 'starCores'
          | 'dungeonTickets'
          | 'relicFragments'
          | 'bondGifts';
        amount: number;
      };
}

export const RAID_MEDAL_SHOP_OFFERS: RaidShopOfferDef[] = [
  {
    id: 'raid_shop_leg_gear',
    name: 'Sovereign Gear Crate',
    subtitle: 'Guaranteed Legendary 3-Substat Equipment',
    medalCost: 280,
    weeklyLimit: 1,
    accentColor: '#f5c84c',
    badge: 'LEGENDARY',
    reward: { kind: 'GEAR_CRATE', rarity: 'LEGENDARY' },
  },
  {
    id: 'raid_shop_anvil',
    name: 'Astral Anvil Cores ×2',
    subtitle: 'High-tier +11–+15 Forge & Substat Reforge',
    medalCost: 110,
    weeklyLimit: 2,
    accentColor: '#38e8ff',
    badge: 'FORGE',
    reward: { kind: 'MATERIAL', material: 'astralAnvilCores', amount: 2 },
  },
  {
    id: 'raid_shop_star_cores',
    name: 'Starlight Cores ×3',
    subtitle: 'Awakening ★1–★6 & Transcendence Catalyst',
    medalCost: 100,
    weeklyLimit: 3,
    accentColor: '#e879f9',
    reward: { kind: 'MATERIAL', material: 'starCores', amount: 3 },
  },
  {
    id: 'raid_shop_star_dust',
    name: 'Celestial Star Dust ×30',
    subtitle: 'Exchange for UR / SSR Hero Shards in Shop',
    medalCost: 85,
    weeklyLimit: 2,
    accentColor: '#c084fc',
    reward: { kind: 'STAR_DUST', amount: 30 },
  },
  {
    id: 'raid_shop_tickets',
    name: 'Rift Dungeon Tickets ×2',
    subtitle: 'Extra Rift entries for Auto-Repeat & Sweeps',
    medalCost: 70,
    weeklyLimit: 3,
    accentColor: '#34d399',
    reward: { kind: 'MATERIAL', material: 'dungeonTickets', amount: 2 },
  },
  {
    id: 'raid_shop_relic_frags',
    name: 'Relic Fragments ×12',
    subtitle: 'Craft & refine Starlight Relics in Relic Vault',
    medalCost: 75,
    weeklyLimit: 3,
    accentColor: '#22d3ee',
    reward: { kind: 'MATERIAL', material: 'relicFragments', amount: 12 },
  },
  {
    id: 'raid_shop_bond_gifts',
    name: 'Starlight Bond Gifts ×4',
    subtitle: 'Raise Hero Bond Levels for permanent stats',
    medalCost: 55,
    weeklyLimit: 3,
    accentColor: '#fb7185',
    reward: { kind: 'MATERIAL', material: 'bondGifts', amount: 4 },
  },
];

export interface RaidLadderBenchmark {
  rank: number;
  commanderName: string;
  squadTag: string;
  leadHeroId: string;
  score: number;
}

export const WEEKLY_RAID_LADDER_BENCHMARKS: RaidLadderBenchmark[] = [
  { rank: 1, commanderName: 'Archon Lysander', squadTag: 'Sylphael • Velaris • Ignara • Veridion', leadHeroId: 'sylphael', score: 36000000 },
  { rank: 2, commanderName: 'Valkyrie Soren', squadTag: 'Velaris • Astraea • Ignara • Veridion', leadHeroId: 'velaris', score: 25500000 },
  { rank: 3, commanderName: 'Nova Kestrel', squadTag: 'Malakhia • Sylphael • Astraea • Aurelia', leadHeroId: 'astraea', score: 17500000 },
  { rank: 4, commanderName: 'Cinder Warden', squadTag: 'Malakhia • Ignara • Vespera • Veridion', leadHeroId: 'ignara', score: 12500000 },
  { rank: 5, commanderName: 'Aegis Solara', squadTag: 'Arcturus • Khorvus • Vaelen • Aurelia', leadHeroId: 'aurelia', score: 8500000 },
  { rank: 6, commanderName: 'Chrono Weaver', squadTag: 'Briarok • Zephyrion • Elara • Noctis', leadHeroId: 'zephyrion', score: 5200000 },
  { rank: 7, commanderName: 'Starfall Rhea', squadTag: 'Draven • Vaelen • Seraphina • Aurelia', leadHeroId: 'vaelen', score: 3100000 },
  { rank: 8, commanderName: 'Eclipse Kairo', squadTag: 'Garrick • Elara • Khorvus • Sylvaris', leadHeroId: 'seraphina', score: 1650000 },
  { rank: 9, commanderName: 'Verdant Orin', squadTag: 'Garrick • Vaelen • Pyra • Lyra', leadHeroId: 'sylvaris', score: 880000 },
  { rank: 10, commanderName: 'Vanguard Nyx', squadTag: 'Garrick • Vaelen • Nyx • Clara', leadHeroId: 'draven', score: 420000 },
];

export interface RaidLadderTierReward {
  rankCap: number; // e.g., 10 = Top 10, 5 = Top 5, 3 = Top 3, 1 = Rank #1
  label: string;
  minScore: number;
  medals: number;
  crystals: number;
  color: string;
}

export const WEEKLY_RAID_LADDER_REWARDS: RaidLadderTierReward[] = [
  { rankCap: 10, label: 'Sanctum Top 10', minScore: 420000, medals: 50, crystals: 60, color: '#cbd5e1' },
  { rankCap: 5, label: 'Sanctum Top 5', minScore: 8500000, medals: 95, crystals: 130, color: '#38e8ff' },
  { rankCap: 3, label: 'Sanctum Top 3', minScore: 17500000, medals: 150, crystals: 210, color: '#e879f9' },
  { rankCap: 1, label: 'Rank #1 Sovereign', minScore: 36000000, medals: 230, crystals: 320, color: '#fde047' },
];

export function computeRaidRunMedals(
  score: number,
  barsCleared: number,
  tier: RaidDifficultyTier = 1,
): number {
  const base = 20 + tier * 12;
  const barBonus = barsCleared * 8;
  const scoreBonus = Math.min(95, Math.floor(score / 300000) * 3);
  return Math.max(18, Math.round(base + barBonus + scoreBonus));
}

export interface WorldBossDef {
  id: WorldBossId;
  enemyId: string;
  name: string;
  title: string;
  subtitle: string;
  lore: string;
  themeColor: string;
  spriteAsset: string;
  arenaAsset: string;
  weakFactions: [Faction, Faction];
  signatureMechanic: string;
  baseBarHp: number;
  baseEnemyScale: number;
}

export const WORLD_BOSSES: WorldBossDef[] = [
  {
    id: 'helios',
    enemyId: 'raid_helios_prime',
    name: 'Helios-Prime',
    title: 'The Shattered Sun-Engine',
    subtitle: 'Solaris Orbital War-Colossus',
    lore: 'Awakened atop the Sundered Eclipse Colosseum, Helios-Prime channels fractured First Pillar radiance into searing orbital rays. Astral & Ashen Chasers pierce its gilded reactor plating.',
    themeColor: '#f5c84c',
    spriteAsset: '/assets/enemies/boss_raid_helios.webp',
    arenaAsset: '/assets/environments/env_world_boss_raid.webp',
    weakFactions: ['ASTRAL', 'ASHEN'],
    signatureMechanic:
      'SIGNATURE: Solar Flare Supernova (20-Hit Solar Barrier DPS-check — shatter within 4s to Break Boss or suffer 310% ATK AoE + Scorched -40% Heal!) & Orbital Prism Sweep (2-phase rotating cross-lasers that drain SP). Overdrive ramps +22% HP / +16% ATK / +12% DEF per Bar!',
    baseBarHp: 460000,
    baseEnemyScale: 3.4,
  },
  {
    id: 'nihilus',
    enemyId: 'raid_nihilus_rex',
    name: 'Nihilus-Rex',
    title: 'Devourer of Star-Lanes',
    subtitle: 'Abyssal Void Dragon-Leviathan',
    lore: 'Emerging from the crimson rift beyond Shattered Zenith, Nihilus-Rex feasts on broken starlight. Solaris Vanguard blades and Verdant Sanctuary blessings sever its void armor.',
    themeColor: '#c084fc',
    spriteAsset: '/assets/enemies/boss_raid_nihilus.webp',
    arenaAsset: '/assets/environments/env_world_boss_raid.webp',
    weakFactions: ['SOLARIS', 'VERDANT'],
    signatureMechanic:
      'SIGNATURE: Event Horizon Singularity (pulls squad into gravity vortex — STUN_CANCEL or Evade before 300% ATK Void Collapse drains -18 Ult Gauge!) & Abyssal Rift Rend (3-hit carry assassination inflicting Void Corrosion -30% DEF). Overdrive +22% HP / +16% ATK / +12% DEF per Bar!',
    baseBarHp: 485000,
    baseEnemyScale: 3.55,
  },
  {
    id: 'ignis',
    enemyId: 'raid_ignis_valkyr',
    name: 'Ignis-Valkyr',
    title: 'Three-Crowned Caldera Sovereign',
    subtitle: 'Tri-Elemental Hydra Calamity',
    lore: 'Forged where volcanic magma, glacial frost, and storm lightning collide. Astral precision and Verdant sustain are key to surviving its escalating elemental barrage.',
    themeColor: '#fb923c',
    spriteAsset: '/assets/enemies/boss_raid_ignis.webp',
    arenaAsset: '/assets/environments/env_world_boss_raid.webp',
    weakFactions: ['ASTRAL', 'VERDANT'],
    signatureMechanic:
      'SIGNATURE: Tri-Elemental Cataclysm cycles 3 Crowns: MAGMA (7 tracking meteors + Scorched), GLACIAL (freezes 2 furthest heroes 2.2s + Frost Nova), TEMPEST (Chain Lightning punishes stacked heroes + Boss +30% AtkSpd)! Overdrive +22% HP / +16% ATK / +12% DEF per Bar!',
    baseBarHp: 510000,
    baseEnemyScale: 3.7,
  },
];

export const WORLD_BOSS_MAP: Record<WorldBossId, WorldBossDef> = {
  helios: WORLD_BOSSES[0],
  nihilus: WORLD_BOSSES[1],
  ignis: WORLD_BOSSES[2],
};

export interface RaidTierConfig {
  tier: RaidDifficultyTier;
  label: string;
  subtitle: string;
  recommendedPower: number;
  enemyScaleMult: number;
  scoreMultiplier: number;
  color: string;
  unlockStageId?: string;
  unlockLabel?: string;
}

export const RAID_TIER_CONFIGS: RaidTierConfig[] = [
  {
    tier: 1,
    label: 'Vanguard Raid',
    subtitle: 'Standard 1.0× Score',
    recommendedPower: 55000,
    enemyScaleMult: 1.35,
    scoreMultiplier: 1.0,
    color: '#38e8ff',
  },
  {
    tier: 2,
    label: 'Cataclysm Raid',
    subtitle: '1.4× Score Multiplier',
    recommendedPower: 135000,
    enemyScaleMult: 2.35,
    scoreMultiplier: 1.4,
    color: '#fb923c',
    unlockStageId: 'stage_7_12',
    unlockLabel: 'Clear Ch.7 Boss (7-12)',
  },
  {
    tier: 3,
    label: 'Sovereign Abyss',
    subtitle: '1.95× Score Multiplier',
    recommendedPower: 280000,
    enemyScaleMult: 3.9,
    scoreMultiplier: 1.95,
    color: '#f43f5e',
    unlockStageId: 'hard__stage_5_12',
    unlockLabel: 'Clear Hard Ch.5 (H 5-12)',
  },
];

export function isRaidTierUnlocked(
  tier: RaidDifficultyTier,
  clearedStages: string[],
): boolean {
  const cfg = RAID_TIER_CONFIGS.find((t) => t.tier === tier);
  if (!cfg || !cfg.unlockStageId) return true;
  return clearedStages.includes(cfg.unlockStageId);
}

export interface RaidRankDef {
  id: string;
  label: string;
  minScore: number;
  color: string;
  badgeBg: string;
}

export const RAID_SCORE_RANKS: RaidRankDef[] = [
  { id: 'UNRANKED', label: 'Challenger', minScore: 0, color: '#94a3b8', badgeBg: 'rgba(51,65,85,0.4)' },
  { id: 'BRONZE', label: 'Bronze', minScore: 400000, color: '#d97706', badgeBg: 'rgba(180,83,9,0.35)' },
  { id: 'SILVER', label: 'Silver', minScore: 1400000, color: '#cbd5e1', badgeBg: 'rgba(148,163,184,0.3)' },
  { id: 'GOLD', label: 'Gold', minScore: 3500000, color: '#f5c84c', badgeBg: 'rgba(245,200,76,0.28)' },
  { id: 'PLATINUM', label: 'Platinum', minScore: 8500000, color: '#38e8ff', badgeBg: 'rgba(56,232,255,0.28)' },
  { id: 'DIAMOND', label: 'Diamond', minScore: 18000000, color: '#e879f9', badgeBg: 'rgba(232,121,249,0.28)' },
  { id: 'SOVEREIGN', label: 'Sovereign', minScore: 35000000, color: '#fde047', badgeBg: 'rgba(253,224,71,0.35)' },
];

export interface RaidScoreMilestone {
  score: number;
  rankLabel: string;
  color: string;
  reward: CommissionReward;
}

export const WEEKLY_RAID_MILESTONES: RaidScoreMilestone[] = [
  {
    score: 400000,
    rankLabel: 'Bronze',
    color: '#d97706',
    reward: { crystals: 60, gold: 8000, forgeStones: 6 },
  },
  {
    score: 1400000,
    rankLabel: 'Silver',
    color: '#cbd5e1',
    reward: { crystals: 100, starIronIngots: 3, relicFragments: 5 },
  },
  {
    score: 3500000,
    rankLabel: 'Gold',
    color: '#f5c84c',
    reward: { crystals: 140, astralAnvilCores: 2, starCores: 2 },
  },
  {
    score: 8500000,
    rankLabel: 'Platinum',
    color: '#38e8ff',
    reward: { crystals: 180, astralAnvilCores: 3, relicFragments: 8, dungeonTickets: 1 },
  },
  {
    score: 18000000,
    rankLabel: 'Diamond',
    color: '#e879f9',
    reward: { crystals: 260, astralAnvilCores: 4, starCores: 4, gearCrateRarity: 'EPIC' },
  },
  {
    score: 35000000,
    rankLabel: 'Sovereign',
    color: '#fde047',
    reward: { crystals: 380, astralAnvilCores: 6, starCores: 5, relicFragments: 15, gearCrateRarity: 'LEGENDARY' },
  },
];

export function getFeaturedWorldBossId(weekKey: string): WorldBossId {
  const m = weekKey.match(/W(\d+)$/);
  const wk = m ? Number(m[1]) : 1;
  const order: WorldBossId[] = ['helios', 'nihilus', 'ignis'];
  return order[Math.abs(wk) % order.length];
}

export function getRaidRankForScore(score: number): RaidRankDef {
  let rank = RAID_SCORE_RANKS[0];
  for (const r of RAID_SCORE_RANKS) {
    if (score >= r.minScore) rank = r;
  }
  return rank;
}

export function encodeWorldBossStageId(bossId: WorldBossId, tier: RaidDifficultyTier): string {
  return `raid__${bossId}__${tier}`;
}

export function parseWorldBossStageId(
  stageId: string,
): { bossId: WorldBossId; tier: RaidDifficultyTier } | null {
  if (!stageId.startsWith('raid__')) return null;
  const parts = stageId.split('__');
  const bossId = parts[1] as WorldBossId;
  const tierNum = Number(parts[2]);
  if (!WORLD_BOSS_MAP[bossId]) return null;
  const tier: RaidDifficultyTier = tierNum === 3 ? 3 : tierNum === 2 ? 2 : 1;
  return { bossId, tier };
}

export function buildWorldBossStageDef(
  bossId: WorldBossId,
  tier: RaidDifficultyTier,
  isFeaturedWeekly = false,
): StageDef {
  const boss = WORLD_BOSS_MAP[bossId];
  const tierCfg = RAID_TIER_CONFIGS.find((t) => t.tier === tier) ?? RAID_TIER_CONFIGS[0];
  const scoreMult = Number((tierCfg.scoreMultiplier * (isFeaturedWeekly ? 1.25 : 1.0)).toFixed(2));

  return {
    id: encodeWorldBossStageId(bossId, tier),
    regionId: 'endgame_raid',
    stageNumber: tier,
    code: `RAID T${tier}`,
    name: `${boss.name} — ${tierCfg.label}`,
    chapter: 10,
    subtitle: `${boss.title} • 90s Score Attack (${scoreMult}× Score)`,
    recommendedPower: tierCfg.recommendedPower,
    description: boss.signatureMechanic,
    enemyScale: Number((boss.baseEnemyScale * tierCfg.enemyScaleMult).toFixed(2)),
    isBossStage: true,
    isWorldBoss: true,
    worldBossId: bossId,
    raidWeakFactions: [...boss.weakFactions],
    raidTimeLimitSec: RAID_TIME_LIMIT_SEC,
    raidScoreMultiplier: scoreMult,
    bossNameOverride: boss.name,
    bossTitleOverride: boss.title,
    bossAssetOverride: boss.spriteAsset,
    arenaAsset: boss.arenaAsset,
    arenaTintHex: 0x3b1024,
    ambientMoteColors: [0xf5c84c, 0xf43f5e],
    waves: [
      {
        label: `ABYSSAL WORLD BOSS — ${boss.name.toUpperCase()}`,
        spawns: [{ enemyId: boss.enemyId, count: 1 }],
      },
    ],
    firstClearCrystals: 0,
    repeatCrystals: 0,
    rewards: {
      gold: [6000 * tier, 9500 * tier],
      expPotions: [4 * tier, 7 * tier],
      forgeStones: [4 * tier, 7 * tier],
      starIronIngots: [1 * tier, 2 * tier],
      astralAnvilCores: tier >= 3 ? [1, 2] : tier === 2 ? [0, 1] : undefined,
      starCores: tier >= 2 ? [1, tier] : [0, 1],
      relicFragments: [3 * tier, 5 * tier],
      primaryEssence: boss.weakFactions[0],
      primaryEssenceQty: [2 * tier, 3 * tier],
      targetSetIds: ['VANGUARD', 'ASTRAL_SURGE', 'ASHEN_FURY', 'CHRONO'],
      equipmentDrops: 1,
      rarityWeights:
        tier === 3
          ? { COMMON: 0, RARE: 10, EPIC: 58, LEGENDARY: 32 }
          : tier === 2
            ? { COMMON: 0, RARE: 34, EPIC: 52, LEGENDARY: 14 }
            : { COMMON: 10, RARE: 62, EPIC: 25, LEGENDARY: 3 },
    },
  };
}
