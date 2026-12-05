import type {
  HeroDef,
  HeroLeaderSkillDef,
  OwnedHeroState,
  Tier,
} from '../types/game';

// ═══════════════════════════════════════════════════════════════════════════
// PHASE 3A: STARLIGHT ELEVATION (R -> SR -> SSR Rarity Promotion)
// ═══════════════════════════════════════════════════════════════════════════

export interface ElevationRequirement {
  currentTier: Tier;
  nextTier: 'SR' | 'SSR';
  requiredAwakening: number;
  requiredConstellation: number;
  gold: number;
  starCores: number;
  essenceQty: number;
  unlocksLeaderSkill?: HeroLeaderSkillDef;
}

const ELEVATED_SSR_LEADER_SKILLS: Record<string, HeroLeaderSkillDef> = {
  pyra: {
    name: 'Alchemical Cinder Vow',
    shortSummary: 'Squad +16% Heal/Shield, +12% ATK & +8% Crit Rate',
    description: 'Squad gains +16% Healing & Shield Power, +12% ATK, and +8% Crit Rate.',
    bonuses: { healBonus: 0.16, shieldPower: 0.16, atkPct: 0.12, critRate: 0.08 },
  },
  garrick: {
    name: 'Aurelia Citadel Oath',
    shortSummary: 'Squad +18% DEF, +14% HP & 15% Opening Shield',
    description: 'Squad gains +18% DEF, +14% Max HP, and enters battle with a 15% Max HP Shield.',
    bonuses: { defPct: 0.18, hpPct: 0.14, startShieldRatio: 0.15 },
  },
  lyra: {
    name: 'Dewdrop Harmonia',
    shortSummary: 'Squad +18% Healing Power, +10% CDR & +12% HP',
    description: 'Squad gains +18% Healing Power, +10% Cooldown Reduction, and +12% Max HP.',
    bonuses: { healBonus: 0.18, cdr: 0.1, hpPct: 0.12 },
  },
  raze: {
    name: 'Executioner Chain-Law',
    shortSummary: 'Squad +15% ATK, +20% Boss Break & +10% Crit DMG',
    description: 'Squad gains +15% ATK, +20% Boss Break DMG, and +10% Crit DMG.',
    bonuses: { atkPct: 0.15, breakDmgBonus: 0.2, critDmg: 0.1 },
  },
  orion: {
    name: 'Star-Hunter Calibration',
    shortSummary: 'Squad +12% Crit Rate, +18% Crit DMG & +8% ATK Speed',
    description: 'Squad gains +12% Crit Rate, +18% Crit DMG, and +8% Attack Speed.',
    bonuses: { critRate: 0.12, critDmg: 0.18, atkSpeedBonus: 0.08 },
  },
  ignis: {
    name: 'Solar Flare Decree',
    shortSummary: 'Squad +16% Skill DMG, +14% Ult DMG & +10% ATK',
    description: 'Squad gains +16% Skill DMG, +14% Ultimate DMG, and +10% ATK.',
    bonuses: { skillDmgBonus: 0.16, ultDmgBonus: 0.14, atkPct: 0.1 },
  },
  sylvaris: {
    name: 'Whispering Grove Accord',
    shortSummary: 'Squad +16% Skill DMG, +12% HP & +12% Ult Gauge',
    description: 'Squad gains +16% Skill DMG, +12% Max HP, and +12% Ultimate Gauge Gain.',
    bonuses: { skillDmgBonus: 0.16, hpPct: 0.12, ultGaugeBonus: 0.12 },
  },
  kael: {
    name: 'Gale-Stride Formation',
    shortSummary: 'Squad +14% Attack Speed, +12% ATK & +8% Crit Rate',
    description: 'Squad gains +14% Attack Speed, +12% ATK, and +8% Crit Rate.',
    bonuses: { atkSpeedBonus: 0.14, atkPct: 0.12, critRate: 0.08 },
  },
  nyx: {
    name: 'Ember-Coven Pact',
    shortSummary: 'Squad +16% Skill DMG, +10% DEF Ignore & +10% Crit Rate',
    description: 'Squad gains +16% Skill DMG, +10% DEF Ignore, and +10% Crit Rate.',
    bonuses: { skillDmgBonus: 0.16, defIgnore: 0.1, critRate: 0.1 },
  },
  titus: {
    name: 'Prism Sentinel Matrix',
    shortSummary: 'Squad +18% Shield Power, +15% DEF & +10% Skill DMG',
    description: 'Squad gains +18% Shield Power, +15% DEF, and +10% Skill DMG.',
    bonuses: { shieldPower: 0.18, defPct: 0.15, skillDmgBonus: 0.1 },
  },
  clara: {
    name: 'Dawnlight Sanctuary Hymn',
    shortSummary: 'Squad +18% Heal/Shield, +12% DEF & +10% Ult Gauge',
    description: 'Squad gains +18% Healing & Shield Power, +12% DEF, and +10% Ult Gauge Gain.',
    bonuses: { healBonus: 0.18, shieldPower: 0.18, defPct: 0.12, ultGaugeBonus: 0.1 },
  },
  bram: {
    name: 'Cinder Bastion Phalanx',
    shortSummary: 'Squad +16% HP, +16% DEF & +16% Boss Break DMG',
    description: 'Squad gains +16% Max HP, +16% DEF, and +16% Boss Break DMG.',
    bonuses: { hpPct: 0.16, defPct: 0.16, breakDmgBonus: 0.16 },
  },
};

export function getEffectiveHeroTier(
  heroDef: HeroDef,
  owned?: OwnedHeroState | null,
): Tier {
  if (heroDef.tier === 'UR' || heroDef.tier === 'SSR') return heroDef.tier;
  if (owned?.elevatedTier === 'SSR') return 'SSR';
  if (owned?.elevatedTier === 'SR' && heroDef.tier === 'R') return 'SR';
  return heroDef.tier;
}

export function getElevatedSsrLeaderSkill(heroDef: HeroDef): HeroLeaderSkillDef {
  return (
    ELEVATED_SSR_LEADER_SKILLS[heroDef.id] ?? {
      name: `${heroDef.name}'s Starlight Command`,
      shortSummary: 'Squad +14% ATK, +12% HP & +10% Crit DMG',
      description: 'Squad gains +14% ATK, +12% Max HP, and +10% Crit DMG.',
      bonuses: { atkPct: 0.14, hpPct: 0.12, critDmg: 0.1 },
    }
  );
}

export function getEffectiveLeaderSkill(
  heroDef: HeroDef,
  owned?: OwnedHeroState | null,
): HeroLeaderSkillDef | null {
  if (heroDef.leaderSkill) return heroDef.leaderSkill;
  const effTier = getEffectiveHeroTier(heroDef, owned);
  if (effTier === 'SSR' || effTier === 'UR') {
    return getElevatedSsrLeaderSkill(heroDef);
  }
  return null;
}

export function getElevationRequirement(
  heroDef: HeroDef,
  owned?: OwnedHeroState | null,
): ElevationRequirement | null {
  const currentTier = getEffectiveHeroTier(heroDef, owned);
  if (currentTier === 'UR' || currentTier === 'SSR') return null;

  if (currentTier === 'R') {
    return {
      currentTier: 'R',
      nextTier: 'SR',
      requiredAwakening: 6,
      requiredConstellation: 6,
      gold: 18000,
      starCores: 6,
      essenceQty: 14,
    };
  }

  return {
    currentTier: 'SR',
    nextTier: 'SSR',
    requiredAwakening: 6,
    requiredConstellation: 6,
    gold: 36000,
    starCores: 14,
    essenceQty: 26,
    unlocksLeaderSkill: getElevatedSsrLeaderSkill(heroDef),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// PHASE 3B: FATED DUO LINK (Lore-Canon Hero Pair Combos)
// ═══════════════════════════════════════════════════════════════════════════

export type FatedDuoEffectKind =
  | 'BURN_SHRED'
  | 'HEAL_ATKSPD'
  | 'TRUE_BREAK'
  | 'SP_SKILL_SURGE'
  | 'CHRONO_CD_CUT'
  | 'SHIELD_BLOOM'
  | 'PYRE_CRIT_RAGE'
  | 'BASTION_FORTRESS'
  | 'SOLAR_VOW'
  | 'PLAGUE_SALVO';

export interface FatedDuoDef {
  id: string;
  heroIds: [string, string];
  title: string;
  loreNote: string;
  shortBonus: string;
  color: string;
  bonusLinkDmg: number; // additive bonus to Starlight Link Burst damage multiplier
  effectKind: FatedDuoEffectKind;
}

export const FATED_DUOS: FatedDuoDef[] = [
  {
    id: 'duo_obsidian_pyre',
    heroIds: ['malakhia', 'ignara'],
    title: 'Eclipse of the Obsidian Pyre',
    loreNote: 'Twin Ashen Sovereigns forging cataclysmic magma halos.',
    shortBonus: '+25% Link DMG • +3 Burn Stacks & 25% DEF Shred',
    color: '#f97316',
    bonusLinkDmg: 0.25,
    effectKind: 'BURN_SHRED',
  },
  {
    id: 'duo_jade_canopy',
    heroIds: ['sylphael', 'veridion'],
    title: 'Verdant Sovereign Gale',
    loreNote: 'Wind-borne emerald arrows guided by the Primordial Canopy.',
    shortBonus: '+25% Link DMG • Heal Squad 18% HP & +25% ATK Speed (6s)',
    color: '#34d399',
    bonusLinkDmg: 0.25,
    effectKind: 'HEAL_ATKSPD',
  },
  {
    id: 'duo_eclipse_meridian',
    heroIds: ['vaelen', 'velaris'],
    title: 'Severed Meridian Slash',
    loreNote: 'Solaris Starblade cleaving straight through Zero-Meridian rifts.',
    shortBonus: '+25% Link DMG • +35 Boss Break & True-DMG Finisher',
    color: '#818cf8',
    bonusLinkDmg: 0.25,
    effectKind: 'TRUE_BREAK',
  },
  {
    id: 'duo_astral_pillars',
    heroIds: ['astraea', 'seraphina'],
    title: 'Convergence of Five Pillars',
    loreNote: 'Master and Weaver aligning the Fifth Pillar constellation.',
    shortBonus: '+25% Link DMG • +1.5 Squad SP & +25% Squad ATK (6s)',
    color: '#f5c84c',
    bonusLinkDmg: 0.25,
    effectKind: 'SP_SKILL_SURGE',
  },
  {
    id: 'duo_chrono_spire',
    heroIds: ['noctis', 'zephyrion'],
    title: 'Paradox of the Astral Spire',
    loreNote: 'Frozen hourglasses accelerating the Chrono Eclipse Blade.',
    shortBonus: '+25% Link DMG • -2.5s All Squad Cooldowns & +10 Ult Gauge',
    color: '#38e8ff',
    bonusLinkDmg: 0.25,
    effectKind: 'CHRONO_CD_CUT',
  },
  {
    id: 'duo_iron_canopy',
    heroIds: ['briarok', 'sylvaris'],
    title: 'Sanctuary of Iron Roots',
    loreNote: 'Ancient briars shielding the Whispering Canopy.',
    shortBonus: '+25% Link DMG • 20% Max HP Squad Shield & +15% Heal',
    color: '#4ade80',
    bonusLinkDmg: 0.25,
    effectKind: 'SHIELD_BLOOM',
  },
  {
    id: 'duo_cinder_forge',
    heroIds: ['pyra', 'draven'],
    title: 'Volcanic Alchemy Surge',
    loreNote: 'Volatile Cinder Flasks tempering Draven’s volcanic steel.',
    shortBonus: '+25% Link DMG • +20% Squad Crit DMG (6s) & +12% Squad Heal',
    color: '#fb923c',
    bonusLinkDmg: 0.25,
    effectKind: 'PYRE_CRIT_RAGE',
  },
  {
    id: 'duo_ashen_vanguard',
    heroIds: ['malakhia', 'draven'],
    title: 'Crucible of Unbroken Ash',
    loreNote: 'Two Ashen juggernauts holding the line against the Abyss.',
    shortBonus: '+25% Link DMG • 24% Max HP Squad Shield & +2 Burn',
    color: '#ef4444',
    bonusLinkDmg: 0.25,
    effectKind: 'BASTION_FORTRESS',
  },
  {
    id: 'duo_solaris_bastion',
    heroIds: ['arcturus', 'garrick'],
    title: 'Twin Shields of Aurelia',
    loreNote: 'Sun-Templar and Iron Bulwark swearing the First Spire oath.',
    shortBonus: '+25% Link DMG • 22% Max HP Shield & +30 Boss Break',
    color: '#fbbf24',
    bonusLinkDmg: 0.25,
    effectKind: 'SOLAR_VOW',
  },
  {
    id: 'duo_ashen_barrage',
    heroIds: ['khorvus', 'vespera'],
    title: 'Cinder-Rail Apocalypse',
    loreNote: 'Ashen hexes painting targets for Vespera’s rail-lance salvo.',
    shortBonus: '+25% Link DMG • +2 Burn, 25% DEF Shred & +20% ATK Speed',
    color: '#f43f5e',
    bonusLinkDmg: 0.25,
    effectKind: 'PLAGUE_SALVO',
  },
];

export function findFatedDuoForPair(heroIdA: string, heroIdB: string): FatedDuoDef | null {
  if (!heroIdA || !heroIdB || heroIdA === heroIdB) return null;
  for (const duo of FATED_DUOS) {
    if (
      (duo.heroIds[0] === heroIdA && duo.heroIds[1] === heroIdB) ||
      (duo.heroIds[0] === heroIdB && duo.heroIds[1] === heroIdA)
    ) {
      return duo;
    }
  }
  return null;
}

export function getActiveSquadFatedDuos(squadIds: string[]): FatedDuoDef[] {
  const idSet = new Set(squadIds);
  return FATED_DUOS.filter((duo) => idSet.has(duo.heroIds[0]) && idSet.has(duo.heroIds[1]));
}

export function getHeroFatedDuos(heroId: string): FatedDuoDef[] {
  return FATED_DUOS.filter((duo) => duo.heroIds[0] === heroId || duo.heroIds[1] === heroId);
}
