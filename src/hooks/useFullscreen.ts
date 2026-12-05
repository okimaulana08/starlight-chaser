import { useCallback, useEffect, useState } from 'react';

interface FullscreenApi {
  isFullscreen: boolean;
  supported: boolean;
  enterFullscreen: () => Promise<void>;
  toggleFullscreen: () => Promise<void>;
}

// Track whether user explicitly exited fullscreen so auto-immersive does not re-force it
let userOptedOutFullscreen = false;

type FullscreenElementExt = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type DocumentExt = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

function getFullscreenEl(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as DocumentExt;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function isMobileTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(pointer: coarse)').matches ?? false;
}

export async function requestImmersiveFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (getFullscreenEl()) return true;
  const el = document.documentElement as FullscreenElementExt;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
    } else {
      return false;
    }
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (o: string) => Promise<void>;
    };
    if (orient?.lock && isMobileTouchDevice()) {
      await orient.lock('landscape').catch(() => {
        // Ignore unsupported browser lock rejections
      });
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Fullscreen + optional Screen Orientation Lock ('landscape') hook for Mobile Landscape Web/PWA play.
 * Requests `{ navigationUI: 'hide' }` to hide Android status bar (clock/battery) & system nav bar.
 * Gracefully degrades on iOS Safari (where Fullscreen API is unavailable; PWA manifest covers it).
 */
export function useFullscreen(): FullscreenApi {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(getFullscreenEl()));

  const supported =
    typeof document !== 'undefined' &&
    Boolean(
      (document.documentElement as FullscreenElementExt)?.requestFullscreen ||
        (document.documentElement as FullscreenElementExt)?.webkitRequestFullscreen,
    );

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(Boolean(getFullscreenEl()));
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  const enterFullscreen = useCallback(async () => {
    userOptedOutFullscreen = false;
    await requestImmersiveFullscreen();
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      const doc = document as DocumentExt;
      if (!getFullscreenEl()) {
        userOptedOutFullscreen = false;
        await requestImmersiveFullscreen();
      } else {
        userOptedOutFullscreen = true;
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      }
    } catch {
      // Ignore permission/user-gesture errors cleanly
    }
  }, []);

  return { isFullscreen, supported, enterFullscreen, toggleFullscreen };
}

/**
 * Automatically enters immersive fullscreen (hiding Android status bar clock/battery)
 * on the first user tap on mobile touch devices, without ever disturbing desktop users.
 */
export function useAutoMobileFullscreen(): void {
  useEffect(() => {
    if (typeof window === 'undefined' || !isMobileTouchDevice()) return;

    const handleFirstTap = () => {
      if (userOptedOutFullscreen || getFullscreenEl()) return;
      void requestImmersiveFullscreen();
    };

    window.addEventListener('pointerup', handleFirstTap, { passive: true });
    return () => {
      window.removeEventListener('pointerup', handleFirstTap);
    };
  }, []);
}
