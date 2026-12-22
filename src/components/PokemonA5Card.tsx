import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ELEMENT_META, SERIES_META } from '../data/types';
import type { CardDefinition, CardStyleVariant, FighterStatuses } from '../types/game';

export interface PokemonA5CardProps {
  card: CardDefinition;
  variant: CardStyleVariant;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  holoEnabled?: boolean;
  currentHp?: number;
  maxHp?: number;
  shield?: number;
  statuses?: FighterStatuses;
  selected?: boolean;
  dimmed?: boolean;
  animClass?: string;
  onClick?: () => void;
  onPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  onPointerMove?: React.PointerEventHandler<HTMLDivElement>;
  onPointerUp?: React.PointerEventHandler<HTMLDivElement>;
  style?: React.CSSProperties;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PokemonA5CardProps['size']>, string> = {
  xs: 'w-[132px]',
  sm: 'w-[225px]',
  md: 'w-[285px] sm:w-[310px]',
  lg: 'w-[320px] sm:w-[385px]',
};

function FallbackArtwork({ card }: { card: CardDefinition }) {
  const uid = useId().replace(/:/g, '');
  const el = ELEMENT_META[card.type];
  const series = SERIES_META[card.series];
  const initials = card.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <svg
      viewBox="0 0 400 300"
      className="w-full h-full block"
      role="img"
      aria-label={`${card.name} stylized emblem artwork`}
    >
      <defs>
        <radialGradient id={`fb-${card.id}-${uid}`} cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor={el.color} stopOpacity="0.85" />
          <stop offset="60%" stopColor={series.accent} stopOpacity="0.35" />
          <stop offset="100%" stopColor="#090d16" stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill="#0b1120" />
      <rect width="400" height="300" fill={`url(#fb-${card.id}-${uid})`} />
      <circle cx="200" cy="138" r="78" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="3" strokeDasharray="8 6" />
      <circle cx="200" cy="138" r="56" fill="rgba(9,13,22,0.72)" stroke={el.color} strokeWidth="4" />
      <text x="200" y="152" textAnchor="middle" fill="#ffffff" fontSize="42" fontWeight="900" fontFamily="system-ui, sans-serif">
        {initials}
      </text>
      <text x="200" y="236" textAnchor="middle" fill="rgba(255,255,255,0.85)" fontSize="16" fontWeight="700" fontFamily="system-ui, sans-serif">
        {series.name.toUpperCase()} • {el.label.toUpperCase()}
      </text>
    </svg>
  );
}

function EnergyPips({ count, color, symbol, compact }: { count: number; color: string; symbol: string; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-0.5 shrink-0">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`${compact ? 'w-3.5 h-3.5 text-[9px]' : 'w-[17px] h-[17px] text-[10px]'} rounded-full inline-flex items-center justify-center font-black text-white shadow-sm`}
          style={{ background: color, boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.5), 0 1px 2px rgba(0,0,0,0.4)' }}
        >
          {symbol}
        </span>
      ))}
    </span>
  );
}

function CardArtwork({
  card,
  className,
}: {
  card: CardDefinition;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [card.artUrl]);

  if (failed) {
    return (
      <div className={className}>
        <FallbackArtwork card={card} />
      </div>
    );
  }

  return (
    <img
      key={card.artUrl}
      src={card.artUrl}
      alt={`${card.name} — ${SERIES_META[card.series].name}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export const PokemonA5Card: React.FC<PokemonA5CardProps> = ({
  card,
  variant,
  size = 'md',
  holoEnabled = true,
  currentHp,
  maxHp,
  shield = 0,
  statuses,
  selected = false,
  dimmed = false,
  animClass = '',
  onClick,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  style,
  className = '',
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const el = ELEMENT_META[card.type];
  const weak = ELEMENT_META[card.weakness];
  const res = ELEMENT_META[card.resistance];
  const series = SERIES_META[card.series];

  const isMini = size === 'xs';
  const isCompact = size === 'sm';
  const shownHp = currentHp !== undefined ? currentHp : card.hp;
  const shownMaxHp = maxHp !== undefined ? maxHp : card.hp;
  const hpPct = Math.max(0, Math.min(100, Math.round((shownHp / shownMaxHp) * 100)));

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const handleMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    onPointerMove?.(e);
    if (!holoEnabled || reducedMotion || isMini || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 10;
    const rx = (0.5 - py) * 10;
    cardRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    cardRef.current.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = '';
  };

  const statusBadges = (
    <>
      {shield > 0 && (
        <span className="px-1.5 py-0.5 rounded-full text-[11px] font-black bg-cyan-500 text-slate-950 shadow">
          🛡 {shield}
        </span>
      )}
      {statuses && statuses.burnTurns > 0 && (
        <span className="px-1.5 py-0.5 rounded-full text-[11px] font-black bg-orange-500 text-white shadow">
          🔥 {statuses.burnTurns}
        </span>
      )}
      {statuses && statuses.bleedTurns > 0 && (
        <span className="px-1.5 py-0.5 rounded-full text-[11px] font-black bg-rose-600 text-white shadow">
          🩸 {statuses.bleedTurns}
        </span>
      )}
      {statuses && statuses.staggered && (
        <span className="px-1.5 py-0.5 rounded-full text-[11px] font-black bg-amber-400 text-slate-950 shadow">
          ⚡ -15
        </span>
      )}
    </>
  );

  // Compact mini bench card (still keeps A5 ratio & artwork!)
  if (isMini) {
    return (
      <div
        ref={cardRef}
        onClick={onClick}
        style={style}
        className={`ftc-a5 ${SIZE_CLASSES.xs} relative rounded-xl overflow-hidden border-2 transition-all select-none ${
          selected ? 'border-indigo-400 ring-2 ring-indigo-400/50 scale-[1.03]' : 'border-white/25 hover:border-white/50'
        } ${dimmed ? 'opacity-45 grayscale' : ''} ${onClick ? 'cursor-pointer' : ''} ${animClass} ${className}`}
      >
        <CardArtwork card={card} className="absolute inset-0 w-full h-full object-cover object-top" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-slate-950/70" />
        <div className="relative z-10 h-full p-2 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-black/55 truncate">
              {series.shortName}
            </span>
            <span
              className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-black shrink-0"
              style={{ background: el.color }}
            >
              {el.symbol}
            </span>
          </div>
          <div>
            <div className="text-xs font-black leading-tight truncate drop-shadow">{card.name}</div>
            <div className="mt-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[11px] font-bold text-slate-200">
              <span>{shownHp}/{shownMaxHp}</span>
              <span>★{card.flickCost}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Shared move renderer adapts slightly to dark vs light variants
  const isDarkFace = variant === 'fullart' || variant === 'gold';

  // Outer wrapper classes by variant
  const outerShell =
    variant === 'fullart'
      ? 'bg-gradient-to-br from-slate-100 via-slate-400 to-slate-200 p-[6px]'
      : variant === 'classic'
        ? 'bg-[#f5cd3d] p-[9px]'
        : variant === 'silver'
          ? 'bg-gradient-to-br from-slate-200 via-slate-400 to-slate-100 p-[9px]'
          : 'bg-gradient-to-br from-[#f6d365] via-[#9c721b] to-[#f7dc84] p-[8px]';

  const innerStyle: React.CSSProperties | undefined =
    variant === 'classic'
      ? {
          background: `radial-gradient(circle at 20% 15%, rgba(255,255,255,0.45), transparent 48%), linear-gradient(160deg, ${el.classicBg1}, ${el.classicBg2})`,
        }
      : variant === 'silver'
        ? {
            background: `radial-gradient(circle at 80% 10%, rgba(255,255,255,0.55), transparent 45%), linear-gradient(168deg, ${el.modernBg1}, ${el.modernBg2})`,
          }
        : variant === 'gold'
          ? {
              background:
                'radial-gradient(circle at 50% 0%, rgba(246, 211, 101, 0.2), transparent 55%), linear-gradient(165deg, #171412 0%, #0f0d0c 58%, #1e1811 100%)',
            }
          : undefined;

  return (
    <div className={`ftc-perspective ${SIZE_CLASSES[size]} ${className}`} style={style}>
      <div
        ref={cardRef}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={handleMove}
        onPointerUp={onPointerUp}
        onPointerLeave={handleLeave}
        className={`ftc-a5 ftc-card-3d relative w-full rounded-[18px] flex flex-col overflow-hidden select-none shadow-2xl ${outerShell} ${
          selected ? 'ring-3 ring-indigo-400' : ''
        } ${dimmed ? 'opacity-50 grayscale' : ''} ${onClick ? 'cursor-pointer' : ''} ${animClass}`}
        style={{
          boxShadow:
            variant === 'fullart'
              ? `0 20px 38px -12px rgba(0,0,0,0.78), 0 0 24px -6px ${el.glow}`
              : '0 18px 34px -12px rgba(0,0,0,0.65)',
        }}
      >
        {holoEnabled && <div className="ftc-foil-overlay" />}

        {/* STYLE 3: FULL-ART EX HOLO (DEFAULT) */}
        {variant === 'fullart' ? (
          <div className="relative flex-1 rounded-[12px] overflow-hidden bg-slate-950 text-white flex flex-col">
            <CardArtwork
              card={card}
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(6,8,16,0.78) 0%, rgba(6,8,16,0.08) 25%, rgba(6,8,16,0.22) 42%, rgba(6,8,16,0.88) 62%, rgba(6,8,16,0.96) 100%)',
              }}
            />

            <div className={`relative z-10 flex flex-col flex-1 justify-between ${isCompact ? 'p-2' : 'p-2.5'}`}>
              {/* Header */}
              <div className="flex items-start justify-between gap-1.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="px-1.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-black/50 border border-white/25 backdrop-blur-sm truncate">
                      {series.shortName} • {card.rarity}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-black/45 text-slate-200">
                      SPD {card.speed}
                    </span>
                  </div>
                  <h3 className={`${isCompact ? 'text-sm' : 'text-base'} font-black text-white drop-shadow leading-tight mt-0.5 truncate`}>
                    {card.name}
                  </h3>
                </div>
                <div className="shrink-0 flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-full border border-white/25">
                  <span className="text-[11px] font-black">
                    HP <span className={isCompact ? 'text-sm' : 'text-base'}>{shownHp}</span>
                  </span>
                  <span
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-black text-white"
                    style={{ background: el.color }}
                  >
                    {el.symbol}
                  </span>
                </div>
              </div>

              {/* Battle HP bar & status badges when in active combat */}
              {currentHp !== undefined && (
                <div className="mt-1 space-y-1">
                  <div className="h-1.5 rounded-full bg-black/55 border border-white/20 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">{statusBadges}</div>
                </div>
              )}

              {/* Art breathing room */}
              <div className={isCompact ? 'flex-1 min-h-[42px]' : 'flex-1 min-h-[78px]'} />

              {/* Lower Glass Moves Stack: 3 Attacks + 1 Defend */}
              <div className="space-y-1">
                {card.attacks.map((atk, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg bg-black/60 backdrop-blur-md border border-white/20 ${
                      isCompact ? 'px-1.5 py-1' : 'px-2 py-1'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1 min-w-0">
                        <EnergyPips count={atk.cost} color={el.color} symbol={el.symbol} compact={isCompact} />
                        <span className={`${isCompact ? 'text-[11px]' : 'text-xs'} font-extrabold text-white truncate ml-0.5`}>
                          {atk.name}
                        </span>
                      </div>
                      <span
                        className={`${isCompact ? 'text-xs' : 'text-sm'} font-black shrink-0 tabular-nums`}
                        style={{ color: el.classicBg1 }}
                      >
                        {atk.damage}
                      </span>
                    </div>
                    {!isCompact && (
                      <p className="text-[11px] text-slate-200/90 leading-snug truncate mt-0.5">{atk.description}</p>
                    )}
                  </div>
                ))}

                {/* 1 Defend Skill */}
                <div
                  className={`rounded-lg bg-cyan-500/25 backdrop-blur-md border border-cyan-300/60 ${
                    isCompact ? 'px-1.5 py-1' : 'px-2 py-1'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="px-1 py-0.5 rounded text-[10px] font-black uppercase bg-cyan-300 text-slate-950 shrink-0">
                        DEF
                      </span>
                      <span className={`${isCompact ? 'text-[11px]' : 'text-xs'} font-bold text-white truncate`}>
                        {card.defend.name}
                      </span>
                    </div>
                    <span className="text-xs font-black text-cyan-200 shrink-0">{card.defend.shield} BLK</span>
                  </div>
                  {!isCompact && (
                    <p className="text-[11px] text-cyan-100 leading-snug truncate mt-0.5">{card.defend.description}</p>
                  )}
                </div>

                {/* Classic Pokémon Footer */}
                <div className="pt-1 flex items-center justify-between text-[11px] font-bold text-white/90">
                  <span className="inline-flex items-center gap-1">
                    W:
                    <span className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px]" style={{ background: weak.color }}>
                      {weak.symbol}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    R:
                    <span className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px]" style={{ background: res.color }}>
                      {res.symbol}
                    </span>
                    -20
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    Flick {'★'.repeat(card.flickCost)}
                  </span>
                  <span className="text-white/70">{card.number}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* STYLES 1 (CLASSIC), 2 (SILVER), 4 (GOLD) */
          <div
            className={`flex-1 rounded-[10px] flex flex-col ${isCompact ? 'p-1.5' : 'p-2'} ${
              isDarkFace ? 'text-[#faf3e0]' : 'text-slate-900'
            }`}
            style={innerStyle}
          >
            {/* Header */}
            <div className="flex items-baseline justify-between gap-1.5 mb-1">
              <div className="min-w-0">
                <div
                  className={`text-[10px] font-extrabold uppercase tracking-wider truncate ${
                    variant === 'gold' ? 'text-[#e8c668]' : 'text-black/70'
                  }`}
                >
                  {series.shortName} • {card.stage}
                </div>
                <h3 className={`${isCompact ? 'text-sm' : 'text-base'} font-black leading-tight truncate`}>
                  {card.name}
                </h3>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className={`text-[11px] font-black ${variant === 'classic' ? 'text-red-800' : variant === 'gold' ? 'text-[#f6d365]' : 'text-slate-900'}`}>
                  HP <span className={isCompact ? 'text-sm' : 'text-base'}>{shownHp}</span>
                </span>
                <span
                  className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-black text-white shadow"
                  style={{ background: el.color }}
                >
                  {el.symbol}
                </span>
              </div>
            </div>

            {/* Framed Artwork Window (flex-1 keeps total height cleanly inside A5 frame) */}
            <div
              className={`relative rounded overflow-hidden flex-1 min-h-[72px] bg-slate-950 ${
                variant === 'classic'
                  ? 'border-[3px] border-[#e6be4c] shadow-md'
                  : variant === 'silver'
                    ? 'border-[2.5px] border-slate-300 shadow'
                    : 'border-[2.5px] border-[#d9ae48] shadow-md'
              }`}
            >
              <CardArtwork card={card} className="w-full h-full object-cover object-top" />
              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/65 text-white text-[10px] font-bold">
                SPD {card.speed}
              </span>
              <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-black/65 text-amber-300 text-[10px] font-black">
                {card.rarity}
              </span>
              {currentHp !== undefined && (
                <div className="absolute inset-x-1.5 bottom-1.5 space-y-1">
                  <div className="flex flex-wrap gap-1">{statusBadges}</div>
                  <div className="h-1.5 rounded-full bg-black/70 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Info Strip */}
            <div
              className={`my-1 px-2 py-0.5 rounded text-center text-[10px] font-bold truncate shrink-0 ${
                variant === 'classic'
                  ? 'bg-gradient-to-r from-[#d4a938] via-[#f6de86] to-[#d4a938] text-black border border-[#96721a]'
                  : variant === 'silver'
                    ? 'bg-white/80 text-slate-800 border border-slate-300'
                    : 'bg-[#2a2114] text-[#f3dc9b] border border-[#b89038]'
              }`}
            >
              {card.subtitle}
            </div>

            {/* 3 Attacks */}
            <div className="space-y-1 shrink-0">
              {card.attacks.map((atk, idx) => (
                <div
                  key={idx}
                  className={`rounded px-1.5 py-0.5 ${
                    variant === 'classic'
                      ? 'border-b border-black/20 last:border-b-0'
                      : variant === 'silver'
                        ? 'bg-white/75 border border-slate-900/10'
                        : 'bg-[#231b12] border border-[#7c5e21]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <EnergyPips count={atk.cost} color={el.color} symbol={el.symbol} compact={isCompact} />
                      <span className={`${isCompact ? 'text-[10px]' : 'text-xs'} font-black truncate ml-0.5`}>
                        {atk.name}
                      </span>
                    </div>
                    <span
                      className={`${isCompact ? 'text-[11px]' : 'text-xs'} font-black shrink-0 tabular-nums ${
                        variant === 'gold' ? 'text-[#f5cc67]' : ''
                      }`}
                    >
                      {atk.damage}
                    </span>
                  </div>
                  {!isCompact && (
                    <p
                      className={`text-[10px] leading-tight truncate ${
                        variant === 'gold' ? 'text-[#d6c298]' : 'text-black/75'
                      }`}
                    >
                      {atk.description}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* 1 Defend Skill */}
            <div
              className={`mt-1 rounded px-1.5 py-1 shrink-0 ${
                variant === 'classic'
                  ? 'bg-white/80 border-2 border-blue-700/80 text-slate-900'
                  : variant === 'silver'
                    ? 'bg-emerald-950 text-emerald-50 border border-emerald-400/60'
                    : 'bg-[#12261e] text-[#dff7ec] border border-[#44b080]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    className={`px-1 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${
                      variant === 'classic'
                        ? 'bg-blue-700 text-white'
                        : 'bg-emerald-400 text-emerald-950'
                    }`}
                  >
                    DEF
                  </span>
                  <span className={`${isCompact ? 'text-[10px]' : 'text-xs'} font-black truncate`}>
                    {card.defend.name}
                  </span>
                </div>
                <span className="text-[11px] font-black shrink-0">{card.defend.shield} BLK</span>
              </div>
              {!isCompact && (
                <p className="text-[10px] opacity-85 truncate leading-tight">{card.defend.description}</p>
              )}
            </div>

            {/* Footer */}
            <div
              className={`mt-1 pt-1 border-t flex items-center justify-between text-[10px] font-bold shrink-0 ${
                variant === 'gold' ? 'border-[#8b6a24] text-[#ebd49c]' : 'border-black/25 text-black/80'
              }`}
            >
              <span className="inline-flex items-center gap-0.5">
                W:
                <span className="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[8px] text-white" style={{ background: weak.color }}>
                  {weak.symbol}
                </span>
              </span>
              <span className="inline-flex items-center gap-0.5">
                R:
                <span className="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[8px] text-white" style={{ background: res.color }}>
                  {res.symbol}
                </span>
                -20
              </span>
              <span>{'★'.repeat(card.flickCost)}</span>
              <span className="opacity-75">{card.number}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
