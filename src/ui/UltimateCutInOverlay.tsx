import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import { HERO_MAP } from '../data/heroes';
import { getFallbackCardSvg } from '../engine/AssetManager';
import { audioManager } from '../engine/AudioManager';
import { useCombatStore } from '../store/useCombatStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { RarityCrest } from './RoleBadge';

export const UltimateCutInOverlay: React.FC = () => {
  const activeCutIn = useCombatStore((s) => s.activeCutIn);
  const skillCallout = useCombatStore((s) => s.skillCallout);
  const impactFlash = useCombatStore((s) => s.impactFlash);
  const speedMultiplier = useCombatStore((s) => s.speedMultiplier);
  const heroes = useCombatStore((s) => s.heroes);
  const requestFinishActiveCutIn = useCombatStore((s) => s.requestFinishActiveCutIn);
  const notifyCutInVideoFallback = useCombatStore((s) => s.notifyCutInVideoFallback);
  const hasLeftDpsHud = useCombatStore((s) => s.isWorldBoss || s.isSandbox);
  const enableUltVideo = useSettingsStore((s) => s.enableUltVideo);

  const [cutInFallback, setCutInFallback] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [cutInElapsed, setCutInElapsed] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishSentRef = useRef(false);

  const cutInKey = activeCutIn
    ? `${activeCutIn.cutInId ?? 0}_${activeCutIn.heroId}_${activeCutIn.ultName}`
    : '';

  useEffect(() => {
    setCutInFallback(false);
    setVideoFailed(false);
    setCutInElapsed(0);
    setVideoProgress(0);
    finishSentRef.current = false;
  }, [cutInKey]);

  // Preload active squad's SSR / UR Ultimate Cut-In videos silently so playback starts with 0ms latency!
  const preloadVideos = useMemo(() => {
    const urls = new Set<string>();
    for (const h of heroes) {
      const vid = HERO_MAP[h.heroId]?.assets.cutInVideo;
      if (vid) urls.add(vid);
    }
    return Array.from(urls);
  }, [heroes]);

  const showVideo = Boolean(enableUltVideo && activeCutIn?.cutInVideo && !videoFailed);

  const triggerVideoFallback = useCallback(() => {
    setVideoFailed((prev) => {
      if (!prev) {
        notifyCutInVideoFallback();
      }
      return true;
    });
  }, [notifyCutInVideoFallback]);

  const handleCompleteOrSkip = useCallback(
    (isManualSkip: boolean) => {
      if (finishSentRef.current || !activeCutIn) return;
      if (isManualSkip && cutInElapsed < 0.35) return; // Guard accidental double-tap right after casting Ult
      finishSentRef.current = true;
      if (isManualSkip) {
        audioManager.playSfx('button');
      }
      requestFinishActiveCutIn();
    },
    [activeCutIn, cutInElapsed, requestFinishActiveCutIn],
  );

  // Track elapsed time & video playback progress for subtitle tuck-away + progress hairline + skip guard
  useEffect(() => {
    if (!activeCutIn || activeCutIn.phase !== 'CUTIN') return;
    const startTs = performance.now();
    const timer = window.setInterval(() => {
      const sec = (performance.now() - startTs) / 1000;
      setCutInElapsed(sec);
      const vid = videoRef.current;
      if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
        setVideoProgress(Math.min(1, Math.max(0, vid.currentTime / vid.duration)));
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [cutInKey, activeCutIn?.phase]);

  // Space / Enter / Escape keyboard shortcut to skip Cut-In cleanly
  useEffect(() => {
    if (!activeCutIn || activeCutIn.phase !== 'CUTIN') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        handleCompleteOrSkip(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCutIn, handleCompleteOrSkip]);

  // Play full 1080p Cut-In video to completion (1.05x @ 1x battle speed, 1.6x @ 2x battle speed)
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || activeCutIn?.phase !== 'CUTIN' || !activeCutIn.cutInVideo || videoFailed) return;
    vid.currentTime = 0;
    vid.playbackRate = speedMultiplier === 2 ? 1.6 : 1.05;
    const p = vid.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => triggerVideoFallback());
    }
  }, [cutInKey, activeCutIn?.phase, activeCutIn?.cutInVideo, videoFailed, triggerVideoFallback]);

  // Adjust playbackRate seamlessly if battle speed changes mid-cut-in without restarting video
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !showVideo) return;
    vid.playbackRate = speedMultiplier === 2 ? 1.6 : 1.05;
  }, [speedMultiplier, showVideo]);

  // All Heroes show real anime art, and SSR/UR Heroes with MP4 play full-length 1080p Sakuga Video Cut-Ins!
  const imgSrc =
    !cutInFallback && (activeCutIn?.cutInAsset || activeCutIn?.cardAsset)
      ? (activeCutIn.cutInAsset ?? activeCutIn.cardAsset)
      : activeCutIn
        ? getFallbackCardSvg('HERO', activeCutIn.heroId)
        : '';

  // Cinematic subtitle tuck-away: after the dramatic 1.75s title intro, glide title neatly to lower-left
  // so the final climax of the 5-second video (sword slash & blazing close-up) shines unobstructed!
  const isSubtitleTucked = showVideo && cutInElapsed >= 1.75;
  const canSkipNow = cutInElapsed >= 0.35;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {/* Silent Preloader for Deployed SSR Animated Ultimate Cut-Ins */}
      {preloadVideos.length > 0 && (
        <div className="hidden" aria-hidden="true">
          {preloadVideos.map((src) => (
            <video key={src} src={src} preload="auto" muted playsInline />
          ))}
        </div>
      )}

      {/* NON-BLOCKING ANIME SKILL & FAST-ULTIMATE CALLOUT STRIP (Slides smoothly on S1 / S2 & Cut-In-OFF Ultimates!) */}
      {skillCallout && !activeCutIn && (
        <div
          key={skillCallout.id}
          className={`absolute left-3 sm:left-5 z-40 animate-skill-callout ${
            hasLeftDpsHud ? 'top-[46%] sm:top-[44%]' : 'top-[22%] sm:top-[20%]'
          }`}
        >
          <div
            className={`flex items-center gap-2.5 pr-5 pl-1.5 py-1.5 rounded-r-full rounded-l-full border-2 backdrop-blur-md shadow-[0_8px_28px_rgba(0,0,0,0.85)] ${
              skillCallout.isUlt
                ? 'bg-gradient-to-r from-[#1c1028]/95 via-slate-950/95 to-[#161a32]/95'
                : 'bg-slate-950/95'
            }`}
            style={{
              borderColor: skillCallout.isUlt ? '#fde047' : skillCallout.themeColor,
              boxShadow: skillCallout.isUlt
                ? `0 0 32px ${skillCallout.themeColor}aa, 0 0 18px rgba(253,224,71,0.55), 0 8px 24px rgba(0,0,0,0.9)`
                : `0 0 24px ${skillCallout.themeColor}66, 0 8px 24px rgba(0,0,0,0.85)`,
            }}
          >
            <div
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 shrink-0 bg-slate-900"
              style={{ borderColor: skillCallout.isUlt ? '#fde047' : skillCallout.themeColor }}
            >
              <img
                src={skillCallout.cardAsset}
                alt={skillCallout.heroName}
                className="w-full h-full object-cover object-top"
              />
            </div>
            <div className="leading-tight">
              <div
                className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.22em]"
                style={{ color: skillCallout.isUlt ? '#fde047' : skillCallout.themeColor }}
              >
                {skillCallout.isUlt
                  ? `✦ ${skillCallout.heroName} ULTIMATE!`
                  : `${skillCallout.heroName} SKILL!`}
              </div>
              <div className="font-display text-sm sm:text-lg font-black uppercase tracking-wider text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                {skillCallout.skillName}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Phase 1: Dramatic Dark Freeze Vignette (Tap anywhere after 0.35s to skip cleanly!) */}
      {activeCutIn && (
        <div
          onClick={() => handleCompleteOrSkip(true)}
          className="pointer-events-auto cursor-pointer absolute inset-0 transition-opacity duration-150"
          style={{
            background:
              'radial-gradient(circle at center, rgba(7,9,19,0.34) 0%, rgba(4,6,15,0.92) 100%)',
          }}
        />
      )}

      {/* Phase 2: Full-Width Dynamic 3-Layer Anime Panoramic / Full-Length 1080p Video Ultimate Cut-In */}
      {activeCutIn && activeCutIn.phase === 'CUTIN' && (
        <div
          onClick={() => handleCompleteOrSkip(true)}
          className="pointer-events-auto cursor-pointer absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-center"
        >
          <div
            key={cutInKey}
            className={`relative w-[114vw] ${
              activeCutIn.tier === 'UR'
                ? 'h-56 sm:h-80 md:h-[420px]'
                : showVideo
                  ? 'h-48 sm:h-64 md:h-[360px]'
                  : 'h-36 sm:h-52 md:h-72'
            } overflow-hidden animate-cutin-enter border-y-4 shadow-[0_0_96px_rgba(0,0,0,0.96)]`}
            style={{
              borderColor: activeCutIn.tier === 'UR' ? '#fde047' : activeCutIn.themeColor,
              boxShadow:
                activeCutIn.tier === 'UR'
                  ? '0 0 65px rgba(232,121,249,0.7), 0 0 110px rgba(56,232,255,0.45)'
                  : undefined,
              background:
                activeCutIn.tier === 'UR'
                  ? 'linear-gradient(105deg, #070516 0%, rgba(232,121,249,0.5) 40%, rgba(56,232,255,0.32) 72%, #0c0924 100%)'
                  : `linear-gradient(105deg, #070913 0%, ${activeCutIn.themeColor}55 44%, #0c1229 100%)`,
            }}
          >
            {/* Layer 1: High-Velocity Animated Diagonal Anime Speed-Lines */}
            <div
              className="absolute inset-0 opacity-45 animate-cutin-speedlines"
              style={{
                backgroundImage: `repeating-linear-gradient(-12deg, transparent, transparent 10px, ${activeCutIn.themeColor}77 10px, ${activeCutIn.themeColor}77 14px, transparent 14px, transparent 26px, rgba(255,255,255,0.3) 26px, rgba(255,255,255,0.3) 28px)`,
                backgroundSize: '200% 200%',
              }}
            />

            {/* Layer 2: Full-Length 1080p Animated Sakuga Video (SSR/UR) OR Kinetic Surging Panoramic Artwork */}
            {showVideo ? (
              <video
                ref={videoRef}
                src={activeCutIn.cutInVideo}
                poster={imgSrc}
                autoPlay
                muted
                playsInline
                preload="auto"
                onEnded={() => handleCompleteOrSkip(false)}
                onError={() => triggerVideoFallback()}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-100 scale-110 skew-x-[10deg]"
              />
            ) : (
              <img
                src={imgSrc}
                alt={activeCutIn.heroName}
                onError={() => setCutInFallback(true)}
                className="absolute inset-0 w-full h-full object-cover object-center opacity-95 skew-x-[10deg] animate-cutin-surge"
              />
            )}

            {/* Layer 2.5: Diagonal Razor Sakuga Light Slash & Streaming Kinetic Sparks */}
            <div
              className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 animate-cutin-slash"
              style={{
                background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.75) 50%, ${activeCutIn.themeColor}aa 72%, transparent 100%)`,
                transform: 'skewX(-24deg)',
              }}
            />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {[14, 31, 52, 68, 84].map((topPct, i) => (
                <div
                  key={topPct}
                  className="absolute h-[2px] rounded-full animate-cutin-spark"
                  style={{
                    top: `${topPct}%`,
                    left: `${-15 + i * 18}%`,
                    width: `${90 + (i % 3) * 65}px`,
                    background: `linear-gradient(90deg, transparent, ${i % 2 === 0 ? '#ffffff' : activeCutIn.themeColor}, transparent)`,
                    animationDelay: `${i * 0.08}s`,
                  }}
                />
              ))}
            </div>

            {/* Dynamic readability gradient: full dramatic intro, then fades back so final video climax shines! */}
            <div
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                isSubtitleTucked ? 'opacity-25' : 'opacity-100'
              }`}
              style={{
                background: showVideo
                  ? 'linear-gradient(90deg, rgba(6,9,22,0.82) 0%, rgba(6,9,22,0.32) 42%, rgba(6,9,22,0.04) 100%)'
                  : 'linear-gradient(90deg, rgba(6,9,22,0.95) 0%, rgba(6,9,22,0.45) 50%, transparent 100%)',
              }}
            />
            {/* Bottom cinematic subtitle legibility band when tucked */}
            {showVideo && (
              <div
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-24 transition-opacity duration-700 ${
                  isSubtitleTucked ? 'opacity-90' : 'opacity-0'
                }`}
                style={{
                  background:
                    'linear-gradient(180deg, transparent 0%, rgba(5,7,18,0.78) 65%, rgba(5,7,18,0.92) 100%)',
                }}
              />
            )}

            {/* Layer 3: Sculpted Rarity Crest & Ultimate Skill Title (glides to sleek lower-left subtitle at climax!) */}
            <div
              className={`relative z-10 h-full flex flex-col pl-[11vw] sm:pl-[12vw] pr-[11vw] sm:pr-[12vw] skew-x-[10deg] transition-all duration-700 ease-out ${
                isSubtitleTucked
                  ? 'justify-end pb-3 sm:pb-5'
                  : 'justify-center'
              }`}
            >
              <div
                className={`flex items-center gap-2 sm:gap-3 transition-all duration-700 ease-out origin-bottom-left ${
                  isSubtitleTucked ? 'mb-0.5 scale-90 opacity-90' : 'mb-1 scale-100 opacity-100'
                }`}
              >
                <RarityCrest tier={activeCutIn.tier} size="sm" />
                <span className="text-[10px] sm:text-sm uppercase tracking-[0.18em] sm:tracking-[0.26em] text-amber-200 font-bold truncate">
                  {activeCutIn.heroName} — {activeCutIn.heroTitle}
                </span>
                {showVideo && !isSubtitleTucked && (
                  <span
                    className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-[0.2em] border ${
                      activeCutIn.tier === 'UR'
                        ? 'bg-gradient-to-r from-amber-300/30 via-fuchsia-500/35 to-cyan-400/30 border-white text-white shadow-[0_0_16px_rgba(232,121,249,0.85)]'
                        : 'bg-amber-400/20 border-amber-300/70 text-amber-200'
                    }`}
                  >
                    {activeCutIn.tier === 'UR' ? '❖ UR SOVEREIGN EDICT ❖' : '✦ SSR ULTIMATE'}
                  </span>
                )}
              </div>
              <h2
                className={`font-display font-black uppercase tracking-wider text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] leading-tight transition-all duration-700 ease-out origin-bottom-left ${
                  isSubtitleTucked
                    ? 'text-lg sm:text-2xl md:text-3xl opacity-95'
                    : 'text-2xl sm:text-5xl md:text-6xl opacity-100'
                }`}
                style={{ textShadow: `0 0 32px ${activeCutIn.themeColor}` }}
              >
                {activeCutIn.ultName}
              </h2>
            </div>

            {/* Bottom-Right Non-Intrusive Skip Hint Pill (fades in after 0.35s skip guard) */}
            <div
              className={`absolute right-[10.5vw] sm:right-[11.5vw] bottom-3 sm:bottom-4 z-20 skew-x-[10deg] transition-opacity duration-300 ${
                canSkipNow ? 'opacity-90 hover:opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCompleteOrSkip(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/75 border border-white/25 backdrop-blur-md text-[10px] sm:text-[11px] font-display font-black uppercase tracking-[0.18em] text-slate-100 hover:border-amber-300/80 hover:text-amber-200 shadow-[0_4px_18px_rgba(0,0,0,0.75)] transition"
              >
                <span>Tap to Skip</span>
                <FastForward className="w-3 h-3 text-amber-300" />
              </button>
            </div>

            {/* Hairline Luminous Video Progress Bar along bottom edge */}
            {showVideo && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/10 z-20">
                <div
                  className="h-full transition-[width] duration-75 ease-linear"
                  style={{
                    width: `${Math.round(videoProgress * 100)}%`,
                    background:
                      activeCutIn.tier === 'UR'
                        ? 'linear-gradient(90deg, #fde047, #e879f9, #38e8ff)'
                        : `linear-gradient(90deg, #fde047, ${activeCutIn.themeColor})`,
                    boxShadow: `0 0 12px ${activeCutIn.themeColor}`,
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Phase 3: High-Contrast Manga Impact Frame (~70ms) */}
      {impactFlash && (
        <div className="absolute inset-0 bg-white mix-blend-difference opacity-95" />
      )}
    </div>
  );
};
