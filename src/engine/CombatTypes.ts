import type { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { ActorVisualFilter } from './ActorVisualFilter';
import type { ComputedHeroStats } from './CombatMath';
import type { LiveMeshActor } from './LiveMeshActor';
import type { HitImpactStyle, SpriteFxOptions } from './ObjectPool';
import type { EnemyDef, HeroDef, OwnedHeroState, PetDef, SkillDef } from '../types/game';

export interface PetUnit {
  petId: string;
  def: PetDef;
  level: number;
  rank: number;
  skillPowerMult: number;
  x: number;
  y: number;
  facing: number;
  cd: number;
  maxCd: number;
  castFlashTimer: number;
  animTime: number;
  container: Container;
  sprite: Sprite;
  haloSprite: Sprite;
  shadowGfx: Graphics;
}

export interface DashMotionState {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  elapsed: number;
  duration: number;
  color: number;
  ghostTimer: number;
  arcHeight: number;
}

export interface TimedBuff {
  id: string;
  label: string;
  remaining: number;
  value: number;
}

export interface HeroUnit {
  heroId: string;
  def: HeroDef;
  ownedState?: OwnedHeroState;
  stats: ComputedHeroStats;
  relicId: string | null;
  transcended?: boolean;
  useTranscendedVisual?: boolean;
  resolvedCardAsset?: string;
  slotIndex: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // 1 right, -1 left
  hp: number;
  maxHp: number;
  shield: number;
  shieldStoredKinetic: number; // Garrick passive
  shieldCounterBurn: boolean; // Draven S2
  alive: boolean;
  cd1: number;
  cd2: number;
  ultCd: number;
  maxUltCd: number;
  basicTimer: number;
  basicCount: number;
  // Hero-specific passive states
  starOrbs: number; // Seraphina (0-3)
  starlightBlades: number; // Astraea UR (0-6)
  ascensionTimer: number; // Astraea UR Ascension Form (9s)
  velarisEdgeHits: number; // Velaris UR Singularity Edge unified basic + active skill hit counter
  jadeFeathers: number; // Sylphael UR Galewind Quiver (0-6; 0-4 Transcended)
  galeDomainTimer: number; // Sylphael UR Gale Domain active ricochet arrows (9s; 12s Transcended)
  heatRounds: number; // Vespera SSR (0-5)
  heatStacks: number; // Draven (0-10)
  emberVowStacks: number; // Malakhia UR (0-5; 0-4 Transcended)
  tailwindStacks: number; // Kael (0-3)
  tailwindTimer: number;
  eclipseCritStacks: number; // Blade of First Eclipse (0-5)
  eclipseCritTimer: number;
  fallingStarStacks: number; // Bowstring of Falling Star (0-5)
  fallingStarTimer: number;
  overdriveTimer: number; // Vaelen
  invincibleTimer: number; // Lyra Ult
  undyingTimer: number; // Draven Ult
  reflectTimer: number; // Garrick Ult
  dmgReduceTimer: number;
  dmgReduceValue: number;
  atkBuffTimer: number;
  atkBuffValue: number;
  atkSpdBuffTimer: number;
  atkSpdBuffValue: number;
  critBuffTimer: number;
  critBuffValue: number;
  critDmgBuffTimer: number;
  critDmgBuffValue: number;
  hotTimer: number;
  hotTickAmount: number;
  // World Boss Signature Debuffs on Heroes
  scorchedTimer: number; // Helios-Prime / Ignis-Valkyr: -40% Healing Received
  corrodedTimer: number; // Nihilus-Rex: -30% DEF & +20% DMG Taken
  frozenTimer: number; // Ignis-Valkyr Glacial Crown: Immobilized & silenced
  // Internal cooldowns
  veridionRebirthCharges: number; // Veridion UR Seed of Rebirth charges (1 classic, 2 Transcended)
  cinderEchoCd: number; // Ignara UR Eternal Embers 3.5s internal CD
  temporalEchoCd: number; // Noctis SSR Temporal Echo 4s CD per ally
  thornmailCd: number; // Briarok SSR Thornmail Carapace 1.5s CD
  arcturusRadianceCd: number; // Arcturus SSR Hollow Radiance 1.2s internal CD
  cauterizeTimer: number; // Pyra SR Cauterize 3s periodic heal timer
  lyraPassiveCd: number;
  claraPassiveCd: number;
  obsidianForgeCd: number;
  primordialChaliceCd: number;
  zeroChronometerCd: number;
  aegisSetCd: number;
  verdantSetCd: number;
  hitFlashTimer: number;
  animTime: number;
  attackSwingTimer: number;
  attackSwingDuration: number;
  // Option 1+2 Smooth Physics, Gait & Live2D-Lite Deformation State
  knockVx: number;
  knockVy: number;
  visualFacing: number; // Smoothly interpolated -1..+1 turn scalar
  stridePhase: number;
  stepDustGate: number;
  springLean: number;
  springLeanVel: number;
  squashX: number;
  squashY: number;
  dashState: DashMotionState | null;
  // Stats tracking
  totalDamage: number;
  totalHealing: number;
  totalDamageTaken: number;
  totalShieldGranted: number;
  critHits: number;
  totalHits: number;
  staggerDealt: number;
  ultCasts: number;
  // Pixi display
  container: Container;
  liveMesh: LiveMeshActor;
  idleTexture?: Texture;
  attackTexture?: Texture;
  ascendedTexture?: Texture;
  attackScaleBoost?: number;
  activePose?: 'IDLE' | 'ATTACK' | 'ASCENDED';
  castShadowSprite: Sprite;
  shadowGfx: Graphics;
  auraPivot: Container;
  auraSprite: Sprite;
  backRuneSprite?: Sprite | null;
  shieldSprite: Sprite;
  visualFilter: ActorVisualFilter | null;
  ambientVfxTimer: number;
  fallbackCrestGroup?: Container;
  hasFullSprite?: boolean;
  baseScaleY?: number;
  weaponGfx: Graphics;
  hpBarGfx: Graphics;
  auraGfx: Graphics;
}

export interface EnemyUnit {
  uid: string;
  def: EnemyDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  knockVx: number;
  knockVy: number;
  facing: number;
  visualFacing: number;
  stridePhase: number;
  stepDustGate: number;
  springLean: number;
  springLeanVel: number;
  squashX: number;
  squashY: number;
  flankAngle: number;
  dashState: DashMotionState | null;
  hp: number;
  maxHp: number;
  atk: number;
  defStat: number;
  atkSpeedMult?: number;
  alive: boolean;
  basicTimer: number;
  // Debuffs & CC
  stunTimer: number;
  freezeTimer: number;
  slowTimer: number;
  provokeTimer: number;
  provokeTargetHeroId: string | null;
  starfallMarkTimer: number; // Vaelen
  lunarTraceTimer: number; // Elara (+12% dmg taken)
  verdantBloomTimer: number; // Sylvaris (+10%) / Veridion S2 (+12%) dmg & +0.15 SP on hit
  verdantBloomValue: number;
  verdantBloomSpCd: number;
  defShredTimer: number;
  defShredValue: number;
  atkDownTimer: number;
  atkDownValue: number;
  burnStacks: number;
  burnTimer: number;
  burnTickTimer: number;
  burnSourceAtk: number;
  burnSourceHeroId: string | null;
  // Boss-specific states
  phase: 1 | 2;
  enraged: boolean;
  isCasting: boolean;
  castName: string;
  castDuration: number;
  castElapsed: number;
  castCancelable: boolean;
  castAction:
    | 'SWEEP'
    | 'SHOCKWAVE'
    | 'SKYFALL'
    | 'CROSS_BEAM'
    | 'RING_NOVA'
    | 'METEOR_BARRAGE'
    | 'GOLEM_SLAM'
    | 'OBSIDIAN_CLEAVE'
    | 'ASTRAL_NOVA'
    | 'BRIAR_ERUPTION'
    | 'TEMPEST_DIVE'
    | 'WISP_BURST'
    | 'CINDER_LOB'
    | 'ARENA_HEAL'
    | 'ARENA_TANK_SLAM'
    | 'ARENA_SKILL_STRIKE'
    | 'ARENA_LEADER_BURST'
    | 'RAID_HELIOS_SUPERNOVA'
    | 'RAID_HELIOS_PRISM_SWEEP'
    | 'RAID_NIHILUS_SINGULARITY'
    | 'RAID_NIHILUS_RIFT_CLAWS'
    | 'RAID_IGNIS_CATACLYSM'
    | null;
  castTargetX: number;
  castTargetY: number;
  castAngle: number;
  aiCooldown: number;
  raidSpecialCd?: number;
  raidCrownMode?: 'MAGMA' | 'GLACIAL' | 'TEMPEST';
  tempestHasteTimer?: number;
  phase2Triggered: boolean;
  isBroken: boolean;
  brokenTimer: number;
  brokenMaxTimer: number;
  breakGauge: number;
  maxBreakGauge: number;
  hitShield: number;
  maxHitShield: number;
  hitFlashTimer: number;
  dissolveTimer: number;
  dissolveDuration: number;
  animTime: number;
  attackSwingTimer: number;
  attackSwingDuration: number;
  baseScaleY?: number;
  // 2.5D Entrance Choreography & Ambient VFX
  spawnIntroKind: 'BOSS_DROP' | 'RIFT_EMERGE' | 'NONE';
  spawnIntroTimer: number;
  spawnIntroDuration: number;
  spawnLanded: boolean;
  ambientVfxTimer: number;
  // Pixi display
  container: Container;
  liveMesh: LiveMeshActor;
  idleTexture?: Texture;
  attackTexture?: Texture;
  attackScaleBoost?: number;
  activePose?: 'IDLE' | 'ATTACK';
  castShadowSprite: Sprite;
  shadowGfx: Graphics;
  auraPivot: Container;
  auraSprite: Sprite;
  backRuneSprite: Sprite | null;
  visualFilter: ActorVisualFilter | null;
  hpBarGfx: Graphics;
  statusGfx: Graphics;
}

export interface GroundZone {
  id: string;
  kind:
    | 'STARLIGHT_RIFT'
    | 'LAVA_CALDERA'
    | 'SANCTUARY_BLOOM'
    | 'VERDANT_SANCTUARY'
    | 'ASTRAL_BEACON'
    | 'STASIS_FIELD'
    | 'CELESTIAL_DOMAIN';
  ownerHeroId: string;
  x: number;
  y: number;
  radius: number;
  remaining: number;
  maxDuration: number;
  tickTimer: number;
  color: number;
  gfx: Graphics;
}

export interface EnemyTelegraph {
  id: string;
  enemyUid: string;
  shape: 'CIRCLE' | 'CONE' | 'LINE' | 'RING';
  x: number;
  y: number;
  radius: number;
  innerRadius?: number; // SAFE inner radius for RING donut telegraphs
  length?: number; // total beam length for LINE telegraphs
  width?: number; // beam corridor width for LINE telegraphs
  angle: number;
  arcSpan: number; // radians for CONE
  duration: number;
  elapsed: number;
  cancelable: boolean;
  gfx: Graphics;
  laneSprite?: Sprite;
  coreSprite?: Sprite;
}

export interface DelayedStrike {
  delay: number;
  fn: () => void;
}

export interface CombatContext {
  arenaWidth: number;
  arenaHeight: number;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  heroes: HeroUnit[];
  enemies: EnemyUnit[];
  zones: GroundZone[];
  telegraphs: EnemyTelegraph[];
  delayedStrikes: DelayedStrike[];
  squadAnchor: { x: number; y: number };
  moveTarget: { x: number; y: number } | null;
  sp: number;
  maxSp: number;
  ultGauge: number;
  maxUltGauge: number;
  globalUltCd: number;
  timeScale: number;
  cameraShake: number;
  cameraZoomTarget: number;
  cameraFocus: { x: number; y: number } | null;
  ultActive: boolean;
  linkPartnerHeroId: string | null;
  linkWindowTimer: number;
  defeatedEnemyIds: Set<string>;
  addSp: (amount: number) => void;
  addUltGauge: (amount: number, bonusMult?: number) => void;
  triggerShake: (amount: number) => void;
  spawnDamageText: (x: number, y: number, text: string, color: number, isCrit?: boolean) => void;
  spawnBurst: (x: number, y: number, color: number, count?: number, radius?: number) => void;
  spawnRingWave: (x: number, y: number, maxRadius: number, color: number, duration?: number) => void;
  spawnSlashArc: (x: number, y: number, angle: number, radius: number, color: number) => void;
  spawnBeam: (x1: number, y1: number, x2: number, y2: number, color: number, width?: number) => void;
  spawnSkyPillar: (x: number, y: number, radius: number, color: number, isUlt?: boolean) => void;
  spawnSpriteFx: (opts: SpriteFxOptions) => void;
  spawnHitImpact: (x: number, y: number, style: HitImpactStyle, color: number, isCrit?: boolean) => void;
  spawnFootstepDust: (x: number, y: number, vx: number, vy: number, scale?: number, tint?: number) => void;
  spawnGhostAfterimage: (
    texture: Texture,
    x: number,
    y: number,
    scaleX: number,
    scaleY: number,
    tint: number,
    alpha?: number,
    life?: number,
  ) => void;
  spawnLootOrbs: (x: number, y: number, count: number, isBoss?: boolean) => void;
  triggerEnemyBreak: (enemy: EnemyUnit, duration?: number, reasonLabel?: string) => void;
  triggerArenaDim: (color: number, duration: number, peakAlpha?: number) => void;
  triggerSkillCallout: (hero: HeroUnit, skillName: string, slot: 1 | 2 | 'ULT') => void;
  spawnProjectile: (opts: {
    x: number;
    y: number;
    tx: number;
    ty: number;
    speed: number;
    color: number;
    radius: number;
    fromHero: boolean;
    onHit: (hitX: number, hitY: number) => void;
  }) => void;
  damageEnemy: (
    attacker: HeroUnit,
    enemy: EnemyUnit,
    opts: {
      multiplier: number;
      scalesWithDef?: boolean;
      extraAtkMultiplier?: number;
      isSkill?: boolean;
      isUlt?: boolean;
      isTrueDamage?: boolean;
      bonusCritRate?: number;
      bonusCritDmg?: number;
      bonusDmgMult?: number;
      hitShieldHits?: number;
      breakDamage?: number;
      canTriggerMark?: boolean;
    },
  ) => { damage: number; isCrit: boolean };
  damageHero: (
    attacker: EnemyUnit | null,
    hero: HeroUnit,
    rawDamage: number,
    isRanged?: boolean,
  ) => void;
  healHero: (healer: HeroUnit, target: HeroUnit, amount: number, isActiveSkill?: boolean) => void;
  grantShield: (
    caster: HeroUnit,
    target: HeroUnit,
    amount: number,
    counterBurn?: boolean,
  ) => void;
  addZone: (zone: Omit<GroundZone, 'gfx'>) => void;
  triggerUltimate: (hero: HeroUnit, skill: SkillDef, tx: number, ty: number) => void;
  notifyBanner: (msg: string) => void;
}

/**
 * Applies Burn stacks to an enemy while recording the owning hero so Burn DoT ticks
 * accurately credit that hero's Damage Meter and World Boss Raid Score.
 */
export function applyEnemyBurn(
  enemy: EnemyUnit,
  source: HeroUnit,
  addStacks: number,
  minStacks = 0,
): void {
  enemy.burnStacks = Math.min(5, Math.max(enemy.burnStacks + addStacks, minStacks));
  enemy.burnTimer = 6.0;
  const sourceOffense =
    source.def.role === 'TANK' && source.stats.def > source.stats.atk
      ? source.stats.def
      : source.stats.atk;
  if (!enemy.burnSourceHeroId || sourceOffense >= enemy.burnSourceAtk) {
    enemy.burnSourceAtk = Math.max(enemy.burnSourceAtk, sourceOffense);
    enemy.burnSourceHeroId = source.heroId;
  }
}

/**
 * Velaris UR Passive (Singularity Edge):
 * Every 3rd basic attack or active skill hit (every 2nd when Transcended) unleashes a
 * Rift Fracture True Dimensional Slash (190% / 240% ATK True DMG, heavy Break & 12% Lifesteal).
 */
export function advanceVelarisSingularityEdge(
  ctx: CombatContext,
  hero: HeroUnit,
  target: EnemyUnit,
): void {
  if (hero.heroId !== 'velaris' || !hero.alive || !target.alive) return;
  hero.velarisEdgeHits += 1;
  const triggerEvery = hero.transcended ? 2 : 3;
  if (hero.velarisEdgeHits < triggerEvery) return;
  hero.velarisEdgeHits = 0;

  const slashColor = hero.transcended ? 0xfde047 : 0x818cf8;
  ctx.spawnBeam(
    hero.x,
    hero.y - 36,
    target.x,
    target.y - 26,
    slashColor,
    hero.transcended ? 12 : 9,
  );
  ctx.spawnRingWave(
    target.x,
    target.y,
    hero.transcended ? 92 : 76,
    hero.transcended ? 0xfde047 : 0x38e8ff,
    0.36,
  );
  ctx.spawnDamageText(
    target.x,
    target.y - 54,
    hero.transcended ? '❖ EMPYREAN FRACTURE!' : '✦ RIFT FRACTURE!',
    slashColor,
    true,
  );
  const armRank = hero.stats.armamentRank ?? 0;
  const armMult = armRank > 0 ? 1 + (0.15 + (armRank - 1) * 0.05) : 1;
  const riftRes = ctx.damageEnemy(hero, target, {
    multiplier: (hero.transcended ? 2.4 : 1.9) * armMult,
    isSkill: true,
    isTrueDamage: true,
    breakDamage: hero.transcended ? 26 : 18,
  });
  if (riftRes.damage > 0) {
    ctx.healHero(hero, hero, Math.round(riftRes.damage * 0.12), false);
  }
}

/**
 * Sylphael UR Passive (Galewind Quiver):
 * Basic attacks & skill crits build 1 Jade Feather (max 6; 4 Transcended, +4% AtkSpd/stack).
 * At max stacks, unleashes Tempest Volley (210% / 260% ATK, 6 homing hits, Verdant Bloom +12%, +0.5 SP).
 */
export function advanceSylphaelGalewind(
  ctx: CombatContext,
  hero: HeroUnit,
  target: EnemyUnit,
): void {
  if (hero.heroId !== 'sylphael' || !hero.alive || !target.alive) return;
  const maxFeathers = hero.transcended ? 4 : 6;
  hero.jadeFeathers = Math.min(maxFeathers, hero.jadeFeathers + 1);
  if (hero.jadeFeathers < maxFeathers) return;
  hero.jadeFeathers = 0;

  const col = hero.transcended ? 0xfde047 : 0x34d399;
  ctx.addSp(0.5);
  ctx.spawnDamageText(
    hero.x,
    hero.y - 64,
    hero.transcended ? '❖ EMPYREAN VOLLEY! +0.5 SP' : '✦ TEMPEST VOLLEY! +0.5 SP',
    col,
    true,
  );
  for (let i = 0; i < 6; i++) {
    const spreadY = (i - 2.5) * 14;
    ctx.spawnBeam(hero.x, hero.y - 34 + spreadY * 0.4, target.x, target.y - 26 + spreadY * 0.3, i % 2 === 0 ? col : 0xa7f3d0, hero.transcended ? 9 : 7);
  }
  ctx.spawnRingWave(target.x, target.y, hero.transcended ? 125 : 105, col, 0.4);
  target.verdantBloomTimer = Math.max(target.verdantBloomTimer, 6.0);
  target.verdantBloomValue = Math.max(target.verdantBloomValue, 0.12);
  const sylArmRank = hero.stats.armamentRank ?? 0;
  if (sylArmRank > 0) {
    const shred = 0.06 + (sylArmRank - 1) * 0.02;
    target.defShredTimer = Math.max(target.defShredTimer, 5.0);
    target.defShredValue = Math.max(target.defShredValue, shred);
  }
  ctx.damageEnemy(hero, target, {
    multiplier: hero.transcended ? 2.6 : 2.1,
    isSkill: true,
    hitShieldHits: 6,
    breakDamage: hero.transcended ? 22 : 16,
  });
}
