import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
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

    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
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
      aria-label={card ? `${card.name} card details` : 'Card inspector'}
      className="ftc-dialog m-auto bg-transparent p-2 sm:p-4 max-w-3xl w-[calc(100%-1rem)] text-[#111111] overflow-visible"
    >
      {card && (
        <div className="relative rounded-2xl bg-white border-2 border-[#111111] ftc-ink-shadow p-4 sm:p-5 max-h-[92dvh] overflow-y-auto flex flex-col md:flex-row items-center md:items-start gap-5">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close card inspector"
            className="absolute top-3 right-3 w-8 h-8 rounded-lg border-[1.5px] border-[#111111] bg-white hover:bg-zinc-100 flex items-center justify-center cursor-pointer z-20"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Left: Clean A5 Card (Name + Art + Skills ONLY) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous card"
                className="w-8 h-8 rounded-full border border-[#111111] bg-white hover:bg-zinc-100 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <PokemonA5Card
              key={card.id}
              card={card}
              variant={variant}
              size="md"
              eagerArt
              holoEnabled={holoEnabled}
            />
            {onNext && (
              <button
                type="button"
                onClick={onNext}
                aria-label="Next card"
                className="w-8 h-8 rounded-full border border-[#111111] bg-white hover:bg-zinc-100 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Right: Clean Limitless-TCG-Style Stats Sheet OUTSIDE the Card */}
          <div className="flex-1 min-w-0 w-full space-y-3 text-xs pt-1">
            <div className="border-b-2 border-[#111111] pb-2 pr-8">
              <div className="text-base font-black leading-tight">
                <span className="underline decoration-2 underline-offset-2">{card.name}</span>
                <span className="font-semibold text-zinc-600">
                  {' '}– {ELEMENT_META[card.type].label} – {card.hp} HP
                </span>
              </div>
              <div className="text-zinc-600 mt-0.5 font-medium">
                {SERIES_META[card.series].name} • {card.rarity} • {card.number} • Speed {card.speed}/10 • Flick Cost {card.flickCost}★
              </div>
            </div>

            {/* Moves summary */}
            <div className="space-y-2">
              {card.attacks.map((atk, i) => (
                <div key={i} className="pb-1.5 border-b border-zinc-200 last:border-b-0">
                  <div className="flex items-center justify-between gap-2 font-bold text-sm">
                    <span>
                      <span className="text-zinc-500 mr-1">{'★'.repeat(atk.cost)}</span>
                      {atk.name}
                    </span>
                    <span className="font-black text-[#e11d48]">{atk.damage}</span>
                  </div>
                  <p className="text-zinc-600 mt-0.5">{atk.description}</p>
                </div>
              ))}

              <div className="rounded-xl bg-sky-50 border border-sky-300 px-3 py-2">
                <div className="flex items-center justify-between font-black text-sky-950">
                  <span>DEFEND • {card.defend.name}</span>
                  <span>{card.defend.shield} BLK • 1 EN</span>
                </div>
                <p className="text-sky-800 mt-0.5">{card.defend.description}</p>
              </div>
            </div>

            {/* Matchup footer outside card */}
            <div className="pt-2 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-zinc-700">
              <span>
                Weakness: <strong className="text-[#e11d48]">{ELEMENT_META[card.weakness].symbol} {ELEMENT_META[card.weakness].label}</strong> •
                Resists: <strong className="text-emerald-700">{ELEMENT_META[card.resistance].symbol} {ELEMENT_META[card.resistance].label} (-20)</strong>
              </span>
              {onAddToSquad && (
                <button
                  type="button"
                  onClick={() => onAddToSquad(card.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                    inSquad
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-400'
                      : 'bg-[#111111] hover:bg-zinc-800 text-white'
                  }`}
                >
                  {inSquad ? 'In Squad ✓' : 'Add to Squad'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
};
