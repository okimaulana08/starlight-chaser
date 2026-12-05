import type {
  HeroStarCores,
  OwnedHeroState,
  StarKeystoneId,
  StarStatCoreId,
} from '../types/game';

export interface StarStatCoreDef {
  id: StarStatCoreId;
  name: string;
  shortLabel: string;
  color: string;
  summary: string;
  bonuses: {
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
  };
  powerBonus: number;
}

export interface StarKeystoneDef {
  id: StarKeystoneId;
  name: string;
  tag: string;
  color: string;
  summary: string;
  tradeoff?: string;
  bonuses: {
    defPct?: number;
    defToAtkRatio?: number;
    finalDmgBonus?: number;
    cdr?: number;
    dmgTakenMod?: number;
    linkBurstBonus?: number;
    ultGaugeBonus?: number;
    critDmg?: number;
    spRegenBonus?: number;
    spRefundChance?: number;
    healBonus?: number;
    shieldPower?: number;
  };
  powerBonus: number;
}

export const STAR_STAT_CORES: StarStatCoreDef[] = [
  {
    id: 'SOLAR_EDGE',
    name: 'Solar Edge Core',
    shortLabel: 'ATK / CRIT',
    color: '#f5c84c',
    summary: '+10% ATK and +6% Crit Rate.',
    bonuses: { atkPct: 0.1, critRate: 0.06 },
    powerBonus: 520,
  },
  {
    id: 'IRON_CITADEL',
    name: 'Iron Citadel Core',
    shortLabel: 'DEF / HP',
    color: '#38bdf8',
    summary: '+14% DEF and +10% Max HP.',
    bonuses: { defPct: 0.14, hpPct: 0.1 },
    powerBonus: 520,
  },
  {
    id: 'TEMPEST_PULSE',
    name: 'Tempest Pulse Core',
    shortLabel: 'SPD / CDR',
    color: '#34d399',
    summary: '+12% Attack Speed and +7% Cooldown Reduction.',
    bonuses: { atkSpeed: 0.12, cdr: 0.07 },
    powerBonus: 520,
  },
  {
    id: 'SHATTER_POINT',
    name: 'Shatter Point Core',
    shortLabel: 'CRIT DMG / BRK',
    color: '#fb923c',
    summary: '+18% Crit DMG and +18% Boss Break DMG.',
    bonuses: { critDmg: 0.18, breakDmgBonus: 0.18 },
    powerBonus: 540,
  },
  {
    id: 'ARCANE_CROWN',
    name: 'Arcane Crown Core',
    shortLabel: 'SKILL / ULT',
    color: '#c084fc',
    summary: '+12% Skill DMG and +12% Ultimate DMG.',
    bonuses: { skillDmgBonus: 0.12, ultDmgBonus: 0.12 },
    powerBonus: 540,
  },
  {
    id: 'VERDANT_HEART',
    name: 'Verdant Heart Core',
    shortLabel: 'HEAL / SHIELD',
    color: '#4ade80',
    summary: '+14% Healing & Shield Power and +8% Max HP.',
    bonuses: { healBonus: 0.14, shieldPower: 0.14, hpPct: 0.08 },
    powerBonus: 520,
  },
];

export const STAR_KEYSTONES: StarKeystoneDef[] = [
  {
    id: 'BULWARK_CONVERTER',
    name: 'Bulwark Converter',
    tag: 'DEF → ATK',
    color: '#38bdf8',
    summary: 'Converts 25% of total DEF into bonus Flat ATK and grants +10% DEF.',
    bonuses: { defPct: 0.1, defToAtkRatio: 0.25 },
    powerBonus: 980,
  },
  {
    id: 'GLASS_OVERCLOCK',
    name: 'Glass Overclock',
    tag: 'HYPER DPS',
    color: '#f43f5e',
    summary: '+22% Final DMG and +12% Cooldown Reduction.',
    tradeoff: '+12% Damage Taken in battle.',
    bonuses: { finalDmgBonus: 0.22, cdr: 0.12, dmgTakenMod: 0.12 },
    powerBonus: 1080,
  },
  {
    id: 'LINK_CATALYST',
    name: 'Link Catalyst',
    tag: 'BURST / ULT',
    color: '#f5c84c',
    summary: '+25% Starlight Link Burst DMG, +15% Ult Gauge Gain, and +12% Crit DMG.',
    bonuses: { linkBurstBonus: 0.25, ultGaugeBonus: 0.15, critDmg: 0.12 },
    powerBonus: 1020,
  },
  {
    id: 'TACTICAL_BATTERY',
    name: 'Tactical Battery',
    tag: 'SP ENGINE',
    color: '#34d399',
    summary: '+20% SP Regen, +10% Heal/Shield Power, and 35% chance to refund +0.5 SP on active skill cast.',
    bonuses: { spRegenBonus: 0.2, spRefundChance: 0.35, healBonus: 0.1, shieldPower: 0.1 },
    powerBonus: 980,
  },
];

export const STAR_STAT_CORE_MAP: Record<StarStatCoreId, StarStatCoreDef> = Object.fromEntries(
  STAR_STAT_CORES.map((c) => [c.id, c]),
) as Record<StarStatCoreId, StarStatCoreDef>;

export const STAR_KEYSTONE_MAP: Record<StarKeystoneId, StarKeystoneDef> = Object.fromEntries(
  STAR_KEYSTONES.map((k) => [k.id, k]),
) as Record<StarKeystoneId, StarKeystoneDef>;

export type StarCoreSocketKey = keyof HeroStarCores;

export function getStarCoreSocketUnlockStatus(
  socket: StarCoreSocketKey,
  effectiveLevel: number,
  awakening: number,
): { unlocked: boolean; requirementLabel: string } {
  if (socket === 'statCore1') {
    return {
      unlocked: effectiveLevel >= 10,
      requirementLabel: 'Unlocks at Hero Lv.10',
    };
  }
  if (socket === 'statCore2') {
    return {
      unlocked: awakening >= 2,
      requirementLabel: 'Unlocks at Awakening ★2',
    };
  }
  return {
    unlocked: awakening >= 4,
    requirementLabel: 'Unlocks at Awakening ★4',
  };
}

export function getStarCoreImprintCost(socket: StarCoreSocketKey): {
  gold: number;
  essenceQty: number;
  forgeStones: number;
  starCores: number;
} {
  if (socket === 'keystone') {
    return { gold: 9000, essenceQty: 6, forgeStones: 12, starCores: 4 };
  }
  return { gold: 3200, essenceQty: 3, forgeStones: 6, starCores: 0 };
}

export interface ComputedStarCoreBonuses {
  atkPct: number;
  hpPct: number;
  defPct: number;
  critRate: number;
  critDmg: number;
  atkSpeed: number;
  cdr: number;
  skillDmgBonus: number;
  ultDmgBonus: number;
  finalDmgBonus: number;
  healBonus: number;
  shieldPower: number;
  breakDmgBonus: number;
  ultGaugeBonus: number;
  spRegenBonus: number;
  defToAtkRatio: number;
  dmgTakenMod: number;
  linkBurstBonus: number;
  spRefundChance: number;
  keystoneId: StarKeystoneId | null;
  powerBonus: number;
}

export function computeStarCoreBonuses(
  owned: OwnedHeroState | undefined,
  effectiveLevel: number,
): ComputedStarCoreBonuses {
  const out: ComputedStarCoreBonuses = {
    atkPct: 0,
    hpPct: 0,
    defPct: 0,
    critRate: 0,
    critDmg: 0,
    atkSpeed: 0,
    cdr: 0,
    skillDmgBonus: 0,
    ultDmgBonus: 0,
    finalDmgBonus: 0,
    healBonus: 0,
    shieldPower: 0,
    breakDmgBonus: 0,
    ultGaugeBonus: 0,
    spRegenBonus: 0,
    defToAtkRatio: 0,
    dmgTakenMod: 0,
    linkBurstBonus: 0,
    spRefundChance: 0,
    keystoneId: null,
    powerBonus: 0,
  };
  if (!owned?.starCores) return out;

  const statSlots: Array<{ key: 'statCore1' | 'statCore2'; id?: StarStatCoreId | null }> = [
    { key: 'statCore1', id: owned.starCores.statCore1 },
    { key: 'statCore2', id: owned.starCores.statCore2 },
  ];

  for (const slot of statSlots) {
    if (!slot.id) continue;
    if (!getStarCoreSocketUnlockStatus(slot.key, effectiveLevel, owned.awakening).unlocked) continue;
    const def = STAR_STAT_CORE_MAP[slot.id];
    if (!def) continue;
    if (def.bonuses.atkPct) out.atkPct += def.bonuses.atkPct;
    if (def.bonuses.hpPct) out.hpPct += def.bonuses.hpPct;
    if (def.bonuses.defPct) out.defPct += def.bonuses.defPct;
    if (def.bonuses.critRate) out.critRate += def.bonuses.critRate;
    if (def.bonuses.critDmg) out.critDmg += def.bonuses.critDmg;
    if (def.bonuses.atkSpeed) out.atkSpeed += def.bonuses.atkSpeed;
    if (def.bonuses.cdr) out.cdr += def.bonuses.cdr;
    if (def.bonuses.skillDmgBonus) out.skillDmgBonus += def.bonuses.skillDmgBonus;
    if (def.bonuses.ultDmgBonus) out.ultDmgBonus += def.bonuses.ultDmgBonus;
    if (def.bonuses.healBonus) out.healBonus += def.bonuses.healBonus;
    if (def.bonuses.shieldPower) out.shieldPower += def.bonuses.shieldPower;
    if (def.bonuses.breakDmgBonus) out.breakDmgBonus += def.bonuses.breakDmgBonus;
    out.powerBonus += def.powerBonus;
  }

  const ksId = owned.starCores.keystone;
  if (ksId && getStarCoreSocketUnlockStatus('keystone', effectiveLevel, owned.awakening).unlocked) {
    const ks = STAR_KEYSTONE_MAP[ksId];
    if (ks) {
      out.keystoneId = ks.id;
      if (ks.bonuses.defPct) out.defPct += ks.bonuses.defPct;
      if (ks.bonuses.defToAtkRatio) out.defToAtkRatio += ks.bonuses.defToAtkRatio;
      if (ks.bonuses.finalDmgBonus) out.finalDmgBonus += ks.bonuses.finalDmgBonus;
      if (ks.bonuses.cdr) out.cdr += ks.bonuses.cdr;
      if (ks.bonuses.dmgTakenMod) out.dmgTakenMod += ks.bonuses.dmgTakenMod;
      if (ks.bonuses.linkBurstBonus) out.linkBurstBonus += ks.bonuses.linkBurstBonus;
      if (ks.bonuses.ultGaugeBonus) out.ultGaugeBonus += ks.bonuses.ultGaugeBonus;
      if (ks.bonuses.critDmg) out.critDmg += ks.bonuses.critDmg;
      if (ks.bonuses.spRegenBonus) out.spRegenBonus += ks.bonuses.spRegenBonus;
      if (ks.bonuses.spRefundChance) out.spRefundChance += ks.bonuses.spRefundChance;
      if (ks.bonuses.healBonus) out.healBonus += ks.bonuses.healBonus;
      if (ks.bonuses.shieldPower) out.shieldPower += ks.bonuses.shieldPower;
      out.powerBonus += ks.powerBonus;
    }
  }

  return out;
}
