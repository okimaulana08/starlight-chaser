import type { HeroDef, Role } from '../types/game';

export const MAX_ARMAMENT_RANK = 5;

export interface AstralArmamentDef {
  heroId: string;
  name: string;
  weaponType: string;
  accentColor: string;
  auraName: string;
  passiveTitle: string;
  /** Function returning dynamic rank-aware passive description */
  passiveDesc: (rank: number) => string;
  /** Primary scaling stat bonuses at Rank I, scaling cleanly up to Rank V */
  rank1Stats: {
    atkPct?: number;
    hpPct?: number;
    defPct?: number;
    critRate?: number;
    critDmg?: number;
    atkSpeed?: number;
    cdr?: number;
    skillDmgBonus?: number;
    ultDmgBonus?: number;
    healBonus?: number;
    shieldPower?: number;
    breakDmgBonus?: number;
    defIgnore?: number;
    finalDmgBonus?: number;
  };
}

export interface ArmamentUpgradeCost {
  nextRank: number;
  gold: number;
  starIronIngots: number;
  astralAnvilCores: number;
  relicFragments: number;
}

export const ARMAMENT_ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'] as const;

export function getArmamentUpgradeCost(currentRank: number): ArmamentUpgradeCost | null {
  if (currentRank >= MAX_ARMAMENT_RANK) return null;
  const next = currentRank + 1;
  return {
    nextRank: next,
    gold: 4500 + next * next * 2200,
    starIronIngots: 4 + next * 3,
    astralAnvilCores: next >= 2 ? next : 1,
    relicFragments: 3 + next * 2,
  };
}

const BESPOKE_ARMAMENTS: Record<string, AstralArmamentDef> = {
  sylphael: {
    heroId: 'sylphael',
    name: 'Zephyrus Emerald Longbow',
    weaponType: 'Celestial Gale-Bow',
    accentColor: '#34d399',
    auraName: 'Jade Hurricane Halo',
    passiveTitle: 'Emerald Gale Resonance',
    passiveDesc: (r) =>
      `Basic attacks gain +${12 + (r - 1) * 3}% Crit DMG & Tempest Volley shreds an extra ${6 + (r - 1) * 2}% DEF.`,
    rank1Stats: { atkPct: 0.08, critRate: 0.05, atkSpeed: 0.06, finalDmgBonus: 0.04 },
  },
  ignara: {
    heroId: 'ignara',
    name: 'Obsidian Sun-Scepter',
    weaponType: 'Cinder Sovereign Staff',
    accentColor: '#f43f5e',
    auraName: 'Solar Flare Corona',
    passiveTitle: 'Pyre Supernova',
    passiveDesc: (r) =>
      `Boss Burn DoT damage cap rises by +${15 + (r - 1) * 5}% & Cinder Echo triggers ${0.4 + (r - 1) * 0.1}s faster.`,
    rank1Stats: { atkPct: 0.09, skillDmgBonus: 0.08, ultDmgBonus: 0.07, finalDmgBonus: 0.04 },
  },
  veridion: {
    heroId: 'veridion',
    name: 'World-Root Crozier',
    weaponType: 'Primordial Greatstaff',
    accentColor: '#4ade80',
    auraName: 'Emerald Sanctuary Ring',
    passiveTitle: 'Evergreen Benediction',
    passiveDesc: (r) =>
      `Boosts Healing & Shield Power by +${10 + (r - 1) * 5}% and grants +${4 + (r - 1) * 2}% Squad SP Regen.`,
    rank1Stats: { hpPct: 0.1, healBonus: 0.1, shieldPower: 0.1, cdr: 0.05 },
  },
  astraea: {
    heroId: 'astraea',
    name: 'Pillar-Sovereign Astrolabe',
    weaponType: 'Fifth Pillar Grimoire',
    accentColor: '#f5c84c',
    auraName: 'Golden Meridian Orbit',
    passiveTitle: 'Starlight Convergence',
    passiveDesc: (r) =>
      `Amplifies Ultimate & Skill DMG by +${8 + (r - 1) * 4}% and grants +${5 + (r - 1) * 2}% DEF Ignore.`,
    rank1Stats: { atkPct: 0.08, skillDmgBonus: 0.08, ultDmgBonus: 0.09, defIgnore: 0.05 },
  },
  velaris: {
    heroId: 'velaris',
    name: 'Zero-Meridian Twinblades',
    weaponType: 'Void Chrono-Daggers',
    accentColor: '#818cf8',
    auraName: 'Event Horizon Trail',
    passiveTitle: 'Rift Singularity',
    passiveDesc: (r) =>
      `Rift Fracture bonus vulnerability increases by +${15 + (r - 1) * 5}% & Crit DMG rises by +${10 + (r - 1) * 4}%.`,
    rank1Stats: { atkPct: 0.09, critRate: 0.05, critDmg: 0.1, finalDmgBonus: 0.04 },
  },
  malakhia: {
    heroId: 'malakhia',
    name: 'Shattered Halo Greatspear',
    weaponType: 'Obsidian Bulwark Halberd',
    accentColor: '#fb923c',
    auraName: 'Cinder Halo Crucible',
    passiveTitle: 'Ash-Forged Bastion',
    passiveDesc: (r) =>
      `Basic attacks cleave for an extra +${35 + (r - 1) * 6}% DEF as bonus magma damage & +${10 + (r - 1) * 4}% Shield Power.`,
    rank1Stats: { defPct: 0.12, hpPct: 0.08, shieldPower: 0.1, finalDmgBonus: 0.05 },
  },
  vaelen: {
    heroId: 'vaelen',
    name: 'Eclipse Severer Greatsword',
    weaponType: 'Solaris Starblade',
    accentColor: '#f5c84c',
    auraName: 'Dawnbreaker Arc',
    passiveTitle: 'Starfall Execution',
    passiveDesc: (r) =>
      `Starfall Mark detonation deals +${25 + (r - 1) * 7}% extra True DMG & +${8 + (r - 1) * 3}% Boss Break DMG.`,
    rank1Stats: { atkPct: 0.08, critRate: 0.05, breakDmgBonus: 0.08 },
  },
  noctis: {
    heroId: 'noctis',
    name: 'Astral Hourglass Pendulum',
    weaponType: 'Chrono Lantern',
    accentColor: '#38e8ff',
    auraName: 'Chrono-Spire Sigil',
    passiveTitle: 'Temporal Resonance',
    passiveDesc: (r) =>
      `Temporal Echo trims an additional ${0.3 + (r - 1) * 0.1}s off ally cooldowns & +${8 + (r - 1) * 4}% Heal Power.`,
    rank1Stats: { hpPct: 0.08, healBonus: 0.08, cdr: 0.06 },
  },
  briarok: {
    heroId: 'briarok',
    name: 'Iron-Root Greatmaul',
    weaponType: 'Living Timber Aegis',
    accentColor: '#34d399',
    auraName: 'Bramble Fortress Ring',
    passiveTitle: 'Briar Retaliation',
    passiveDesc: (r) =>
      `Thornmail Counter deals an extra +${30 + (r - 1) * 8}% DEF as True DMG & +${10 + (r - 1) * 4}% DEF.`,
    rank1Stats: { defPct: 0.1, hpPct: 0.09, shieldPower: 0.08 },
  },
  arcturus: {
    heroId: 'arcturus',
    name: 'Hollow Sun Tower-Shield',
    weaponType: 'Templar Bulwark',
    accentColor: '#fbbf24',
    auraName: 'Solar Bastion Seal',
    passiveTitle: 'Unbroken Vow',
    passiveDesc: (r) =>
      `Raises Shield Power by +${12 + (r - 1) * 4}% & Boss Break DMG by +${10 + (r - 1) * 4}%.`,
    rank1Stats: { defPct: 0.1, hpPct: 0.08, shieldPower: 0.12, breakDmgBonus: 0.1 },
  },
  khorvus: {
    heroId: 'khorvus',
    name: 'Ashen Grimoire of Cinders',
    weaponType: 'Plague-Scribe Tome',
    accentColor: '#ef4444',
    auraName: 'Cinder Script Halo',
    passiveTitle: 'Scorched Parchment',
    passiveDesc: (r) =>
      `Empowers Skill DMG by +${10 + (r - 1) * 4}% & DEF Ignore by +${6 + (r - 1) * 2}%.`,
    rank1Stats: { atkPct: 0.08, skillDmgBonus: 0.1, defIgnore: 0.06 },
  },
  vespera: {
    heroId: 'vespera',
    name: 'Cinder-Rail Valkyrie Carbine',
    weaponType: 'Astral Rail-Lance',
    accentColor: '#f97316',
    auraName: 'Valkyrie Crosshair',
    passiveTitle: 'Hyper-Velocity Lock',
    passiveDesc: (r) =>
      `Grants +${10 + (r - 1) * 4}% Crit DMG & +${6 + (r - 1) * 2}% Attack Speed.`,
    rank1Stats: { atkPct: 0.08, critDmg: 0.1, atkSpeed: 0.06 },
  },
  seraphina: {
    heroId: 'seraphina',
    name: 'Nebula Loom Scepter',
    weaponType: 'Starweaver Rod',
    accentColor: '#a855f7',
    auraName: 'Starlight Orbit',
    passiveTitle: 'Celestial Weave',
    passiveDesc: (r) =>
      `Amplifies Skill & Ultimate DMG by +${8 + (r - 1) * 4}% & +${5 + (r - 1) * 2}% CDR.`,
    rank1Stats: { atkPct: 0.07, skillDmgBonus: 0.08, ultDmgBonus: 0.08, cdr: 0.05 },
  },
  draven: {
    heroId: 'draven',
    name: 'Magma-Core Greatshield',
    weaponType: 'Volcanic Bulwark',
    accentColor: '#f97316',
    auraName: 'Molten Forge Aura',
    passiveTitle: 'Volcanic Temper',
    passiveDesc: (r) =>
      `Increases Max HP by +${9 + (r - 1) * 4}%, DEF by +${9 + (r - 1) * 4}%, and +${8 + (r - 1) * 3}% Shield Power.`,
    rank1Stats: { hpPct: 0.09, defPct: 0.09, shieldPower: 0.08 },
  },
  elara: {
    heroId: 'elara',
    name: 'Moon-Bough Recurve',
    weaponType: 'Starlight Longbow',
    accentColor: '#34d399',
    auraName: 'Silver Arrow Gale',
    passiveTitle: 'Starlight Volley',
    passiveDesc: (r) =>
      `Boosts Crit Rate by +${6 + (r - 1) * 2}% & Attack Speed by +${6 + (r - 1) * 3}%.`,
    rank1Stats: { atkPct: 0.07, critRate: 0.06, atkSpeed: 0.06 },
  },
  aurelia: {
    heroId: 'aurelia',
    name: 'Yggdrasil Bloom Staff',
    weaponType: 'World-Tree Scepter',
    accentColor: '#4ade80',
    auraName: 'Sanctuary Petals',
    passiveTitle: 'World-Tree Grace',
    passiveDesc: (r) =>
      `Enhances Healing by +${12 + (r - 1) * 5}% & grants +${8 + (r - 1) * 3}% Max HP.`,
    rank1Stats: { hpPct: 0.08, healBonus: 0.12, shieldPower: 0.06 },
  },
  zephyrion: {
    heroId: 'zephyrion',
    name: 'Chrono-Eclipse Katana',
    weaponType: 'Meridian Odachi',
    accentColor: '#38e8ff',
    auraName: 'Afterimage Gale',
    passiveTitle: 'Eclipse Flashstep',
    passiveDesc: (r) =>
      `Boosts Attack Speed by +${7 + (r - 1) * 3}%, Crit DMG by +${10 + (r - 1) * 4}%, & CDR by +${4 + (r - 1) * 2}%.`,
    rank1Stats: { atkPct: 0.08, critDmg: 0.1, atkSpeed: 0.07, cdr: 0.04 },
  },
};

function buildFallbackArmament(heroDef: HeroDef): AstralArmamentDef {
  const roleMap: Record<
    Role,
    {
      suffix: string;
      weaponType: string;
      auraName: string;
      passiveTitle: string;
      passiveDesc: (r: number) => string;
      rank1Stats: AstralArmamentDef['rank1Stats'];
    }
  > = {
    TANK: {
      suffix: 'Starforged Bulwark',
      weaponType: 'Astral Aegis',
      auraName: 'Vanguard Bastion Ring',
      passiveTitle: 'Steadfast Citadel',
      passiveDesc: (r) =>
        `Grants +${9 + (r - 1) * 4}% DEF, +${8 + (r - 1) * 3}% Max HP, & +${8 + (r - 1) * 4}% Shield Power.`,
      rank1Stats: { defPct: 0.09, hpPct: 0.08, shieldPower: 0.08 },
    },
    ASSAULT: {
      suffix: 'Starlight Edge',
      weaponType: 'Astral Blade',
      auraName: 'Crimson Duelist Halo',
      passiveTitle: 'Relentless Edge',
      passiveDesc: (r) =>
        `Grants +${8 + (r - 1) * 3}% ATK, +${5 + (r - 1) * 2}% Crit Rate, & +${8 + (r - 1) * 3}% Boss Break DMG.`,
      rank1Stats: { atkPct: 0.08, critRate: 0.05, breakDmgBonus: 0.08 },
    },
    RANGER: {
      suffix: 'Celestial Gale-Arc',
      weaponType: 'Astral Bow',
      auraName: 'Starshot Sightline',
      passiveTitle: 'Keen Starshot',
      passiveDesc: (r) =>
        `Grants +${7 + (r - 1) * 3}% ATK, +${6 + (r - 1) * 2}% Attack Speed, & +${10 + (r - 1) * 4}% Crit DMG.`,
      rank1Stats: { atkPct: 0.07, atkSpeed: 0.06, critDmg: 0.1 },
    },
    MAGE: {
      suffix: 'Starweave Catalyst',
      weaponType: 'Astral Focus',
      auraName: 'Arcane Meridian Ring',
      passiveTitle: 'Resonant Surge',
      passiveDesc: (r) =>
        `Grants +${8 + (r - 1) * 3}% ATK, +${8 + (r - 1) * 4}% Skill DMG, & +${6 + (r - 1) * 3}% Ult DMG.`,
      rank1Stats: { atkPct: 0.08, skillDmgBonus: 0.08, ultDmgBonus: 0.06 },
    },
    HEALER: {
      suffix: 'Lantern of Dawn',
      weaponType: 'Astral Chalice',
      auraName: 'Radiant Grace Halo',
      passiveTitle: 'Luminous Benediction',
      passiveDesc: (r) =>
        `Grants +${10 + (r - 1) * 4}% Healing Power, +${7 + (r - 1) * 3}% Max HP, & +${4 + (r - 1) * 2}% CDR.`,
      rank1Stats: { hpPct: 0.07, healBonus: 0.1, cdr: 0.04 },
    },
  };
  const tmpl = roleMap[heroDef.role];
  return {
    heroId: heroDef.id,
    name: `${heroDef.name}'s ${tmpl.suffix}`,
    weaponType: tmpl.weaponType,
    accentColor: heroDef.themeColor,
    auraName: tmpl.auraName,
    passiveTitle: tmpl.passiveTitle,
    passiveDesc: tmpl.passiveDesc,
    rank1Stats: tmpl.rank1Stats,
  };
}

export function getHeroArmamentDef(heroDef: HeroDef): AstralArmamentDef {
  return BESPOKE_ARMAMENTS[heroDef.id] ?? buildFallbackArmament(heroDef);
}

export interface ComputedArmamentBonuses {
  rank: number;
  atkPct: number;
  hpPct: number;
  defPct: number;
  critRate: number;
  critDmg: number;
  atkSpeed: number;
  cdr: number;
  skillDmgBonus: number;
  ultDmgBonus: number;
  healBonus: number;
  shieldPower: number;
  breakDmgBonus: number;
  defIgnore: number;
  finalDmgBonus: number;
  spRegenBonus: number;
  auraTier: 0 | 1 | 2; // 0 = none/base, 1 = Rank III+ Golden Glow, 2 = Rank V Empyrean Aura
  powerBonus: number;
}

export function computeArmamentBonuses(
  heroDef: HeroDef,
  armamentRank = 0,
): ComputedArmamentBonuses {
  const rank = Math.max(0, Math.min(MAX_ARMAMENT_RANK, Math.floor(armamentRank)));
  const empty: ComputedArmamentBonuses = {
    rank: 0,
    atkPct: 0,
    hpPct: 0,
    defPct: 0,
    critRate: 0,
    critDmg: 0,
    atkSpeed: 0,
    cdr: 0,
    skillDmgBonus: 0,
    ultDmgBonus: 0,
    healBonus: 0,
    shieldPower: 0,
    breakDmgBonus: 0,
    defIgnore: 0,
    finalDmgBonus: 0,
    spRegenBonus: 0,
    auraTier: 0,
    powerBonus: 0,
  };
  if (rank <= 0) return empty;

  const def = getHeroArmamentDef(heroDef);
  // Rank I = 1.0x, Rank II = 1.35x, Rank III = 1.7x, Rank IV = 2.1x, Rank V = 2.55x
  const scale = 1 + (rank - 1) * 0.35 + (rank === 5 ? 0.15 : 0);
  const s = def.rank1Stats;

  return {
    rank,
    atkPct: (s.atkPct ?? 0) * scale,
    hpPct: (s.hpPct ?? 0) * scale,
    defPct: (s.defPct ?? 0) * scale,
    critRate: (s.critRate ?? 0) * scale,
    critDmg: (s.critDmg ?? 0) * scale,
    atkSpeed: (s.atkSpeed ?? 0) * scale,
    cdr: (s.cdr ?? 0) * scale,
    skillDmgBonus: (s.skillDmgBonus ?? 0) * scale,
    ultDmgBonus: (s.ultDmgBonus ?? 0) * scale,
    healBonus: (s.healBonus ?? 0) * scale,
    shieldPower: (s.shieldPower ?? 0) * scale,
    breakDmgBonus: (s.breakDmgBonus ?? 0) * scale,
    defIgnore: (s.defIgnore ?? 0) * scale,
    finalDmgBonus: (s.finalDmgBonus ?? 0) * scale,
    spRegenBonus: heroDef.id === 'veridion' ? 0.04 + (rank - 1) * 0.02 : 0,
    auraTier: rank >= 5 ? 2 : rank >= 3 ? 1 : 0,
    powerBonus: rank * 520 + (rank >= 3 ? 350 : 0) + (rank >= 5 ? 600 : 0),
  };
}
