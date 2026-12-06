import type {
  CampaignDifficulty,
  EquipmentRarity,
  EquipmentSetId,
  Faction,
  MaterialKey,
  Tier,
} from '../types/game';

export interface MaterialMeta {
  key: MaterialKey;
  name: string;
  shortName: string;
  color: string;
  iconAsset: string;
  fallbackIcon: 'supply' | 'forge' | 'crystal' | 'gold' | 'relic' | 'summon' | 'battle';
  category: 'GROWTH' | 'AWAKEN' | 'FORGE' | 'RELIC';
  description: string;
  farmHint: string;
}

export const MATERIAL_META: Record<MaterialKey, MaterialMeta> = {
  expPotions: {
    key: 'expPotions',
    name: 'Starlight EXP Elixir',
    shortName: 'EXP Elixir',
    color: '#34d399',
    iconAsset: '/assets/icons/mat_exp_elixir.webp',
    fallbackIcon: 'supply',
    category: 'GROWTH',
    description: 'Concentrated celestial tonic used to raise Chaser levels.',
    farmHint: 'Drops in all Campaign Stages & Starlight Shop.',
  },
  bondGifts: {
    key: 'bondGifts',
    name: 'Celestial Keepsake',
    shortName: 'Bond Gift',
    color: '#fb7185',
    iconAsset: '/assets/icons/mat_bond_gift.webp',
    fallbackIcon: 'summon',
    category: 'GROWTH',
    description: 'Deepens Chaser Bond (+1.5% All Base Stats per level, max Lv.10).',
    farmHint: 'Drops from Stage Clears & Starlight Shop.',
  },
  forgeStones: {
    key: 'forgeStones',
    name: 'Forge Stone',
    shortName: 'Forge Stone',
    color: '#a78bfa',
    iconAsset: '/assets/icons/mat_forge_stone.webp',
    fallbackIcon: 'forge',
    category: 'FORGE',
    description: 'Tier 1 blacksmith catalyst required for Equipment Enhancement (+1 to +15).',
    farmHint: 'Drops in all Stages, Gear Salvage & Shop.',
  },
  starIronIngots: {
    key: 'starIronIngots',
    name: 'Star-Iron Ingot',
    shortName: 'Star-Iron',
    color: '#38bdf8',
    iconAsset: '/assets/icons/mat_star_iron.webp',
    fallbackIcon: 'forge',
    category: 'FORGE',
    description: 'Tier 2 meteorite steel forged for mid-tier Equipment Enhancement (+6 to +15).',
    farmHint: 'Drops in Ch.2+ Stages, Ch.1 Mini-Boss/Boss, Epic+ Salvage & Shop.',
  },
  astralAnvilCores: {
    key: 'astralAnvilCores',
    name: 'Astral Anvil Core',
    shortName: 'Anvil Core',
    color: '#f5c84c',
    iconAsset: '/assets/icons/mat_anvil_core.webp',
    fallbackIcon: 'forge',
    category: 'FORGE',
    description: 'Tier 3 masterwork forge core required for pinnacle Equipment (+11 to +15).',
    farmHint: 'Drops in Ch.4+ Stages, Region Bosses (X-12), Legendary Salvage & Shop.',
  },
  starCores: {
    key: 'starCores',
    name: 'Starlight Core',
    shortName: 'Star Core',
    color: '#e879f9',
    iconAsset: '/assets/icons/mat_star_core.webp',
    fallbackIcon: 'crystal',
    category: 'AWAKEN',
    description: 'Universal celestial nucleus required alongside Faction Essence to Awaken Chasers.',
    farmHint: 'Guaranteed from Mini-Boss (X-4, X-8) & Boss (X-12) Stages + Shop.',
  },
  relicFragments: {
    key: 'relicFragments',
    name: 'Relic Fragment',
    shortName: 'Relic Frag',
    color: '#22d3ee',
    iconAsset: '/assets/icons/icon_relic.webp',
    fallbackIcon: 'relic',
    category: 'RELIC',
    description: 'Shattered Pillar shards used to craft & refine Starlight Relics in the Relic Vault.',
    farmHint: 'Drops from Mini-Boss (1-3) & Region Boss (4-8) Stages.',
  },
  essence_SOLARIS: {
    key: 'essence_SOLARIS',
    name: 'Solaris Core',
    shortName: 'Solaris',
    color: '#f5c84c',
    iconAsset: '/assets/icons/essence_solaris.webp',
    fallbackIcon: 'gold',
    category: 'AWAKEN',
    description: 'Radiant solar essence used to Awaken Solaris Vanguard Chasers.',
    farmHint: 'Primary Drop: Ch.1 Aurelia, Ch.7 Zephyr, Ch.8 Solis & Shop.',
  },
  essence_ASTRAL: {
    key: 'essence_ASTRAL',
    name: 'Astral Prism',
    shortName: 'Astral',
    color: '#38e8ff',
    iconAsset: '/assets/icons/essence_astral.webp',
    fallbackIcon: 'crystal',
    category: 'AWAKEN',
    description: 'Refracted starlight crystal used to Awaken Astral Sanctum Chasers.',
    farmHint: 'Primary Drop: Ch.2 Lumina, Ch.5 Frostveil, Ch.9 Obsidian & Shop.',
  },
  essence_VERDANT: {
    key: 'essence_VERDANT',
    name: 'Verdant Dew',
    shortName: 'Verdant',
    color: '#34d399',
    iconAsset: '/assets/icons/essence_verdant.webp',
    fallbackIcon: 'supply',
    category: 'AWAKEN',
    description: 'Living World-Tree nectar used to Awaken Verdant Covenant Chasers.',
    farmHint: 'Primary Drop: Ch.3 Sylva Canopy, Ch.6 Sunken Pelagia & Shop.',
  },
  essence_ASHEN: {
    key: 'essence_ASHEN',
    name: 'Ashen Ember',
    shortName: 'Ashen',
    color: '#f97316',
    iconAsset: '/assets/icons/essence_ashen.webp',
    fallbackIcon: 'forge',
    category: 'AWAKEN',
    description: 'Volcanic forge ember used to Awaken Ashen Legion Chasers.',
    farmHint: 'Primary Drop: Ch.4 Ferrum Caldera, Ch.9 Obsidian, Ch.10 Zenith & Sanctum Dungeon.',
  },
  dungeonTickets: {
    key: 'dungeonTickets',
    name: 'Rift Trial Ticket',
    shortName: 'Rift Ticket',
    color: '#c084fc',
    iconAsset: '/assets/icons/icon_dungeon_ticket.webp',
    fallbackIcon: 'battle',
    category: 'GROWTH',
    description: 'Grants +1 extra entry into any Rift Dungeon once its 3 free daily runs are used.',
    farmHint: 'Earned from 4h Daily Supply & Starlight Emporium Shop.',
  },
  sweepTickets: {
    key: 'sweepTickets',
    name: 'Campaign Sweep Ticket',
    shortName: 'Sweep Ticket',
    color: '#38e8ff',
    iconAsset: '/assets/icons/icon_dungeon_ticket.webp',
    fallbackIcon: 'battle',
    category: 'GROWTH',
    description:
      'Grants +1 extra instant Campaign Quick Sweep after exhausting your 8 daily free Campaign Sweeps.',
    farmHint:
      'Drops from manual Campaign clears (100% Mini-Boss/Boss), 4h Daily Supply, Daily/Weekly Quests & Shop.',
  },
};

export function factionToEssenceKey(faction: Faction): MaterialKey {
  return `essence_${faction}` as MaterialKey;
}

/**
 * Hero Level Cap tied to Awakening Star (★0..★6) & Transcendence (Lv.100!):
 * ★0=20, ★1=30, ★2=40, ★3=50, ★4=60, ★5=70, ★6=80, Transcended=100.
 */
export function getHeroLevelCap(awakening: number, transcended = false): number {
  if (transcended && awakening >= 6) return 100;
  return Math.min(80, 20 + Math.max(0, Math.min(6, awakening)) * 10);
}

/**
 * Clean RPG EXP threshold required to advance from `level` to `level + 1` (rounded to multiples of 50).
 * Calibrated for ~3.5-4.5 normal clears (or ~2-3 Boss clears) per natural combat Level Up.
 * e.g. Lv.8 = 2,100, Lv.15 = 5,050, Lv.20 = 7,950, Lv.40 = 26,650, Lv.80..100 endgame Transcendence curve.
 */
export function getExpToNextLevel(level: number): number {
  const lv = Math.max(1, Math.min(100, level));
  return Math.round((450 + lv * lv * 14 + lv * 95) / 50) * 50;
}

/**
 * Combat EXP awarded to each deployed Chaser upon clearing a stage.
 * Grants ~3.2 natural level-ups per chapter while complementing EXP Elixir leveling smoothly!
 */
export function getStageCombatHeroExp(
  chapter: number,
  stageNumber: number,
  isMiniBoss?: boolean,
  isBossStage?: boolean,
): number {
  const globalIdx = (chapter - 1) * 12 + stageNumber; // 1..120
  const base = 360 + globalIdx * 82 + Math.pow(chapter - 1, 1.85) * 280;
  const mult = isBossStage ? 1.65 : isMiniBoss ? 1.3 : 1.0;
  return Math.round((base * mult) / 10) * 10;
}

/**
 * Balanced Leveling Cost curve scaling smoothly from Lv.1 to Lv.80.
 */
export function getLevelUpCost(
  currentLevel: number,
  levelsToAdd: number,
  awakening: number,
  transcended = false,
): {
  actualLevels: number;
  potions: number;
  gold: number;
  atAwakenCap: boolean;
  levelCap: number;
} {
  const levelCap = getHeroLevelCap(awakening, transcended);
  const actualLevels = Math.max(0, Math.min(levelsToAdd, levelCap - currentLevel));
  let potions = 0;
  let gold = 0;
  for (let i = 0; i < actualLevels; i++) {
    const lv = currentLevel + i;
    if (lv < 20) {
      potions += Math.max(1, Math.floor(lv / 9) + 1);
      gold += 160 + lv * 32;
    } else if (lv < 40) {
      potions += 3 + Math.floor((lv - 20) / 7);
      gold += 280 + lv * 48;
    } else if (lv < 60) {
      potions += 6 + Math.floor((lv - 40) / 6);
      gold += 480 + lv * 66;
    } else if (lv < 80) {
      potions += 9 + Math.floor((lv - 60) / 5);
      gold += 760 + lv * 88;
    } else {
      // Transcendence Lv.80 -> Lv.100 endgame growth curve
      potions += 14 + Math.floor((lv - 80) / 4);
      gold += 1200 + lv * 110;
    }
  }
  return {
    actualLevels,
    potions,
    gold,
    atAwakenCap: currentLevel >= levelCap && levelCap < 80,
    levelCap,
  };
}

export interface TranscendenceCost {
  essences: number;
  starCores: number;
  astralAnvilCores: number;
  gold: number;
  shardAltCost: number;
  shardAltGold: number;
}

/**
 * Endgame Hero Transcendence Ritual Cost (Unlocked after Max Awakening ★6; UR & SSR eligible).
 */
export function getTranscendenceCost(tier: Tier): TranscendenceCost | null {
  if (tier !== 'UR' && tier !== 'SSR') return null;
  if (tier === 'UR') {
    return {
      essences: 90,
      starCores: 40,
      astralAnvilCores: 24,
      gold: 120000,
      shardAltCost: 50,
      shardAltGold: 50000,
    };
  }
  return {
    essences: 65,
    starCores: 28,
    astralAnvilCores: 16,
    gold: 85000,
    shardAltCost: 40,
    shardAltGold: 35000,
  };
}

export interface AwakeningCost {
  nextStar: number;
  nextLevelCap: number;
  essences: number;
  starCores: number;
  gold: number;
  shardAltCost: number;
  shardAltGold: number;
  milestoneUnlock?: string;
}

const BASE_AWAKEN_TABLE = [
  { essences: 12, starCores: 4, gold: 4000, shards: 10, shardGold: 2000 },
  { essences: 20, starCores: 7, gold: 8500, shards: 15, shardGold: 4200 },
  { essences: 30, starCores: 12, gold: 15000, shards: 20, shardGold: 7500, milestone: '+10% Skill DMG' },
  { essences: 42, starCores: 17, gold: 24000, shards: 25, shardGold: 12000 },
  { essences: 56, starCores: 23, gold: 36000, shards: 30, shardGold: 18000 },
  { essences: 75, starCores: 32, gold: 54000, shards: 40, shardGold: 26000, milestone: '+15% Ultimate DMG' },
];

/**
 * Balanced Awakening cost supporting BOTH Biome Material farming AND Hero Shard dupe shortcut.
 * Tightened UR (2.0×) & SSR (1.5×) multipliers so Awakening feels genuinely earned over multi-day progression.
 */
export function getAwakeningCost(currentAwakening: number, tier: Tier): AwakeningCost | null {
  if (currentAwakening >= 6) return null;
  const row = BASE_AWAKEN_TABLE[currentAwakening];
  if (!row) return null;
  const tierMult = tier === 'UR' ? 2.0 : tier === 'SSR' ? 1.5 : tier === 'SR' ? 1.1 : 0.85;
  return {
    nextStar: currentAwakening + 1,
    nextLevelCap: getHeroLevelCap(currentAwakening + 1),
    essences: Math.max(6, Math.round(row.essences * tierMult)),
    starCores: Math.max(2, Math.round(row.starCores * tierMult)),
    gold: Math.round((row.gold * tierMult) / 100) * 100,
    shardAltCost: row.shards,
    shardAltGold: row.shardGold,
    milestoneUnlock: row.milestone,
  };
}

export interface ChapterBiomeDropConfig {
  primaryEssence: Faction;
  secondaryEssence: Faction;
  targetSetIds: EquipmentSetId[];
  miniBossFirstClearRelicId?: string;
  bossFirstClearRelicId?: string;
  bossRelicPool: string[];
  miniBossRelicPool: string[];
}

export const CHAPTER_BIOME_DROPS: Record<number, ChapterBiomeDropConfig> = {
  1: {
    primaryEssence: 'SOLARIS',
    secondaryEssence: 'ASTRAL',
    targetSetIds: ['VANGUARD', 'AEGIS_BASTION'],
    miniBossFirstClearRelicId: 'relic_dawnlight_lantern',
    bossFirstClearRelicId: 'relic_cinder_chain',
    bossRelicPool: ['relic_cinder_chain', 'relic_prism_aegis', 'relic_dawnlight_lantern'],
    miniBossRelicPool: ['relic_dawnlight_lantern'],
  },
  2: {
    primaryEssence: 'ASTRAL',
    secondaryEssence: 'SOLARIS',
    targetSetIds: ['ASTRAL_SURGE', 'CHRONO'],
    bossFirstClearRelicId: 'relic_astrolabe_lumina',
    bossRelicPool: ['relic_astrolabe_lumina', 'relic_prism_aegis'],
    miniBossRelicPool: ['relic_dawnlight_lantern', 'relic_prism_aegis'],
  },
  3: {
    primaryEssence: 'VERDANT',
    secondaryEssence: 'ASTRAL',
    targetSetIds: ['VERDANT_GRACE', 'AEGIS_BASTION'],
    bossFirstClearRelicId: 'relic_world_tree_tear',
    bossRelicPool: ['relic_world_tree_tear', 'relic_falling_star_bow'],
    miniBossRelicPool: ['relic_world_tree_tear', 'relic_dawnlight_lantern'],
  },
  4: {
    primaryEssence: 'ASHEN',
    secondaryEssence: 'SOLARIS',
    targetSetIds: ['ASHEN_FURY', 'VANGUARD'],
    bossFirstClearRelicId: 'relic_obsidian_forge',
    bossRelicPool: ['relic_obsidian_forge', 'relic_cinder_chain'],
    miniBossRelicPool: ['relic_cinder_chain', 'relic_prism_aegis'],
  },
  5: {
    primaryEssence: 'ASTRAL',
    secondaryEssence: 'VERDANT',
    targetSetIds: ['CHRONO', 'ASTRAL_SURGE'],
    bossRelicPool: ['relic_astrolabe_lumina', 'relic_prism_aegis'],
    miniBossRelicPool: ['relic_prism_aegis', 'relic_world_tree_tear'],
  },
  6: {
    primaryEssence: 'VERDANT',
    secondaryEssence: 'ASTRAL',
    targetSetIds: ['VERDANT_GRACE', 'AEGIS_BASTION'],
    bossFirstClearRelicId: 'relic_prism_aegis',
    bossRelicPool: ['relic_prism_aegis', 'relic_world_tree_tear', 'relic_obsidian_forge'],
    miniBossRelicPool: ['relic_world_tree_tear', 'relic_prism_aegis'],
  },
  7: {
    primaryEssence: 'SOLARIS',
    secondaryEssence: 'VERDANT',
    targetSetIds: ['VANGUARD', 'CHRONO'],
    bossFirstClearRelicId: 'relic_falling_star_bow',
    bossRelicPool: ['relic_falling_star_bow', 'relic_first_eclipse'],
    miniBossRelicPool: ['relic_cinder_chain', 'relic_world_tree_tear'],
  },
  8: {
    primaryEssence: 'SOLARIS',
    secondaryEssence: 'ASHEN',
    targetSetIds: ['ASHEN_FURY', 'VANGUARD'],
    bossFirstClearRelicId: 'relic_first_eclipse',
    bossRelicPool: ['relic_first_eclipse', 'relic_obsidian_forge'],
    miniBossRelicPool: ['relic_cinder_chain', 'relic_prism_aegis'],
  },
  9: {
    primaryEssence: 'ASHEN',
    secondaryEssence: 'ASTRAL',
    targetSetIds: ['VANGUARD', 'CHRONO', 'ASHEN_FURY', 'AEGIS_BASTION', 'ASTRAL_SURGE', 'VERDANT_GRACE'],
    bossRelicPool: [
      'relic_first_eclipse',
      'relic_astrolabe_lumina',
      'relic_obsidian_forge',
      'relic_falling_star_bow',
    ],
    miniBossRelicPool: ['relic_world_tree_tear', 'relic_cinder_chain', 'relic_prism_aegis'],
  },
  10: {
    primaryEssence: 'SOLARIS',
    secondaryEssence: 'ASHEN',
    targetSetIds: ['VANGUARD', 'CHRONO', 'ASHEN_FURY', 'AEGIS_BASTION', 'ASTRAL_SURGE', 'VERDANT_GRACE'],
    bossRelicPool: [
      'relic_first_eclipse',
      'relic_astrolabe_lumina',
      'relic_obsidian_forge',
      'relic_falling_star_bow',
    ],
    miniBossRelicPool: [
      'relic_first_eclipse',
      'relic_astrolabe_lumina',
      'relic_world_tree_tear',
      'relic_cinder_chain',
    ],
  },
};

export type ShopCategory = 'GROWTH' | 'AWAKEN' | 'FORGE' | 'RELIC';
export type ShopCurrency = 'GOLD' | 'STAR_DUST' | 'RELIC_FRAGMENTS' | 'CRYSTALS';

export interface ShopOffer {
  id: string;
  category: ShopCategory;
  name: string;
  subtitle: string;
  currency: ShopCurrency;
  price: number;
  dailyLimit: number; // 0 = unlimited
  badge?: string;
  accentColor: string;
  reward:
    | { kind: 'MATERIAL'; material: MaterialKey; amount: number }
    | { kind: 'OMNI_ESSENCE'; amountEach: number }
    | { kind: 'GEAR_CRATE'; minRarity: EquipmentRarity }
    | { kind: 'RELIC'; relicId: string };
}

export const SHOP_OFFERS: ShopOffer[] = [
  // GROWTH TAB
  {
    id: 'shop_exp_small',
    category: 'GROWTH',
    name: 'EXP Elixir Pack ×5',
    subtitle: 'Quick leveling tonic bundle for rising Chasers',
    currency: 'GOLD',
    price: 1500,
    dailyLimit: 4,
    accentColor: '#34d399',
    reward: { kind: 'MATERIAL', material: 'expPotions', amount: 5 },
  },
  {
    id: 'shop_exp_crate',
    category: 'GROWTH',
    name: 'EXP Elixir Crate ×15',
    subtitle: 'Best-value Gold leveling supply (11% savings)',
    currency: 'GOLD',
    price: 4000,
    dailyLimit: 2,
    badge: 'POPULAR',
    accentColor: '#10b981',
    reward: { kind: 'MATERIAL', material: 'expPotions', amount: 15 },
  },
  {
    id: 'shop_exp_chest',
    category: 'GROWTH',
    name: 'Grand EXP Vault ×35',
    subtitle: 'High-volume training stock for Lv.40+ squads',
    currency: 'GOLD',
    price: 8400,
    dailyLimit: 2,
    badge: 'SAVE 20%',
    accentColor: '#22d3ee',
    reward: { kind: 'MATERIAL', material: 'expPotions', amount: 35 },
  },
  {
    id: 'shop_bond_bundle',
    category: 'GROWTH',
    name: 'Celestial Keepsakes ×3',
    subtitle: 'Raise Chaser Bond (+1.5% All Base Stats per level)',
    currency: 'GOLD',
    price: 2000,
    dailyLimit: 3,
    accentColor: '#fb7185',
    reward: { kind: 'MATERIAL', material: 'bondGifts', amount: 3 },
  },
  {
    id: 'shop_dungeon_ticket_2',
    category: 'GROWTH',
    name: 'Rift Trial Tickets ×2',
    subtitle: 'Extra entries for any Farming Dungeon after 3/3 daily runs',
    currency: 'GOLD',
    price: 2800,
    dailyLimit: 2,
    badge: 'DUNGEON',
    accentColor: '#c084fc',
    reward: { kind: 'MATERIAL', material: 'dungeonTickets', amount: 2 },
  },
  {
    id: 'shop_sweep_ticket_5',
    category: 'GROWTH',
    name: 'Campaign Sweep Tickets ×5',
    subtitle: 'Extra Campaign Quick Sweeps after your 8/8 daily free sweeps',
    currency: 'GOLD',
    price: 3200,
    dailyLimit: 3,
    badge: 'CAMPAIGN',
    accentColor: '#38e8ff',
    reward: { kind: 'MATERIAL', material: 'sweepTickets', amount: 5 },
  },

  // AWAKEN TAB
  {
    id: 'shop_essence_solaris',
    category: 'AWAKEN',
    name: 'Solaris Core ×4',
    subtitle: 'Awakening material for Solaris Vanguard Chasers',
    currency: 'GOLD',
    price: 4200,
    dailyLimit: 2,
    accentColor: '#f5c84c',
    reward: { kind: 'MATERIAL', material: 'essence_SOLARIS', amount: 4 },
  },
  {
    id: 'shop_essence_astral',
    category: 'AWAKEN',
    name: 'Astral Prism ×4',
    subtitle: 'Awakening material for Astral Sanctum Chasers',
    currency: 'GOLD',
    price: 4200,
    dailyLimit: 2,
    accentColor: '#38e8ff',
    reward: { kind: 'MATERIAL', material: 'essence_ASTRAL', amount: 4 },
  },
  {
    id: 'shop_essence_verdant',
    category: 'AWAKEN',
    name: 'Verdant Dew ×4',
    subtitle: 'Awakening material for Verdant Covenant Chasers',
    currency: 'GOLD',
    price: 4200,
    dailyLimit: 2,
    accentColor: '#34d399',
    reward: { kind: 'MATERIAL', material: 'essence_VERDANT', amount: 4 },
  },
  {
    id: 'shop_essence_ashen',
    category: 'AWAKEN',
    name: 'Ashen Ember ×4',
    subtitle: 'Awakening material for Ashen Legion Chasers',
    currency: 'GOLD',
    price: 4200,
    dailyLimit: 2,
    accentColor: '#f97316',
    reward: { kind: 'MATERIAL', material: 'essence_ASHEN', amount: 4 },
  },
  {
    id: 'shop_star_core_gold',
    category: 'AWAKEN',
    name: 'Starlight Core ×1',
    subtitle: 'Universal Awakening nucleus (normally Boss/Sanctum drops)',
    currency: 'GOLD',
    price: 5500,
    dailyLimit: 2,
    badge: 'ESSENTIAL',
    accentColor: '#e879f9',
    reward: { kind: 'MATERIAL', material: 'starCores', amount: 1 },
  },
  {
    id: 'shop_star_core_dust',
    category: 'AWAKEN',
    name: 'Starlight Core Pack ×3',
    subtitle: 'Exchange surplus Gacha Star Dust for Awakening Cores',
    currency: 'STAR_DUST',
    price: 45,
    dailyLimit: 2,
    accentColor: '#d946ef',
    reward: { kind: 'MATERIAL', material: 'starCores', amount: 3 },
  },
  {
    id: 'shop_omni_essence_dust',
    category: 'AWAKEN',
    name: 'Omni-Faction Essence Chest',
    subtitle: 'Grants +2 of EVERY Faction Essence (8 total)',
    currency: 'STAR_DUST',
    price: 50,
    dailyLimit: 1,
    badge: 'ALL FACTIONS',
    accentColor: '#f5c84c',
    reward: { kind: 'OMNI_ESSENCE', amountEach: 2 },
  },

  // FORGE TAB
  {
    id: 'shop_forge_stones_10',
    category: 'FORGE',
    name: 'Forge Stones ×10',
    subtitle: 'Tier 1 enhancement stones for +1 to +15 forging',
    currency: 'GOLD',
    price: 3200,
    dailyLimit: 3,
    accentColor: '#a78bfa',
    reward: { kind: 'MATERIAL', material: 'forgeStones', amount: 10 },
  },
  {
    id: 'shop_forge_stones_30',
    category: 'FORGE',
    name: 'Blacksmith Stone Crate ×20',
    subtitle: 'Bulk Tier 1 forge supply at discounted Gold rate',
    currency: 'GOLD',
    price: 6000,
    dailyLimit: 1,
    accentColor: '#8b5cf6',
    reward: { kind: 'MATERIAL', material: 'forgeStones', amount: 20 },
  },
  {
    id: 'shop_star_iron_5',
    category: 'FORGE',
    name: 'Star-Iron Ingots ×3',
    subtitle: 'Tier 2 steel required to forge equipment from +6 to +15',
    currency: 'GOLD',
    price: 5800,
    dailyLimit: 2,
    badge: 'TIER 2',
    accentColor: '#38bdf8',
    reward: { kind: 'MATERIAL', material: 'starIronIngots', amount: 3 },
  },
  {
    id: 'shop_anvil_core_2',
    category: 'FORGE',
    name: 'Astral Anvil Core ×1',
    subtitle: 'Tier 3 core required for pinnacle +11 to +15 enhancement',
    currency: 'GOLD',
    price: 14000,
    dailyLimit: 1,
    badge: 'TIER 3',
    accentColor: '#f5c84c',
    reward: { kind: 'MATERIAL', material: 'astralAnvilCores', amount: 1 },
  },
  {
    id: 'shop_epic_gear_crate',
    category: 'FORGE',
    name: 'Forgemaster Gear Crate',
    subtitle: 'Forges 1 random Equipment piece (Rare 45% / Epic 55%)',
    currency: 'GOLD',
    price: 16000,
    dailyLimit: 1,
    badge: 'RARE / EPIC',
    accentColor: '#c084fc',
    reward: { kind: 'GEAR_CRATE', minRarity: 'EPIC' },
  },
  {
    id: 'shop_legendary_gear_crate',
    category: 'FORGE',
    name: 'Celestial Legendary Crate',
    subtitle: 'Guarantees 1 Legendary Equipment piece with 3 substats',
    currency: 'STAR_DUST',
    price: 120,
    dailyLimit: 1,
    badge: 'GUARANTEED',
    accentColor: '#f5c84c',
    reward: { kind: 'GEAR_CRATE', minRarity: 'LEGENDARY' },
  },

  // RELIC VAULT TAB (Deterministic Crafting & Refinement via Boss-Dropped Relic Fragments!)
  {
    id: 'shop_relic_frags_dust',
    category: 'RELIC',
    name: 'Relic Fragments ×10',
    subtitle: 'Convert Star Dust into Pillar Relic Fragments for crafting',
    currency: 'STAR_DUST',
    price: 35,
    dailyLimit: 4,
    accentColor: '#22d3ee',
    reward: { kind: 'MATERIAL', material: 'relicFragments', amount: 10 },
  },
  {
    id: 'vault_relic_dawnlight_lantern',
    category: 'RELIC',
    name: 'Lantern of Dawnlight',
    subtitle: 'R Healer Relic — Craft new or Refine Rank (+15% stats)',
    currency: 'RELIC_FRAGMENTS',
    price: 15,
    dailyLimit: 0,
    badge: 'R RELIC',
    accentColor: '#38bdf8',
    reward: { kind: 'RELIC', relicId: 'relic_dawnlight_lantern' },
  },
  {
    id: 'vault_relic_cinder_chain',
    category: 'RELIC',
    name: 'Chain of the Cinder Warden',
    subtitle: 'SR Assault Relic — Craft new or Refine Rank (+15% stats)',
    currency: 'RELIC_FRAGMENTS',
    price: 35,
    dailyLimit: 0,
    badge: 'SR RELIC',
    accentColor: '#c084fc',
    reward: { kind: 'RELIC', relicId: 'relic_cinder_chain' },
  },
  {
    id: 'vault_relic_world_tree_tear',
    category: 'RELIC',
    name: 'Tear of the World Tree',
    subtitle: 'SR Healer Relic — Craft new or Refine Rank (+15% stats)',
    currency: 'RELIC_FRAGMENTS',
    price: 35,
    dailyLimit: 0,
    badge: 'SR RELIC',
    accentColor: '#34d399',
    reward: { kind: 'RELIC', relicId: 'relic_world_tree_tear' },
  },
  {
    id: 'vault_relic_prism_aegis',
    category: 'RELIC',
    name: 'Prism Aegis Core',
    subtitle: 'SR Tank Relic — Craft new or Refine Rank (+15% stats)',
    currency: 'RELIC_FRAGMENTS',
    price: 35,
    dailyLimit: 0,
    badge: 'SR RELIC',
    accentColor: '#38e8ff',
    reward: { kind: 'RELIC', relicId: 'relic_prism_aegis' },
  },
  {
    id: 'vault_relic_first_eclipse',
    category: 'RELIC',
    name: 'Blade of the First Eclipse',
    subtitle: 'SSR Assault Relic — Craft new or Refine Rank (+15% stats)',
    currency: 'RELIC_FRAGMENTS',
    price: 70,
    dailyLimit: 0,
    badge: 'SSR RELIC',
    accentColor: '#f5c84c',
    reward: { kind: 'RELIC', relicId: 'relic_first_eclipse' },
  },
  {
    id: 'vault_relic_astrolabe_lumina',
    category: 'RELIC',
    name: 'Astrolabe of Lumina',
    subtitle: 'SSR Mage Relic — Craft new or Refine Rank (+15% stats)',
    currency: 'RELIC_FRAGMENTS',
    price: 70,
    dailyLimit: 0,
    badge: 'SSR RELIC',
    accentColor: '#38e8ff',
    reward: { kind: 'RELIC', relicId: 'relic_astrolabe_lumina' },
  },
  {
    id: 'vault_relic_obsidian_forge',
    category: 'RELIC',
    name: 'Heart of the Obsidian Forge',
    subtitle: 'SSR Tank Relic — Craft new or Refine Rank (+15% stats)',
    currency: 'RELIC_FRAGMENTS',
    price: 70,
    dailyLimit: 0,
    badge: 'SSR RELIC',
    accentColor: '#f97316',
    reward: { kind: 'RELIC', relicId: 'relic_obsidian_forge' },
  },
  {
    id: 'vault_relic_zero_chronometer',
    category: 'RELIC',
    name: 'Chronometer of the Zero Hour',
    subtitle: 'NEW SR Mage Relic — +20% Break DMG, +10% CDR & SP Refund on Break/Cancel',
    currency: 'RELIC_FRAGMENTS',
    price: 35,
    dailyLimit: 0,
    badge: 'NEW SR',
    accentColor: '#38e8ff',
    reward: { kind: 'RELIC', relicId: 'relic_zero_chronometer' },
  },
  {
    id: 'vault_relic_primordial_chalice',
    category: 'RELIC',
    name: 'Chalice of the Primordial Dew',
    subtitle: 'NEW SSR Healer Relic — +22% Heal, +12% SP Regen & Emergency 18% Shield',
    currency: 'RELIC_FRAGMENTS',
    price: 70,
    dailyLimit: 0,
    badge: 'NEW SSR',
    accentColor: '#34d399',
    reward: { kind: 'RELIC', relicId: 'relic_primordial_chalice' },
  },
  {
    id: 'vault_relic_falling_star_bow',
    category: 'RELIC',
    name: 'Bowstring of the Falling Star',
    subtitle: 'SSR Ranger Relic — Craft new or Refine Rank (+15% stats)',
    currency: 'RELIC_FRAGMENTS',
    price: 70,
    dailyLimit: 0,
    badge: 'SSR RELIC',
    accentColor: '#34d399',
    reward: { kind: 'RELIC', relicId: 'relic_falling_star_bow' },
  },
];

export interface RegionChestRewardDef {
  regionId: string;
  chapter: number;
  title: string;
  crystals: number;
  gold: number;
  expPotions: number;
  forgeStones: number;
  starIronIngots: number;
  astralAnvilCores: number;
  starCores: number;
  relicFragments: number;
  essenceFaction: Faction;
  essenceQty: number;
  gearRarity: EquipmentRarity;
  gearSetId: EquipmentSetId;
}

/**
 * Grand Region Completion Reward Chests unlocked once all 12/12 stages of a Region are cleared!
 */
export const REGION_CHEST_REWARDS: Record<string, RegionChestRewardDef> = Object.fromEntries(
  Array.from({ length: 10 }, (_, idx) => {
    const ch = idx + 1;
    const regionId = `region_${ch}`;
    const biome = CHAPTER_BIOME_DROPS[ch] ?? CHAPTER_BIOME_DROPS[1];
    const reward: RegionChestRewardDef = {
      regionId,
      chapter: ch,
      title: `Chapter ${ch} Conqueror Chest`,
      crystals: 240 + (ch - 1) * 40,
      gold: 4000 + (ch - 1) * 2800,
      expPotions: 8 + (ch - 1) * 4,
      forgeStones: 8 + (ch - 1) * 3,
      starIronIngots: ch <= 2 ? 1 : 2 + (ch - 2),
      astralAnvilCores: ch <= 3 ? 0 : Math.min(4, ch - 3),
      starCores: ch <= 2 ? 1 : 1 + Math.floor(ch * 0.45),
      relicFragments: 6 + (ch - 1) * 2,
      essenceFaction: biome.primaryEssence,
      essenceQty: 4 + (ch - 1),
      gearRarity: ch >= 7 ? 'LEGENDARY' : ch >= 3 ? 'EPIC' : 'RARE',
      gearSetId: biome.targetSetIds[0] ?? 'VANGUARD',
    };
    return [regionId, reward];
  }),
);

/**
 * Returns Region Completion Reward Chest scaled to the active Campaign World Level:
 * - NORMAL (WL 1): Base Conqueror Chest (Rare Ch.1-2, Epic Ch.3-6, Legendary Ch.7-10)
 * - HARD (WL 2): Crimson Rift Chest (~1.4× Crystals, Epic Ch.1-4, Legendary Ch.5-10)
 * - HELL (WL 3): Abyssal Zenith Chest (~1.9× Crystals, Guaranteed Legendary ALL Chapters!)
 */
export function getRegionChestReward(
  regionId: string,
  difficulty: CampaignDifficulty = 'NORMAL',
): RegionChestRewardDef | null {
  const base = REGION_CHEST_REWARDS[regionId];
  if (!base) return null;
  if (difficulty === 'NORMAL') return base;

  if (difficulty === 'HARD') {
    return {
      ...base,
      title: `Hard Ch.${base.chapter} Conqueror Chest`,
      crystals: Math.round((base.crystals * 1.4) / 20) * 20,
      gold: Math.round((base.gold * 1.85) / 100) * 100,
      expPotions: Math.round(base.expPotions * 1.55),
      forgeStones: Math.round(base.forgeStones * 1.6),
      starIronIngots: Math.max(3, Math.round(base.starIronIngots * 1.6)),
      astralAnvilCores: Math.max(1, Math.round((base.astralAnvilCores || 1) * 1.5)),
      starCores: Math.max(2, Math.round(base.starCores * 1.55)),
      relicFragments: Math.round(base.relicFragments * 1.55),
      essenceQty: Math.round(base.essenceQty * 1.6),
      gearRarity: base.chapter >= 5 ? 'LEGENDARY' : 'EPIC',
    };
  }

  // HELL (WL 3)
  return {
    ...base,
    title: `Hell Ch.${base.chapter} Sovereign Chest`,
    crystals: Math.round((base.crystals * 1.9) / 20) * 20,
    gold: Math.round((base.gold * 3.0) / 100) * 100,
    expPotions: Math.round(base.expPotions * 2.2),
    forgeStones: Math.round(base.forgeStones * 2.2),
    starIronIngots: Math.max(6, Math.round(base.starIronIngots * 2.2)),
    astralAnvilCores: Math.max(3, Math.round((base.astralAnvilCores || 2) * 2.1)),
    starCores: Math.max(4, Math.round(base.starCores * 2.2)),
    relicFragments: Math.round(base.relicFragments * 2.1),
    essenceQty: Math.round(base.essenceQty * 2.2),
    gearRarity: 'LEGENDARY',
  };
}
