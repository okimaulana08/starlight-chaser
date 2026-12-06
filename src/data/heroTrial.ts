import { EQUIPMENT_SETS, generateEquipment } from './equipment';
import { FACTIONS } from './factions';
import { HERO_MAP } from './heroes';
import type {
  EquipmentInstance,
  EquipmentSetId,
  EquipmentSlot,
  Faction,
  OwnedHeroState,
  Role,
  StageDef,
} from '../types/game';

export const HERO_TRIAL_FIRST_CLEAR_CRYSTALS = 40;

export function encodeHeroTrialStageId(heroId: string): string {
  return `trial__${heroId}`;
}

export function parseHeroTrialStageId(stageId: string): string | null {
  if (!stageId.startsWith('trial__')) return null;
  const heroId = stageId.slice('trial__'.length);
  return HERO_MAP[heroId] ? heroId : null;
}

const FACTION_TRIAL_ARENA: Record<
  Faction,
  { arena: string; tintHex: number; motes: [number, number]; bossId: string; bossName: string; bossTitle: string }
> = {
  SOLARIS: {
    arena: '/assets/environments/env_aurelia_floor.webp',
    tintHex: 0xffe8a3,
    motes: [0xf5c84c, 0xfef08a],
    bossId: 'aurelian_sentinel',
    bossName: 'Sanctum Trial Warden',
    bossTitle: 'Solaris Resonance Construct',
  },
  ASTRAL: {
    arena: '/assets/environments/env_region_2.webp',
    tintHex: 0xb2ccff,
    motes: [0x38e8ff, 0xc084fc],
    bossId: 'astral_archon',
    bossName: 'Astral Trial Archon',
    bossTitle: 'Starlight Resonance Construct',
  },
  VERDANT: {
    arena: '/assets/environments/env_region_3.webp',
    tintHex: 0xa4ebc4,
    motes: [0x34d399, 0xa7f3d0],
    bossId: 'elder_briar_warden',
    bossName: 'Verdant Trial Colossus',
    bossTitle: 'World-Tree Resonance Construct',
  },
  ASHEN: {
    arena: '/assets/environments/env_region_4.webp',
    tintHex: 0xffb99e,
    motes: [0xff4d6d, 0xf59e0b],
    bossId: 'molten_iron_colossus',
    bossName: 'Ashen Trial Sovereign',
    bossTitle: 'Caldera Resonance Construct',
  },
};

const ROLE_TRIAL_SET: Record<Role, EquipmentSetId> = {
  TANK: 'AEGIS_BASTION',
  ASSAULT: 'VANGUARD',
  RANGER: 'ASHEN_FURY',
  MAGE: 'ASTRAL_SURGE',
  HEALER: 'VERDANT_GRACE',
};

const ROLE_TRIAL_RELIC: Record<Role, string> = {
  TANK: 'relic_obsidian_forge',
  ASSAULT: 'relic_first_eclipse',
  RANGER: 'relic_falling_star_bow',
  MAGE: 'relic_astrolabe_lumina',
  HEALER: 'relic_primordial_chalice',
};

export function buildHeroTrialStageDef(heroId: string): StageDef {
  const hero = HERO_MAP[heroId] ?? HERO_MAP.malakhia ?? HERO_MAP.vaelen;
  const biome = FACTION_TRIAL_ARENA[hero.faction] ?? FACTION_TRIAL_ARENA.ASTRAL;

  return {
    id: encodeHeroTrialStageId(hero.id),
    regionId: 'hero_trial',
    stageNumber: 1,
    code: 'TRIAL',
    name: `${hero.name} — Hero Trial`,
    chapter: 8,
    subtitle: `${hero.title} • Lv.80 3-Wave Showcase (${FACTIONS[hero.faction].name})`,
    recommendedPower: 0,
    description: `Test ${hero.name} at Lv.80 ★6 with +12 Legendary ${EQUIPMENT_SETS[ROLE_TRIAL_SET[hero.role]].name} across 3 full combat waves & unleash Full Ultimate Cut-Ins! Clear once for +${HERO_TRIAL_FIRST_CLEAR_CRYSTALS} Starlight Crystals.`,
    enemyScale: 14.5,
    isBossStage: true,
    isTrial: true,
    trialHeroId: hero.id,
    bossNameOverride: biome.bossName,
    bossTitleOverride: biome.bossTitle,
    arenaAsset: biome.arena,
    arenaTintHex: biome.tintHex,
    ambientMoteColors: biome.motes,
    waves: [
      {
        label: `TRIAL WAVE 1/3 — ${hero.name.toUpperCase()} SWARM SKIRMISH`,
        spawns: [
          { enemyId: 'solar_construct', count: 3, spread: 160 },
          { enemyId: 'void_stalker', count: 3, spread: 150 },
          { enemyId: 'rift_acolyte', count: 2, spread: 140 },
        ],
      },
      {
        label: `TRIAL WAVE 2/3 — ELITE VANGUARD BREAK TEST`,
        spawns: [
          { enemyId: 'obsidian_knight', count: 2, spread: 170 },
          { enemyId: 'astral_weaver', count: 1, spread: 140 },
          { enemyId: 'cinder_imp', count: 2, spread: 150 },
        ],
      },
      {
        label: `TRIAL FINALE 3/3 — UNLEASH ${hero.name.toUpperCase()}'S ULTIMATE`,
        spawns: [
          { enemyId: biome.bossId, count: 1 },
          { enemyId: 'armored_golem', count: 1, spread: 175 },
          { enemyId: 'void_wisp', count: 2, spread: 160 },
        ],
      },
    ],
    firstClearCrystals: HERO_TRIAL_FIRST_CLEAR_CRYSTALS,
    repeatCrystals: 0,
    rewards: {
      gold: [0, 0],
      expPotions: [0, 0],
      forgeStones: [0, 0],
      primaryEssence: hero.faction,
      primaryEssenceQty: [0, 0],
      targetSetIds: [ROLE_TRIAL_SET[hero.role]],
      equipmentDrops: 0,
      rarityWeights: { COMMON: 0, RARE: 100, EPIC: 0, LEGENDARY: 0 },
    },
  };
}

export interface HeroTrialSquadBundle {
  squadIds: [string, string, string, string];
  trialRoster: Record<string, OwnedHeroState>;
  trialEquipment: EquipmentInstance[];
  trialRelicRanks: Record<string, number>;
}

/**
 * Builds a zero-mutation temporary Lv.80 ★6 Trial Squad showcasing the featured banner hero
 * alongside 3 balanced Lv.80 ★5 companions (Tank + DPS + DPS + Healer).
 */
export function buildHeroTrialSquad(heroId: string): HeroTrialSquadBundle {
  const featured = HERO_MAP[heroId] ?? HERO_MAP.malakhia ?? HERO_MAP.vaelen;

  // Curated support companions for clean role coverage without overshadowing the featured hero
  const companionPool: Array<{ id: string; role: Role }> = [
    { id: 'garrick', role: 'TANK' },
    { id: 'vaelen', role: 'ASSAULT' },
    { id: 'seraphina', role: 'MAGE' },
    { id: 'elara', role: 'RANGER' },
    { id: 'clara', role: 'HEALER' },
    { id: 'lyra', role: 'HEALER' },
  ];

  const picked: string[] = [];
  const wantTank = featured.role !== 'TANK';
  const wantHealer = featured.role !== 'HEALER';

  const tankId = wantTank
    ? companionPool.find((c) => c.role === 'TANK' && c.id !== featured.id && HERO_MAP[c.id])?.id
    : undefined;
  const healerId = wantHealer
    ? companionPool.find((c) => c.role === 'HEALER' && c.id !== featured.id && HERO_MAP[c.id])?.id
    : undefined;

  // Slot 0 = Tank (featured if Tank), Slot 1 = Featured DPS/Healer or primary Striker, Slot 2 = Sub DPS, Slot 3 = Healer
  if (featured.role === 'TANK') {
    picked.push(featured.id);
  } else if (tankId) {
    picked.push(tankId);
  }

  if (!picked.includes(featured.id)) {
    picked.push(featured.id);
  }

  for (const c of companionPool) {
    if (picked.length >= (healerId && !picked.includes(healerId) ? 3 : 4)) break;
    if (c.id === featured.id || c.id === healerId || picked.includes(c.id) || !HERO_MAP[c.id]) {
      continue;
    }
    picked.push(c.id);
  }

  if (healerId && !picked.includes(healerId) && picked.length < 4) {
    picked.push(healerId);
  }

  for (const c of companionPool) {
    if (picked.length >= 4) break;
    if (!picked.includes(c.id) && HERO_MAP[c.id]) picked.push(c.id);
  }

  const squadIds = picked.slice(0, 4) as [string, string, string, string];
  const trialRoster: Record<string, OwnedHeroState> = {};
  const trialEquipment: EquipmentInstance[] = [];
  const trialRelicRanks: Record<string, number> = {};
  const slots: EquipmentSlot[] = ['WEAPON', 'ARMOR', 'ACCESSORY', 'EMBLEM'];

  squadIds.forEach((hid) => {
    const def = HERO_MAP[hid];
    if (!def) return;
    const isFeatured = hid === featured.id;
    const setId = ROLE_TRIAL_SET[def.role] ?? 'VANGUARD';
    const relicId = ROLE_TRIAL_RELIC[def.role] ?? null;
    const equippedGear: Record<EquipmentSlot, string | null> = {
      WEAPON: null,
      ARMOR: null,
      ACCESSORY: null,
      EMBLEM: null,
    };

    slots.forEach((slot) => {
      const gear = generateEquipment({
        slot,
        rarity: isFeatured ? 'LEGENDARY' : 'EPIC',
        setId,
      });
      gear.uid = `trial_eq_${hid}_${slot}`;
      gear.enhanceLevel = isFeatured ? 12 : 8;
      gear.equippedHeroId = hid;
      equippedGear[slot] = gear.uid;
      trialEquipment.push(gear);
    });

    if (relicId) {
      trialRelicRanks[relicId] = isFeatured ? 3 : 1;
    }

    trialRoster[hid] = {
      heroId: hid,
      level: isFeatured ? 80 : 72,
      exp: 0,
      awakening: isFeatured ? 6 : 5,
      constellation: isFeatured ? 2 : 0,
      transcended: false,
      useTranscendedVisual: false,
      shards: 0,
      bondLevel: isFeatured ? 10 : 5,
      equippedRelicId: relicId,
      equippedGear,
    };
  });

  return {
    squadIds,
    trialRoster,
    trialEquipment,
    trialRelicRanks,
  };
}
