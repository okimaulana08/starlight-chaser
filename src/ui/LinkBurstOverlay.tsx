import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Zap } from 'lucide-react';
import { useCombatStore } from '../store/useCombatStore';
import { ArtImage } from './ArtImage';

const BURST_MOTES = [
  { x: -160, y: -38, size: 5, color: '#fde047', delay: 0.02 },
  { x: 170, y: -32, size: 5, color: '#38e8ff', delay: 0.04 },
  { x: -115, y: 42, size: 4, color: '#ffffff', delay: 0.06 },
  { x: 120, y: 38, size: 4, color: '#f0abfc', delay: 0.05 },
  { x: -220, y: 8, size: 3.5, color: '#fde047', delay: 0.08 },
  { x: 225, y: -6, size: 3.5, color: '#38e8ff', delay: 0.07 },
  { x: -55, y: -50, size: 3, color: '#ffffff', delay: 0.03 },
  { x: 60, y: 48, size: 3, color: '#fde047', delay: 0.04 },
];

/**
 * Theatrical Anime Dual-Hero Resonance Cut-In Banner when two different Chasers
 * chain Ultimates within the 5.5s Resonance Link Window ("STARLIGHT LINK BURST!").
 * Uses soft alpha-feathered dual portraits + celestial astrolabe & starflare core
 * (zero harsh diagonal bar or clipped seams).
 */
export const LinkBurstOverlay: React.FC = () => {
  const burst = useCombatStore((s) => s.activeLinkBurst);

  return (
    <AnimatePresence>
      {burst && (
        <motion.div
          key={burst.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="pointer-events-none fixed inset-0 z-[45] flex items-center justify-center overflow-hidden select-none"
        >
          {/* Radiant Edge Energy Flash */}
          <motion.div
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 0.25 }}
            transition={{ duration: 0.55 }}
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 90% 45% at 50% 50%, rgba(253,224,71,0.18) 0%, transparent 65%), linear-gradient(90deg, ${burst.heroAColor}3d 0%, transparent 42%, transparent 58%, ${burst.heroBColor}3d 100%)`,
            }}
          />

          {/* Celestial Dual-Hero Resonance Ribbon */}
          <motion.div
            initial={{ scaleY: 0.15, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            exit={{ scaleY: 0.08, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="relative w-full h-36 sm:h-48 ml:h-36 overflow-hidden shadow-[0_0_70px_rgba(56,232,255,0.35)] bg-[#050817]/94"
          >
            {/* Tapered Top & Bottom Prismatic Starlight Rims */}
            <div
              className="pointer-events-none absolute top-0 inset-x-0 h-[2px] z-30"
              style={{
                background: `linear-gradient(90deg, transparent 2%, ${burst.heroAColor} 22%, #fde047 44%, #ffffff 50%, #38e8ff 56%, ${burst.heroBColor} 78%, transparent 98%)`,
                boxShadow: '0 0 18px rgba(253,224,71,0.85)',
              }}
            />
            <div
              className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] z-30"
              style={{
                background: `linear-gradient(90deg, transparent 2%, ${burst.heroAColor} 22%, #38e8ff 44%, #ffffff 50%, #fde047 56%, ${burst.heroBColor} 78%, transparent 98%)`,
                boxShadow: '0 0 18px rgba(56,232,255,0.85)',
              }}
            />

            {/* Left Hero Soft-Feathered Panel (Seamless Blend into Center Aurora) */}
            <motion.div
              initial={{ x: -72, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-[52%] overflow-hidden"
              style={{
                WebkitMaskImage:
                  'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 54%, rgba(0,0,0,0) 100%)',
                maskImage:
                  'linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 54%, rgba(0,0,0,0) 100%)',
                background: `radial-gradient(circle at 26% 50%, ${burst.heroAColor}55 0%, rgba(8,12,28,0.94) 72%)`,
              }}
            >
              <ArtImage
                kind="HERO"
                id={burst.heroAId}
                src={burst.heroACard}
                alt={burst.heroAName}
                className="w-full h-full object-cover object-top opacity-85 scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(90deg, ${burst.heroAColor}22 0%, rgba(5,8,22,0.55) 68%, rgba(5,8,22,0.95) 100%)`,
                }}
              />
            </motion.div>

            {/* Right Hero Soft-Feathered Panel (Seamless Blend into Center Aurora) */}
            <motion.div
              initial={{ x: 72, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 w-[52%] overflow-hidden"
              style={{
                WebkitMaskImage:
                  'linear-gradient(270deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 54%, rgba(0,0,0,0) 100%)',
                maskImage:
                  'linear-gradient(270deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 54%, rgba(0,0,0,0) 100%)',
                background: `radial-gradient(circle at 74% 50%, ${burst.heroBColor}55 0%, rgba(8,12,28,0.94) 72%)`,
              }}
            >
              <ArtImage
                kind="HERO"
                id={burst.heroBId}
                src={burst.heroBCard}
                alt={burst.heroBName}
                className="w-full h-full object-cover object-top opacity-85 scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `linear-gradient(270deg, ${burst.heroBColor}22 0%, rgba(5,8,22,0.55) 68%, rgba(5,8,22,0.95) 100%)`,
                }}
              />
            </motion.div>

            {/* Ethereal Central Starlight Convergence Bloom + Rotating Astrolabe Ring + Anamorphic Lens Flare */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 46% 95% at 50% 50%, rgba(255,255,255,0.22) 0%, rgba(253,224,71,0.22) 22%, rgba(56,232,255,0.16) 46%, transparent 76%)',
              }}
            />

            {/* Gossamer Rotating Celestial Resonance Seal */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <motion.svg
                viewBox="0 0 220 220"
                initial={{ scale: 0.5, rotate: -30, opacity: 0 }}
                animate={{ scale: 1.08, rotate: 28, opacity: 0.72 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className="w-48 h-48 sm:w-64 sm:h-64 ml:w-44 ml:h-44"
              >
                <defs>
                  <linearGradient id="linkRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fde047" />
                    <stop offset="50%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#38e8ff" />
                  </linearGradient>
                </defs>
                <circle
                  cx="110"
                  cy="110"
                  r="86"
                  fill="none"
                  stroke="url(#linkRingGrad)"
                  strokeWidth="1.2"
                  strokeDasharray="10 8"
                  opacity="0.7"
                />
                <circle
                  cx="110"
                  cy="110"
                  r="64"
                  fill="none"
                  stroke="url(#linkRingGrad)"
                  strokeWidth="0.9"
                  opacity="0.55"
                />
                {/* Soft 4-Point Celestial Starburst Diamond */}
                <path
                  d="M110 20 L116 104 L200 110 L116 116 L110 200 L104 116 L20 110 L104 104 Z"
                  fill="url(#linkRingGrad)"
                  opacity="0.22"
                />
              </motion.svg>

              {/* Sleek Horizontal Anamorphic Starlight Flare */}
              <motion.div
                initial={{ scaleX: 0.15, opacity: 0.95 }}
                animate={{ scaleX: 1.15, opacity: 0.55 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="absolute w-[82%] max-w-2xl h-[3px] rounded-full blur-[1px]"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(56,232,255,0.65) 26%, rgba(255,255,255,0.95) 50%, rgba(253,224,71,0.65) 74%, transparent 100%)',
                }}
              />

              {/* Outward-Bursting Starlight Motes */}
              {BURST_MOTES.map((m, idx) => (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                  animate={{ x: m.x, y: m.y, scale: [0, 1.3, 0.5], opacity: [1, 0.95, 0] }}
                  transition={{ duration: 0.72, delay: m.delay, ease: 'easeOut' }}
                  className="absolute rounded-full"
                  style={{
                    width: m.size,
                    height: m.size,
                    background: m.color,
                    boxShadow: `0 0 12px ${m.color}`,
                  }}
                />
              ))}
            </div>

            {/* Center Emblem & Clash Title */}
            <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-4 text-center">
              <motion.div
                initial={{ scale: 1.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                className="flex items-center gap-2 px-3.5 py-0.5 ml:px-2.5 ml:py-0 rounded-full bg-slate-950/90 border border-amber-300/80 text-[10px] sm:text-xs ml:text-[9.5px] font-display font-black uppercase tracking-[0.28em] ml:tracking-[0.2em] text-amber-200 shadow-[0_0_22px_rgba(253,224,71,0.75)]"
              >
                <Sparkles className="w-3.5 h-3.5 ml:w-3 ml:h-3 text-amber-300" />
                <span>
                  {burst.duoTitle ? `💞 FATED DUO • ${burst.heroAName} × ${burst.heroBName}` : `${burst.heroAName} × ${burst.heroBName}`}
                </span>
                <Sparkles className="w-3.5 h-3.5 ml:w-3 ml:h-3 text-cyan-300" />
              </motion.div>

              <motion.div
                initial={{ scale: 1.65, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 22, delay: 0.04 }}
                className="font-display text-2xl sm:text-5xl ml:text-2xl font-black uppercase tracking-[0.16em] text-white mt-1 ml:mt-0.5"
                style={{
                  textShadow:
                    '0 0 24px rgba(253,224,71,0.95), 0 0 46px rgba(56,232,255,0.8), 0 4px 14px rgba(0,0,0,0.95)',
                }}
              >
                {burst.duoTitle ? burst.duoTitle.toUpperCase() : 'STARLIGHT LINK BURST!'}
              </motion.div>

              <div className="mt-1.5 ml:mt-1 flex items-center gap-2.5 ml:gap-1.5 px-3 py-0.5 ml:px-2.5 rounded-full bg-slate-950/85 border border-cyan-300/60 text-[10px] sm:text-xs ml:text-[9.5px] font-mono font-black text-cyan-200">
                <span className="text-amber-300 flex items-center gap-1">
                  <Zap className="w-3 h-3 ml:w-2.5 ml:h-2.5 fill-amber-300" />
                  {burst.duoBonusLabel ?? '+35% RESONANCE NOVA'}
                </span>
                <span className="text-slate-500">•</span>
                <span>+{burst.breakDamage} BREAK</span>
                <span className="text-slate-500">•</span>
                <span className="text-emerald-300">+1.5 SP</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
