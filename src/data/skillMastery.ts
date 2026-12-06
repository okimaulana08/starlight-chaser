import type {
  HeroDef,
  HeroSkillLevels,
  HeroSkillMods,
  OwnedHeroState,
  Role,
  SkillModBranch,
  SkillSlotKey,
  Tier,
} from '../types/game';

export const MAX_SKILL_LEVEL = 10;
export const SKILL_MOD_UNLOCK_LEVEL = 5;

export interface SkillUpgradeCost {
  nextLevel: number;
  requiredAwakening: number;
  gold: number;
  essenceQty: number;
  forgeStones: number;
  starCores: number;
  astralAnvilCores: number;
}

/**
 * Awakening Star Cap for Skill Mastery Level:
 * ★0 -> Lv.3 | ★1 -> Lv.4 | ★2 -> Lv.5 (Evolution Mods!) | ★3 -> Lv.6 | ★4 -> Lv.7 | ★5 -> Lv.8 | ★6 -> Lv.10
 */
export function getMaxSkillLevelForAwakening(awakening: number): number {
  const star = Math.max(0, Math.min(6, Math.floor(awakening)));
  if (star >= 6) return MAX_SKILL_LEVEL;
  return 3 + star;
}

export function getRequiredAwakeningForSkillLevel(targetLevel: number): number {
  if (targetLevel <= 3) return 0;
  if (targetLevel >= 9) return 6;
  return targetLevel - 3;
}

export interface SkillModOption {
  branch: SkillModBranch;
  name: string;
  tag: string;
  color: string;
  description: string;
  /** Declarative combat hooks consumed cleanly by SkillExecutor & CombatEngine */
  effect: {
    dmgBonus?: number;
    bossDmgBonus?: number;
    healShieldBonus?: number;
    cdCutPct?: number;
    spRefund?: number;
    ultGaugeGain?: number;
    bonusCritRate?: number;
    bonusCritDmg?: number;
    extraDefShred?: number;
    aoeRadiusBonus?: number;
    extraBreak?: number;
    extraHitShieldHits?: number;
    squadAtkBuff?: number;
    squadCritDmgBuff?: number;
    selfAtkSpdBuff?: number;
    malakhiaMagmaBurst?: boolean;
    selfHealPct?: number;
  };
}

export function getHeroSkillLevels(owned?: OwnedHeroState | null): HeroSkillLevels {
  return {
    basic: Math.max(1, Math.min(MAX_SKILL_LEVEL, owned?.skillLevels?.basic ?? 1)),
    s1: Math.max(1, Math.min(MAX_SKILL_LEVEL, owned?.skillLevels?.s1 ?? 1)),
    s2: Math.max(1, Math.min(MAX_SKILL_LEVEL, owned?.skillLevels?.s2 ?? 1)),
    ult: Math.max(1, Math.min(MAX_SKILL_LEVEL, owned?.skillLevels?.ult ?? 1)),
  };
}

export function getHeroSkillMods(owned?: OwnedHeroState | null): HeroSkillMods {
  return {
    s1: owned?.skillMods?.s1,
    s2: owned?.skillMods?.s2,
    ult: owned?.skillMods?.ult,
  };
}

/**
 * Multiplier scaling from Skill Mastery Level (Lv.1 -> Lv.10):
 * - Basic Attack: +4% per level above 1 (up to +36% at Lv.10)
 * - Active Skills (S1/S2) & Ultimate: +5% per level above 1 (up to +45% at Lv.10)
 */
export function getSkillLevelScaleMult(slot: SkillSlotKey, level: number): number {
  const lv = Math.max(1, Math.min(MAX_SKILL_LEVEL, level));
  return slot === 'basic' ? 1 + (lv - 1) * 0.04 : 1 + (lv - 1) * 0.05;
}

/** Flat base cooldown trim from S1/S2 Mastery Level (-0.1s per 2 levels above 1, up to -0.4s at Lv.10) */
export function getSkillLevelCdTrim(level: number): number {
  const lv = Math.max(1, Math.min(MAX_SKILL_LEVEL, level));
  return Math.floor((lv - 1) / 2) * 0.1;
}

export function getSkillUpgradeCost(
  currentLevel: number,
  slot: SkillSlotKey,
  tier: Tier = 'SSR',
): SkillUpgradeCost | null {
  if (currentLevel >= MAX_SKILL_LEVEL) return null;
  const next = currentLevel + 1;
  const ultMult = slot === 'ult' ? 1.35 : 1.0;
  const tierMult = tier === 'UR' ? 1.55 : tier === 'SSR' ? 1.25 : tier === 'SR' ? 1.0 : 0.8;
  const m = ultMult * tierMult;
  return {
    nextLevel: next,
    requiredAwakening: getRequiredAwakeningForSkillLevel(next),
    gold: Math.round(((2200 + next * next * 620) * m) / 50) * 50,
    essenceQty: Math.max(2, Math.round((next >= 6 ? next * 1.4 : next * 0.9) * m)),
    forgeStones: Math.max(4, Math.round((2 + next * 3.2) * m)),
    starCores: next >= 5 ? Math.max(1, Math.round((next - 3.5) * 1.15 * m)) : 0,
    astralAnvilCores: next >= 8 ? Math.max(1, Math.round((next - 7) * 1.2 * m)) : 0,
  };
}

export function getTotalSkillMasteryPower(owned?: OwnedHeroState | null): number {
  const lv = getHeroSkillLevels(owned);
  const extraLevels = lv.basic - 1 + (lv.s1 - 1) + (lv.s2 - 1) + (lv.ult - 1);
  const mods = getHeroSkillMods(owned);
  const activeModCount =
    (lv.s1 >= SKILL_MOD_UNLOCK_LEVEL && mods.s1 ? 1 : 0) +
    (lv.s2 >= SKILL_MOD_UNLOCK_LEVEL && mods.s2 ? 1 : 0) +
    (lv.ult >= SKILL_MOD_UNLOCK_LEVEL && mods.ult ? 1 : 0);
  return extraLevels * 55 + activeModCount * 220;
}

// Handcrafted signature evolution branches for flagship heroes
const BESPOKE_SKILL_MODS: Record<string, [SkillModOption, SkillModOption]> = {
  malakhia_s2: [
    {
      branch: 'A',
      name: 'Bastion Vow',
      tag: 'SURVIVAL',
      color: '#38bdf8',
      description: '+30% stronger Sanctuary Shield and restores 6% Max HP to all allies on cast.',
      effect: { healShieldBonus: 0.3, selfHealPct: 0.06 },
    },
    {
      branch: 'B',
      name: 'Magma Cataclysm',
      tag: 'RAID DPS',
      color: '#f43f5e',
      description: 'Casting Sanctuary of Cinders erupts a 190% DEF AoE Magma Wave & inflicts +2 Burn stacks.',
      effect: { malakhiaMagmaBurst: true },
    },
  ],
  vaelen_s1: [
    {
      branch: 'A',
      name: 'Boss Severer',
      tag: 'BOSS DPS',
      color: '#f5c84c',
      description: '+35% Bonus DMG against Bosses & Mini-Bosses and +12 extra Boss Break.',
      effect: { bossDmgBonus: 0.35, extraBreak: 12 },
    },
    {
      branch: 'B',
      name: 'Phantom Tempo',
      tag: 'FAST CYCLE',
      color: '#38e8ff',
      description: '-18% cooldown and refunds +0.3 SP immediately on cast.',
      effect: { cdCutPct: 0.18, spRefund: 0.3 },
    },
  ],
  sylphael_s2: [
    {
      branch: 'A',
      name: 'Gale Deadeye',
      tag: 'CRIT BURST',
      color: '#34d399',
      description: '+20% Bonus Crit Rate & +25% Crit DMG on Emerald Star-Barrage.',
      effect: { bonusCritRate: 0.2, bonusCritDmg: 0.25 },
    },
    {
      branch: 'B',
      name: 'Monsoon Breaker',
      tag: 'SHIELD SHRED',
      color: '#fde047',
      description: '+2 extra Hit-Shield shatter hits per wave & +20% Attack Speed (4s).',
      effect: { extraHitShieldHits: 2, selfAtkSpdBuff: 0.2 },
    },
  ],
  ignara_s2: [
    {
      branch: 'A',
      name: 'Crimson Meltdown',
      tag: 'BURN AMPLIFY',
      color: '#f43f5e',
      description: '+26% Skill DMG and +10% deeper DEF Shred (total 30% DEF Shred).',
      effect: { dmgBonus: 0.26, extraDefShred: 0.1 },
    },
    {
      branch: 'B',
      name: 'Phoenix Charge',
      tag: 'ULT BATTERY',
      color: '#f59e0b',
      description: 'Grants +6 Ultimate Gauge and -15% cooldown on cast.',
      effect: { ultGaugeGain: 6, cdCutPct: 0.15 },
    },
  ],
  velaris_s1: [
    {
      branch: 'A',
      name: 'Event Horizon Rend',
      tag: 'BOSS SHRED',
      color: '#818cf8',
      description: '+30% Bonus DMG vs Bosses & +8% deeper DEF Shred.',
      effect: { bossDmgBonus: 0.3, extraDefShred: 0.08 },
    },
    {
      branch: 'B',
      name: 'Zero-Time Blink',
      tag: 'SP TEMPO',
      color: '#38e8ff',
      description: '-20% cooldown and refunds +0.35 SP on cast.',
      effect: { cdCutPct: 0.2, spRefund: 0.35 },
    },
  ],
  veridion_s2: [
    {
      branch: 'A',
      name: 'Canopy Grace',
      tag: 'SUSTAIN',
      color: '#34d399',
      description: '+35% stronger single-target heal and restores +0.4 SP on cast.',
      effect: { healShieldBonus: 0.35, spRefund: 0.4 },
    },
    {
      branch: 'B',
      name: 'Judgement of Thorns',
      tag: 'TEAM BUFF',
      color: '#fde047',
      description: '+25% Skill DMG and empowers all allies with +15% ATK & +12% Crit DMG (5s).',
      effect: { dmgBonus: 0.25, squadAtkBuff: 0.15, squadCritDmgBuff: 0.12 },
    },
  ],
};

function buildRoleArchetypeMods(role: Role, slot: 's1' | 's2' | 'ult'): [SkillModOption, SkillModOption] {
  const isUlt = slot === 'ult';
  if (role === 'TANK') {
    return [
      {
        branch: 'A',
        name: isUlt ? 'Citadel Aegis' : 'Iron Bulwark',
        tag: 'DEFENSE',
        color: '#38bdf8',
        description: isUlt
          ? '+30% Shield/Heal potency and +18 extra Boss Break DMG.'
          : '+25% Shield potency, +12 Boss Break DMG, and restores 5% Max HP.',
        effect: { healShieldBonus: isUlt ? 0.3 : 0.25, extraBreak: isUlt ? 18 : 12, selfHealPct: isUlt ? 0 : 0.05 },
      },
      {
        branch: 'B',
        name: isUlt ? 'Breaker Overdrive' : 'Vanguard Retribution',
        tag: 'OFFENSE',
        color: '#f97316',
        description: isUlt
          ? '+26% Ultimate DMG and +10% extra DEF Shred.'
          : '+24% Skill DMG and +25% Bonus DMG vs Bosses.',
        effect: isUlt ? { dmgBonus: 0.26, extraDefShred: 0.1 } : { dmgBonus: 0.24, bossDmgBonus: 0.25 },
      },
    ];
  }
  if (role === 'HEALER') {
    return [
      {
        branch: 'A',
        name: isUlt ? 'Miracle Sanctuary' : 'Overflowing Grace',
        tag: 'HEAL+',
        color: '#34d399',
        description: isUlt
          ? '+32% Healing & Shield potency and +0.8 extra SP.'
          : '+28% Healing & Shield potency and +0.35 SP refund.',
        effect: { healShieldBonus: isUlt ? 0.32 : 0.28, spRefund: isUlt ? 0.8 : 0.35 },
      },
      {
        branch: 'B',
        name: isUlt ? 'Hymn of War' : 'Tactical Blessing',
        tag: 'RAID BUFF',
        color: '#f5c84c',
        description: isUlt
          ? 'Grants entire squad +18% ATK & +18% Crit DMG (6s) plus +6 Ult Gauge.'
          : 'Empowers entire squad with +14% ATK & +12% Crit DMG (5s) on cast.',
        effect: isUlt
          ? { squadAtkBuff: 0.18, squadCritDmgBuff: 0.18, ultGaugeGain: 6 }
          : { squadAtkBuff: 0.14, squadCritDmgBuff: 0.12 },
      },
    ];
  }
  if (role === 'MAGE') {
    return [
      {
        branch: 'A',
        name: isUlt ? 'Astral Cataclysm' : 'Arcane Amplification',
        tag: 'AOE BURST',
        color: '#e879f9',
        description: isUlt
          ? '+25% Ultimate DMG and +20% AoE Radius.'
          : '+24% Skill DMG and +18% AoE Radius.',
        effect: { dmgBonus: isUlt ? 0.25 : 0.24, aoeRadiusBonus: isUlt ? 0.2 : 0.18 },
      },
      {
        branch: 'B',
        name: isUlt ? 'Singularity Surge' : 'Spellweave Tempo',
        tag: 'SHRED / ULT',
        color: '#38e8ff',
        description: isUlt
          ? '+12% DEF Shred and +8 Ultimate Gauge refunded.'
          : '+10% DEF Shred, -14% CD, and +4 Ultimate Gauge.',
        effect: isUlt
          ? { extraDefShred: 0.12, ultGaugeGain: 8 }
          : { extraDefShred: 0.1, cdCutPct: 0.14, ultGaugeGain: 4 },
      },
    ];
  }
  if (role === 'RANGER') {
    return [
      {
        branch: 'A',
        name: isUlt ? 'Starlight Deadeye' : 'Precision Lock',
        tag: 'CRIT DPS',
        color: '#fde047',
        description: isUlt
          ? '+22% Bonus Crit Rate & +30% Crit DMG.'
          : '+18% Bonus Crit Rate & +24% Crit DMG.',
        effect: { bonusCritRate: isUlt ? 0.22 : 0.18, bonusCritDmg: isUlt ? 0.3 : 0.24 },
      },
      {
        branch: 'B',
        name: isUlt ? 'Tempest Barrage' : 'Rapid Volley',
        tag: 'ATKSPD',
        color: '#34d399',
        description: isUlt
          ? '+25% Attack Speed (6s) & +15 extra Boss Break.'
          : '+20% Attack Speed (4s) & +1 extra Hit-Shield shatter hit.',
        effect: isUlt
          ? { selfAtkSpdBuff: 0.25, extraBreak: 15 }
          : { selfAtkSpdBuff: 0.2, extraHitShieldHits: 1 },
      },
    ];
  }
  // ASSAULT
  return [
    {
      branch: 'A',
      name: isUlt ? 'Sovereign Execution' : 'Duelist Edge',
      tag: 'BOSS KILLER',
      color: '#f5c84c',
      description: isUlt
        ? '+32% Bonus DMG vs Bosses & +20 extra Boss Break.'
        : '+30% Bonus DMG vs Bosses & +12 extra Boss Break.',
      effect: { bossDmgBonus: isUlt ? 0.32 : 0.3, extraBreak: isUlt ? 20 : 12 },
    },
    {
      branch: 'B',
      name: isUlt ? 'Blade Overclock' : 'Relentless Flow',
      tag: 'CDR / SP',
      color: '#38e8ff',
      description: isUlt
        ? '+22% Attack Speed (6s) & refunds +1.0 Squad SP.'
        : '-16% cooldown & refunds +0.35 SP on cast.',
      effect: isUlt ? { selfAtkSpdBuff: 0.22, spRefund: 1.0 } : { cdCutPct: 0.16, spRefund: 0.35 },
    },
  ];
}

export function getSkillEvolutionMods(
  heroDef: HeroDef,
  slot: 's1' | 's2' | 'ult',
): [SkillModOption, SkillModOption] {
  const skillId =
    slot === 'ult' ? heroDef.ultimate.id : slot === 's1' ? heroDef.skills[0].id : heroDef.skills[1].id;
  if (BESPOKE_SKILL_MODS[skillId]) {
    return BESPOKE_SKILL_MODS[skillId];
  }
  return buildRoleArchetypeMods(heroDef.role, slot);
}

export function getActiveSkillMod(
  heroDef: HeroDef,
  owned: OwnedHeroState | null | undefined,
  slot: 's1' | 's2' | 'ult',
): SkillModOption | null {
  const levels = getHeroSkillLevels(owned);
  if (levels[slot] < SKILL_MOD_UNLOCK_LEVEL) return null;
  const branch = owned?.skillMods?.[slot];
  if (!branch) return null;
  const [modA, modB] = getSkillEvolutionMods(heroDef, slot);
  return branch === 'B' ? modB : modA;
}
