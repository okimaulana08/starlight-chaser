import { getHeroSkillLevels, getSkillLevelScaleMult } from '../data/skillMastery';
import { audioManager } from './AudioManager';
import {
  advanceSylphaelGalewind,
  advanceVelarisSingularityEdge,
  type CombatContext,
  type EnemyUnit,
  type HeroUnit,
} from './CombatTypes';

/**
 * Diamond squad formation offsets relative to squadAnchor (Tank front, Assault/DPS flank, Healer/Ranged rear).
 */
const DIAMOND_OFFSETS: Array<{ dx: number; dy: number }> = [
  { dx: 82, dy: 0 }, // Slot 0: Front (Tank/Lead)
  { dx: 4, dy: -70 }, // Slot 1: Upper Flank
  { dx: 4, dy: 70 }, // Slot 2: Lower Flank
  { dx: -86, dy: 0 }, // Slot 3: Rear (Healer/Ranged)
];

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0xffffff;
}

export class SquadController {
  private keys = new Set<string>();
  private keyDownHandler: (e: KeyboardEvent) => void;
  private keyUpHandler: (e: KeyboardEvent) => void;

  constructor() {
    this.keyDownHandler = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys.add(k);
      }
    };
    this.keyUpHandler = (e: KeyboardEvent) => {
      this.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
  }

  public getManualMoveVector(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  private getFormationOffset(hero: HeroUnit): { dx: number; dy: number } {
    // Dynamically bias tanks to front, ranged/mages to safe mid-rear, and healers behind — even when a ranged UR/SSR is Slot 1 Leader!
    if (hero.def.role === 'TANK') return { dx: 88, dy: hero.slotIndex % 2 === 0 ? -16 : 16 };
    if (hero.def.role === 'HEALER') return { dx: -92, dy: hero.slotIndex % 2 === 0 ? -14 : 14 };
    if (hero.def.role === 'MAGE' || hero.def.role === 'RANGER') {
      return { dx: -44, dy: hero.slotIndex % 2 === 0 ? -56 : 56 };
    }
    return DIAMOND_OFFSETS[hero.slotIndex] ?? { dx: 0, dy: 0 };
  }

  private isPointInDanger(ctx: CombatContext, x: number, y: number): {
    inDanger: boolean;
    escapeX: number;
    escapeY: number;
  } {
    let escapeX = 0;
    let escapeY = 0;
    let inDanger = false;

    for (const tg of ctx.telegraphs) {
      const dx = x - tg.x;
      const dy = y - tg.y;
      const dist = Math.hypot(dx, dy);
      if (tg.shape === 'CIRCLE' && dist < tg.radius + 36) {
        inDanger = true;
        const len = Math.max(1, dist);
        escapeX += (dx / len) * 1.4;
        escapeY += (dy / len) * 1.4;
      } else if (tg.shape === 'CONE' && dist < tg.radius + 32) {
        const angleToPoint = Math.atan2(dy, dx);
        let diff = angleToPoint - tg.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= tg.arcSpan * 0.62) {
          inDanger = true;
          // Sidestep perpendicular to cone centerline
          const perp = diff >= 0 ? tg.angle + Math.PI / 2 : tg.angle - Math.PI / 2;
          escapeX += Math.cos(perp) * 1.5;
          escapeY += Math.sin(perp) * 1.5;
        }
      }
    }

    return { inDanger, escapeX, escapeY };
  }

  public update(ctx: CombatContext, dt: number, autoMove: boolean): void {
    const aliveHeroes = ctx.heroes.filter((h) => h.alive);
    if (aliveHeroes.length === 0) return;

    const aliveEnemies = ctx.enemies.filter((e) => e.alive);
    const manual = this.getManualMoveVector();
    const hasManualInput = manual.x !== 0 || manual.y !== 0;
    const anchorSpeed = 235;

    // 1. Update Squad Anchor Movement
    if (hasManualInput) {
      ctx.moveTarget = null;
      ctx.squadAnchor.x += manual.x * anchorSpeed * dt;
      ctx.squadAnchor.y += manual.y * anchorSpeed * dt;
    } else if (ctx.moveTarget) {
      const dx = ctx.moveTarget.x - ctx.squadAnchor.x;
      const dy = ctx.moveTarget.y - ctx.squadAnchor.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 14) {
        ctx.moveTarget = null;
      } else {
        const step = Math.min(dist, anchorSpeed * dt);
        ctx.squadAnchor.x += (dx / dist) * step;
        ctx.squadAnchor.y += (dy / dist) * step;
      }
    } else if (autoMove && aliveEnemies.length > 0) {
      // Smart Auto-Move: dodge enemy red telegraphs first, else position at tactical engage distance
      const danger = this.isPointInDanger(ctx, ctx.squadAnchor.x, ctx.squadAnchor.y);
      if (danger.inDanger) {
        const len = Math.max(0.01, Math.hypot(danger.escapeX, danger.escapeY));
        ctx.squadAnchor.x += (danger.escapeX / len) * anchorSpeed * 1.12 * dt;
        ctx.squadAnchor.y += (danger.escapeY / len) * anchorSpeed * 1.12 * dt;
      } else {
        // Move smoothly toward nearest enemy group maintaining ~195px tactical stance
        const focus = aliveEnemies.find((e) => e.def.isBoss) ?? aliveEnemies[0];
        const dx = focus.x - ctx.squadAnchor.x;
        const dy = focus.y - ctx.squadAnchor.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 220) {
          ctx.squadAnchor.x += (dx / dist) * anchorSpeed * 0.82 * dt;
          ctx.squadAnchor.y += (dy / dist) * anchorSpeed * 0.82 * dt;
        }
      }
    }

    // Clamp anchor inside Aurelia Bastion floor bounds
    ctx.squadAnchor.x = Math.max(
      ctx.bounds.minX + 80,
      Math.min(ctx.bounds.maxX - 80, ctx.squadAnchor.x),
    );
    ctx.squadAnchor.y = Math.max(
      ctx.bounds.minY + 70,
      Math.min(ctx.bounds.maxY - 70, ctx.squadAnchor.y),
    );

    const movingSquad = hasManualInput || ctx.moveTarget !== null;

    // 2. Update Each Hero's Timers, Positioning, Passives & Auto-Basic Attack
    for (const hero of aliveHeroes) {
      hero.animTime += dt;
      hero.cd1 = Math.max(0, hero.cd1 - dt);
      hero.cd2 = Math.max(0, hero.cd2 - dt);
      hero.ultCd = Math.max(0, hero.ultCd - dt);
      hero.ascensionTimer = Math.max(0, hero.ascensionTimer - dt);
      hero.galeDomainTimer = Math.max(0, hero.galeDomainTimer - dt);
      hero.basicTimer = Math.max(0, hero.basicTimer - dt);
      hero.hitFlashTimer = Math.max(0, hero.hitFlashTimer - dt);
      hero.attackSwingTimer = Math.max(0, hero.attackSwingTimer - dt);

      // Tick buffs & internal CDs
      hero.overdriveTimer = Math.max(0, hero.overdriveTimer - dt);
      hero.invincibleTimer = Math.max(0, hero.invincibleTimer - dt);
      hero.undyingTimer = Math.max(0, hero.undyingTimer - dt);
      hero.reflectTimer = Math.max(0, hero.reflectTimer - dt);
      hero.dmgReduceTimer = Math.max(0, hero.dmgReduceTimer - dt);
      hero.atkBuffTimer = Math.max(0, hero.atkBuffTimer - dt);
      hero.atkSpdBuffTimer = Math.max(0, hero.atkSpdBuffTimer - dt);
      hero.critBuffTimer = Math.max(0, hero.critBuffTimer - dt);
      hero.critDmgBuffTimer = Math.max(0, hero.critDmgBuffTimer - dt);
      hero.eclipseCritTimer = Math.max(0, hero.eclipseCritTimer - dt);
      if (hero.eclipseCritTimer <= 0) hero.eclipseCritStacks = 0;
      hero.fallingStarTimer = Math.max(0, hero.fallingStarTimer - dt);
      if (hero.fallingStarTimer <= 0) hero.fallingStarStacks = 0;

      hero.cinderEchoCd = Math.max(0, hero.cinderEchoCd - dt);
      hero.temporalEchoCd = Math.max(0, hero.temporalEchoCd - dt);
      hero.thornmailCd = Math.max(0, hero.thornmailCd - dt);
      hero.arcturusRadianceCd = Math.max(0, hero.arcturusRadianceCd - dt);
      hero.lyraPassiveCd = Math.max(0, hero.lyraPassiveCd - dt);

      // Pyra SR Passive (Cauterize): While any enemy is Burning, regenerate 2% Max HP to all allies every 3s
      if (hero.heroId === 'pyra') {
        const anyBurning = ctx.enemies.some((e) => e.alive && e.burnStacks > 0);
        if (anyBurning) {
          hero.cauterizeTimer += dt;
          if (hero.cauterizeTimer >= 3.0) {
            hero.cauterizeTimer = 0;
            for (const ally of aliveHeroes) {
              ctx.healHero(hero, ally, Math.round(ally.maxHp * 0.02 * (1 + hero.stats.healBonus)), false);
            }
          }
        }
      }
      hero.claraPassiveCd = Math.max(0, hero.claraPassiveCd - dt);
      hero.obsidianForgeCd = Math.max(0, hero.obsidianForgeCd - dt);
      hero.primordialChaliceCd = Math.max(0, hero.primordialChaliceCd - dt);
      hero.zeroChronometerCd = Math.max(0, hero.zeroChronometerCd - dt);
      hero.aegisSetCd = Math.max(0, hero.aegisSetCd - dt);
      hero.verdantSetCd = Math.max(0, hero.verdantSetCd - dt);
      hero.scorchedTimer = Math.max(0, hero.scorchedTimer - dt);
      hero.corrodedTimer = Math.max(0, hero.corrodedTimer - dt);
      hero.frozenTimer = Math.max(0, hero.frozenTimer - dt);

      // Frozen heroes (e.g. Ignis-Valkyr Glacial Crown) cannot move or basic-attack until thawed!
      if (hero.frozenTimer > 0) {
        hero.vx *= Math.exp(-10 * dt);
        hero.vy *= Math.exp(-10 * dt);
        continue;
      }

      // HoT regeneration (e.g. Lyra S1)
      if (hero.hotTimer > 0) {
        const prevSec = Math.floor(hero.hotTimer);
        hero.hotTimer = Math.max(0, hero.hotTimer - dt);
        if (Math.floor(hero.hotTimer) < prevSec) {
          ctx.healHero(hero, hero, hero.hotTickAmount, false);
        }
      }

      // Clara passive: Morning Grace (<40% HP emergency free heal)
      if (hero.heroId === 'clara' && hero.claraPassiveCd <= 0) {
        const injured = aliveHeroes.find((ally) => ally.hp / ally.maxHp < 0.4);
        if (injured) {
          hero.claraPassiveCd = 10;
          const healVal = Math.round(hero.stats.atk * 0.9 * (1 + hero.stats.healBonus));
          ctx.healHero(hero, injured, healVal, false);
          ctx.spawnRingWave(injured.x, injured.y, 70, 0xfcd34d, 0.35);
          ctx.spawnDamageText(injured.x, injured.y - 26, 'MORNING GRACE', 0xfef08a);
        }
      }

      // 2a. Smooth Interpolated Dash Motion (Vaelen S1, Elara S1, Zephyrion S1) + Silhouette Ghosts!
      if (hero.dashState) {
        const dash = hero.dashState;
        dash.elapsed += dt;
        const p = Math.min(1, dash.elapsed / Math.max(0.05, dash.duration));
        const ep = 1 - Math.pow(1 - p, 3); // easeOutCubic
        const prevX = hero.x;
        const prevY = hero.y;
        hero.x = dash.startX + (dash.endX - dash.startX) * ep;
        hero.y = dash.startY + (dash.endY - dash.startY) * ep;
        hero.vx = (hero.x - prevX) / Math.max(0.008, dt);
        hero.vy = (hero.y - prevY) / Math.max(0.008, dt);
        if (Math.abs(dash.endX - dash.startX) > 6) {
          hero.facing = dash.endX >= dash.startX ? 1 : -1;
        }
        dash.ghostTimer -= dt;
        if (dash.ghostTimer <= 0) {
          dash.ghostTimer = 0.028;
          const sc = hero.baseScaleY ?? 0.9;
          const arcLift = Math.sin(p * Math.PI) * dash.arcHeight;
          ctx.spawnGhostAfterimage(
            hero.liveMesh.texture,
            hero.x,
            hero.y - arcLift,
            sc * hero.facing,
            sc,
            dash.color,
            0.55,
            0.24,
          );
        }
        if (p >= 1) {
          hero.x = dash.endX;
          hero.y = dash.endY;
          hero.vx *= 0.25;
          hero.vy *= 0.25;
          hero.squashX = 1.18;
          hero.squashY = 0.84;
          hero.springLeanVel += 7.5;
          ctx.spawnFootstepDust(hero.x, hero.y, dash.endX - dash.startX, dash.endY - dash.startY, 1.35);
          hero.dashState = null;
        }
        continue;
      }

      // Determine target enemy for this hero
      let targetEnemy: EnemyUnit | null = null;
      let nearestDist = Infinity;
      for (const e of aliveEnemies) {
        const d = Math.hypot(e.x - hero.x, e.y - hero.y);
        if (d < nearestDist) {
          nearestDist = d;
          targetEnemy = e;
        }
      }

      // Desired position: formation slot when moving, or step into attack range when stationary
      const offset = this.getFormationOffset(hero);
      let goalX = ctx.squadAnchor.x + offset.dx;
      let goalY = ctx.squadAnchor.y + offset.dy;

      if (!movingSquad && targetEnemy) {
        const distToEnemy = Math.hypot(targetEnemy.x - hero.x, targetEnemy.y - hero.y);
        const desiredRange = hero.stats.attackRange + targetEnemy.def.radius * 0.7;
        if (distToEnemy > desiredRange) {
          // Approach enemy smoothly with slight per-slot flank offset so melee allies fan out cleanly
          const slotFlank = (hero.slotIndex - 1.5) * 0.34;
          const baseAngle = Math.atan2(targetEnemy.y - hero.y, targetEnemy.x - hero.x);
          const approachAngle = hero.stats.attackRange < 140 ? baseAngle + slotFlank : baseAngle;
          goalX = targetEnemy.x - Math.cos(approachAngle) * (desiredRange - 12);
          goalY = targetEnemy.y - Math.sin(approachAngle) * (desiredRange - 12);
        } else {
          goalX = hero.x;
          goalY = hero.y;
        }
      }

      // Compute desired velocity with smooth arrival deceleration
      const mdx = goalX - hero.x;
      const mdy = goalY - hero.y;
      const mDist = Math.hypot(mdx, mdy);
      const maxSpeed = hero.stats.moveSpeed * (movingSquad ? 1.18 : 1.0);
      let desVx = 0;
      let desVy = 0;
      if (mDist > 4) {
        const arrivalScale = mDist < 62 ? mDist / 62 : 1.0;
        const targetSpeed = maxSpeed * arrivalScale;
        desVx = (mdx / mDist) * targetSpeed;
        desVy = (mdy / mDist) * targetSpeed;
      }

      // Boids Soft Separation: Hero<->Hero spacing (prevents squadmates stacking/clipping!)
      let sepX = 0;
      let sepY = 0;
      const minAllyDist = 86;
      for (const other of aliveHeroes) {
        if (other.heroId === hero.heroId) continue;
        const sx = hero.x - other.x;
        const sy = hero.y - other.y;
        const sd = Math.hypot(sx, sy);
        if (sd > 0.01 && sd < minAllyDist) {
          const push = ((minAllyDist - sd) / minAllyDist) * 210;
          sepX += (sx / sd) * push;
          sepY += (sy / sd) * push;
        } else if (sd <= 0.01) {
          const angle = (hero.slotIndex + 1) * 1.618;
          sepX += Math.cos(angle) * 90;
          sepY += Math.sin(angle) * 90;
        }
      }

      // Gentle Hero<->Enemy personal space push so melee fighters stand beside enemies cleanly
      for (const en of aliveEnemies) {
        const sx = hero.x - en.x;
        const sy = hero.y - en.y;
        const sd = Math.hypot(sx, sy);
        const minSpace = en.def.radius + 32;
        if (sd > 0.01 && sd < minSpace) {
          const push = ((minSpace - sd) / minSpace) * 145;
          sepX += (sx / sd) * push;
          sepY += (sy / sd) * push;
        }
      }

      // Smooth frame-rate-independent acceleration / braking inertia
      const targetVx = desVx + sepX;
      const targetVy = desVy + sepY;
      const isAccel = Math.hypot(targetVx, targetVy) > Math.hypot(hero.vx, hero.vy);
      const dampRate = isAccel ? 11.5 : 14.5;
      const blend = 1 - Math.exp(-dampRate * dt);
      hero.vx += (targetVx - hero.vx) * blend;
      hero.vy += (targetVy - hero.vy) * blend;

      // Apply velocity + decaying spring knockback
      hero.x += (hero.vx + hero.knockVx) * dt;
      hero.y += (hero.vy + hero.knockVy) * dt;
      const kbDecay = Math.exp(-11 * dt);
      hero.knockVx *= kbDecay;
      hero.knockVy *= kbDecay;
      if (Math.abs(hero.knockVx) < 2) hero.knockVx = 0;
      if (Math.abs(hero.knockVy) < 2) hero.knockVy = 0;

      const curSpeed = Math.hypot(hero.vx, hero.vy);

      // Facing Hysteresis (14px/s deadzone eliminates 1-frame left-right flip-flop jitter!)
      if (curSpeed > 26 && Math.abs(hero.vx) > 16) {
        hero.facing = hero.vx >= 0 ? 1 : -1;
      }

      // Distance-driven stride gait + grounded footstep dust puffs!
      if (curSpeed > 28) {
        hero.stridePhase += (curSpeed / 26) * dt;
        const gate = Math.floor(hero.stridePhase / Math.PI);
        if (gate !== hero.stepDustGate) {
          hero.stepDustGate = gate;
          hero.squashX = Math.max(hero.squashX, 1.055);
          hero.squashY = Math.min(hero.squashY, 0.945);
          ctx.spawnFootstepDust(hero.x, hero.y, hero.vx, hero.vy, 0.88);
        }
        // Kael passive Tailwind resets when running far
        if (hero.heroId === 'kael' && curSpeed * dt > 3.5) {
          hero.tailwindTimer = 0;
          hero.tailwindStacks = Math.max(0, hero.tailwindStacks - 1);
        }
      } else {
        if (curSpeed < 4) {
          hero.vx = 0;
          hero.vy = 0;
        }
        if (hero.heroId === 'kael') {
          hero.tailwindTimer += dt;
          if (hero.tailwindTimer >= 2.0 && hero.tailwindStacks < 3) {
            hero.tailwindTimer = 0;
            hero.tailwindStacks += 1;
          }
        }
      }

      // Clamp hero to arena
      hero.x = Math.max(ctx.bounds.minX + 35, Math.min(ctx.bounds.maxX - 35, hero.x));
      hero.y = Math.max(ctx.bounds.minY + 35, Math.min(ctx.bounds.maxY - 35, hero.y));

      // 3. Auto Basic Attack when in range & not manually running away
      if (targetEnemy && !hasManualInput && hero.basicTimer <= 0) {
        const dist = Math.hypot(targetEnemy.x - hero.x, targetEnemy.y - hero.y);
        if (dist <= hero.stats.attackRange + targetEnemy.def.radius + 18) {
          if (Math.abs(targetEnemy.x - hero.x) > 8) {
            hero.facing = targetEnemy.x >= hero.x ? 1 : -1;
          }
          this.performBasicAttack(ctx, hero, targetEnemy);
        }
      }
    }
  }

  private performBasicAttack(ctx: CombatContext, hero: HeroUnit, target: EnemyUnit): void {
    // Calculate effective Attack Speed including passives & buffs
    let atkSpdMult = 1.0;
    if (hero.overdriveTimer > 0) atkSpdMult += 0.3;
    if (hero.atkSpdBuffTimer > 0) atkSpdMult += hero.atkSpdBuffValue;
    if (hero.heroId === 'kael') atkSpdMult += hero.tailwindStacks * 0.1;
    if (hero.heroId === 'sylphael') atkSpdMult += hero.jadeFeathers * 0.04;
    if (hero.relicId === 'relic_falling_star_bow') atkSpdMult += hero.fallingStarStacks * 0.05;

    const effectiveAtkSpd = Math.min(3.5, hero.stats.atkSpeed * atkSpdMult);
    hero.basicTimer = 1 / effectiveAtkSpd;
    hero.basicCount += 1;
    hero.attackSwingDuration = 0.3;
    hero.attackSwingTimer = 0.3;
    hero.springLeanVel += 6.5;
    hero.squashX = 1.09;
    hero.squashY = 0.92;

    const color = hexToNum(hero.def.themeColor);
    const isMelee = hero.stats.attackRange < 140;

    // Sleek Phantom Afterimage Trail on melee swings & Overdrive strikes!
    if ((isMelee || hero.overdriveTimer > 0) && hero.hasFullSprite) {
      const sc = hero.baseScaleY ?? 0.9;
      ctx.spawnGhostAfterimage(
        hero.liveMesh.texture,
        hero.x - hero.facing * 12,
        hero.y,
        sc * hero.facing,
        sc,
        hero.overdriveTimer > 0 ? 0xfde047 : color,
        hero.overdriveTimer > 0 ? 0.5 : 0.36,
        0.2,
      );
    }

    // Basic hit SP & Ult Gauge gain so Chaser Ultimates build briskly in every battle!
    const onBasicLand = (hitEnemy: EnemyUnit) => {
      if (!hitEnemy.alive) return;
      ctx.addSp(0.1);
      ctx.addUltGauge(0.45, 1 + hero.stats.ultGaugeBonus);
      let mult = 1.0;

      // Elara Passive: Every 4th attack -> Starlight Bolt (135% ATK + Lunar Trace)
      if (hero.heroId === 'elara' && hero.basicCount % 4 === 0) {
        mult = 1.35;
        hitEnemy.lunarTraceTimer = 5.0;
        ctx.spawnBeam(hero.x, hero.y - 26, hitEnemy.x, hitEnemy.y - 26, 0x34d399, 10);
        ctx.spawnDamageText(hitEnemy.x, hitEnemy.y - 45, 'LUNAR TRACE', 0x6ee7b7);
      }

      // Vespera SSR Passive: Thermal Overcharge — basic hits vs Burning enemies build Heat Rounds (max 5 -> Molten Railbolt 180% ATK!)
      if (hero.heroId === 'vespera') {
        if (hero.heatRounds >= 5) {
          hero.heatRounds = 0;
          mult = 1.8;
          hitEnemy.burnTimer = Math.max(hitEnemy.burnTimer, 6.0);
          ctx.spawnBeam(hero.x, hero.y - 28, hitEnemy.x, hitEnemy.y - 28, 0xff4d2e, 14);
          ctx.spawnRingWave(hitEnemy.x, hitEnemy.y, 68, 0xf97316, 0.34);
          ctx.spawnDamageText(hitEnemy.x, hitEnemy.y - 52, 'MOLTEN RAILBOLT!', 0xfdba74, true);
        } else if (hitEnemy.burnStacks > 0) {
          hero.heatRounds = Math.min(5, hero.heatRounds + 1);
        }
      }

      const basicLv = getHeroSkillLevels(hero.ownedState).basic;
      const basicMasteryMult = getSkillLevelScaleMult('basic', basicLv);
      const sylArmBonusCritDmg =
        hero.heroId === 'sylphael' && (hero.stats.armamentRank ?? 0) > 0
          ? 0.12 + ((hero.stats.armamentRank ?? 1) - 1) * 0.03
          : 0;

      const res = ctx.damageEnemy(hero, hitEnemy, {
        multiplier: mult * basicMasteryMult,
        isSkill: false,
        bonusCritDmg: sylArmBonusCritDmg,
      });

      // Malakhia Astral Armament Passive (Ash-Forged Bastion): basic attacks cleave for extra +35%..+59% DEF magma damage!
      if (hero.heroId === 'malakhia' && (hero.stats.armamentRank ?? 0) > 0 && hitEnemy.alive) {
        const armDefMult = 0.35 + ((hero.stats.armamentRank ?? 1) - 1) * 0.06;
        ctx.damageEnemy(hero, hitEnemy, {
          multiplier: armDefMult * basicMasteryMult,
          scalesWithDef: true,
          isSkill: false,
        });
      }

      // Astraea UR Ascension Form: basic attacks launch twin prismatic star-lances (65% ATK vs other foes, or 55% ATK converging on single-target Boss!)
      if (hero.heroId === 'astraea' && hero.ascensionTimer > 0) {
        const others = ctx.enemies.filter((e) => e.alive && e.uid !== hitEnemy.uid).slice(0, 2);
        const lanceTargets =
          others.length >= 2
            ? others
            : others.length === 1
              ? [others[0], hitEnemy]
              : [hitEnemy, hitEnemy];
        const lanceMult = others.length >= 2 ? 0.65 : 0.55;
        for (const extra of lanceTargets) {
          if (!extra.alive) continue;
          ctx.spawnBeam(
            hero.x,
            hero.y - 46,
            extra.x + (Math.random() - 0.5) * 18,
            extra.y - 28,
            hero.transcended ? 0xfde047 : 0xe879f9,
            8,
          );
          ctx.damageEnemy(hero, extra, {
            multiplier: lanceMult * basicMasteryMult,
            isSkill: false,
          });
        }
      }

      // Velaris UR Passive (Singularity Edge): Every 3rd basic attack or active skill hit (2nd when Transcended) unleashes Rift Fracture!
      if (hero.heroId === 'velaris') {
        advanceVelarisSingularityEdge(ctx, hero, hitEnemy);
      }

      // Sylphael UR Passive (Galewind Quiver) + Gale Domain Twin Ricochet Arrows (55% ATK each)!
      if (hero.heroId === 'sylphael') {
        advanceSylphaelGalewind(ctx, hero, hitEnemy);
        if (hero.galeDomainTimer > 0) {
          const ricochetCol = hero.transcended ? 0xfde047 : 0x34d399;
          const others = ctx.enemies.filter((e) => e.alive && e.uid !== hitEnemy.uid).slice(0, 2);
          const ricochetTargets =
            others.length >= 2
              ? others
              : others.length === 1
                ? [others[0], hitEnemy]
                : [hitEnemy, hitEnemy];
          for (const rt of ricochetTargets) {
            if (!rt.alive) continue;
            ctx.spawnBeam(hitEnemy.x, hitEnemy.y - 28, rt.x + (Math.random() - 0.5) * 20, rt.y - 24, ricochetCol, 7);
            ctx.damageEnemy(hero, rt, { multiplier: 0.55, isSkill: false });
          }
        }
      }

      // Vaelen Passive: Every 3rd basic attack implants Starfall Mark (6s)
      if (hero.heroId === 'vaelen' && hero.basicCount % 3 === 0) {
        hitEnemy.starfallMarkTimer = 6.0;
        ctx.spawnRingWave(hitEnemy.x, hitEnemy.y, 48, 0xf5c84c, 0.3);
      }

      // Overdrive Lifesteal (Velaris Eclipse Overdrive +20%, Vaelen Overdrive +15%)
      if (hero.overdriveTimer > 0 && res.damage > 0) {
        const lifeStealPct = hero.heroId === 'velaris' ? 0.2 : 0.15;
        ctx.healHero(hero, hero, Math.round(res.damage * lifeStealPct), false);
      }

      // Seraphina Passive: Astral Orbit fires extra laser per Star Orb (25% ATK each)
      if (hero.heroId === 'seraphina' && hero.starOrbs > 0) {
        for (let i = 0; i < hero.starOrbs; i++) {
          ctx.spawnBeam(
            hero.x + (i - 1) * 18,
            hero.y - 54,
            hitEnemy.x,
            hitEnemy.y - 24,
            0x38e8ff,
            6,
          );
          ctx.damageEnemy(hero, hitEnemy, { multiplier: 0.25, isSkill: false });
        }
      }

      // Orion Passive: Critical Hits ricochet starlight to 1 nearby enemy for 45% damage
      if (hero.heroId === 'orion' && res.isCrit) {
        const other = ctx.enemies.find(
          (e) => e.alive && e.uid !== hitEnemy.uid && Math.hypot(e.x - hitEnemy.x, e.y - hitEnemy.y) < 280,
        );
        if (other) {
          ctx.spawnBeam(hitEnemy.x, hitEnemy.y - 26, other.x, other.y - 26, 0x60a5fa, 7);
          ctx.damageEnemy(hero, other, { multiplier: 0.45, isSkill: false });
        }
      }

      // Relic: Bowstring of the Falling Star -> every 4th basic launches extra star arrow (120% ATK)
      if (hero.relicId === 'relic_falling_star_bow' && hero.basicCount % 4 === 0) {
        hero.fallingStarStacks = Math.min(5, hero.fallingStarStacks + 1);
        hero.fallingStarTimer = 6.0;
        ctx.spawnProjectile({
          x: hero.x,
          y: hero.y - 28,
          tx: hitEnemy.x,
          ty: hitEnemy.y - 22,
          speed: 780,
          color: 0x38e8ff,
          radius: 7,
          fromHero: true,
          onHit: () => {
            if (hitEnemy.alive) {
              ctx.damageEnemy(hero, hitEnemy, { multiplier: 1.2, isSkill: false });
              ctx.spawnBurst(hitEnemy.x, hitEnemy.y - 22, 0x38e8ff, 8);
            }
          },
        });
      }
    };

    if (isMelee) {
      const angle = Math.atan2(target.y - hero.y, target.x - hero.x);
      ctx.spawnSlashArc(hero.x + Math.cos(angle) * 28, hero.y - 22, angle, 56, color);
      audioManager.playSfx('slash');
      onBasicLand(target);
    } else {
      ctx.spawnProjectile({
        x: hero.x,
        y: hero.y - 28,
        tx: target.x,
        ty: target.y - 24,
        speed: 680,
        color,
        radius: 6,
        fromHero: true,
        onHit: (hx, hy) => {
          ctx.spawnBurst(hx, hy, color, 5, 10);
          onBasicLand(target);
        },
      });
    }
  }
}
