import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Download,
  Monitor,
  Share,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { audioManager } from '../engine/AudioManager';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { CornerFiligree, RpgButton } from './RpgKit';

export const PwaInstallModal: React.FC = () => {
  const { guideOpen, closeGuide, hasNativePrompt, isInstalled, platform, promptInstall } =
    usePwaInstall();

  const steps: Array<{ title: string; detail: string }> =
    platform === 'ios'
      ? [
          {
            title: 'Tap the Share Button',
            detail: 'Tap the Share icon (square with upward arrow) in Safari’s bottom or top bar.',
          },
          {
            title: 'Select "Add to Home Screen"',
            detail: 'Scroll down the share sheet and tap "Add to Home Screen".',
          },
          {
            title: 'Tap "Add" & Launch',
            detail: 'Open Starlight Chasers from your Home Screen for true Fullscreen Landscape play.',
          },
        ]
      : platform === 'android'
        ? [
            {
              title: 'Open Browser Menu (⋮)',
              detail: 'Tap the three-dot menu in the top-right corner of Chrome, Edge, or Samsung Internet.',
            },
            {
              title: 'Tap "Install app" or "Add to Home screen"',
              detail: 'Confirm the installation prompt to add Starlight Chasers as a native app icon.',
            },
            {
              title: 'Launch in Fullscreen Landscape',
              detail: 'Open from your Home Screen for edge-to-edge gameplay without browser bars.',
            },
          ]
        : [
            {
              title: 'Click the Install Icon in the Address Bar',
              detail: 'Look for the install icon on the right edge of Chrome or Edge’s URL bar.',
            },
            {
              title: 'Or Open Browser Menu → Install',
              detail: 'Use Chrome/Edge Menu → "Cast, save, and share" → "Install Starlight Chasers".',
            },
            {
              title: 'Play as a Standalone App',
              detail: 'Launches in its own clean window with offline art & audio caching.',
            },
          ];

  return (
    <AnimatePresence>
      {guideOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeGuide}
          className="fixed inset-0 z-[90] bg-[#030510]/85 backdrop-blur-md flex items-center justify-center p-3 ml:p-2 select-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative rpg-panel w-full max-w-lg max-h-[92dvh] ml:max-h-[95dvh] flex flex-col overflow-hidden border-cyan-400/55 shadow-[0_24px_72px_rgba(0,0,0,0.92)]"
          >
            <CornerFiligree color="#38e8ff" size={11} opacity={0.85} />

            {/* Header */}
            <div className="shrink-0 px-4 py-3 ml:py-2 border-b border-cyan-400/25 bg-slate-950/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 ml:gap-2 min-w-0">
                <img
                  src="/icons/icon-192.png"
                  alt="Starlight Chasers"
                  className="w-11 h-11 ml:w-8 ml:h-8 rounded-xl border border-amber-300/70 shadow-[0_0_16px_rgba(245,200,76,0.35)] shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[9px] font-display font-black uppercase tracking-[0.22em] text-cyan-300 flex items-center gap-1">
                    {platform === 'desktop' ? (
                      <Monitor className="w-3 h-3" />
                    ) : (
                      <Smartphone className="w-3 h-3" />
                    )}
                    <span>INSTALL PROGRESSIVE WEB APP</span>
                  </div>
                  <h2 className="font-display text-base sm:text-lg ml:text-sm font-black text-white text-glow-gold leading-tight truncate">
                    Install Starlight Chasers
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioManager.playSfx('button');
                  closeGuide();
                }}
                className="p-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-amber-300 transition shrink-0"
                aria-label="Close Install Guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-4 py-3 ml:py-2 space-y-3 ml:space-y-2">
              {/* Benefits Strip */}
              <div className="grid grid-cols-3 gap-2 ml:gap-1.5 text-center">
                {[
                  { icon: <Smartphone className="w-3.5 h-3.5 text-cyan-300 rotate-90" />, label: 'Fullscreen Landscape' },
                  { icon: <WifiOff className="w-3.5 h-3.5 text-amber-300" />, label: 'Cached Art & SFX' },
                  { icon: <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />, label: '1-Tap Launch' },
                ].map((b) => (
                  <div
                    key={b.label}
                    className="rounded-xl ml:rounded-lg bg-slate-950/80 border border-white/10 px-2 py-2 ml:py-1 flex flex-col items-center gap-1 ml:gap-0.5"
                  >
                    {b.icon}
                    <span className="text-[10px] ml:text-[9px] font-display font-bold text-slate-200 leading-tight">
                      {b.label}
                    </span>
                  </div>
                ))}
              </div>

              {isInstalled ? (
                <div className="rounded-xl bg-emerald-950/45 border border-emerald-400/55 p-3 flex items-center gap-2.5 text-emerald-200 text-xs font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>Starlight Chasers is already installed and running in Standalone App mode!</span>
                </div>
              ) : hasNativePrompt ? (
                <div className="rpg-ornate-card p-3.5 ml:p-2.5 text-center space-y-2.5 border-amber-400/45">
                  <div className="text-xs text-slate-200">
                    Your browser supports <strong className="text-amber-300">1-Tap Direct Install</strong>.
                  </div>
                  <RpgButton
                    variant="gold"
                    size="md"
                    onClick={() => {
                      audioManager.playSfx('ssr_reveal');
                      promptInstall();
                    }}
                    className="w-full font-display font-black uppercase tracking-wider"
                  >
                    <Download className="w-4 h-4" />
                    <span>Install Starlight Chasers Now</span>
                  </RpgButton>
                </div>
              ) : (
                <div className="space-y-2 ml:space-y-1.5">
                  <div className="text-[10px] font-display font-black uppercase tracking-[0.18em] text-amber-300 flex items-center gap-1.5">
                    {platform === 'ios' ? (
                      <>
                        <Share className="w-3.5 h-3.5 text-cyan-300" />
                        <span>How to Install on iPhone / iPad (Safari)</span>
                      </>
                    ) : platform === 'android' ? (
                      <>
                        <Smartphone className="w-3.5 h-3.5 text-cyan-300" />
                        <span>How to Install on Android</span>
                      </>
                    ) : (
                      <>
                        <Monitor className="w-3.5 h-3.5 text-cyan-300" />
                        <span>How to Install on Desktop Browser</span>
                      </>
                    )}
                  </div>

                  <div className="space-y-1.5 ml:space-y-1">
                    {steps.map((s, idx) => (
                      <div
                        key={s.title}
                        className="rounded-xl ml:rounded-lg bg-slate-950/80 border border-white/10 px-3 py-2 ml:py-1.5 flex items-start gap-2.5"
                      >
                        <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-300/60 text-cyan-200 font-mono text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs ml:text-[11px] font-display font-bold text-white leading-tight">
                            {s.title}
                          </div>
                          <div className="text-[11px] ml:text-[10px] text-slate-300 leading-snug mt-0.5">
                            {s.detail}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="shrink-0 px-4 py-2.5 ml:py-1.5 border-t border-white/10 bg-slate-950/75 flex justify-end">
              <RpgButton
                variant="slate"
                size="sm"
                onClick={() => {
                  audioManager.playSfx('button');
                  closeGuide();
                }}
                className="font-display font-black uppercase tracking-wider"
              >
                Got It
              </RpgButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
