import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Maximize2, Smartphone, X } from 'lucide-react';
import { encodeHeroTrialStageId } from './data/heroTrial';
import type { ShopCategory } from './data/materials';
import { parseCampaignStageId } from './data/stages';
import { audioManager } from './engine/AudioManager';
import { isMobileTouchDevice, useAutoMobileFullscreen, useFullscreen } from './hooks/useFullscreen';
import { useCombatStore } from './store/useCombatStore';
import { usePlayerStore } from './store/usePlayerStore';
import type { DungeonId, Faction, ScreenId } from './types/game';
import { CodexScreen } from './ui/CodexScreen';
import { CombatHUD } from './ui/CombatHUD';
import { DungeonScreen } from './ui/DungeonScreen';
import { EndgameHubScreen, type EndgameTab } from './ui/EndgameHubScreen';
import { GachaScreen } from './ui/GachaScreen';
import { LobbyScreen } from './ui/LobbyScreen';
import { PwaInstallModal } from './ui/PwaInstallModal';
import { ShopScreen } from './ui/ShopScreen';
import { SpireScreen } from './ui/SpireScreen';
import { SquadScreen } from './ui/SquadScreen';
import { TitleScreen } from './ui/TitleScreen';

const SESSION_ENTERED_KEY = 'starlight_session_entered';

export const App: React.FC = () => {
  const [entered, setEntered] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.sessionStorage.getItem(SESSION_ENTERED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [screen, setScreen] = useState<ScreenId>('LOBBY');
  const [activeStageId, setActiveStageId] = useState<string>('stage_1_1');
  const [combatReturnScreen, setCombatReturnScreen] = useState<
    'LOBBY' | 'DUNGEON' | 'SPIRE' | 'ENDGAME' | 'GACHA'
  >('LOBBY');
  const [endgameTab, setEndgameTab] = useState<EndgameTab>('RAID');
  const [shopTab, setShopTab] = useState<ShopCategory>('GROWTH');
  const [gachaTab, setGachaTab] = useState<'EVENT' | 'HERO' | 'PET' | 'RELIC'>('EVENT');
  const [gachaEventId, setGachaEventId] = useState<string | undefined>(undefined);
  const [dungeonFocus, setDungeonFocus] = useState<{
    dungeonId: DungeonId;
    faction?: Faction;
  }>({ dungeonId: 'GOLD_VAULT' });
  const [dismissPortraitHint, setDismissPortraitHint] = useState(false);
  const { supported: fullscreenSupported, enterFullscreen, toggleFullscreen } = useFullscreen();
  useAutoMobileFullscreen();

  const handleEnterLobby = () => {
    if (isMobileTouchDevice()) {
      void enterFullscreen();
    }
    try {
      window.sessionStorage.setItem(SESSION_ENTERED_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
    setEntered(true);
  };

  useEffect(() => {
    if (entered && screen !== 'COMBAT') {
      audioManager.playBgm('lobby');
    }
  }, [entered, screen]);

  const handleStartCombat = (
    stageId: string,
    returnTo: 'LOBBY' | 'DUNGEON' | 'SPIRE' | 'ENDGAME' | 'GACHA' = 'LOBBY',
    opts?: { autoRepeatRuns?: number },
  ) => {
    // Synchronously wipe stale Victory/Defeat state BEFORE mounting CombatHUD (prevents Stage Cleared flash!)
    const combatStore = useCombatStore.getState();
    combatStore.resetForStage(stageId, '', 1);
    if (opts?.autoRepeatRuns && opts.autoRepeatRuns > 1) {
      combatStore.startAutoRepeat(stageId, opts.autoRepeatRuns);
    } else if (combatStore.autoRepeatQueue?.stageId !== stageId) {
      combatStore.clearAutoRepeat();
    }
    if (
      !stageId.startsWith('dungeon__') &&
      !stageId.startsWith('spire__') &&
      !stageId.startsWith('raid__') &&
      !stageId.startsWith('labyrinth__') &&
      !stageId.startsWith('sandbox__') &&
      !stageId.startsWith('trial__')
    ) {
      const store = usePlayerStore.getState();
      store.setSelectedStage(stageId);
      store.setSelectedDifficulty(parseCampaignStageId(stageId).difficulty);
    }
    setCombatReturnScreen(returnTo);
    setActiveStageId(stageId);
    setScreen('COMBAT');
  };

  const handleExitCombat = () => {
    const combatStore = useCombatStore.getState();
    combatStore.setCombatResult(null);
    combatStore.clearAutoRepeat();
    setScreen(combatReturnScreen);
  };

  const handleOpenShop = (initialTab: ShopCategory = 'GROWTH') => {
    setShopTab(initialTab);
    setScreen('SHOP');
  };

  const handleOpenGacha = (tab: 'EVENT' | 'HERO' | 'PET' | 'RELIC' = 'EVENT') => {
    setGachaTab(tab);
    setScreen('GACHA');
  };

  const handleOpenDungeon = (dungeonId: DungeonId = 'GOLD_VAULT', faction?: Faction) => {
    setDungeonFocus({ dungeonId, faction });
    setScreen('DUNGEON');
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#050712] text-slate-100">
      {/* Non-blocking Mobile Portrait Landscape Recommendation Strip */}
      {!dismissPortraitHint && (
        <div className="portrait-rotate-hint fixed bottom-3 inset-x-3 z-[80] items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/95 border border-cyan-400/70 backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.85)]">
          <div className="flex items-center gap-2 min-w-0">
            <Smartphone className="w-4 h-4 text-cyan-300 rotate-90 shrink-0" />
            <span className="text-[11px] font-bold text-slate-100 leading-tight">
              Rotate to <strong className="text-amber-300">Landscape</strong> for the best RPG view
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {fullscreenSupported && (
              <button
                type="button"
                onClick={() => {
                  toggleFullscreen();
                  setDismissPortraitHint(true);
                }}
                className="px-2 py-1 rounded-lg bg-cyan-500/25 border border-cyan-300/70 text-[10px] font-display font-black uppercase text-cyan-100 flex items-center gap-1"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Full</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setDismissPortraitHint(true)}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
              aria-label="Dismiss rotate hint"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      <PwaInstallModal />
      <AnimatePresence mode="wait">
        {!entered ? (
          <motion.div
            key="title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.28 }}
            className="w-full h-full"
          >
            <TitleScreen onEnterLobby={handleEnterLobby} />
          </motion.div>
        ) : (
          <motion.div
            key={`${screen}_${activeStageId}`}
            initial={{ opacity: 0, scale: 1.012 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full"
          >
            {screen === 'LOBBY' && (
              <LobbyScreen
                onNavigate={setScreen}
                onStartCombat={(stageId) => handleStartCombat(stageId, 'LOBBY')}
                onOpenDungeon={handleOpenDungeon}
              />
            )}
            {screen === 'COMBAT' && (
              <CombatHUD
                stageId={activeStageId}
                onSelectStage={(stageId) => handleStartCombat(stageId, combatReturnScreen)}
                onExit={handleExitCombat}
              />
            )}
            {screen === 'DUNGEON' && (
              <DungeonScreen
                initialDungeonId={dungeonFocus.dungeonId}
                initialFaction={dungeonFocus.faction}
                onBack={() => setScreen('LOBBY')}
                onDeployDungeon={(stageId, autoRepeatRuns) =>
                  handleStartCombat(stageId, 'DUNGEON', { autoRepeatRuns })
                }
                onOpenShop={handleOpenShop}
              />
            )}
            {screen === 'SPIRE' && (
              <SpireScreen
                onBack={() => setScreen('LOBBY')}
                onDeploySpire={(stageId) => handleStartCombat(stageId, 'SPIRE')}
              />
            )}
            {screen === 'ENDGAME' && (
              <EndgameHubScreen
                initialTab={endgameTab}
                onBack={() => setScreen('LOBBY')}
                onDeployEndgame={(stageId, activeTab) => {
                  setEndgameTab(activeTab);
                  handleStartCombat(stageId, 'ENDGAME');
                }}
              />
            )}
            {screen === 'SQUAD' && (
              <SquadScreen
                onBack={() => setScreen('LOBBY')}
                onOpenShop={handleOpenShop}
                onOpenDungeon={handleOpenDungeon}
                onOpenGacha={() => handleOpenGacha('PET')}
              />
            )}
            {screen === 'SHOP' && (
              <ShopScreen
                initialTab={shopTab}
                onBack={() => setScreen('LOBBY')}
              />
            )}
            {screen === 'GACHA' && (
              <GachaScreen
                initialTab={gachaTab}
                initialEventId={gachaEventId}
                onTryHero={(heroId, eventId) => {
                  setGachaTab('EVENT');
                  if (eventId) setGachaEventId(eventId);
                  handleStartCombat(encodeHeroTrialStageId(heroId), 'GACHA');
                }}
                onBack={() => {
                  setGachaTab('EVENT');
                  setScreen('LOBBY');
                }}
              />
            )}
            {screen === 'CODEX' && <CodexScreen onBack={() => setScreen('LOBBY')} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
