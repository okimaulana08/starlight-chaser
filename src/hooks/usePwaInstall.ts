import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallPlatform = 'ios' | 'android' | 'desktop';

interface PwaInstallState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  guideOpen: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function detectInstallPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

// Module-level singleton state so `beforeinstallprompt` is NEVER missed on TitleScreen!
const state: PwaInstallState = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  guideOpen: false,
};

const listeners = new Set<() => void>();
let initialized = false;

function notify() {
  for (const fn of listeners) fn();
}

export function initPwaInstallListener(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const onBeforeInstall = (e: Event) => {
    e.preventDefault();
    state.deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  };

  const onAppInstalled = () => {
    state.isInstalled = true;
    state.deferredPrompt = null;
    state.guideOpen = false;
    notify();
  };

  window.addEventListener('beforeinstallprompt', onBeforeInstall);
  window.addEventListener('appinstalled', onAppInstalled);

  try {
    const mq = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        state.isInstalled = true;
        state.deferredPrompt = null;
        state.guideOpen = false;
        notify();
      }
    };
    mq.addEventListener?.('change', onDisplayChange);
  } catch {
    // Ignore older browsers without matchMedia.addEventListener
  }
}

// Register immediately on module import so early boot events are captured
initPwaInstallListener();

export function usePwaInstall() {
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    initPwaInstallListener();
    const onChange = () => forceUpdate((n) => n + 1);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  const openGuide = () => {
    state.guideOpen = true;
    notify();
  };

  const closeGuide = () => {
    state.guideOpen = false;
    notify();
  };

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'guide'> => {
    if (state.isInstalled) return 'accepted';
    if (state.deferredPrompt) {
      const promptEvent = state.deferredPrompt;
      try {
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        if (outcome === 'accepted') {
          state.deferredPrompt = null;
          state.isInstalled = true;
          state.guideOpen = false;
          notify();
          return 'accepted';
        }
        return 'dismissed';
      } catch {
        // Fall through to visual install guide if native prompt fails
      }
    }
    state.guideOpen = true;
    notify();
    return 'guide';
  };

  const platform = detectInstallPlatform();
  const hasNativePrompt = !state.isInstalled && state.deferredPrompt !== null;

  return {
    canInstall: !state.isInstalled,
    hasNativePrompt,
    isInstalled: state.isInstalled,
    platform,
    guideOpen: state.guideOpen,
    openGuide,
    closeGuide,
    promptInstall,
  };
}
