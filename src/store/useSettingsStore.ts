import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { audioManager } from '../engine/AudioManager';
import type { DamageTextScale, GameSettings, UltCutInMode } from '../types/game';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  bgmVolume: 0.28,
  sfxVolume: 0.45,
  muted: false,
  enableUltCutIn: true,
  ultCutInMode: 'FULL',
  enableUltVideo: true,
  enableScreenShake: true,
  enableDamageNumbers: true,
  damageTextScale: 'NORMAL',
  defaultBattleSpeed: 1,
  defaultAutoSkill: true,
  defaultAutoMove: true,
  lobbySceneId: 'CITADEL',
};

interface SettingsStore extends GameSettings {
  ultCutInMode: UltCutInMode;
  damageTextScale: DamageTextScale;
  setBgmVolume: (volume: number) => void;
  setSfxVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  toggleMuted: () => boolean;
  setEnableUltCutIn: (on: boolean) => void;
  setUltCutInMode: (mode: UltCutInMode) => void;
  cycleUltCutInMode: () => UltCutInMode;
  setEnableUltVideo: (on: boolean) => void;
  setEnableScreenShake: (on: boolean) => void;
  setEnableDamageNumbers: (on: boolean) => void;
  setDamageTextScale: (scale: DamageTextScale) => void;
  setDefaultBattleSpeed: (speed: 1 | 2) => void;
  setDefaultAutoSkill: (on: boolean) => void;
  setDefaultAutoMove: (on: boolean) => void;
  setLobbySceneId: (sceneId: string) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_GAME_SETTINGS,
      ultCutInMode: 'FULL',
      damageTextScale: 'NORMAL',

      setBgmVolume: (volume) => {
        const clamped = Math.max(0, Math.min(1, Number(volume.toFixed(2))));
        audioManager.setBgmVolume(clamped);
        set({ bgmVolume: clamped });
      },

      setSfxVolume: (volume) => {
        const clamped = Math.max(0, Math.min(1, Number(volume.toFixed(2))));
        audioManager.setSfxVolume(clamped);
        set({ sfxVolume: clamped });
      },

      setMuted: (muted) => {
        audioManager.setMuted(muted);
        set({ muted });
      },

      toggleMuted: () => {
        const next = !get().muted;
        audioManager.setMuted(next);
        set({ muted: next });
        return next;
      },

      setEnableUltCutIn: (enableUltCutIn) =>
        set({ enableUltCutIn, ultCutInMode: enableUltCutIn ? 'FULL' : 'OFF' }),
      setUltCutInMode: (ultCutInMode) =>
        set({ ultCutInMode, enableUltCutIn: ultCutInMode !== 'OFF' }),
      cycleUltCutInMode: () => {
        const cur = get().ultCutInMode ?? (get().enableUltCutIn === false ? 'OFF' : 'FULL');
        const next: UltCutInMode = cur === 'FULL' ? 'ONCE' : cur === 'ONCE' ? 'OFF' : 'FULL';
        set({ ultCutInMode: next, enableUltCutIn: next !== 'OFF' });
        return next;
      },
      setEnableUltVideo: (enableUltVideo) => set({ enableUltVideo }),
      setEnableScreenShake: (enableScreenShake) => set({ enableScreenShake }),
      setEnableDamageNumbers: (enableDamageNumbers) => set({ enableDamageNumbers }),
      setDamageTextScale: (damageTextScale) => set({ damageTextScale }),
      setDefaultBattleSpeed: (defaultBattleSpeed) => set({ defaultBattleSpeed }),
      setDefaultAutoSkill: (defaultAutoSkill) => set({ defaultAutoSkill }),
      setDefaultAutoMove: (defaultAutoMove) => set({ defaultAutoMove }),
      setLobbySceneId: (lobbySceneId) => set({ lobbySceneId }),

      resetSettings: () => {
        audioManager.applySettings(DEFAULT_GAME_SETTINGS);
        set({ ...DEFAULT_GAME_SETTINGS, ultCutInMode: 'FULL', damageTextScale: 'NORMAL' });
      },
    }),
    {
      name: 'starlight-chasers-settings-v1',
      version: 4,
      migrate: (persisted: unknown, version: number) => {
        const prev = (persisted && typeof persisted === 'object' ? persisted : {}) as Partial<GameSettings>;
        const resolvedMode: UltCutInMode =
          prev.ultCutInMode === 'FULL' || prev.ultCutInMode === 'ONCE' || prev.ultCutInMode === 'OFF'
            ? prev.ultCutInMode
            : prev.enableUltCutIn === false
              ? 'OFF'
              : 'FULL';
        const resolvedScale: DamageTextScale =
          prev.damageTextScale === 'COMPACT' ||
          prev.damageTextScale === 'NORMAL' ||
          prev.damageTextScale === 'LARGE'
            ? prev.damageTextScale
            : 'NORMAL';
        if (version < 2) {
          return {
            ...DEFAULT_GAME_SETTINGS,
            ...prev,
            defaultAutoMove: true,
            defaultAutoSkill: true,
            lobbySceneId: prev.lobbySceneId ?? 'CITADEL',
            ultCutInMode: resolvedMode,
            enableUltCutIn: resolvedMode !== 'OFF',
            damageTextScale: resolvedScale,
          };
        }
        return {
          ...DEFAULT_GAME_SETTINGS,
          ...prev,
          ultCutInMode: resolvedMode,
          enableUltCutIn: resolvedMode !== 'OFF',
          damageTextScale: resolvedScale,
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          audioManager.applySettings({
            bgmVolume: state.bgmVolume,
            sfxVolume: state.sfxVolume,
            muted: state.muted,
          });
        }
      },
    },
  ),
);
