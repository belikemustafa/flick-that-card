import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { ELEMENT_META, SERIES_META } from '../data/types';
import type { CardDefinition, CardStyleVariant } from '../types/game';

export interface CardMoveInteraction {
  attackStates: [
    { enabled: boolean; damage: number; isWeakness: boolean; isResistance: boolean; locked?: boolean; reason?: string },
    { enabled: boolean; damage: number; isWeakness: boolean; isResistance: boolean; locked?: boolean; reason?: string },
    { enabled: boolean; damage: number; isWeakness: boolean; isResistance: boolean; locked?: boolean; reason?: string },
  ];
  defendState: { enabled: boolean; reason?: string };
  onAttack: (index: 0 | 1 | 2) => void;
  onDefend: () => void;
}

export interface PokemonA5CardProps {
  card: CardDefinition;
  variant: CardStyleVariant;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'fill';
  holoEnabled?: boolean;
  selected?: boolean;
  dimmed?: boolean;
  eagerArt?: boolean;
  animClass?: string;
  interactiveMoves?: CardMoveInteraction;
  onClick?: () => void;
  onPointerDown?: React.PointerEventHandler<HTMLDivElement>;
  onPointerMove?: React.PointerEventHandler<HTMLDivElement>;
  onPointerUp?: React.PointerEventHandler<HTMLDivElement>;
  onPointerCancel?: React.PointerEventHandler<HTMLDivElement>;
  style?: React.CSSProperties;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PokemonA5CardProps['size']>, string> = {
  xs: 'w-[116px]',
  sm: 'w-[215px]',
  md: 'w-[270px] sm:w-[295px]',
  lg: 'w-[300px] sm:w-[350px]',
  fill: 'h-full w-auto max-w-full',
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
      viewBox="0 0 400 560"
      className="w-full h-full block"
      role="img"
      aria-label={`${card.name} stylized artwork`}
    >
      <defs>
        <radialGradient id={`fb-${card.id}-${uid}`} cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor={el.color} stopOpacity="0.88" />
          <stop offset="55%" stopColor={series.accent} stopOpacity="0.4" />
          <stop offset="100%" stopColor="#18181b" stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="400" height="560" fill="#18181b" />
      <rect width="400" height="560" fill={`url(#fb-${card.id}-${uid})`} />
      <circle cx="200" cy="210" r="88" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="3" strokeDasharray="8 6" />
      <circle cx="200" cy="210" r="64" fill="rgba(24,24,27,0.72)" stroke="#ffffff" strokeWidth="3.5" />
      <text x="200" y="226" textAnchor="middle" fill="#ffffff" fontSize="48" fontWeight="900" fontFamily="system-ui, sans-serif">
        {initials}
      </text>
    </svg>
  );
}

function PocketEnergyOrbs({
  count,
  color,
  symbol,
  compact,
}: {
  count: number;
  color: string;
  symbol: string;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-[2px] shrink-0">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`${compact ? 'w-3.5 h-3.5 text-[8px]' : 'w-[18px] h-[18px] text-[10px]'} rounded-full inline-flex items-center justify-center font-black text-white border border-white/90`}
          style={{
            background: `radial-gradient(circle at 32% 30%, #ffffff55, ${color} 68%)`,
            boxShadow: '0 1px 3px rgba(0,0,0,0.45)',
          }}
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
  eager = false,
}: {
  card: CardDefinition;
  className?: string;
  eager?: boolean;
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

  const isExternal = card.artUrl.startsWith('http');

  return (
    <img
      key={card.artUrl}
      src={card.artUrl}
      alt={card.name}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy={isExternal ? 'no-referrer' : undefined}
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
  selected = false,
  dimmed = false,
  eagerArt = false,
  animClass = '',
  interactiveMoves,
  onClick,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  style,
  className = '',
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const el = ELEMENT_META[card.type];

  const isMini = size === 'xs';
  const isCompact = size === 'sm';

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const handleMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    onPointerMove?.(e);
    if (!holoEnabled || reducedMotion || isMini || interactiveMoves || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 9;
    const rx = (0.5 - py) * 9;
    cardRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    cardRef.current.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = '';
  };

  // Mini thumbnail card (used in Squad Builder picker) — clean Name + Art ONLY
  if (isMini) {
    return (
      <div
        ref={cardRef}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onClick={onClick}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        style={style}
        className={`ftc-a5 ${SIZE_CLASSES.xs} relative rounded-xl p-[3px] ftc-rainbow-border transition-transform select-none ${
          selected ? 'ring-2 ring-[#111111] scale-[1.03]' : 'hover:-translate-y-0.5'
        } ${dimmed ? 'opacity-45 grayscale' : ''} ${onClick ? 'cursor-pointer' : ''} ${animClass} ${className}`}
      >
        <div className="relative w-full h-full rounded-[9px] overflow-hidden bg-zinc-900">
          <CardArtwork card={card} eager={eagerArt} className="w-full h-full object-cover object-top" />
          <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 via-black/35 to-transparent">
            <div className="text-[11px] font-black text-white leading-tight truncate drop-shadow">
              {card.name}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Outer card frame style (Default: Lugia ex Rainbow Grooved Border!)
  const outerShell =
    variant === 'fullart'
      ? 'ftc-rainbow-border p-[7px] sm:p-[8px]'
      : variant === 'classic'
        ? 'bg-[#f5cd3d] p-[8px] border border-[#b08a19] shadow-lg'
        : variant === 'silver'
          ? 'ftc-silver-border p-[8px]'
          : 'bg-gradient-to-br from-[#f6d365] via-[#9c721b] to-[#f7dc84] p-[8px] shadow-xl';

  const isPocketFullArt = variant === 'fullart';
  const isGold = variant === 'gold';

  const renderMoveRow = (idx: 0 | 1 | 2) => {
    const atk = card.attacks[idx];
    const moveState = interactiveMoves?.attackStates[idx];
    const shownDamage = moveState ? moveState.damage : atk.damage;
    const isClickable = Boolean(interactiveMoves);
    const enabled = moveState ? moveState.enabled : false;

    const innerContent = (
      <>
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <PocketEnergyOrbs
              count={atk.cost}
              color={el.color}
              symbol={el.symbol}
              compact={isCompact}
            />
            <span
              className={`${
                isCompact ? 'text-[11px]' : 'text-[13px] sm:text-sm'
              } font-black tracking-tight truncate ${
                isPocketFullArt
                  ? 'ftc-pocket-move'
                  : isGold
                    ? 'text-[#fff7e2]'
                    : 'text-[#111111]'
              }`}
            >
              {moveState?.locked && (
                <Lock className="inline w-3 h-3 mr-0.5 -mt-0.5 text-amber-600" />
              )}
              {atk.name}
            </span>
          </div>
          <span
            className={`${
              isCompact ? 'text-xs' : 'text-base sm:text-lg'
            } font-black shrink-0 tabular-nums leading-none ${
              isPocketFullArt
                ? 'ftc-pocket-move'
                : isGold
                  ? 'text-[#f6d365]'
                  : 'text-[#111111]'
            }`}
          >
            {shownDamage}
            {moveState?.isWeakness ? '+' : ''}
          </span>
        </div>
        {!isCompact && (
          <p
            className={`text-[11px] font-bold leading-tight truncate mt-0.5 ${
              isPocketFullArt
                ? 'ftc-pocket-desc'
                : isGold
                  ? 'text-[#d6c298]'
                  : 'text-zinc-700'
            }`}
          >
            {moveState && !moveState.enabled && moveState.reason
              ? moveState.reason
              : atk.description}
          </p>
        )}
      </>
    );

    if (isClickable) {
      return (
        <button
          key={atk.name}
          type="button"
          disabled={!enabled}
          onClick={(e) => {
            e.stopPropagation();
            interactiveMoves?.onAttack(idx);
          }}
          className={`w-full text-left rounded-lg px-2 py-1 transition-all ${
            enabled
              ? isPocketFullArt
                ? 'hover:bg-white/35 active:scale-[0.98] cursor-pointer'
                : isGold
                  ? 'bg-[#231b12]/90 hover:bg-[#312518] border border-[#8b6a24] cursor-pointer'
                  : 'bg-white/85 hover:bg-white border border-black/15 cursor-pointer'
              : 'opacity-45 cursor-not-allowed'
          }`}
        >
          {innerContent}
        </button>
      );
    }

    return (
      <div
        key={atk.name}
        className={`px-1.5 py-0.5 rounded-md ${
          isPocketFullArt
            ? ''
            : isGold
              ? 'bg-[#231b12]/90 border border-[#7c5e21]'
              : 'bg-white/75 border border-black/10'
        }`}
      >
        {innerContent}
      </div>
    );
  };

  const renderDefendRibbon = () => {
    const def = card.defend;
    const isClickable = Boolean(interactiveMoves);
    const enabled = interactiveMoves ? interactiveMoves.defendState.enabled : false;

    const ribbonClasses = isPocketFullArt
      ? 'ftc-defend-ribbon bg-gradient-to-r from-[#0f172a] via-[#0369a1] to-[#38bdf8] text-white px-3.5 py-1.5 shadow-md'
      : variant === 'classic'
        ? 'rounded-lg bg-white/90 border-2 border-[#0284c7] text-[#0c4a6e] px-2.5 py-1'
        : variant === 'gold'
          ? 'rounded-lg bg-[#12261e] border border-[#44b080] text-[#dff7ec] px-2.5 py-1'
          : 'rounded-lg bg-[#0c4a6e] text-white px-2.5 py-1';

    const content = (
      <>
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-[#fde047] text-[#111111] shrink-0">
              DEFEND
            </span>
            <span className={`${isCompact ? 'text-[10px]' : 'text-xs'} font-black truncate`}>
              {def.name}
            </span>
          </div>
          <span className={`${isCompact ? 'text-[11px]' : 'text-xs'} font-black shrink-0 tabular-nums`}>
            {def.shield} BLK
          </span>
        </div>
        {!isCompact && (
          <p className="text-[10px] font-semibold opacity-95 truncate leading-tight mt-0.5">
            {def.description}
          </p>
        )}
      </>
    );

    if (isClickable) {
      return (
        <button
          type="button"
          disabled={!enabled}
          onClick={(e) => {
            e.stopPropagation();
            interactiveMoves?.onDefend();
          }}
          className={`w-full text-left transition-all ${ribbonClasses} ${
            enabled
              ? 'hover:brightness-110 active:scale-[0.98] cursor-pointer'
              : 'opacity-45 cursor-not-allowed'
          }`}
        >
          {content}
        </button>
      );
    }

    return <div className={ribbonClasses}>{content}</div>;
  };

  return (
    <div
      className={`ftc-perspective ${size === 'fill' ? 'h-full flex items-center justify-center' : SIZE_CLASSES[size]} ${className}`}
      style={style}
    >
      <div
        ref={cardRef}
        role={onClick && !interactiveMoves ? 'button' : undefined}
        tabIndex={onClick && !interactiveMoves ? 0 : undefined}
        onClick={onClick}
        onKeyDown={
          onClick && !interactiveMoves
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        onPointerDown={onPointerDown}
        onPointerMove={handleMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={handleLeave}
        className={`ftc-a5 ftc-card-3d relative ${
          size === 'fill' ? 'h-full w-auto max-w-full' : 'w-full'
        } rounded-[20px] flex flex-col overflow-hidden select-none ${outerShell} ${
          selected ? 'ring-3 ring-[#111111]' : ''
        } ${dimmed ? 'opacity-50 grayscale' : ''} ${onClick ? 'cursor-pointer' : ''} ${animClass}`}
      >
        {holoEnabled && <div className="ftc-foil-overlay" />}

        {/* STYLE 3 (DEFAULT): POKÉMON TCG POCKET RAINBOW FULL-ART EX */}
        {/* Strictly ONLY Character Name + Full Artwork + 3 Attacks + 1 Defend Skill! */}
        {isPocketFullArt ? (
          <div className="relative flex-1 rounded-[13px] overflow-hidden bg-zinc-900 flex flex-col justify-between">
            <CardArtwork
              card={card}
              eager={eagerArt}
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            {/* Soft luminosity veil ONLY at very bottom behind text so art shines through completely */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, transparent 18%, transparent 46%, rgba(255,255,255,0.22) 64%, rgba(255,255,255,0.34) 100%)',
              }}
            />

            {/* TOP: ONLY Character Name (Lugia ex white-halo style + sleek EX tag on UR/SSR) */}
            <div className={`relative z-10 flex items-center gap-1.5 ${isCompact ? 'px-2 pt-1.5' : 'px-3 pt-2.5'}`}>
              <h3
                className={`${
                  isCompact ? 'text-sm' : 'text-lg sm:text-xl'
                } font-black tracking-tight leading-none truncate ftc-pocket-title`}
              >
                {card.name}
              </h3>
              {(card.rarity === 'UR' || card.rarity === 'SSR') && (
                <span
                  className="px-1.5 py-0.5 rounded-sm text-[10px] font-black italic tracking-tighter bg-gradient-to-b from-[#fef08a] to-[#eab308] text-[#111111] border border-[#111111] shadow-sm shrink-0"
                >
                  ex
                </span>
              )}
            </div>

            {/* MIDDLE: Open Uninterrupted Full Character Artwork */}
            <div className="flex-1 min-h-[24px]" />

            {/* BOTTOM: Floating 3 Attacks (no boxes!) + Slanted Defend Ribbon */}
            <div className={`relative z-10 ${isCompact ? 'p-1.5 space-y-0.5' : 'px-2.5 pb-2.5 pt-1 space-y-1'}`}>
              {renderMoveRow(0)}
              {renderMoveRow(1)}
              {renderMoveRow(2)}
              <div className="pt-1">{renderDefendRibbon()}</div>
            </div>
          </div>
        ) : (
          /* STYLES 1 (CLASSIC), 2 (SILVER), 4 (GOLD) — Also Name + Art + 3 Attacks + 1 Defend ONLY! */
          <div
            className={`flex-1 rounded-[12px] flex flex-col ${isCompact ? 'p-1.5 gap-1' : 'p-2.5 gap-1.5'} ${
              isGold ? 'text-[#faf3e0]' : 'text-[#111111]'
            }`}
            style={
              variant === 'classic'
                ? {
                    background: `radial-gradient(circle at 20% 15%, rgba(255,255,255,0.45), transparent 48%), linear-gradient(160deg, ${el.classicBg1}, ${el.classicBg2})`,
                  }
                : variant === 'silver'
                  ? {
                      background: `radial-gradient(circle at 80% 10%, rgba(255,255,255,0.6), transparent 45%), linear-gradient(168deg, ${el.modernBg1}, ${el.modernBg2})`,
                    }
                  : {
                      background:
                        'radial-gradient(circle at 50% 0%, rgba(246, 211, 101, 0.2), transparent 55%), linear-gradient(165deg, #171412 0%, #0f0d0c 58%, #1e1811 100%)',
                    }
            }
          >
            {/* ONLY Character Name */}
            <h3 className={`${isCompact ? 'text-sm' : 'text-base sm:text-lg'} font-black leading-tight truncate shrink-0`}>
              {card.name}
            </h3>

            {/* Flexible Framed Artwork Window */}
            <div
              className={`relative rounded-lg overflow-hidden flex-1 min-h-[70px] bg-zinc-900 ${
                variant === 'classic'
                  ? 'border-[3px] border-[#e6be4c] shadow-sm'
                  : variant === 'silver'
                    ? 'border-2 border-zinc-300 shadow-sm'
                    : 'border-2 border-[#d9ae48] shadow-md'
              }`}
            >
              <CardArtwork card={card} eager={eagerArt} className="w-full h-full object-cover object-top" />
            </div>

            {/* 3 Attacks + 1 Defend Skill */}
            <div className="space-y-1 shrink-0">
              {renderMoveRow(0)}
              {renderMoveRow(1)}
              {renderMoveRow(2)}
              <div className="pt-0.5">{renderDefendRibbon()}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
