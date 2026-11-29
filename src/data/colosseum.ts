import { HERO_MAP } from './heroes';
import type { CommissionReward } from './commissions';
import type {
  EnemyDef,
  EquipmentRarity,
  MaterialKey,
  StageDef,
} from '../types/game';

export const DAILY_COLOSSEUM_TICKETS = 5;
export const COLOSSEUM_BASE_RATING = 1000;

export type ColosseumTierId =
  | 'BRONZE'
  | 'SILVER'
  | 'GOLD'
  | 'PLATINUM'
  | 'ASTRAL'
  | 'SOVEREIGN';

export interface ColosseumTierDef {
  id: ColosseumTierId;
  name: string;
  minRating: number;
  color: string;
  badgeText: string;
  reward: CommissionReward & { arenaCoins?: number };
}

export const COLOSSEUM_TIERS: ColosseumTierDef[] = [
  {
    id: 'BRONZE',
    name: 'Bronze Initiate',
    minRating: 0,
    color: '#d97706',
    badgeText: 'BRONZE',
    reward: { crystals: 80, gold: 2500, arenaCoins: 60 },
  },
  {
    id: 'SILVER',
    name: 'Silver Duelist',
    minRating: 1120,
    color: '#94a3b8',
    badgeText: 'SILVER',
    reward: { crystals: 160, sweepTickets: 3, arenaCoins: 120 },
  },
  {
    id: 'GOLD',
    name: 'Gold Gladiator',
    minRating: 1320,
    color: '#fbbf24',
    badgeText: 'GOLD',
    reward: { crystals: 280, forgeStones: 12, dungeonTickets: 2, arenaCoins: 200 },
  },
  {
    id: 'PLATINUM',
    name: 'Platinum Vanguard',
    minRating: 1600,
    color: '#38e8ff',
    badgeText: 'PLATINUM',
    reward: { crystals: 420, starCores: 3, starIronIngots: 6, arenaCoins: 300 },
  },
  {
    id: 'ASTRAL',
    name: 'Astral Champion',
    minRating: 1950,
    color: '#c084fc',
    badgeText: 'ASTRAL',
    reward: { crystals: 620, astralAnvilCores: 3, relicFragments: 10, arenaCoins: 420 },
  },
  {
    id: 'SOVEREIGN',
    name: 'Starfall Sovereign',
    minRating: 2350,
    color: '#f43f5e',
    badgeText: 'SOVEREIGN',
    reward: {
      crystals: 900,
      astralAnvilCores: 5,
      gearCrateRarity: 'LEGENDARY',
      arenaCoins: 600,
    },
  },
];

export function getColosseumTierForRating(rating: number): ColosseumTierDef {
  let best = COLOSSEUM_TIERS[0];
  for (const t of COLOSSEUM_TIERS) {
    if (rating >= t.minRating) best = t;
  }
  return best;
}

export interface ColosseumOpponent {
  id: string;
  commanderName: string;
  title: string;
  rating: number;
  powerRating: number;
  difficultyTag: 'CHALLENGER' | 'EVEN MATCH' | 'APEX RIVAL';
  ratingRewardWin: number;
  coinsRewardWin: number;
  squadIds: [string, string, string, string];
  enemyScale: number;
  accentColor: string;
}

const RIVAL_ROSTER_POOL: Array<{
  name: string;
  title: string;
  squad: [string, string, string, string];
  accent: string;
}> = [
  {
    name: 'Kurogane',
    title: 'Solaris Vanguard Captain',
    squad: ['vaelen', 'garrick', 'elara', 'clara'],
    accent: '#f5c84c',
  },
  {
    name: 'Nyxia',
    title: 'Astral Rift Tactician',
    squad: ['seraphina', 'nyx', 'draven', 'aurelia'],
    accent: '#38e8ff',
  },
  {
    name: 'Valkor',
    title: 'Caldera Siege Marshal',
    squad: ['draven', 'vespera', 'vaelen', 'clara'],
    accent: '#f97316',
  },
  {
    name: 'Sylvene',
    title: 'Emerald Covenant Archer',
    squad: ['elara', 'aurelia', 'garrick', 'kael'],
    accent: '#34d399',
  },
  {
    name: 'ChronosV',
    title: 'Zero Meridian Duelist',
    squad: ['velaris', 'zephyrion', 'draven', 'aurelia'],
    accent: '#818cf8',
  },
  {
    name: 'CaelumX',
    title: 'Fifth Pillar Herald',
    squad: ['astraea', 'vaelen', 'garrick', 'aurelia'],
    accent: '#fde047',
  },
  {
    name: 'Malakor',
    title: 'Shattered Halo Warden',
    squad: ['malakhia', 'vespera', 'velaris', 'aurelia'],
    accent: '#f43f5e',
  },
  {
    name: 'AureliaPrime',
    title: 'Grand Starlight Arbiter',
    squad: ['zephyrion', 'elara', 'seraphina', 'draven'],
    accent: '#c084fc',
  },
  {
    name: 'Zephira',
    title: 'Crimson Eclipse Blade',
    squad: ['vespera', 'vaelen', 'seraphina', 'clara'],
    accent: '#fb7185',
  },
];

function seededHash(n: number): number {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * Generates 3 balanced asynchronous 4v4 rival squads calibrated around the player's
 * current Colosseum rating and active squad combat power.
 */
export function generateColosseumOpponents(
  playerRating: number,
  playerPower: number,
  refreshSeed: number,
): ColosseumOpponent[] {
  const safePower = Math.max(8500, playerPower);
  const slots: Array<{
    tag: ColosseumOpponent['difficultyTag'];
    pwrMult: number;
    ratingDelta: number;
    winPts: number;
    winCoins: number;
    preferHighTier: boolean;
  }> = [
    {
      tag: 'CHALLENGER',
      pwrMult: 0.86,
      ratingDelta: -45,
      winPts: 20,
      winCoins: 42,
      preferHighTier: false,
    },
    {
      tag: 'EVEN MATCH',
      pwrMult: 1.02,
      ratingDelta: 25,
      winPts: 28,
      winCoins: 54,
      preferHighTier: playerRating >= 1300,
    },
    {
      tag: 'APEX RIVAL',
      pwrMult: 1.24,
      ratingDelta: 115,
      winPts: 38,
      winCoins: 68,
      preferHighTier: true,
    },
  ];

  const usedIndices = new Set<number>();
  return slots.map((slot, idx) => {
    const h = seededHash(refreshSeed * 131 + idx * 977 + Math.floor(playerRating / 25));
    let poolIdx = h % RIVAL_ROSTER_POOL.length;
    if (slot.preferHighTier && poolIdx < 4) {
      poolIdx = 4 + (h % (RIVAL_ROSTER_POOL.length - 4));
    }
    while (usedIndices.has(poolIdx)) {
      poolIdx = (poolIdx + 1) % RIVAL_ROSTER_POOL.length;
    }
    usedIndices.add(poolIdx);

    const tpl = RIVAL_ROSTER_POOL[poolIdx];
    const jitter = 0.97 + ((h % 7) / 100);
    const rivalPower = Math.round((safePower * slot.pwrMult * jitter) / 50) * 50;
    const rivalRating = Math.max(920, Math.round(playerRating + slot.ratingDelta + ((h % 31) - 15)));
    // Direct 1:1 power scale (enemyScale = rivalPower / 10,000, e.g. 30k -> 3.00, 40k -> 4.00, 120k -> 12.00)
    const enemyScale = Number(Math.max(0.85, rivalPower / 10000).toFixed(2));

    const id = `opp_${refreshSeed}_${idx}_${poolIdx}_${rivalRating}_${Math.round(enemyScale * 100)}`;
    return {
      id,
      commanderName: tpl.name,
      title: tpl.title,
      rating: rivalRating,
      powerRating: rivalPower,
      difficultyTag: slot.tag,
      ratingRewardWin: slot.winPts,
      coinsRewardWin: slot.winCoins,
      squadIds: [...tpl.squad] as [string, string, string, string],
      enemyScale,
      accentColor: tpl.accent,
    };
  });
}

export interface ColosseumShopOffer {
  id: string;
  name: string;
  subtitle: string;
  priceCoins: number;
  weeklyLimit: number;
  badge?: string;
  accentColor: string;
  reward:
    | { kind: 'CRYSTALS'; amount: number }
    | { kind: 'GOLD'; amount: number }
    | { kind: 'MATERIAL'; material: MaterialKey; amount: number }
    | { kind: 'GEAR_CRATE'; minRarity: EquipmentRarity };
}

export const COLOSSEUM_SHOP_OFFERS: ColosseumShopOffer[] = [
  {
    id: 'arena_crystals_200',
    name: 'Starlight Crystals ×200',
    subtitle: 'Weekly Gladiator Crystal stipend for Summons',
    priceCoins: 140,
    weeklyLimit: 4,
    badge: 'POPULAR',
    accentColor: '#38e8ff',
    reward: { kind: 'CRYSTALS', amount: 200 },
  },
  {
    id: 'arena_sweep_tickets_6',
    name: 'Campaign Sweep Tickets ×6',
    subtitle: 'Extra instant Campaign Quick Sweeps beyond 8/8 free runs',
    priceCoins: 90,
    weeklyLimit: 4,
    badge: 'SWEEP',
    accentColor: '#38e8ff',
    reward: { kind: 'MATERIAL', material: 'sweepTickets', amount: 6 },
  },
  {
    id: 'arena_dungeon_tickets_3',
    name: 'Rift Trial Tickets ×3',
    subtitle: 'Extra Rift Dungeon clears for rapid farming',
    priceCoins: 110,
    weeklyLimit: 3,
    badge: 'RIFT',
    accentColor: '#c084fc',
    reward: { kind: 'MATERIAL', material: 'dungeonTickets', amount: 3 },
  },
  {
    id: 'arena_star_cores_4',
    name: 'Starlight Core Pack ×4',
    subtitle: 'Universal Awakening cores for UR & SSR Chasers',
    priceCoins: 150,
    weeklyLimit: 3,
    accentColor: '#e879f9',
    reward: { kind: 'MATERIAL', material: 'starCores', amount: 4 },
  },
  {
    id: 'arena_anvil_cores_2',
    name: 'Astral Anvil Core ×2',
    subtitle: 'Tier 3 catalyst for +11 to +15 Mythic forging',
    priceCoins: 180,
    weeklyLimit: 2,
    badge: 'TIER 3',
    accentColor: '#f5c84c',
    reward: { kind: 'MATERIAL', material: 'astralAnvilCores', amount: 2 },
  },
  {
    id: 'arena_legendary_crate',
    name: 'Gladiator Legendary Crate',
    subtitle: 'Guaranteed Legendary Equipment piece with 3 substats',
    priceCoins: 320,
    weeklyLimit: 1,
    badge: 'LEGENDARY',
    accentColor: '#fde047',
    reward: { kind: 'GEAR_CRATE', minRarity: 'LEGENDARY' },
  },
];

const COLOSSEUM_STAGE_PREFIX = 'colosseum__';

export function encodeColosseumStageId(opp: ColosseumOpponent): string {
  // Format: colosseum__<poolIdx>__<rating>__<scaleX100>__<winPts>__<winCoins>__<name>
  const poolIdx = RIVAL_ROSTER_POOL.findIndex((r) => r.name === opp.commanderName);
  const safePool = poolIdx >= 0 ? poolIdx : 0;
  return `${COLOSSEUM_STAGE_PREFIX}${safePool}__${opp.rating}__${Math.round(opp.enemyScale * 100)}__${opp.ratingRewardWin}__${opp.coinsRewardWin}`;
}

export function parseColosseumStageId(stageId: string): {
  poolIdx: number;
  rivalRating: number;
  enemyScale: number;
  winPts: number;
  winCoins: number;
} | null {
  if (!stageId.startsWith(COLOSSEUM_STAGE_PREFIX)) return null;
  const parts = stageId.slice(COLOSSEUM_STAGE_PREFIX.length).split('__');
  if (parts.length < 5) return null;
  const poolIdx = Math.max(0, Math.min(RIVAL_ROSTER_POOL.length - 1, Number(parts[0]) || 0));
  const rivalRating = Math.max(900, Number(parts[1]) || 1000);
  const enemyScale = Math.max(0.75, (Number(parts[2]) || 100) / 100);
  const winPts = Math.max(15, Number(parts[3]) || 25);
  const winCoins = Math.max(30, Number(parts[4]) || 50);
  return { poolIdx, rivalRating, enemyScale, winPts, winCoins };
}

/**
 * Resolves `arena_hero__<heroId>__leader` or `arena_hero__<heroId>` into a combat EnemyDef
 * so Colosseum 4v4 rivals spawn with their REAL anime combat sprites & role stats in PixiJS!
 */
export function resolveArenaHeroEnemyDef(enemyId: string): EnemyDef | null {
  if (!enemyId.startsWith('arena_hero__')) return null;
  const parts = enemyId.split('__');
  const heroId = parts[1];
  const isLeader = parts[2] === 'leader';
  const hero = HERO_MAP[heroId];
  if (!hero) return null;

  const isTank = hero.role === 'TANK';
  const isHealer = hero.role === 'HEALER';
  const isRanged = hero.role === 'RANGER' || hero.role === 'MAGE' || isHealer;
  const tierMult = hero.tier === 'UR' ? 1.18 : hero.tier === 'SSR' ? 1.06 : 0.96;

  const baseHp = isTank ? 2650 : isHealer ? 1980 : isRanged ? 1780 : 2080;
  const baseAtk = isTank ? 88 : isHealer ? 94 : isRanged ? 124 : 128;
  const baseDef = isTank ? 96 : isHealer ? 66 : isRanged ? 56 : 64;

  return {
    id: enemyId,
    name: isLeader ? `${hero.name} (Leader)` : hero.name,
    title: `${hero.tier} ${hero.role} Rival`,
    isBoss: false,
    isMiniBoss: isLeader,
    hp: Math.round(baseHp * tierMult * (isLeader ? 1.22 : 1.0)),
    atk: Math.round(baseAtk * tierMult * (isLeader ? 1.12 : 1.0)),
    def: Math.round(baseDef * tierMult),
    atkSpeed: Math.max(0.82, Math.min(1.42, hero.baseStats.atkSpeed)),
    moveSpeed: isRanged ? 168 : 202,
    attackRange: isRanged ? 250 : 96,
    scale: isLeader ? 1.08 : 0.98,
    radius: isLeader ? 42 : 34,
    themeColor: hero.themeColor,
    lore: `Colosseum Rival Chaser — ${hero.title}`,
    assetKey: hero.assets.sprite,
  };
}

export function buildColosseumStageDef(stageId: string): StageDef {
  const parsed = parseColosseumStageId(stageId) ?? {
    poolIdx: 0,
    rivalRating: 1050,
    enemyScale: 1.05,
    winPts: 25,
    winCoins: 50,
  };
  const rival = RIVAL_ROSTER_POOL[parsed.poolIdx] ?? RIVAL_ROSTER_POOL[0];
  const leaderHero = HERO_MAP[rival.squad[0]];

  return {
    id: stageId,
    regionId: 'colosseum',
    stageNumber: 1,
    code: 'ARENA 4v4',
    name: `vs ${rival.name}`,
    chapter: 5,
    subtitle: `${rival.title} • Rating ${parsed.rivalRating.toLocaleString()}`,
    recommendedPower: Math.round(parsed.enemyScale * 10000),
    description: `4v4 Starfall Colosseum duel against Commander ${rival.name}'s squad led by ${leaderHero?.name ?? rival.squad[0]}.`,
    enemyScale: parsed.enemyScale,
    isColosseum: true,
    colosseumOpponentName: rival.name,
    colosseumOpponentRating: parsed.rivalRating,
    colosseumWinPts: parsed.winPts,
    colosseumWinCoins: parsed.winCoins,
    arenaAsset: '/assets/environments/env_aurelia_floor.webp',
    arenaTintHex: 0xf5c84c,
    ambientMoteColors: [0xfde047, 0x38e8ff],
    waves: [
      {
        label: `4v4 DUEL — COMMANDER ${rival.name.toUpperCase()}`,
        spawns: rival.squad.map((hid, idx) => ({
          enemyId: idx === 0 ? `arena_hero__${hid}__leader` : `arena_hero__${hid}`,
          count: 1,
        })),
      },
    ],
    firstClearCrystals: 0,
    repeatCrystals: 0,
    combatExpMultiplier: 0.4,
    rewards: {
      gold: [900, 1400],
      expPotions: [1, 2],
      forgeStones: [2, 3],
      primaryEssence: leaderHero?.faction ?? 'SOLARIS',
      primaryEssenceQty: [0, 0],
      targetSetIds: ['VANGUARD'],
      equipmentDrops: 0,
      rarityWeights: { COMMON: 1, RARE: 0, EPIC: 0, LEGENDARY: 0 },
    },
  };
}
