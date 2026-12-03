import { useCallback, useEffect, useState } from 'react';

interface FullscreenApi {
  isFullscreen: boolean;
  supported: boolean;
  toggleFullscreen: () => Promise<void>;
}

/**
 * Fullscreen + optional Screen Orientation Lock ('landscape') hook for Mobile Landscape Web/PWA play.
 * Gracefully degrades on iOS Safari (where Fullscreen API is unavailable; PWA standalone covers it).
 */
export function useFullscreen(): FullscreenApi {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );

  const supported =
    typeof document !== 'undefined' &&
    Boolean(document.documentElement?.requestFullscreen);

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement?.requestFullscreen) {
          await document.documentElement.requestFullscreen();
          // Attempt landscape orientation lock on mobile browsers that support it
          const orient = screen.orientation as ScreenOrientation & {
            lock?: (o: string) => Promise<void>;
          };
          if (orient?.lock && window.matchMedia('(pointer: coarse)').matches) {
            await orient.lock('landscape').catch(() => {
              // Ignore unsupported browser lock rejections
            });
          }
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore permission/user-gesture errors cleanly
    }
  }, []);

  return { isFullscreen, supported, toggleFullscreen };
}
