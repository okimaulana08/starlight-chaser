import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export type LobbyAtmosphereMode = 'STARLIGHT' | 'PETALS' | 'EMBERS' | 'FROST' | 'SUNBEAMS';

interface StarlightBackdropProps {
  variant?: 'LOBBY' | 'SUMMON' | 'FORGE' | 'CODEX';
  accentColor?: string;
  /** Optional custom painted environment asset (e.g. dynamic Chapter Lobby backdrop!) */
  bgAsset?: string;
  /** Optional [primary, secondary] hex particle colors matching the selected Chapter biome */
  moteColors?: [string, string];
  /** Biome-specific atmospheric weather overlay (shooting stars, drifting petals, magma embers, frost, sunbeams) */
  atmosphereMode?: LobbyAtmosphereMode;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (Number.isNaN(num)) return `rgba(253, 224, 71, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Full-bleed living celestial world backdrop:
 * - In LOBBY mode, supports seamless cross-fading between the flagship Aurelia Bastion sky terrace
 *   (`bg_lobby_aurelia.webp`) and any dynamic Chapter environment with biome-matched floating embers!
 * - In SUMMON / FORGE / CODEX modes, blends a tinted atmospheric backdrop with constellation rings.
 */
export const StarlightBackdrop: React.FC<StarlightBackdropProps> = ({
  variant = 'LOBBY',
  accentColor = '#f5c84c',
  bgAsset = '/assets/environments/bg_lobby_aurelia.webp',
  moteColors = ['#fde047', '#7dd3fc'],
  atmosphereMode = 'STARLIGHT',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failedAssets, setFailedAssets] = useState<Record<string, boolean>>({});
  const effectiveSrc = failedAssets[bgAsset]
    ? '/assets/environments/bg_lobby_aurelia.webp'
    : bgAsset;
  const customBgReady = !failedAssets[effectiveSrc];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const motes = Array.from({ length: 68 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: atmosphereMode === 'PETALS' ? 2.4 + Math.random() * 3.4 : 0.9 + Math.random() * 2.6,
      vy:
        atmosphereMode === 'FROST'
          ? 14 + Math.random() * 26
          : atmosphereMode === 'PETALS'
            ? 12 + Math.random() * 20
            : atmosphereMode === 'EMBERS'
              ? -(28 + Math.random() * 48)
              : -(12 + Math.random() * 26),
      vx:
        atmosphereMode === 'PETALS'
          ? 18 + Math.random() * 28
          : atmosphereMode === 'FROST'
            ? (Math.random() - 0.5) * 18
            : (Math.random() - 0.5) * 14,
      alpha: 0.28 + Math.random() * 0.72,
      twinkle: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpd: (Math.random() - 0.5) * 2.4,
      isGold: Math.random() > 0.35,
    }));

    const shootingStars: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      len: number;
      life: number;
      maxLife: number;
    }> = [];
    let nextMeteorTimer = 1.6 + Math.random() * 2.4;

    let last = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, width, height);

      // If no painted BG image loaded, paint deep celestial sky gradient fallback
      if (!customBgReady) {
        const sky = ctx.createLinearGradient(0, 0, width * 0.45, height);
        sky.addColorStop(0, '#0a1230');
        sky.addColorStop(0.5, '#132352');
        sky.addColorStop(1, '#090b1a');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, height);
      }

      // Soft colored atmospheric aura matching current Hero / Banner accent
      const glowX = variant === 'LOBBY' ? width * 0.32 : width * 0.5;
      const glowY = variant === 'LOBBY' ? height * 0.4 : height * 0.38;
      const rad = ctx.createRadialGradient(
        glowX,
        glowY,
        10,
        glowX,
        glowY,
        Math.max(width, height) * 0.55,
      );
      rad.addColorStop(0, `${accentColor}${variant === 'LOBBY' ? '22' : '38'}`);
      rad.addColorStop(0.45, 'rgba(56, 232, 255, 0.09)');
      rad.addColorStop(1, 'rgba(5, 7, 18, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, height);

      // Sunbeam shafts for sunlit Solaris / Aurelia sky scenes
      if (variant === 'LOBBY' && atmosphereMode === 'SUNBEAMS') {
        ctx.save();
        for (let b = 0; b < 3; b++) {
          const bx = width * (0.14 + b * 0.24) + Math.sin(t * 0.35 + b) * 28;
          const grad = ctx.createLinearGradient(bx, 0, bx + 180, height * 0.85);
          grad.addColorStop(0, `rgba(254, 240, 138, ${0.09 + 0.03 * Math.sin(t + b)})`);
          grad.addColorStop(0.6, 'rgba(253, 224, 71, 0.03)');
          grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(bx - 36, 0);
          ctx.lineTo(bx + 54, 0);
          ctx.lineTo(bx + 260, height * 0.9);
          ctx.lineTo(bx + 110, height * 0.9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Faint rotating Celestial Astrolabe Rings
      ctx.save();
      ctx.translate(glowX, glowY);
      ctx.rotate(t * 0.04);
      ctx.strokeStyle =
        variant === 'LOBBY' ? 'rgba(253, 224, 71, 0.14)' : 'rgba(245, 200, 76, 0.18)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([12, 18]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(width, height) * 0.34, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-t * 0.08);
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.12)';
      ctx.setLineDash([6, 22]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(width, height) * 0.46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Periodic Shooting Stars in Starlight & Sunbeam Lobby skies
      if (variant === 'LOBBY' && (atmosphereMode === 'STARLIGHT' || atmosphereMode === 'SUNBEAMS')) {
        nextMeteorTimer -= dt;
        if (nextMeteorTimer <= 0) {
          nextMeteorTimer = 3.2 + Math.random() * 4.5;
          shootingStars.push({
            x: width * (0.18 + Math.random() * 0.68),
            y: height * (0.04 + Math.random() * 0.28),
            vx: -(360 + Math.random() * 240),
            vy: 150 + Math.random() * 120,
            len: 65 + Math.random() * 65,
            life: 0.72,
            maxLife: 0.72,
          });
        }
        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const s = shootingStars[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt;
          if (s.life <= 0) {
            shootingStars.splice(i, 1);
            continue;
          }
          const ratio = s.life / s.maxLife;
          const tailX = s.x - (s.vx / 480) * s.len;
          const tailY = s.y - (s.vy / 480) * s.len;
          const g = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
          g.addColorStop(0, `rgba(255,255,255,${0.85 * ratio})`);
          g.addColorStop(0.4, hexToRgba(moteColors[1], 0.55 * ratio));
          g.addColorStop(1, 'rgba(56,232,255,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
        }
      }

      // Biome-specific Dynamic Atmospheric Motes (Petals, Frost, Embers, Starlight)
      for (const m of motes) {
        m.y += m.vy * dt;
        m.x += (m.vx + Math.sin(t * 1.4 + m.twinkle) * (atmosphereMode === 'PETALS' ? 18 : 8)) * dt;
        m.rot += m.rotSpd * dt;

        if (m.vy < 0 && m.y < -18) {
          m.y = height + 16;
          m.x = Math.random() * width;
        } else if (m.vy > 0 && m.y > height + 18) {
          m.y = -16;
          m.x = Math.random() * width;
        }
        if (m.x > width + 20) m.x = -16;
        if (m.x < -20) m.x = width + 16;

        const pulse = 0.55 + 0.45 * Math.sin(t * 2.8 + m.twinkle);
        const a = m.alpha * pulse;
        const fill = m.isGold
          ? hexToRgba(moteColors[0], a)
          : hexToRgba(moteColors[1], a);

        if (atmosphereMode === 'PETALS') {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.rot);
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.ellipse(0, 0, m.r * 1.35, m.r * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (atmosphereMode === 'FROST') {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.rot * 0.5);
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(0, -m.r * 1.3);
          ctx.lineTo(m.r * 0.85, 0);
          ctx.lineTo(0, m.r * 1.3);
          ctx.lineTo(-m.r * 0.85, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
    };
  }, [variant, accentColor, customBgReady, moteColors[0], moteColors[1], atmosphereMode]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060916]">
      {/* Real Painted World Backdrop (Cross-Fades Smoothly Across Lobby Chapters!) */}
      <AnimatePresence mode="sync">
        {customBgReady && (
          <motion.img
            key={effectiveSrc}
            src={effectiveSrc}
            alt=""
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: variant === 'LOBBY' ? 0.9 : variant === 'SUMMON' ? 0.4 : 0.3, scale: variant === 'LOBBY' ? 1.02 : 1.05 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            onError={() => setFailedAssets((prev) => ({ ...prev, [effectiveSrc]: true }))}
            className={`absolute inset-0 w-full h-full object-cover object-center ${
              variant === 'LOBBY'
                ? ''
                : variant === 'SUMMON'
                  ? 'blur-[2px] saturate-125'
                  : 'blur-[3px]'
            }`}
          />
        )}
      </AnimatePresence>

      {/* Atmospheric Readability Veil (subtle in Lobby so sky shines, deeper in menus) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            variant === 'LOBBY'
              ? 'linear-gradient(95deg, rgba(6,9,22,0.52) 0%, rgba(6,9,22,0.14) 48%, rgba(6,9,22,0.68) 100%), radial-gradient(ellipse at center, transparent 42%, rgba(4,6,16,0.62) 100%)'
              : variant === 'SUMMON'
                ? 'radial-gradient(circle at 42% 38%, rgba(28,16,66,0.45), rgba(5,7,18,0.86) 78%)'
                : 'linear-gradient(180deg, rgba(7,10,24,0.72) 0%, rgba(5,7,18,0.88) 100%)',
        }}
      />

      {/* Animated Starlight Motes & Celestial Rings Overlay */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
};
