import { create } from 'zustand';
import type {
  ActiveBossBanter,
  ActiveCutInState,
  ActiveLinkBurstState,
  BossCombatSnapshot,
  CombatLootSummary,
  HeroCombatSnapshot,
  LinkWindowState,
  PetCombatSnapshot,
} from '../types/game';
import { useSettingsStore } from './useSettingsStore';

export interface AimingState {
  heroId: string;
  skillSlot: 1 | 2 | 'ULT';
  skillName: string;
}

export interface SkillCalloutState {
  id: number;
  heroId: string;
  heroName: string;
  skillName: string;
  cardAsset: string;
  themeColor: string;
  isUlt: boolean;
}

export interface BossWarningState {
  id: number;
  name: string;
  title: string;
}

export interface BossPhase2State {
  id: number;
  name: string;
  subtitle: string;
  themeColor: string;
}

export interface TouchJoystickState {
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

export interface LiveDpsEntry {
  heroId: string;
  name: string;
  cardAsset: string;
  themeColor: string;
  totalDamage: number;
  dps: number;
  sharePct: number;
  critRatePct: number;
}

export interface AutoRepeatQueueState {
  stageId: string;
  total: number;
  current: number;
  remaining: number;
}

interface CombatStore {
  inCombat: boolean;
  paused: boolean;
  speedMultiplier: 1 | 2;
  stageId: string;
  stageName: string;
  waveIndex: number;
  totalWaves: number;
  waveLabel: string;
  elapsedSec: number;
  isWorldBoss: boolean;
  isLabyrinth: boolean;
  isSandbox: boolean;
  isTrial: boolean;
  trialHeroId: string | null;
  autoRepeatQueue: AutoRepeatQueueState | null;
  raidTimeRemaining: number;
  raidTimeLimitSec: number;
  raidTotalScore: number;
  raidBarsCleared: number;
  raidRankLabel: string;
  raidRankColor: string;
  sandboxDurationSec: number;
  liveDpsEntries: LiveDpsEntry[];
  liveTotalDamage: number;
  liveSquadDps: number;
  sp: number;
  maxSp: number;
  ultGauge: number;
  maxUltGauge: number;
  globalUltCd: number;
  autoMove: boolean;
  autoSkill: boolean;
  fps: number;
  comboCount: number;
  comboDecayRatio: number;
  evadeCd: number;
  evadeMaxCd: number;
  inDangerZone: boolean;
  perfectDodgeId: number;
  perfectDodgeActive: boolean;
  bossWarning: BossWarningState | null;
  bossPhase2Banner: BossPhase2State | null;
  waveBanner: string | null;
  touchJoystick: TouchJoystickState | null;
  aiming: AimingState | null;
  heroes: HeroCombatSnapshot[];
  activePet: PetCombatSnapshot | null;
  boss: BossCombatSnapshot | null;
  activeCutIn: ActiveCutInState | null;
  cutInFinishNonce: number;
  cutInVideoFallbackNonce: number;
  activeBanter: ActiveBossBanter | null;
  linkWindow: LinkWindowState | null;
  activeLinkBurst: ActiveLinkBurstState | null;
  skillCallout: SkillCalloutState | null;
  impactFlash: boolean;
  bannerToast: string | null;
  combatResult: CombatLootSummary | null;

  resetForStage: (stageId: string, stageName: string, totalWaves: number) => void;
  setSnapshot: (partial: Partial<CombatStore>) => void;
  toggleAutoMove: () => void;
  toggleAutoSkill: () => void;
  toggleSpeed: () => void;
  togglePause: () => void;
  setAiming: (aiming: AimingState | null) => void;
  setActiveCutIn: (cutIn: ActiveCutInState | null) => void;
  requestFinishActiveCutIn: () => void;
  notifyCutInVideoFallback: () => void;
  setActiveBanter: (banter: ActiveBossBanter | null) => void;
  setLinkWindow: (win: LinkWindowState | null) => void;
  setActiveLinkBurst: (burst: ActiveLinkBurstState | null) => void;
  setSkillCallout: (callout: SkillCalloutState | null) => void;
  setBossWarning: (warning: BossWarningState | null) => void;
  setBossPhase2Banner: (banner: BossPhase2State | null) => void;
  setWaveBanner: (label: string | null) => void;
  setTouchJoystick: (joy: TouchJoystickState | null) => void;
  setImpactFlash: (on: boolean) => void;
  setPerfectDodge: (active: boolean) => void;
  showBannerToast: (msg: string | null) => void;
  setCombatResult: (res: CombatLootSummary | null) => void;
  startAutoRepeat: (stageId: string, total: number) => void;
  advanceAutoRepeat: () => AutoRepeatQueueState | null;
  clearAutoRepeat: () => void;
}

export const useCombatStore = create<CombatStore>((set, get) => ({
  inCombat: false,
  paused: false,
  speedMultiplier: 1,
  stageId: 'stage_1_1',
  stageName: 'Aurelia Outer Gates',
  waveIndex: 1,
  totalWaves: 2,
  waveLabel: 'Wave 1',
  elapsedSec: 0,
  isWorldBoss: false,
  isLabyrinth: false,
  isSandbox: false,
  isTrial: false,
  trialHeroId: null,
  autoRepeatQueue: null,
  raidTimeRemaining: 0,
  raidTimeLimitSec: 0,
  raidTotalScore: 0,
  raidBarsCleared: 0,
  raidRankLabel: 'Challenger',
  raidRankColor: '#94a3b8',
  sandboxDurationSec: 0,
  liveDpsEntries: [],
  liveTotalDamage: 0,
  liveSquadDps: 0,
  sp: 4,
  maxSp: 10,
  ultGauge: 0,
  maxUltGauge: 90,
  globalUltCd: 0,
  autoMove: true,
  autoSkill: true,
  fps: 60,
  comboCount: 0,
  comboDecayRatio: 0,
  evadeCd: 0,
  evadeMaxCd: 5,
  inDangerZone: false,
  perfectDodgeId: 0,
  perfectDodgeActive: false,
  bossWarning: null,
  bossPhase2Banner: null,
  waveBanner: null,
  touchJoystick: null,
  aiming: null,
  heroes: [],
  activePet: null,
  boss: null,
  activeCutIn: null,
  cutInFinishNonce: 0,
  cutInVideoFallbackNonce: 0,
  activeBanter: null,
  linkWindow: null,
  activeLinkBurst: null,
  skillCallout: null,
  impactFlash: false,
  bannerToast: null,
  combatResult: null,

  resetForStage: (stageId, stageName, totalWaves) =>
    set({
      inCombat: true,
      paused: false,
      stageId,
      stageName,
      waveIndex: 1,
      totalWaves,
      waveLabel: 'Wave 1',
      elapsedSec: 0,
      isWorldBoss: stageId.startsWith('raid__'),
      isLabyrinth: stageId.startsWith('labyrinth__'),
      isSandbox: stageId.startsWith('sandbox__'),
      isTrial: stageId.startsWith('trial__'),
      trialHeroId: stageId.startsWith('trial__') ? stageId.slice('trial__'.length) : null,
      raidTimeRemaining: stageId.startsWith('raid__') ? 90 : 0,
      raidTimeLimitSec: stageId.startsWith('raid__') ? 90 : 0,
      raidTotalScore: 0,
      raidBarsCleared: 0,
      raidRankLabel: 'Challenger',
      raidRankColor: '#94a3b8',
      sandboxDurationSec: 0,
      liveDpsEntries: [],
      liveTotalDamage: 0,
      liveSquadDps: 0,
      sp: 5,
      ultGauge: 8,
      maxUltGauge: 90,
      globalUltCd: 0,
      comboCount: 0,
      comboDecayRatio: 0,
      evadeCd: 0,
      evadeMaxCd: 5,
      inDangerZone: false,
      perfectDodgeActive: false,
      bossWarning: null,
      bossPhase2Banner: null,
      waveBanner: null,
      touchJoystick: null,
      aiming: null,
      heroes: [],
      activePet: null,
      boss: null,
      activeCutIn: null,
      activeBanter: null,
      linkWindow: null,
      activeLinkBurst: null,
      skillCallout: null,
      impactFlash: false,
      bannerToast: null,
      combatResult: null,
    }),

  setSnapshot: (partial) => set((state) => ({ ...state, ...partial })),
  toggleAutoMove: () => {
    const next = !get().autoMove;
    useSettingsStore.getState().setDefaultAutoMove(next);
    set({ autoMove: next });
  },
  toggleAutoSkill: () => {
    const next = !get().autoSkill;
    useSettingsStore.getState().setDefaultAutoSkill(next);
    set({ autoSkill: next });
  },
  toggleSpeed: () => {
    const next: 1 | 2 = get().speedMultiplier === 1 ? 2 : 1;
    useSettingsStore.getState().setDefaultBattleSpeed(next);
    set({ speedMultiplier: next });
  },
  togglePause: () => set((s) => ({ paused: !s.paused })),
  setAiming: (aiming) => set({ aiming }),
  setActiveCutIn: (activeCutIn) => set({ activeCutIn }),
  requestFinishActiveCutIn: () =>
    set((s) => ({ cutInFinishNonce: s.cutInFinishNonce + 1 })),
  notifyCutInVideoFallback: () =>
    set((s) => ({ cutInVideoFallbackNonce: s.cutInVideoFallbackNonce + 1 })),
  setActiveBanter: (activeBanter) => set({ activeBanter }),
  setLinkWindow: (linkWindow) => set({ linkWindow }),
  setActiveLinkBurst: (activeLinkBurst) => set({ activeLinkBurst }),
  setSkillCallout: (skillCallout) => set({ skillCallout }),
  setBossWarning: (bossWarning) => set({ bossWarning }),
  setBossPhase2Banner: (bossPhase2Banner) => set({ bossPhase2Banner }),
  setWaveBanner: (waveBanner) => set({ waveBanner }),
  setTouchJoystick: (touchJoystick) => set({ touchJoystick }),
  setImpactFlash: (impactFlash) => set({ impactFlash }),
  setPerfectDodge: (active) =>
    set((s) => ({
      perfectDodgeActive: active,
      perfectDodgeId: active ? s.perfectDodgeId + 1 : s.perfectDodgeId,
    })),
  showBannerToast: (bannerToast) => set({ bannerToast }),
  setCombatResult: (combatResult) => set({ combatResult }),
  startAutoRepeat: (stageId, total) =>
    set({
      autoRepeatQueue:
        total > 1 ? { stageId, total, current: 1, remaining: total } : null,
    }),
  advanceAutoRepeat: () => {
    const q = get().autoRepeatQueue;
    if (!q || q.remaining <= 1) {
      set({ autoRepeatQueue: null });
      return null;
    }
    const next: AutoRepeatQueueState = {
      ...q,
      current: q.current + 1,
      remaining: q.remaining - 1,
    };
    set({ autoRepeatQueue: next });
    return next;
  },
  clearAutoRepeat: () => set({ autoRepeatQueue: null }),
}));
