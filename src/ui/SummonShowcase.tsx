import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FastForward, Play, Sparkles } from 'lucide-react';
import { HERO_MAP } from '../data/heroes';
import { PET_MAP } from '../data/pets';
import { RELIC_MAP } from '../data/relics';
import { audioManager } from '../engine/AudioManager';
import { useSettingsStore } from '../store/useSettingsStore';
import type { BannerDef, GachaPullResult, Tier } from '../types/game';
import { ArtImage } from './ArtImage';
import { CollectibleCard } from './CollectibleCard';
import { GameIcon } from './GameIcon';
import { RarityCrest, RoleBadge } from './RoleBadge';

interface AmbientParticlesProps {
  tier: Tier;
  themeColor: string;
}

/**
 * 60 FPS Ambient Celebration Particle Field behind Spotlight & Results Stages.
 */
const CelebrationCanvas: React.FC<AmbientParticlesProps> = ({ tier, themeColor }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette =
      tier === 'UR'
        ? ['#ffffff', '#fde047', '#38e8ff', '#e879f9', '#f472b6', themeColor]
        : tier === 'SSR'
          ? ['#fde047', '#ffffff', '#f472b6', '#38e8ff', themeColor]
          : tier === 'SR'
            ? ['#c084fc', '#f5d0fe', '#818cf8', themeColor]
            : ['#38bdf8', '#bae6fd', '#60a5fa', themeColor];

    const count = tier === 'UR' ? 130 : tier === 'SSR' ? 88 : tier === 'SR' ? 56 : 38;
    const motes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * (tier === 'UR' ? 38 : 28),
      vy: -(24 + Math.random() * (tier === 'UR' ? 82 : 64)),
      size: Math.random() * (tier === 'UR' ? 5.2 : tier === 'SSR' ? 4.4 : 3.2) + 1.4,
      color: palette[i % palette.length],
      phase: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 2.5,
      isStar: tier === 'UR' ? i % 3 === 0 : i % 4 === 0,
    }));

    let last = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const m of motes) {
        m.phase += dt * m.speed;
        m.x += (m.vx + Math.sin(m.phase) * 18) * dt;
        m.y += m.vy * dt;
        if (m.y < -20) {
          m.y = h + 20;
          m.x = Math.random() * w;
        }
        if (m.x < -20) m.x = w + 20;
        if (m.x > w + 20) m.x = -20;

        const twinkle = 0.35 + (Math.sin(m.phase * 1.8) * 0.5 + 0.5) * 0.65;
        ctx.fillStyle = m.color;
        ctx.globalAlpha = twinkle * 0.85;

        if (m.isStar) {
          const r = m.size * 1.9;
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const ang = (k * Math.PI) / 4;
            const rad = k % 2 === 0 ? r : r * 0.25;
            if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [tier, themeColor]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 w-full h-full z-[2]" />;
};

interface SummonSpotlightProps {
  result: GachaPullResult;
  queueIndex: number;
  queueTotal: number;
  /** True for 1× pull where Confirm & Summon Again are shown directly on the showcase */
  isStandaloneSingle?: boolean;
  /** True when replaying a card from the 10× results grid */
  isReplay?: boolean;
  banner: BannerDef;
  crystals: number;
  onNext: () => void;
  onSkipAll: () => void;
  onSummonAgain?: (count: 1 | 10) => void;
}

export const SummonSpotlight: React.FC<SummonSpotlightProps> = ({
  result,
  queueIndex,
  queueTotal,
  isStandaloneSingle = false,
  isReplay = false,
  banner,
  crystals,
  onNext,
  onSkipAll,
  onSummonAgain,
}) => {
  const enableUltVideo = useSettingsStore((s) => s.enableUltVideo);
  const hero = result.kind === 'HERO' ? HERO_MAP[result.id] : null;
  const relic = result.kind === 'RELIC' ? RELIC_MAP[result.id] : null;
  const pet = result.kind === 'PET' ? PET_MAP[result.id] : null;
  const hasSsrVideo = Boolean(
    enableUltVideo &&
      hero &&
      (result.tier === 'UR' || result.tier === 'SSR') &&
      hero.assets.cutInVideo,
  );

  // Choreography sub-stage: SILHOUETTE -> (VIDEO for UR / SSR Hero) -> STAGE
  const [subPhase, setSubPhase] = useState<'SILHOUETTE' | 'VIDEO' | 'STAGE'>(() =>
    hero && (result.tier === 'UR' || result.tier === 'SSR' || result.tier === 'SR')
      ? 'SILHOUETTE'
      : 'STAGE',
  );
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Reset choreography whenever spotlight item changes
  useEffect(() => {
    setVideoFailed(false);
    const shouldSilhouette = Boolean(
      hero && (result.tier === 'UR' || result.tier === 'SSR' || result.tier === 'SR'),
    );
    setSubPhase(shouldSilhouette ? 'SILHOUETTE' : 'STAGE');
  }, [result.id, queueIndex, hero, result.tier]);

  // Auto-advance SILHOUETTE -> VIDEO (for UR/SSR Hero) or STAGE
  useEffect(() => {
    if (subPhase !== 'SILHOUETTE') return;
    const ms = result.tier === 'UR' ? 820 : result.tier === 'SSR' ? 680 : 440;
    const timer = window.setTimeout(() => {
      if (hasSsrVideo && !videoFailed) {
        setSubPhase('VIDEO');
      } else {
        setSubPhase('STAGE');
      }
    }, ms);
    return () => window.clearTimeout(timer);
  }, [subPhase, hasSsrVideo, videoFailed, result.tier]);

  // Auto-play 1080p SSR Sakuga Cut-In Video & cap duration at 3.2s so it stays punchy!
  useEffect(() => {
    if (subPhase !== 'VIDEO') return;
    const vid = videoRef.current;
    if (!vid) {
      setSubPhase('STAGE');
      return;
    }
    vid.currentTime = 0;
    vid.playbackRate = 1.18;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setVideoFailed(true);
        setSubPhase('STAGE');
      });
    }
    const maxCap = window.setTimeout(() => setSubPhase('STAGE'), 3300);
    return () => window.clearTimeout(maxCap);
  }, [subPhase]);

  // Accent SFX when Grand Standing Stage opens
  useEffect(() => {
    if (subPhase === 'STAGE') {
      audioManager.playSfx(
        result.tier === 'UR' || result.tier === 'SSR' ? 'ssr_reveal' : 'ult_chime',
        0.04,
      );
    }
  }, [subPhase, result.tier, result.id]);

  const accentColor =
    hero?.themeColor ??
    pet?.themeColor ??
    (result.tier === 'UR'
      ? '#e879f9'
      : result.tier === 'SSR'
        ? '#f5c84c'
        : result.tier === 'SR'
          ? '#c084fc'
          : '#38bdf8');
  const starCount =
    result.tier === 'UR' ? 6 : result.tier === 'SSR' ? 5 : result.tier === 'SR' ? 4 : 3;

  const handleStageClick = () => {
    if (subPhase === 'SILHOUETTE') {
      setSubPhase(hasSsrVideo && !videoFailed ? 'VIDEO' : 'STAGE');
      return;
    }
    if (subPhase === 'VIDEO') {
      setSubPhase('STAGE');
      return;
    }
    if (!isStandaloneSingle) {
      onNext();
    }
  };

  const canAffordSingle = crystals >= banner.singleCost;

  return (
    <motion.div
      key={`${result.id}_${queueIndex}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      onClick={handleStageClick}
      className="fixed inset-0 z-50 bg-[#040612] flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer"
    >
      {/* Arrival White-Gold Flash Dissolve from Supernova */}
      <motion.div
        initial={{ opacity: 0.92 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="pointer-events-none fixed inset-0 z-40"
        style={{
          background:
            result.tier === 'UR'
              ? 'radial-gradient(circle, #ffffff 0%, #f5d0fe 35%, #67e8f9 68%, #fde047 100%)'
              : result.tier === 'SSR'
                ? 'radial-gradient(circle, #ffffff 0%, #fef08a 60%, #f59e0b 100%)'
                : result.tier === 'SR'
                  ? 'radial-gradient(circle, #ffffff 0%, #e9d5ff 60%, #9333ea 100%)'
                  : 'radial-gradient(circle, #ffffff 0%, #bae6fd 65%, #0284c7 100%)',
        }}
      />

      {/* SUB-PHASE 1: DRAMATIC SILHOUETTE SUSPENSE FLASH */}
      {subPhase === 'SILHOUETTE' && hero && (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-6 overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                result.tier === 'UR'
                  ? 'radial-gradient(circle at 50% 48%, rgba(232,121,249,0.48) 0%, rgba(56,232,255,0.26) 28%, rgba(253,224,71,0.18) 48%, rgba(4,6,18,0.98) 80%)'
                  : result.tier === 'SSR'
                    ? 'radial-gradient(circle at 50% 48%, rgba(253,224,71,0.38) 0%, rgba(124,45,18,0.22) 38%, rgba(4,6,18,0.98) 78%)'
                    : 'radial-gradient(circle at 50% 48%, rgba(192,132,252,0.34) 0%, rgba(59,7,100,0.22) 40%, rgba(4,6,18,0.98) 78%)',
            }}
          />
          {/* High-contrast spinning speed rays (full-bleed at any resolution) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center">
            <div
              className="w-[260vmax] h-[260vmax] shrink-0 opacity-35 animate-spin"
              style={{
                animationDuration: result.tier === 'UR' ? '8s' : '12s',
                background:
                  result.tier === 'UR'
                    ? 'repeating-conic-gradient(from 0deg, rgba(253,224,71,0.72) 0deg 4deg, rgba(56,232,255,0.65) 4deg 8deg, rgba(232,121,249,0.75) 8deg 12deg, transparent 12deg 20deg)'
                    : result.tier === 'SSR'
                      ? 'repeating-conic-gradient(from 0deg, rgba(253,224,71,0.72) 0deg 5deg, transparent 5deg 16deg)'
                      : 'repeating-conic-gradient(from 0deg, rgba(192,132,252,0.68) 0deg 5deg, transparent 5deg 18deg)',
              }}
            />
          </div>

          <motion.div
            initial={{ scale: 1.32, opacity: 0 }}
            animate={{ scale: 1.02, opacity: 1 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 h-[62dvh] sm:h-[78dvh] flex items-end justify-center"
          >
            <ArtImage
              kind="HERO"
              id={hero.id}
              src={hero.assets.standing}
              alt="Mystery Hero Silhouette"
              className="h-full w-auto object-contain object-bottom"
              style={{
                filter:
                  result.tier === 'UR'
                    ? 'brightness(0) drop-shadow(0 0 32px rgba(255,255,255,0.98)) drop-shadow(0 0 60px rgba(232,121,249,0.95)) drop-shadow(0 0 90px rgba(56,232,255,0.75))'
                    : result.tier === 'SSR'
                      ? 'brightness(0) drop-shadow(0 0 28px rgba(253,224,71,0.98)) drop-shadow(0 0 60px rgba(244,114,182,0.7))'
                      : 'brightness(0) drop-shadow(0 0 26px rgba(192,132,252,0.95))',
              }}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.3 }}
            className="relative z-20 -mt-12 text-center px-6 py-2.5 rounded-full bg-slate-950/85 border border-amber-300/50 backdrop-blur-md shadow-2xl"
          >
            <p className="font-serif-italic italic text-sm sm:text-xl text-amber-100 tracking-wide">
              “{hero.quote}”
            </p>
          </motion.div>
        </div>
      )}

      {/* SUB-PHASE 2: FULL-BLEED 1080P SSR SAKUGA VIDEO CUT-IN! */}
      {subPhase === 'VIDEO' && hero && hero.assets.cutInVideo && (
        <motion.div
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.32 }}
          className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden"
        >
          <video
            ref={videoRef}
            src={hero.assets.cutInVideo}
            poster={hero.assets.cutIn ?? hero.assets.card}
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={() => setSubPhase('STAGE')}
            onError={() => {
              setVideoFailed(true);
              setSubPhase('STAGE');
            }}
            className="w-full h-full object-cover object-center"
          />

          {/* Cinema Letterbox + Golden Vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(4,6,18,0.88) 0%, transparent 18%, transparent 74%, rgba(4,6,18,0.95) 100%)',
            }}
          />

          {/* Top Left UR / SSR Arrival Badge */}
          <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.18 }}
            className={`pointer-events-none absolute top-5 left-5 sm:top-7 sm:left-8 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-950/85 border backdrop-blur-md ${
              result.tier === 'UR'
                ? 'border-white shadow-[0_0_32px_rgba(232,121,249,0.85),0_0_16px_rgba(253,224,71,0.75)]'
                : 'border-amber-300/70 shadow-[0_0_24px_rgba(253,224,71,0.4)]'
            }`}
          >
            <RarityCrest tier={result.tier} size="xs" />
            <span
              className={`font-display font-black text-[10px] sm:text-xs uppercase tracking-[0.24em] ${
                result.tier === 'UR' ? 'text-white' : 'text-amber-200'
              }`}
            >
              {result.tier === 'UR'
                ? '❖ ALMIGHTY SOVEREIGN ARRIVAL ❖'
                : '✦ CELESTIAL RESONANCE ARRIVAL'}
            </span>
          </motion.div>

          {/* Dramatic Bottom Quote & Name Banner */}
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-8 flex flex-col items-center text-center px-6"
          >
            <div className="px-5 py-2 rounded-full bg-slate-950/75 border border-amber-300/40 backdrop-blur-md shadow-2xl max-w-2xl">
              <div className="font-serif-italic italic text-base sm:text-2xl text-amber-50 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                “{hero.quote}”
              </div>
            </div>
            <div className="mt-2.5 text-[10px] sm:text-xs font-display font-extrabold uppercase tracking-[0.3em] text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] animate-pulse">
              Tap Anywhere to Reveal →
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* SUB-PHASE 3: GRAND FULL-BODY HERO OR MYTHIC RELIC REVEAL STAGE */}
      {subPhase === 'STAGE' && (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-4 sm:p-8 ml:p-2 ml:px-5 overflow-hidden">
          {/* Deep Tier Radial Aura */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                result.tier === 'UR'
                  ? 'radial-gradient(circle at 38% 50%, rgba(232,121,249,0.42) 0%, rgba(56,232,255,0.24) 24%, rgba(253,224,71,0.2) 44%, rgba(4,6,18,0.97) 78%)'
                  : result.tier === 'SSR'
                    ? `radial-gradient(circle at 38% 50%, ${accentColor}48 0%, rgba(245,200,76,0.18) 32%, rgba(4,6,18,0.97) 75%)`
                    : result.tier === 'SR'
                      ? `radial-gradient(circle at 38% 50%, ${accentColor}40 0%, rgba(168,85,247,0.18) 36%, rgba(4,6,18,0.97) 75%)`
                      : `radial-gradient(circle at 38% 50%, ${accentColor}34 0%, rgba(56,189,248,0.15) 36%, rgba(4,6,18,0.97) 75%)`,
            }}
          />

          {/* Rotating Conic Volumetric Light Shafts (full-bleed at any resolution) */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center">
            <div
              className="w-[260vmax] h-[260vmax] shrink-0 opacity-25 animate-spin"
              style={{
                animationDuration: result.tier === 'UR' ? '18s' : result.tier === 'SSR' ? '26s' : '38s',
                background:
                  result.tier === 'UR'
                    ? 'repeating-conic-gradient(from 0deg, rgba(253,224,71,0.68) 0deg 5deg, rgba(56,232,255,0.6) 5deg 10deg, rgba(232,121,249,0.68) 10deg 15deg, transparent 15deg 26deg)'
                    : result.tier === 'SSR'
                      ? 'repeating-conic-gradient(from 0deg, rgba(253,224,71,0.68) 0deg 7deg, transparent 7deg 22deg)'
                      : result.tier === 'SR'
                        ? 'repeating-conic-gradient(from 0deg, rgba(192,132,252,0.58) 0deg 8deg, transparent 8deg 26deg)'
                        : 'repeating-conic-gradient(from 0deg, rgba(56,189,248,0.48) 0deg 8deg, transparent 8deg 28deg)',
              }}
            />
          </div>

          {/* 60 FPS Ambient Celebration Particles */}
          <CelebrationCanvas tier={result.tier} themeColor={accentColor} />

          {/* Main Showcase Content: Hero or Relic */}
          <div className="relative z-10 w-full max-w-5xl flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 ml:gap-5 max-h-full">
            {/* LEFT: Full-Body Standing Hero OR Floating Relic Medallion */}
            {hero ? (
              <motion.div
                initial={{ opacity: 0, x: -72, scale: 1.16 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 185, damping: 22 }}
                className="relative h-[46dvh] sm:h-[78dvh] ml:h-[82dvh] max-h-[680px] flex items-end justify-center shrink-0"
              >
                {/* Pedestal Halo Glow */}
                <div
                  className="pointer-events-none absolute bottom-4 w-56 sm:w-80 ml:w-44 h-14 ml:h-10 rounded-full blur-xl opacity-65"
                  style={{ background: accentColor }}
                />
                <ArtImage
                  kind="HERO"
                  id={hero.id}
                  src={hero.assets.standing}
                  alt={hero.name}
                  className="relative h-full w-auto object-contain object-bottom animate-breathe"
                  style={{
                    filter: `drop-shadow(0 24px 44px rgba(0,0,0,0.96)) drop-shadow(0 0 38px ${accentColor}88)`,
                  }}
                />
              </motion.div>
            ) : pet ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.65, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="relative flex items-center justify-center shrink-0"
              >
                <div
                  className="pointer-events-none absolute w-64 h-64 sm:w-80 sm:h-80 ml:w-52 ml:h-52 rounded-full border-2 border-dashed animate-spin opacity-65"
                  style={{
                    animationDuration: '16s',
                    borderColor: accentColor,
                    boxShadow: `0 0 60px ${accentColor}66`,
                  }}
                />
                <motion.div
                  animate={{ y: [0, -14, 0] }}
                  transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative w-56 h-56 sm:w-80 sm:h-80 ml:w-48 ml:h-48 flex items-center justify-center"
                >
                  <ArtImage
                    kind="PET"
                    id={pet.id}
                    src={pet.assets.sprite}
                    alt={pet.name}
                    className="w-full h-full object-contain"
                    style={{
                      filter: `drop-shadow(0 22px 38px rgba(0,0,0,0.95)) drop-shadow(0 0 34px ${accentColor}99)`,
                    }}
                  />
                </motion.div>
              </motion.div>
            ) : relic ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.65, rotateY: 90 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                transition={{ type: 'spring', stiffness: 210, damping: 20 }}
                className="relative flex items-center justify-center shrink-0 [perspective:1000px]"
              >
                {/* Rotating Relic Astrolabe Halo */}
                <div
                  className="pointer-events-none absolute w-64 h-64 sm:w-80 sm:h-80 ml:w-48 ml:h-48 rounded-full border-2 border-dashed animate-spin opacity-60"
                  style={{
                    animationDuration: '18s',
                    borderColor: accentColor,
                    boxShadow: `0 0 55px ${accentColor}55`,
                  }}
                />
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative w-44 sm:w-64 ml:w-40"
                >
                  <CollectibleCard
                    kind="RELIC"
                    id={relic.id}
                    src={relic.assetCard}
                    name={relic.name}
                    subtitle={`${relic.preferredRole} Relic`}
                    tier={relic.tier}
                    role={relic.preferredRole}
                    isNew={result.isNew}
                    interactive={false}
                  />
                </motion.div>
              </motion.div>
            ) : null}

            {/* RIGHT: Grand Lore & Rarity Plaque */}
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.14, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-w-md text-center sm:text-left space-y-2.5 sm:space-y-3 ml:space-y-1.5 ml:max-h-[92dvh] ml:overflow-y-auto no-scrollbar"
            >
              {/* Animated Sequential Stars */}
              <div className="flex items-center justify-center sm:justify-start gap-1">
                {Array.from({ length: starCount }, (_, i) => (
                  <motion.span
                    key={i}
                    initial={{ scale: 0, rotate: -45, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{
                      delay: 0.18 + i * 0.08,
                      type: 'spring',
                      stiffness: 420,
                      damping: 18,
                    }}
                    className="text-lg sm:text-2xl ml:text-base leading-none"
                    style={{
                      color:
                        result.tier === 'UR'
                          ? i % 3 === 0
                            ? '#fde047'
                            : i % 3 === 1
                              ? '#67e8f9'
                              : '#f0abfc'
                          : result.tier === 'SSR'
                            ? '#fde047'
                            : result.tier === 'SR'
                              ? '#d8b4fe'
                              : '#7dd3fc',
                      textShadow: `0 0 14px ${accentColor}`,
                    }}
                  >
                    ★
                  </motion.span>
                ))}
              </div>

              {/* Crest + Role + Faction + New/Rate-Up Pills */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 ml:gap-1">
                <RarityCrest tier={result.tier} size="md" />
                {(hero?.role || relic?.preferredRole) && (
                  <RoleBadge
                    role={(hero?.role ?? relic?.preferredRole)!}
                    variant="pill"
                    size="md"
                  />
                )}
                {hero && (
                  <span className="px-2.5 py-0.5 ml:px-2 rounded-full bg-slate-900/90 border border-slate-600/70 text-[10px] ml:text-[9px] font-display font-bold uppercase tracking-widest text-slate-200">
                    {hero.faction}
                  </span>
                )}
                {result.isFeatured && (
                  <span className="px-2.5 py-0.5 ml:px-2 rounded-full bg-amber-400/20 border border-amber-300/70 text-amber-200 font-display font-black text-[10px] ml:text-[9px] uppercase tracking-widest">
                    ★ RATE-UP
                  </span>
                )}
                {pet && (
                  <span className="px-2.5 py-0.5 ml:px-2 rounded-full bg-cyan-500/20 border border-cyan-300/70 text-[10px] ml:text-[9px] font-display font-black uppercase tracking-widest text-cyan-200">
                    🐾 {pet.petRole} PET
                  </span>
                )}
                {result.isNew ? (
                  <span className="px-2.5 py-0.5 ml:px-2 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] ml:text-[9px] uppercase tracking-widest shadow-[0_0_16px_rgba(251,191,36,0.75)]">
                    NEW {hero ? 'HERO' : pet ? 'PET' : 'RELIC'}!
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 ml:px-2 rounded-full bg-fuchsia-950/90 border border-fuchsia-400/60 text-fuchsia-200 font-mono font-bold text-[10px] ml:text-[9px]">
                    {pet && result.petNewRank ? `RANK R${result.petNewRank} • ` : ''}
                    {result.isMaxConstellationSurplus
                      ? `C6 MAX 2× • +${result.starDustGained} Star Dust`
                      : `${result.shardsGained > 0 ? `+${result.shardsGained} Shards • ` : ''}+${result.starDustGained} Star Dust`}
                  </span>
                )}
              </div>

              {/* Title & Name */}
              <div>
                <h2 className="font-display text-4xl sm:text-6xl ml:text-2xl font-black text-white text-glow-gold leading-none">
                  {hero ? hero.name : pet ? pet.name : relic?.name}
                </h2>
                <div className="text-sm sm:text-lg ml:text-xs font-serif-italic italic text-cyan-200 tracking-wider mt-1 ml:mt-0.5">
                  {hero ? hero.title : pet ? pet.title : `${relic?.preferredRole ?? ''} Starlight Relic`}
                </div>
              </div>

              {/* Hero Quote OR Relic Passive + Lore */}
              {hero ? (
                <>
                  <p
                    className="text-xs sm:text-sm ml:text-[11px] text-slate-100 italic bg-slate-950/80 border-l-4 px-3.5 py-2.5 ml:px-2.5 ml:py-1.5 backdrop-blur-md shadow-xl"
                    style={{ borderColor: accentColor }}
                  >
                    “{hero.quote}”
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 ml:gap-1.5 pt-0.5">
                    <div className="text-[11px] ml:text-[10px] bg-slate-900/80 border border-slate-700/70 px-3 py-1 ml:px-2 ml:py-0.5 rounded-lg text-slate-300">
                      <span className="text-amber-300 font-display font-black uppercase tracking-wider mr-1.5">
                        ULTIMATE:
                      </span>
                      <span className="text-white font-semibold">{hero.ultimate.name}</span>
                    </div>
                    {hasSsrVideo && !videoFailed && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSubPhase('VIDEO');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 ml:px-2 ml:py-0.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/50 text-[10px] ml:text-[9px] font-display font-black uppercase tracking-wider text-amber-200 transition-colors"
                      >
                        <Play className="w-3 h-3 fill-amber-200" />
                        <span>Replay Cut-In</span>
                      </button>
                    )}
                  </div>
                </>
              ) : pet ? (
                <div className="space-y-2 ml:space-y-1">
                  <p
                    className="text-xs sm:text-sm ml:text-[11px] text-slate-100 italic bg-slate-950/80 border-l-4 px-3.5 py-2 ml:px-2.5 ml:py-1 backdrop-blur-md shadow-xl"
                    style={{ borderColor: accentColor }}
                  >
                    “{pet.quote}”
                  </p>
                  <div className="text-xs sm:text-sm ml:text-[10px] text-cyan-100 bg-slate-950/80 border border-cyan-400/40 rounded-lg px-3.5 py-2.5 ml:px-2.5 ml:py-1.5 backdrop-blur-md space-y-1.5 ml:space-y-1">
                    <div>
                      <span className="text-[10px] ml:text-[8.5px] font-display font-black uppercase tracking-widest text-amber-300 block">
                        Companion Squad Aura
                      </span>
                      <span>{pet.auraDesc}</span>
                    </div>
                    <div className="pt-1 border-t border-white/10">
                      <span className="text-[10px] ml:text-[8.5px] font-display font-black uppercase tracking-widest text-cyan-300 block">
                        Auto-Skill — {pet.activeSkill.name} ({pet.activeSkill.cooldown}s CD)
                      </span>
                      <span className="text-slate-200">{pet.activeSkill.description}</span>
                    </div>
                  </div>
                </div>
              ) : relic ? (
                <div className="space-y-2 ml:space-y-1">
                  <div className="text-xs sm:text-sm ml:text-[10px] text-cyan-100 bg-slate-950/80 border border-cyan-400/40 rounded-lg px-3.5 py-2.5 ml:px-2.5 ml:py-1.5 backdrop-blur-md">
                    <span className="text-[10px] ml:text-[8.5px] font-display font-black uppercase tracking-widest text-amber-300 block mb-0.5">
                      Relic Resonance Effect
                    </span>
                    {relic.passiveDesc}
                  </div>
                  <p className="text-xs ml:text-[10px] text-slate-300 italic">{relic.lore}</p>
                </div>
              ) : null}

              {/* Footer Controls: Standalone 1× vs Queue vs Replay */}
              {isStandaloneSingle ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="pt-3 ml:pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-3 ml:gap-2"
                >
                  <button
                    onClick={onNext}
                    className="rpg-blade px-7 py-2.5 ml:px-5 ml:py-1.5 text-white font-display font-black text-xs sm:text-sm ml:text-[11px] uppercase tracking-[0.2em]"
                  >
                    Confirm
                  </button>
                  {onSummonAgain && (
                    <button
                      disabled={!canAffordSingle}
                      onClick={() => onSummonAgain(1)}
                      className={`px-6 py-2.5 ml:px-4 ml:py-1.5 font-display font-black text-xs sm:text-sm ml:text-[11px] uppercase tracking-[0.16em] flex items-center gap-2 ml:gap-1.5 ${
                        canAffordSingle
                          ? 'rpg-battle-cta text-slate-950'
                          : 'rounded-xl bg-slate-900/80 border border-slate-700 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <GameIcon name="crystal" className="w-4 h-4 ml:w-3.5 ml:h-3.5" />
                      <span>Summon 1× Again ({banner.singleCost})</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="pt-2 ml:pt-1 flex items-center justify-center sm:justify-start gap-2 text-amber-300 text-xs ml:text-[10px] font-black uppercase tracking-[0.24em] animate-pulse">
                  <Sparkles className="w-4 h-4 ml:w-3.5 ml:h-3.5" />
                  <span>
                    {isReplay
                      ? 'Tap Anywhere to Return →'
                      : queueIndex + 1 < queueTotal
                        ? `Tap for Next Showcase (${queueIndex + 1}/${queueTotal}) →`
                        : 'Tap to View All Results →'}
                  </span>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}

      {/* Top-Right Skip Control */}
      {!isStandaloneSingle && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSkipAll();
          }}
          className="fixed top-3.5 right-4 ml:top-2 ml:right-3 z-30 flex items-center gap-1.5 px-3.5 py-1.5 ml:px-2.5 ml:py-1 rounded-full bg-slate-950/85 hover:bg-slate-900 border border-amber-300/40 hover:border-amber-300 text-[11px] sm:text-xs ml:text-[10px] font-display font-extrabold uppercase tracking-[0.18em] text-slate-200 hover:text-amber-200 backdrop-blur-md shadow-xl transition-all"
        >
          <span>{isReplay ? 'Close' : 'Skip All'}</span>
          <FastForward className="w-3.5 h-3.5 ml:w-3 ml:h-3" />
        </button>
      )}
    </motion.div>
  );
};

interface SummonResultsStageProps {
  results: GachaPullResult[];
  highestTier: Tier;
  banner: BannerDef;
  crystals: number;
  onConfirm: () => void;
  onSummonAgain: (count: 1 | 10) => void;
  onInspectResult: (result: GachaPullResult) => void;
}

export const SummonResultsStage: React.FC<SummonResultsStageProps> = ({
  results,
  highestTier,
  banner,
  crystals,
  onConfirm,
  onSummonAgain,
  onInspectResult,
}) => {
  const urCount = results.filter((r) => r.tier === 'UR').length;
  const ssrCount = results.filter((r) => r.tier === 'SSR').length;
  const srCount = results.filter((r) => r.tier === 'SR').length;
  const rCount = results.filter((r) => r.tier === 'R').length;
  const totalDust = results.reduce((sum, r) => sum + r.starDustGained, 0);
  const totalShards = results.reduce((sum, r) => sum + r.shardsGained, 0);

  const repeatCount: 1 | 10 = results.length > 1 ? 10 : 1;
  const repeatCost = repeatCount === 10 ? banner.tenCost : banner.singleCost;
  const canAffordRepeat = crystals >= repeatCost;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 h-[100dvh] bg-[#040612]/96 backdrop-blur-md flex flex-col items-center p-3 sm:p-5 ml:py-1.5 ml:px-3 overflow-hidden select-none"
    >
      {/* Radiant Backdrop Glow & Ambient Motes */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            highestTier === 'UR'
              ? 'radial-gradient(circle at 50% 22%, rgba(232,121,249,0.28) 0%, rgba(56,232,255,0.14) 28%, rgba(253,224,71,0.12) 48%, rgba(4,6,18,0.98) 78%)'
              : highestTier === 'SSR'
                ? 'radial-gradient(circle at 50% 24%, rgba(253,224,71,0.22) 0%, rgba(244,114,182,0.08) 38%, rgba(4,6,18,0.98) 76%)'
                : highestTier === 'SR'
                  ? 'radial-gradient(circle at 50% 24%, rgba(192,132,252,0.22) 0%, rgba(79,70,229,0.08) 40%, rgba(4,6,18,0.98) 76%)'
                  : 'radial-gradient(circle at 50% 24%, rgba(56,189,248,0.18) 0%, rgba(14,116,144,0.08) 40%, rgba(4,6,18,0.98) 76%)',
        }}
      />
      <CelebrationCanvas tier={highestTier} themeColor={banner.accentColor} />

      {/* Pinned Header + Tier Summary Chips */}
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 shrink-0 text-center mb-2 sm:mb-3 ml:mb-1 w-full max-w-5xl"
      >
        <div className="flex flex-col ml:flex-row ml:items-center ml:justify-center ml:gap-2.5">
          <h2 className="font-display text-2xl sm:text-4xl ml:text-base font-black text-white tracking-[0.22em] ml:tracking-[0.16em] text-glow-gold leading-tight">
            SUMMON RESULTS
          </h2>
          {highestTier === 'UR' && (
            <div className="text-[11px] sm:text-xs ml:text-[9px] font-black uppercase tracking-[0.28em] ml:tracking-[0.16em] text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-cyan-200 to-fuchsia-300 mt-0.5 ml:mt-0 animate-pulse">
              ❖ ALMIGHTY UR CELESTIAL SOVEREIGN SUMMONED ❖
            </div>
          )}
          {highestTier === 'SSR' && (
            <div className="text-[11px] sm:text-xs ml:text-[9px] font-black uppercase tracking-[0.28em] ml:tracking-[0.16em] text-amber-300 mt-0.5 ml:mt-0 animate-pulse">
              ★ CELESTIAL SSR RESONANCE ACHIEVED ★
            </div>
          )}
        </div>

        <div className="mt-2 ml:mt-1 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 ml:gap-1 text-[10px] sm:text-xs ml:text-[9px] font-mono font-bold">
          {urCount > 0 && (
            <span className="px-2.5 py-0.5 ml:px-1.5 ml:py-0 rounded-full bg-gradient-to-r from-amber-400/25 via-fuchsia-500/30 to-cyan-400/25 border border-white text-white shadow-[0_0_16px_rgba(232,121,249,0.85)]">
              ❖ {urCount} UR
            </span>
          )}
          {ssrCount > 0 && (
            <span className="px-2.5 py-0.5 ml:px-1.5 ml:py-0 rounded-full bg-amber-400/20 border border-amber-300/70 text-amber-200">
              ★ {ssrCount} SSR
            </span>
          )}
          {srCount > 0 && (
            <span className="px-2.5 py-0.5 ml:px-1.5 ml:py-0 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/60 text-fuchsia-200">
              ✦ {srCount} SR
            </span>
          )}
          {rCount > 0 && (
            <span className="px-2.5 py-0.5 ml:px-1.5 ml:py-0 rounded-full bg-sky-500/15 border border-sky-400/50 text-sky-200">
              {rCount} R
            </span>
          )}
          <span className="px-2.5 py-0.5 ml:px-1.5 ml:py-0 rounded-full bg-slate-900/90 border border-slate-700 text-amber-300">
            +{results.length} Starlight Tokens
          </span>
          {totalShards > 0 && (
            <span className="px-2.5 py-0.5 ml:px-1.5 ml:py-0 rounded-full bg-slate-900/90 border border-fuchsia-500/40 text-fuchsia-200">
              +{totalShards} Shards
            </span>
          )}
          {totalDust > 0 && (
            <span className="px-2.5 py-0.5 ml:px-1.5 ml:py-0 rounded-full bg-slate-900/90 border border-cyan-500/40 text-cyan-200">
              +{totalDust} Star Dust
            </span>
          )}
        </div>
      </motion.div>

      {/* Scroll-Safe Centered 3D Card-Flip Cascade Grid (Fitted 5×2 on Mobile Landscape!) */}
      <div className="relative z-10 flex-1 min-h-0 w-full flex items-center justify-center overflow-y-auto no-scrollbar py-1 ml:py-0.5">
        <div
          className={`grid gap-2.5 sm:gap-3 ml:gap-1.5 my-auto w-full [perspective:1200px] ${
            results.length === 1
              ? 'grid-cols-1 max-w-xs ml:max-w-[170px]'
              : 'grid-cols-2 sm:grid-cols-5 ml:grid-cols-5 max-w-5xl ml:max-w-[560px]'
          }`}
        >
          {results.map((res, idx) => {
            const role =
              res.kind === 'HERO'
                ? HERO_MAP[res.id]?.role
                : res.kind === 'RELIC'
                  ? RELIC_MAP[res.id]?.preferredRole
                  : undefined;
            const sub =
              res.kind === 'HERO'
                ? HERO_MAP[res.id]?.title
                : res.kind === 'PET'
                  ? PET_MAP[res.id]?.title
                  : `${RELIC_MAP[res.id]?.preferredRole ?? ''} Relic`;
            const flipDelay = idx * 0.075;
            return (
              <motion.div
                key={`${res.id}_${idx}`}
                initial={{ opacity: 0, rotateY: 112, scale: 0.72, y: 26 }}
                animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: res.tier === 'SSR' ? 230 : 310,
                  damping: 20,
                  delay: flipDelay,
                }}
                whileHover={{ y: -4, scale: 1.03 }}
                onClick={() => onInspectResult(res)}
                className="relative cursor-pointer group"
              >
                {/* Rarity Landing Pulse Ring for UR, SSR & SR */}
                {(res.tier === 'UR' || res.tier === 'SSR' || res.tier === 'SR') && (
                  <motion.div
                    initial={{ opacity: 0.95, scale: 0.7 }}
                    animate={{ opacity: 0, scale: res.tier === 'UR' ? 1.65 : 1.45 }}
                    transition={{ delay: flipDelay + 0.12, duration: 0.72, ease: 'easeOut' }}
                    className="pointer-events-none absolute -inset-2 ml:-inset-1 rounded-2xl border-2"
                    style={{
                      borderColor:
                        res.tier === 'UR'
                          ? '#ffffff'
                          : res.tier === 'SSR'
                            ? '#fde047'
                            : '#c084fc',
                      boxShadow:
                        res.tier === 'UR'
                          ? '0 0 46px rgba(232,121,249,0.95), 0 0 26px rgba(253,224,71,0.9)'
                          : res.tier === 'SSR'
                            ? '0 0 36px rgba(253,224,71,0.85)'
                            : '0 0 24px rgba(192,132,252,0.75)',
                    }}
                  />
                )}
                <CollectibleCard
                  kind={res.kind}
                  id={res.id}
                  src={res.assetCard}
                  name={res.name}
                  subtitle={results.length === 1 ? sub : undefined}
                  tier={res.tier}
                  role={role}
                  isNew={res.isNew}
                  compact={results.length > 1}
                  interactive={false}
                  footerExtra={
                    !res.isNew ? (
                      <div
                        className={`text-[10px] ml:text-[8px] font-mono font-bold leading-tight truncate ${
                          res.isMaxConstellationSurplus ? 'text-amber-300' : 'text-fuchsia-200'
                        }`}
                      >
                        {res.kind === 'PET' && res.petNewRank ? `R${res.petNewRank} • ` : ''}
                        {res.isMaxConstellationSurplus
                          ? `C6 2× • +${res.starDustGained} Dust`
                          : `${res.shardsGained > 0 ? `+${res.shardsGained}S • ` : ''}+${res.starDustGained} Dust`}
                      </div>
                    ) : undefined
                  }
                />
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Pinned Bottom Action Bar: Hint + Confirm + Instant Summon Again */}
      <div className="relative z-10 shrink-0 flex flex-col items-center pt-1.5 ml:pt-1">
        <div className="ls-hide text-[10px] text-slate-400 tracking-wider uppercase mb-2">
          Tap any card to view full showcase
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: Math.min(0.65, results.length * 0.06) }}
          className="flex flex-wrap items-center justify-center gap-3 ml:gap-2"
        >
          <button
            onClick={onConfirm}
            className="rpg-blade px-8 py-3 ml:px-5 ml:py-1.5 text-white font-display font-black text-xs sm:text-sm ml:text-[11px] uppercase tracking-[0.2em]"
          >
            Confirm
          </button>
          <button
            disabled={!canAffordRepeat}
            onClick={() => onSummonAgain(repeatCount)}
            className={`px-7 py-3 ml:px-4 ml:py-1.5 font-display font-black text-xs sm:text-sm ml:text-[11px] uppercase tracking-[0.16em] flex items-center gap-2 ml:gap-1.5 ${
              canAffordRepeat
                ? 'rpg-battle-cta text-slate-950'
                : 'rounded-xl bg-slate-900/80 border border-slate-700 text-slate-500 cursor-not-allowed'
            }`}
          >
            <GameIcon name="summon" className="w-4 h-4 sm:w-5 sm:h-5 ml:w-3.5 ml:h-3.5" />
            <span>
              Summon {repeatCount}× Again ({repeatCost.toLocaleString()})
            </span>
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
};
