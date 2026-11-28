import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Flame,
  Medal,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import {
  COLOSSEUM_BASE_RATING,
  COLOSSEUM_SHOP_OFFERS,
  COLOSSEUM_TIERS,
  encodeColosseumStageId,
  generateColosseumOpponents,
  getColosseumTierForRating,
  type ColosseumOpponent,
} from '../data/colosseum';
import { getCurrentWeekKey } from '../data/commissions';
import { HERO_MAP } from '../data/heroes';
import { audioManager } from '../engine/AudioManager';
import { usePlayerStore } from '../store/usePlayerStore';
import { ArtImage } from './ArtImage';
import { EquipIcon, GameIcon, MaterialIcon } from './GameIcon';
import { RewardItemStrip } from './RewardItemTile';
import { CornerFiligree, RpgButton, RpgProgressBar } from './RpgKit';
import { RarityCrest } from './RoleBadge';

interface ColosseumTabProps {
  squadPower: number;
  onOpenPartyModal: () => void;
  onDeployColosseum: (stageId: string) => void;
  onNotify: (text: string, ok?: boolean) => void;
}

export const ColosseumTab: React.FC<ColosseumTabProps> = ({
  squadPower,
  onOpenPartyModal,
  onDeployColosseum,
  onNotify,
}) => {
  const player = usePlayerStore();
  const [rightTab, setRightTab] = useState<'TIERS' | 'SHOP'>('TIERS');

  const weekKey = getCurrentWeekKey();
  const sameWeek = player.colosseumWeekKey === weekKey;
  const rating = sameWeek
    ? (player.colosseumRating ?? COLOSSEUM_BASE_RATING)
    : COLOSSEUM_BASE_RATING;
  const wins = sameWeek ? (player.colosseumWins ?? 0) : 0;
  const losses = sameWeek ? (player.colosseumLosses ?? 0) : 0;
  const streak = sameWeek ? (player.colosseumStreak ?? 0) : 0;
  const claimedTiers = sameWeek ? (player.colosseumClaimedTiers ?? []) : [];
  const arenaCoins = player.colosseumCoins ?? 0;
  const defenseIdx = player.colosseumDefensePresetIndex ?? 0;
  const refreshSeed = player.colosseumRefreshSeed ?? 1;
  const shopPurchases =
    player.colosseumShopWeekKey === weekKey ? (player.colosseumShopPurchases ?? {}) : {};

  const tickets = player.getColosseumTicketsLeft();
  const currentTier = getColosseumTierForRating(rating);
  const nextTier = COLOSSEUM_TIERS.find((t) => t.minRating > rating) ?? null;

  const opponents = useMemo(
    () => generateColosseumOpponents(rating, squadPower, refreshSeed),
    [rating, squadPower, refreshSeed],
  );

  const claimableTiersCount = COLOSSEUM_TIERS.filter(
    (t) => rating >= t.minRating && !claimedTiers.includes(t.id),
  ).length;

  const handleChallenge = (opp: ColosseumOpponent) => {
    if (tickets.left <= 0) {
      audioManager.playSfx('button');
      onNotify('All 5/5 daily Colosseum Tickets used! Return tomorrow for fresh matches.', false);
      return;
    }
    audioManager.playSfx('button');
    onDeployColosseum(encodeColosseumStageId(opp));
  };

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 pb-6">
      {/* LEFT (7 cols): Arena Status Banner + 3 Selectable 4v4 Rival Matchups */}
      <div className="lg:col-span-7 space-y-3.5">
        {/* League & Standing Header Card */}
        <div
          className="relative rpg-panel p-4 overflow-hidden"
          style={{ borderColor: `${currentTier.color}70` }}
        >
          <CornerFiligree color={currentTier.color} size={10} opacity={0.75} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-14 h-14 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0"
                style={{
                  borderColor: currentTier.color,
                  background: `radial-gradient(circle, ${currentTier.color}30 0%, rgba(7,10,24,0.96) 78%)`,
                  boxShadow: `0 0 22px ${currentTier.color}38`,
                }}
              >
                <Trophy className="w-6 h-6" style={{ color: currentTier.color }} />
                <span
                  className="text-[8px] font-display font-black uppercase tracking-wider mt-0.5"
                  style={{ color: currentTier.color }}
                >
                  {currentTier.badgeText}
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-display font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                  <span>SEASON {weekKey}</span>
                  {streak >= 2 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-orange-500/20 border border-orange-400/60 text-orange-200 inline-flex items-center gap-0.5 text-[9px]">
                      <Flame className="w-2.5 h-2.5" /> {streak} Win Streak
                    </span>
                  )}
                </div>
                <h2 className="font-display text-lg sm:text-xl font-black text-white leading-tight">
                  {currentTier.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono mt-0.5">
                  <span className="font-black text-amber-300">
                    {rating.toLocaleString()} PTS
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-emerald-300 font-bold">{wins}W</span>
                  <span className="text-rose-300 font-bold">{losses}L</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-cyan-300 font-bold">
                    PWR {squadPower.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/85 border border-amber-400/45 flex items-center gap-1.5">
                <Medal className="w-4 h-4 text-amber-300" />
                <div>
                  <div className="text-[8px] uppercase font-bold text-slate-400 leading-none">
                    Arena Coins
                  </div>
                  <div className="text-xs font-mono font-black text-amber-200 leading-tight">
                    {arenaCoins.toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-xl bg-slate-950/85 border border-cyan-400/45 flex items-center gap-1.5">
                <Swords className="w-4 h-4 text-cyan-300" />
                <div>
                  <div className="text-[8px] uppercase font-bold text-slate-400 leading-none">
                    Daily Tickets
                  </div>
                  <div
                    className={`text-xs font-mono font-black leading-tight ${
                      tickets.left > 0 ? 'text-cyan-200' : 'text-rose-300'
                    }`}
                  >
                    {tickets.left}/{tickets.max}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Progress to Next Tier */}
          {nextTier && (
            <div className="mt-3 pt-2.5 border-t border-white/10 space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-300 font-bold">
                  Next Promotion:{' '}
                  <strong style={{ color: nextTier.color }}>{nextTier.name}</strong>
                </span>
                <span className="font-mono text-amber-200 font-bold">
                  {rating.toLocaleString()} / {nextTier.minRating.toLocaleString()} PTS
                </span>
              </div>
              <RpgProgressBar
                value={Math.max(0, rating - currentTier.minRating)}
                max={Math.max(1, nextTier.minRating - currentTier.minRating)}
                heightClass="h-1.5"
                gradient={`linear-gradient(90deg, ${currentTier.color}, ${nextTier.color})`}
              />
            </div>
          )}

          {/* Defense Squad & Attack Squad Bar */}
          <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-display font-black uppercase tracking-wider text-slate-300 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-cyan-300" /> Defense Preset:
              </span>
              {player.partyPresets.map((pr, idx) => {
                const i = idx as 0 | 1 | 2;
                const active = defenseIdx === i;
                return (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      audioManager.playSfx('button');
                      player.setColosseumDefensePreset(i);
                      onNotify(`Colosseum Defense Squad set to P${i + 1} (${pr.name})!`, true);
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-display font-black uppercase border transition ${
                      active
                        ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-cyan-400/60'
                    }`}
                  >
                    P{i + 1} {pr.name}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                onOpenPartyModal();
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-200 hover:bg-amber-500/25 text-[10px] font-display font-black uppercase flex items-center gap-1 transition"
            >
              <Users className="w-3 h-3" /> Edit Attack Squad
            </button>
          </div>
        </div>

        {/* Selectable 4v4 Rival Matchup Board */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="text-xs font-display font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
              <Swords className="w-4 h-4" /> Select 4v4 Colosseum Challenger
            </div>
            <button
              type="button"
              onClick={() => {
                audioManager.playSfx('button');
                player.refreshColosseumRivals();
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-cyan-400/45 text-cyan-200 hover:border-cyan-300 text-[10px] font-display font-black uppercase flex items-center gap-1 transition"
            >
              <RefreshCw className="w-3 h-3" /> Refresh Rivals
            </button>
          </div>

          <div className="space-y-2.5">
            {opponents.map((opp) => {
              const rivalTier = getColosseumTierForRating(opp.rating);
              const leaderDef = HERO_MAP[opp.squadIds[0]];
              const diffColor =
                opp.difficultyTag === 'CHALLENGER'
                  ? '#34d399'
                  : opp.difficultyTag === 'EVEN MATCH'
                    ? '#38e8ff'
                    : '#f43f5e';
              const powerFavored = squadPower >= opp.powerRating;

              return (
                <div
                  key={opp.id}
                  className="relative rpg-ornate-card p-3.5 overflow-hidden transition hover:border-amber-300/75"
                  style={{
                    borderColor: `${opp.accentColor}55`,
                    borderLeft: `4px solid ${diffColor}`,
                  }}
                >
                  <CornerFiligree color={opp.accentColor} size={8} opacity={0.55} />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-display font-black uppercase border"
                          style={{
                            backgroundColor: `${diffColor}1f`,
                            borderColor: `${diffColor}70`,
                            color: diffColor,
                          }}
                        >
                          {opp.difficultyTag}
                        </span>
                        <span className="font-display font-black text-base text-white">
                          {opp.commanderName}
                        </span>
                        <span
                          className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-950 border"
                          style={{ borderColor: `${rivalTier.color}66`, color: rivalTier.color }}
                        >
                          {rivalTier.badgeText} • {opp.rating.toLocaleString()}
                        </span>
                      </div>

                      {/* Rival 4-Hero Lineup */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {opp.squadIds.map((hid, idx) => {
                          const h = HERO_MAP[hid];
                          if (!h) return null;
                          const isLeader = idx === 0;
                          return (
                            <div
                              key={`${hid}_${idx}`}
                              className={`flex items-center gap-1.5 pr-2 pl-1 py-1 rounded-lg bg-slate-950/90 border ${
                                isLeader ? 'border-amber-400/75' : 'border-slate-800'
                              }`}
                              title={
                                isLeader && h.leaderSkill
                                  ? `Rival Leader: ${h.name} (${h.leaderSkill.shortSummary})`
                                  : `${h.name} (${h.tier} ${h.role})`
                              }
                            >
                              <div
                                className="relative w-8 h-8 rounded-md overflow-hidden border shrink-0"
                                style={{ borderColor: h.themeColor }}
                              >
                                <ArtImage
                                  kind="HERO"
                                  id={h.id}
                                  src={h.assets.card}
                                  alt={h.name}
                                  className="w-full h-full object-cover object-top"
                                />
                                {isLeader && (
                                  <span className="absolute -top-0.5 -left-0.5 bg-amber-400 text-slate-950 rounded-br px-0.5">
                                    <Crown className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] font-bold text-white leading-tight flex items-center gap-1">
                                  <span>{h.name}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <RarityCrest tier={h.tier} size="xs" />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {leaderDef?.leaderSkill && (
                        <div className="text-[10px] text-amber-200/90 flex items-center gap-1">
                          <Crown className="w-3 h-3 text-amber-300 shrink-0" />
                          <span>
                            Rival Leader:{' '}
                            <strong className="text-white">{leaderDef.name}</strong> —{' '}
                            {leaderDef.leaderSkill.shortSummary}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Right CTA & Power/Reward Summary */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-white/10">
                      <div className="text-left sm:text-right">
                        <div className="text-[9px] uppercase font-bold text-slate-400">
                          Rival Squad PWR
                        </div>
                        <div
                          className={`font-mono text-sm font-black ${
                            powerFavored ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {opp.powerRating.toLocaleString()}
                        </div>
                        <div className="text-[10px] font-mono text-amber-200 mt-0.5">
                          Win: <strong className="text-emerald-300">+{opp.ratingRewardWin} PTS</strong> •{' '}
                          <strong className="text-amber-300">+{opp.coinsRewardWin} Coins</strong>
                        </div>
                      </div>
                      <RpgButton
                        variant={opp.difficultyTag === 'APEX RIVAL' ? 'gold' : 'cyan'}
                        size="sm"
                        disabled={tickets.left <= 0}
                        onClick={() => handleChallenge(opp)}
                        className="font-display font-black uppercase tracking-wider"
                      >
                        <Swords className="w-3.5 h-3.5" /> Fight 4v4
                      </RpgButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT (5 cols): Weekly Tier Promotion Rewards & Arena Medal Shop */}
      <div className="lg:col-span-5 rpg-panel p-4 flex flex-col gap-3 border-amber-400/35">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              setRightTab('TIERS');
            }}
            className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-display font-black uppercase tracking-wider border transition flex items-center justify-center gap-1.5 ${
              rightTab === 'TIERS'
                ? 'bg-amber-500/20 border-amber-300 text-amber-200'
                : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>
              Tier Rewards {claimableTiersCount > 0 ? `(${claimableTiersCount})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioManager.playSfx('button');
              setRightTab('SHOP');
            }}
            className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] font-display font-black uppercase tracking-wider border transition flex items-center justify-center gap-1.5 ${
              rightTab === 'SHOP'
                ? 'bg-cyan-500/20 border-cyan-300 text-cyan-200'
                : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Arena Shop</span>
          </button>
        </div>

        {rightTab === 'TIERS' ? (
          <div className="space-y-2 overflow-y-auto max-h-[540px] pr-1">
            {COLOSSEUM_TIERS.map((tier) => {
              const reached = rating >= tier.minRating;
              const claimed = claimedTiers.includes(tier.id);
              return (
                <div
                  key={tier.id}
                  className={`rounded-xl p-3 border space-y-2 ${
                    reached && !claimed
                      ? 'bg-amber-500/12 border-amber-300/75'
                      : claimed
                        ? 'bg-emerald-950/20 border-emerald-500/35 opacity-80'
                        : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-display font-black text-sm"
                          style={{ color: tier.color }}
                        >
                          {tier.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          ({tier.minRating.toLocaleString()}+ PTS)
                        </span>
                      </div>
                      {tier.reward.arenaCoins && (
                        <div className="text-[10px] font-mono text-amber-200">
                          Bonus: +{tier.reward.arenaCoins} Arena Coins
                        </div>
                      )}
                    </div>
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-display font-black uppercase text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                      </span>
                    ) : (
                      <RpgButton
                        variant={reached ? 'gold' : 'slate'}
                        size="xs"
                        disabled={!reached}
                        onClick={() => {
                          const res = player.claimColosseumTierReward(tier.id);
                          audioManager.playSfx(res.ok ? 'ssr_reveal' : 'button');
                          onNotify(res.message, res.ok);
                        }}
                      >
                        {reached ? 'Claim' : 'Locked'}
                      </RpgButton>
                    )}
                  </div>
                  <RewardItemStrip reward={tier.reward} size="xs" claimed={claimed} />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2 overflow-y-auto max-h-[540px] pr-1">
            {COLOSSEUM_SHOP_OFFERS.map((offer) => {
              const bought = shopPurchases[offer.id] ?? 0;
              const rem = Math.max(0, offer.weeklyLimit - bought);
              const soldOut = rem <= 0;
              const affordable = arenaCoins >= offer.priceCoins;
              return (
                <div
                  key={offer.id}
                  className="rounded-xl p-3 bg-slate-950/85 border border-white/10 flex items-center justify-between gap-2.5"
                  style={{ borderLeft: `3px solid ${offer.accentColor}` }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        borderColor: `${offer.accentColor}88`,
                        background: `radial-gradient(circle, ${offer.accentColor}26 0%, rgba(7,10,24,0.96) 80%)`,
                      }}
                    >
                      {offer.reward.kind === 'CRYSTALS' && (
                        <GameIcon name="crystal" className="w-7 h-7" />
                      )}
                      {offer.reward.kind === 'GOLD' && (
                        <GameIcon name="gold" className="w-7 h-7" />
                      )}
                      {offer.reward.kind === 'MATERIAL' && (
                        <MaterialIcon material={offer.reward.material} className="w-7 h-7" />
                      )}
                      {offer.reward.kind === 'GEAR_CRATE' && (
                        <EquipIcon slot="WEAPON" rarity={offer.reward.minRarity} className="w-7 h-7" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-white truncate">{offer.name}</span>
                        <span className="text-[9px] font-mono text-slate-400">
                          ({rem}/{offer.weeklyLimit})
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 line-clamp-1">
                        {offer.subtitle}
                      </div>
                    </div>
                  </div>
                  <RpgButton
                    variant={affordable && !soldOut ? 'gold' : 'slate'}
                    size="xs"
                    disabled={soldOut || !affordable}
                    onClick={() => {
                      const res = player.buyColosseumShopItem(offer.id);
                      audioManager.playSfx(res.ok ? 'forge' : 'button');
                      onNotify(res.message, res.ok);
                    }}
                    className="shrink-0 font-mono font-black"
                  >
                    <Sparkles className="w-3 h-3" /> {soldOut ? 'SOLD' : `${offer.priceCoins}`}
                  </RpgButton>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
