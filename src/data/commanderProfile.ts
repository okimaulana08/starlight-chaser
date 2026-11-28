import { HERO_MAP } from './heroes';
import type { PlayerSaveState } from '../types/game';

export interface CommanderFrameDef {
  id: string;
  name: string;
  unlockHint: string;
  borderColor: string;
  glowColor: string;
  ringGradient: string;
  badgeColor: string;
  isUnlocked: (state: PlayerSaveState) => boolean;
}

export interface CommanderTitleDef {
  id: string;
  label: string;
  color: string;
  unlockHint: string;
  isUnlocked: (state: PlayerSaveState) => boolean;
}

function ownsAnyURHero(state: PlayerSaveState): boolean {
  return Object.keys(state.roster).some((hid) => HERO_MAP[hid]?.tier === 'UR');
}

export const COMMANDER_FRAMES: CommanderFrameDef[] = [
  {
    id: 'frame_dawnlight',
    name: 'Dawnlight Steel',
    unlockHint: 'Default Commander Crest',
    borderColor: '#f5c84c',
    glowColor: 'rgba(245,200,76,0.45)',
    ringGradient: 'linear-gradient(135deg, #fde047, #38e8ff, #f59e0b)',
    badgeColor: '#fde047',
    isUnlocked: () => true,
  },
  {
    id: 'frame_solaris',
    name: 'Solaris Aureole',
    unlockHint: 'Clear 3 Campaign Stages',
    borderColor: '#fbbf24',
    glowColor: 'rgba(251,191,36,0.6)',
    ringGradient: 'linear-gradient(135deg, #fef08a, #f59e0b, #ea580c, #fde047)',
    badgeColor: '#fbbf24',
    isUnlocked: (s) => s.clearedStages.length >= 3,
  },
  {
    id: 'frame_astral',
    name: 'Astral Nebula',
    unlockHint: 'Unlock 10 Codex Entries',
    borderColor: '#38e8ff',
    glowColor: 'rgba(56,232,255,0.62)',
    ringGradient: 'linear-gradient(135deg, #38e8ff, #818cf8, #c084fc, #38e8ff)',
    badgeColor: '#38e8ff',
    isUnlocked: (s) => s.unlockedCodexIds.length >= 10,
  },
  {
    id: 'frame_colosseum',
    name: 'Colosseum Laurel',
    unlockHint: 'Win 1 Starfall Colosseum Match',
    borderColor: '#fb923c',
    glowColor: 'rgba(251,146,60,0.65)',
    ringGradient: 'linear-gradient(135deg, #fde047, #f97316, #f43f5e, #fbbf24)',
    badgeColor: '#fb923c',
    isUnlocked: (s) => (s.colosseumWins ?? 0) >= 1 || (s.colosseumRating ?? 1000) >= 1120,
  },
  {
    id: 'frame_eclipse',
    name: 'Abyssal Eclipse',
    unlockHint: 'Reach Astral Spire Floor 10',
    borderColor: '#f43f5e',
    glowColor: 'rgba(244,63,94,0.68)',
    ringGradient: 'linear-gradient(135deg, #f43f5e, #a855f7, #1e1b4b, #fb7185)',
    badgeColor: '#fb7185',
    isUnlocked: (s) => (s.spireHighestFloor ?? 0) >= 10,
  },
  {
    id: 'frame_sovereign',
    name: 'Celestial Sovereign',
    unlockHint: 'Recruit any UR Sovereign Hero',
    borderColor: '#e879f9',
    glowColor: 'rgba(232,121,249,0.75)',
    ringGradient: 'linear-gradient(135deg, #fde047, #38e8ff, #e879f9, #f43f5e, #fde047)',
    badgeColor: '#e879f9',
    isUnlocked: (s) => ownsAnyURHero(s),
  },
];

export const COMMANDER_TITLES: CommanderTitleDef[] = [
  {
    id: 'title_chaser',
    label: 'Starlight Chaser',
    color: '#38e8ff',
    unlockHint: 'Default Commander Title',
    isUnlocked: () => true,
  },
  {
    id: 'title_liberator',
    label: 'Aurelia Liberator',
    color: '#fde047',
    unlockHint: 'Clear 5 Campaign Stages',
    isUnlocked: (s) => s.clearedStages.length >= 5,
  },
  {
    id: 'title_gladiator',
    label: 'Colosseum Duelist',
    color: '#fb923c',
    unlockHint: 'Win 1 Colosseum 4v4 Match',
    isUnlocked: (s) => (s.colosseumWins ?? 0) >= 1,
  },
  {
    id: 'title_spire',
    label: 'Spire Ascendant',
    color: '#c084fc',
    unlockHint: 'Clear Astral Spire Floor 5',
    isUnlocked: (s) => (s.spireHighestFloor ?? 0) >= 5,
  },
  {
    id: 'title_forgemaster',
    label: 'Mythic Forgemaster',
    color: '#f59e0b',
    unlockHint: 'Enhance any Equipment to +12',
    isUnlocked: (s) => s.equipmentInventory.some((eq) => eq.enhanceLevel >= 12),
  },
  {
    id: 'title_sovereign',
    label: 'Sovereign Commander',
    color: '#e879f9',
    unlockHint: 'Recruit any UR Sovereign Hero',
    isUnlocked: (s) => ownsAnyURHero(s),
  },
];

export function getCommanderFrameById(id?: string): CommanderFrameDef {
  return COMMANDER_FRAMES.find((f) => f.id === id) ?? COMMANDER_FRAMES[0];
}

export function getCommanderTitleById(id?: string): CommanderTitleDef {
  return COMMANDER_TITLES.find((t) => t.id === id) ?? COMMANDER_TITLES[0];
}
