import React, { useId, useState } from 'react';
import { MATERIAL_META } from '../data/materials';
import type { EquipmentRarity, EquipmentSlot, MaterialKey } from '../types/game';

export type GameIconName =
  | 'battle'
  | 'heroes'
  | 'summon'
  | 'codex'
  | 'forge'
  | 'worldmap'
  | 'crystal'
  | 'gold'
  | 'relic'
  | 'supply'
  | 'shop'
  | 'reward_chest'
  | 'star_dust'
  | 'dungeon_ticket';

interface GameIconProps {
  name: GameIconName;
  className?: string;
  alt?: string;
}

/**
 * Renders Starlight Chasers' bespoke generated RPG menu icons (`/assets/icons/icon_<name>.webp`)
 * with safe fallback if an asset is still loading or newly introduced.
 */
export const GameIcon: React.FC<GameIconProps> = ({ name, className = 'w-6 h-6', alt = '' }) => {
  const [failed, setFailed] = useState(false);
  const primarySrc =
    name === 'star_dust'
      ? '/assets/icons/mat_star_dust.webp'
      : `/assets/icons/icon_${name}.webp`;
  const src =
    failed && (name === 'shop' || name === 'reward_chest')
      ? '/assets/icons/icon_supply.webp'
      : failed && name === 'dungeon_ticket'
        ? '/assets/icons/icon_battle.webp'
        : failed && name === 'star_dust'
          ? '/assets/icons/icon_crystal.webp'
          : primarySrc;
  return (
    <img
      src={src}
      alt={alt || name}
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={`object-contain shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] ${className}`}
      draggable={false}
    />
  );
};

interface MaterialIconProps {
  material: MaterialKey;
  className?: string;
}

/**
 * Renders hand-painted RPG material icons (4 Faction Essences, Starlight Core, Star-Iron Ingot,
 * Astral Anvil Core, Relic Fragments, etc.) with automatic fallback to core menu icons.
 */
export const MaterialIcon: React.FC<MaterialIconProps> = ({ material, className = 'w-6 h-6' }) => {
  const meta = MATERIAL_META[material];
  const [failed, setFailed] = useState(false);
  const svgUid = useId().replace(/:/g, '');

  // Bespoke golden-cyan Starlight Sweep Ticket vector emblem (zero external asset 404s, distinct from purple Rift Ticket)
  if (material === 'sweepTickets') {
    const bgId = `swp_bg_${svgUid}`;
    const rimId = `swp_rim_${svgUid}`;
    const boltId = `swp_bolt_${svgUid}`;
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        aria-label={meta.name}
        className={`shrink-0 drop-shadow-[0_2px_6px_rgba(56,232,255,0.55)] ${className}`}
      >
        <defs>
          <linearGradient id={bgId} x1="6" y1="8" x2="42" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f2942" />
            <stop offset="50%" stopColor="#134e6f" />
            <stop offset="100%" stopColor="#0b1b34" />
          </linearGradient>
          <linearGradient id={rimId} x1="4" y1="8" x2="44" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="50%" stopColor="#38e8ff" />
            <stop offset="100%" stopColor="#f5c84c" />
          </linearGradient>
          <linearGradient id={boltId} x1="14" y1="16" x2="34" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#38e8ff" />
          </linearGradient>
        </defs>
        <g transform="rotate(-12 24 24)">
          <path
            d="M7 13.5C7 11.84 8.34 10.5 10 10.5H38C39.66 10.5 41 11.84 41 13.5V19.5C38.79 19.5 37 21.29 37 23.5C37 25.71 38.79 27.5 41 27.5V34.5C41 36.16 39.66 37.5 38 37.5H10C8.34 37.5 7 36.16 7 34.5V27.5C9.21 27.5 11 25.71 11 23.5C11 21.29 9.21 19.5 7 19.5V13.5Z"
            fill={`url(#${bgId})`}
            stroke={`url(#${rimId})`}
            strokeWidth="2.4"
          />
          <line
            x1="15.5"
            y1="14"
            x2="15.5"
            y2="34"
            stroke="#38e8ff"
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeDasharray="2.5 2.5"
          />
          {/* Fast-Forward Double Chevrons */}
          <path
            d="M20.5 18L26.5 24L20.5 30M27.5 18L33.5 24L27.5 30"
            stroke={`url(#${boltId})`}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Star Sparkle Accent */}
          <path
            d="M11.5 15.5L12.3 17.5L14.3 18.3L12.3 19.1L11.5 21.1L10.7 19.1L8.7 18.3L10.7 17.5L11.5 15.5Z"
            fill="#fde047"
          />
        </g>
      </svg>
    );
  }

  if (failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg border ${className}`}
        style={{
          borderColor: `${meta.color}88`,
          background: `radial-gradient(circle, ${meta.color}40 0%, rgba(8,12,26,0.9) 75%)`,
          boxShadow: `0 0 10px ${meta.color}44`,
        }}
      >
        <GameIcon name={meta.fallbackIcon} className="w-[82%] h-[82%]" alt={meta.name} />
      </span>
    );
  }

  return (
    <img
      src={meta.iconAsset}
      alt={meta.name}
      onError={() => setFailed(true)}
      className={`object-contain shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)] ${className}`}
      draggable={false}
    />
  );
};

const EQUIP_ICON_FALLBACK: Record<EquipmentSlot, string> = {
  WEAPON: '/assets/icons/equip_weapon.webp',
  ARMOR: '/assets/icons/equip_armor.webp',
  ACCESSORY: '/assets/icons/equip_accessory.webp',
  EMBLEM: '/assets/icons/equip_boot.webp',
};

const EQUIP_SLOT_FILE: Record<EquipmentSlot, string> = {
  WEAPON: 'weapon',
  ARMOR: 'armor',
  ACCESSORY: 'accessory',
  EMBLEM: 'emblem',
};

interface EquipIconProps {
  slot: EquipmentSlot;
  rarity?: EquipmentRarity;
  className?: string;
  alt?: string;
}

/**
 * Renders Starlight Chasers' tiered hand-painted transparent RPG equipment icons
 * (16 distinct visuals across Weapon, Armor, Accessory & Emblem × Common / Rare / Epic / Legendary).
 */
export const EquipIcon: React.FC<EquipIconProps> = ({
  slot,
  rarity,
  className = 'w-7 h-7',
  alt,
}) => {
  const tierSlug = (rarity ?? 'COMMON').toLowerCase();
  const primarySrc = `/assets/icons/equip_${EQUIP_SLOT_FILE[slot]}_${tierSlug}.webp`;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = failedSrc === primarySrc ? EQUIP_ICON_FALLBACK[slot] : primarySrc;

  return (
    <img
      src={src}
      alt={alt || (rarity ? `${rarity} ${slot}` : slot)}
      onError={() => {
        if (failedSrc !== primarySrc) setFailedSrc(primarySrc);
      }}
      className={`object-contain shrink-0 drop-shadow-[0_3px_8px_rgba(0,0,0,0.75)] ${className}`}
      draggable={false}
    />
  );
};
