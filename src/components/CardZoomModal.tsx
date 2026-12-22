import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { ELEMENT_META, SERIES_META } from '../data/types';
import type { CardDefinition, CardStyleVariant } from '../types/game';
import { PokemonA5Card } from './PokemonA5Card';

interface CardZoomModalProps {
  card: CardDefinition | null;
  variant: CardStyleVariant;
  holoEnabled: boolean;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onAddToSquad?: (cardId: string) => void;
  inSquad?: boolean;
}

export const CardZoomModal: React.FC<CardZoomModalProps> = ({
  card,
  variant,
  holoEnabled,
  onClose,
  onPrev,
  onNext,
  onAddToSquad,
  inSquad = false,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (card && !dialog.open) {
      dialog.showModal();
    } else if (!card && dialog.open) {
      dialog.close();
    }
  }, [card]);

  // Mandatory light-dismiss fallback for browsers without <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);

    const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) {
        dialog.close();
      }
    };

    if (!supportsClosedBy) {
      dialog.addEventListener('click', handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('click', handleBackdropClick);
      }
    };
  }, [onClose]);

  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight' && onNext) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onPrev, onNext]);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-label={card ? `${card.name} A5 card inspector` : 'Card inspector'}
      className="ftc-dialog m-auto bg-transparent p-3 sm:p-6 max-w-4xl w-[calc(100%-1.5rem)] text-slate-100 overflow-visible"
    >
      {card && (
        <div className="relative rounded-2xl bg-slate-900/95 border border-slate-700/80 shadow-2xl p-4 sm:p-6 flex flex-col lg:flex-row items-center gap-6">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close card inspector"
            className="absolute top-3 right-3 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Left: Full A5 Collector Card */}
          <div className="flex items-center gap-2 shrink-0">
            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous card"
                className="p-2 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-slate-100 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <PokemonA5Card key={card.id} card={card} variant={variant} size="lg" holoEnabled={holoEnabled} />
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                aria-label="Next card"
                className="p-2 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-slate-100 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Right: Collector Breakdown */}
          <div className="flex-1 min-w-0 space-y-4 w-full">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  {SERIES_META[card.series].name}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  {card.rarity} • {card.number}
                </span>
                {card.isAceArt && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/30">
                    <Sparkles className="w-3 h-3" /> Set Ace Illustration
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-black mt-2">{card.name}</h2>
              <p className="text-sm text-slate-400">{card.subtitle}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-2.5">
                <div className="text-xs text-slate-400">Max HP</div>
                <div className="text-lg font-black text-emerald-400">{card.hp}</div>
              </div>
              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-2.5">
                <div className="text-xs text-slate-400">Speed</div>
                <div className="text-lg font-black text-sky-400">{card.speed}/10</div>
              </div>
              <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-2.5">
                <div className="text-xs text-slate-400">Flick Cost</div>
                <div className="text-lg font-black text-amber-300">{card.flickCost} EN</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">3 Attacks</div>
              {card.attacks.map((atk, i) => (
                <div key={i} className="rounded-xl bg-slate-800/70 border border-slate-700/80 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">{atk.name}</div>
                    <div className="text-xs text-slate-400">{atk.description}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-amber-300">{atk.damage} DMG</div>
                    <div className="text-xs text-slate-400">{atk.cost} EN</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/40 px-3 py-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black uppercase text-cyan-300">Defend Skill • {card.defend.name}</div>
                <div className="text-xs text-cyan-100 mt-0.5">{card.defend.description}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-black text-cyan-200">{card.defend.shield} BLK</div>
                <div className="text-xs text-cyan-300">1 EN</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-300">
              <span>
                Type: <strong className="text-white">{ELEMENT_META[card.type].label}</strong> • Weak:{' '}
                <strong className="text-rose-300">{ELEMENT_META[card.weakness].label}</strong> • Resists:{' '}
                <strong className="text-emerald-300">{ELEMENT_META[card.resistance].label}</strong>
              </span>
              {onAddToSquad && (
                <button
                  type="button"
                  onClick={() => onAddToSquad(card.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    inSquad
                      ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-400/50'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  {inSquad ? 'In Active Squad ✓' : 'Add to Squad'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
};
