import React, { useState } from 'react';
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
