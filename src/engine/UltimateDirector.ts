import { useCombatStore } from '../store/useCombatStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { audioManager } from './AudioManager';
import type { CombatContext, HeroUnit } from './CombatTypes';
import type { SkillDef, UltCutInMode } from '../types/game';

/**
 * 4-Phase Anime Ultimate Choreography Director (True Freeze + Full Video Sync):
 * - Phase 1 (0.00 - 0.05s): True Battle Freeze (timeScale = 0.0, camera zoom 1.12x to caster)
 * - Phase 2 (0.05s -> Video onEnded or Tap-to-Skip): Full 1080p Sakuga Video (1.05x @1x / 1.6x @2x)
 *   or crisp static panoramic Cut-In for SR/R / Video-OFF heroes, with 0.0x battle freeze
 *   (Raid timer, Sandbox timer, Combo decay, buffs/debuffs, & enemy AI all cleanly frozen!)
 * - Phase 3 (Impact): High-Contrast B&W Impact Flash (~70ms) + 15px Camera Shake + Ult Impact SFX
 * - Phase 4 (+0.08s): Restore timeScale = 1.0, fire full Arena VFX, Decals & Damage Payload!
 */
export class UltimateDirector {
  private active = false;
  private elapsed = 0;
  private hero: HeroUnit | null = null;
  private skill: SkillDef | null = null;
  private targetX = 0;
  private targetY = 0;
  private cutInSeq = 0;
  private activeCutInId = 0;
  private waitingForVideo = false;
  private lastFinishNonce = 0;
  private lastFallbackNonce = 0;
  private impactTriggerTime = -1;
  private playedHeroIds = new Set<string>();
  private phaseTriggered = { p2: false, p3: false, p4: false };
  private onExecutePayload:
    | ((hero: HeroUnit, skill: SkillDef, tx: number, ty: number) => void)
    | null = null;

  public isRunning(): boolean {
    return this.active;
  }

  public resetForBattle(): void {
    this.playedHeroIds.clear();
  }

  public start(
    ctx: CombatContext,
    hero: HeroUnit,
    skill: SkillDef,
    tx: number,
    ty: number,
    onExecutePayload: (hero: HeroUnit, skill: SkillDef, tx: number, ty: number) => void,
  ): void {
    const settings = useSettingsStore.getState();
    const mode: UltCutInMode =
      settings.ultCutInMode ?? (settings.enableUltCutIn === false ? 'OFF' : 'FULL');

    // Fast Non-Blocking Mode when Cut-In is OFF, or on repeat casts during 1x/Battle (ONCE) mode:
    if (mode === 'OFF' || (mode === 'ONCE' && this.playedHeroIds.has(hero.heroId))) {
      this.active = false;
      ctx.ultActive = false;
      audioManager.playSfx('ult_chime', 0);
      audioManager.playSfx('ult_impact', 0.04);
      ctx.triggerShake(9);
      ctx.triggerSkillCallout(hero, skill.name, 'ULT');
      onExecutePayload(hero, skill, tx, ty);
      return;
    }

    this.playedHeroIds.add(hero.heroId);

    const store = useCombatStore.getState();
    this.active = true;
    this.elapsed = 0;
    this.hero = hero;
    this.skill = skill;
    this.targetX = tx;
    this.targetY = ty;
    this.onExecutePayload = onExecutePayload;
    this.phaseTriggered = { p2: false, p3: false, p4: false };
    this.activeCutInId = ++this.cutInSeq;
    this.lastFinishNonce = store.cutInFinishNonce;
    this.lastFallbackNonce = store.cutInVideoFallbackNonce;
    this.impactTriggerTime = -1;
    this.waitingForVideo = Boolean(hero.def.assets.cutInVideo && (settings.enableUltVideo ?? true));

    ctx.ultActive = true;
    ctx.timeScale = 0.0; // True Battle Freeze: 0.0x while Cut-In plays!
    ctx.cameraZoomTarget = 1.12;
    ctx.cameraFocus = { x: hero.x, y: hero.y };

    audioManager.playSfx('ult_chime', 0);

    store.setActiveCutIn({
      cutInId: this.activeCutInId,
      heroId: hero.heroId,
      heroName: hero.def.name,
      heroTitle: hero.def.title,
      ultName: skill.name,
      tier: hero.def.tier,
      faction: hero.def.faction,
      themeColor: hero.def.themeColor,
      cutInAsset: hero.def.assets.cutIn,
      cutInVideo: hero.def.assets.cutInVideo,
      cardAsset: hero.resolvedCardAsset ?? hero.def.assets.card,
      phase: 'FREEZE',
    });
  }

  public update(ctx: CombatContext, realDt: number): void {
    if (!this.active || !this.hero || !this.skill) return;
    this.elapsed += realDt;

    // Maintain True Battle Freeze until Phase 4 unfreezes the battlefield!
    if (!this.phaseTriggered.p4) {
      ctx.timeScale = 0.0;
    }

    const store = useCombatStore.getState();
    const isFastR = this.hero.def.tier === 'R';
    const is2x = store.speedMultiplier === 2;
    const tCutIn = 0.05;

    // Detect if the video failed to load/play -> gracefully fall back to static panoramic timing
    if (store.cutInVideoFallbackNonce !== this.lastFallbackNonce) {
      this.lastFallbackNonce = store.cutInVideoFallbackNonce;
      this.waitingForVideo = false;
    }

    // Detect video onEnded OR user Tap / Spacebar Skip
    let finishSignaled = false;
    if (store.cutInFinishNonce !== this.lastFinishNonce) {
      this.lastFinishNonce = store.cutInFinishNonce;
      finishSignaled = true;
    }

    // Phase 2: Dynamic 2D / Animated Full-Length Video Cut-In
    if (!this.phaseTriggered.p2 && this.elapsed >= tCutIn) {
      this.phaseTriggered.p2 = true;
      store.setActiveCutIn({
        cutInId: this.activeCutInId,
        heroId: this.hero.heroId,
        heroName: this.hero.def.name,
        heroTitle: this.hero.def.title,
        ultName: this.skill.name,
        tier: this.hero.def.tier,
        faction: this.hero.def.faction,
        themeColor: this.hero.def.themeColor,
        cutInAsset: this.hero.def.assets.cutIn,
        cutInVideo: this.hero.def.assets.cutInVideo,
        cardAsset: this.hero.resolvedCardAsset ?? this.hero.def.assets.card,
        phase: 'CUTIN',
      });
    }

    // Phase 3: Impact Frames (~70ms high-contrast B&W flash + heavy camera shake)
    // - Video heroes: triggered by <video onEnded>, user skip, or hard safety ceiling (4.4s @2x / 6.2s @1x)
    // - Static heroes: triggered by user skip or clean panoramic duration (0.85s R / 1.05s SR / 1.25s SSR+)
    if (!this.phaseTriggered.p3) {
      const staticDur = isFastR ? 0.85 : this.hero.def.tier === 'SR' ? 1.05 : 1.25;
      const safetyCeiling = is2x ? 4.4 : 6.2;
      const shouldTriggerImpact = this.waitingForVideo
        ? finishSignaled || this.elapsed >= safetyCeiling
        : finishSignaled || this.elapsed >= staticDur;

      if (shouldTriggerImpact) {
        this.phaseTriggered.p3 = true;
        this.impactTriggerTime = this.elapsed;
        store.setImpactFlash(true);
        ctx.triggerShake(15);
        audioManager.playSfx('ult_impact', 0.04);
        setTimeout(() => {
          useCombatStore.getState().setImpactFlash(false);
        }, 70);
      }
    }

    // Phase 4: Unfreeze Battlefield & Detonate Arena VFX / Damage Payload!
    if (
      this.phaseTriggered.p3 &&
      !this.phaseTriggered.p4 &&
      this.impactTriggerTime >= 0 &&
      this.elapsed >= this.impactTriggerTime + 0.08
    ) {
      this.phaseTriggered.p4 = true;
      store.setActiveCutIn(null);
      ctx.timeScale = 1.0;
      ctx.cameraZoomTarget = 1.0;
      ctx.cameraFocus = null;
      this.onExecutePayload?.(this.hero, this.skill, this.targetX, this.targetY);
    }

    if (
      this.phaseTriggered.p4 &&
      this.impactTriggerTime >= 0 &&
      this.elapsed >= this.impactTriggerTime + 0.42
    ) {
      this.active = false;
      ctx.ultActive = false;
      this.hero = null;
      this.skill = null;
    }
  }

  public forceClear(ctx: CombatContext): void {
    this.active = false;
    ctx.ultActive = false;
    ctx.timeScale = 1.0;
    ctx.cameraZoomTarget = 1.0;
    ctx.cameraFocus = null;
    useCombatStore.getState().setActiveCutIn(null);
    useCombatStore.getState().setImpactFlash(false);
  }
}
