import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ALL_CARDS } from '../data/cards/index';
import { ELEMENT_META, SERIES_LIST, SERIES_META } from '../data/types';
import type { AnimeSeries, CardDefinition, CardStyleVariant, ElementType, Rarity } from '../types/game';
import { CardZoomModal } from './CardZoomModal';
import { PokemonA5Card } from './PokemonA5Card';

interface CardVaultProps {
  cardStyle: CardStyleVariant;
  holoEnabled: boolean;
  activeSquadIds: [string, string, string];
  onQuickAddToSquad: (cardId: string) => void;
}

export const CardVault: React.FC<CardVaultProps> = ({
  cardStyle,
  holoEnabled,
  activeSquadIds,
  onQuickAddToSquad,
}) => {
  const [seriesFilter, setSeriesFilter] = useState<AnimeSeries | 'all'>('all');
  const [elementFilter, setElementFilter] = useState<ElementType | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'all'>('all');
  const [query, setQuery] = useState('');
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_CARDS.filter((card) => {
      if (seriesFilter !== 'all' && card.series !== seriesFilter) return false;
      if (elementFilter !== 'all' && card.type !== elementFilter) return false;
      if (rarityFilter !== 'all' && card.rarity !== rarityFilter) return false;
      if (!q) return true;
      return (
        card.name.toLowerCase().includes(q) ||
        SERIES_META[card.series].name.toLowerCase().includes(q) ||
        card.attacks.some((a) => a.name.toLowerCase().includes(q)) ||
        card.defend.name.toLowerCase().includes(q)
      );
    });
  }, [seriesFilter, elementFilter, rarityFilter, query]);

  const zoomedCard: CardDefinition | null =
    zoomIndex !== null && filteredCards[zoomIndex] ? filteredCards[zoomIndex] : null;

  return (
    <div className="space-y-4">
      {/* Clean Minimal Search & Filter Bar */}
      <div className="space-y-2.5 pb-3 border-b-2 border-[#111111]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h1 className="text-lg font-black tracking-tight">Card Vault</h1>
            <p className="text-xs text-zinc-600">
              Showing <strong className="text-[#111111]">{filteredCards.length}</strong> of 80 cards. Tap any card for stats &amp; zoom.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cards..."
                aria-label="Search cards"
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#fafafa] border-[1.5px] border-zinc-300 focus:border-[#111111] text-xs text-[#111111] placeholder:text-zinc-400 focus:outline-none"
              />
            </div>

            <select
              value={elementFilter}
              onChange={(e) => setElementFilter(e.target.value as ElementType | 'all')}
              aria-label="Filter by element type"
              className="px-2 py-1.5 rounded-xl bg-[#fafafa] border-[1.5px] border-zinc-300 text-xs font-bold text-[#111111] cursor-pointer"
            >
              <option value="all">All Types</option>
              {(Object.keys(ELEMENT_META) as ElementType[]).map((el) => (
                <option key={el} value={el}>
                  {ELEMENT_META[el].symbol} {ELEMENT_META[el].label}
                </option>
              ))}
            </select>

            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as Rarity | 'all')}
              aria-label="Filter by rarity"
              className="px-2 py-1.5 rounded-xl bg-[#fafafa] border-[1.5px] border-zinc-300 text-xs font-bold text-[#111111] cursor-pointer"
            >
              <option value="all">Rarity</option>
              <option value="UR">UR</option>
              <option value="SSR">SSR</option>
              <option value="SR">SR</option>
              <option value="R">R</option>
            </select>
          </div>
        </div>

        {/* 8 Anime Set Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSeriesFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-bold border-[1.5px] whitespace-nowrap cursor-pointer ${
              seriesFilter === 'all'
                ? 'bg-[#111111] text-white border-[#111111]'
                : 'bg-white text-zinc-700 border-zinc-300 hover:border-[#111111]'
            }`}
          >
            All (80)
          </button>
          {SERIES_LIST.map((series) => (
            <button
              key={series}
              type="button"
              onClick={() => setSeriesFilter(series)}
              className={`px-3 py-1 rounded-full text-xs font-bold border-[1.5px] whitespace-nowrap cursor-pointer ${
                seriesFilter === series
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-zinc-700 border-zinc-300 hover:border-[#111111]'
              }`}
            >
              {SERIES_META[series].name} (10)
            </button>
          ))}
        </div>
      </div>

      {/* Card Grid + Minimal External Stat Strip Under Each Card */}
      {filteredCards.length === 0 ? (
        <div className="rounded-2xl bg-[#fafafa] border border-zinc-200 p-10 text-center space-y-2">
          <p className="text-sm font-bold text-zinc-700">No cards match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setSeriesFilter('all');
              setElementFilter('all');
              setRarityFilter('all');
              setQuery('');
            }}
            className="px-4 py-1.5 rounded-xl bg-[#111111] text-xs font-bold text-white cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 justify-items-center">
          {filteredCards.map((card, idx) => (
            <div key={card.id} className="flex flex-col items-center gap-1.5">
              <PokemonA5Card
                card={card}
                variant={cardStyle}
                size="md"
                holoEnabled={holoEnabled}
                selected={activeSquadIds.includes(card.id)}
                onClick={() => setZoomIndex(idx)}
              />
              {/* Everything else cleanly OUTSIDE the card! */}
              <div className="w-[270px] sm:w-[295px] px-1 flex items-center justify-between text-[11px] font-bold text-zinc-600">
                <span>
                  {SERIES_META[card.series].shortName} • <strong className="text-[#111111]">{card.hp} HP</strong>
                </span>
                <span>
                  {ELEMENT_META[card.type].symbol} • {card.rarity} • {card.number}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <CardZoomModal
        card={zoomedCard}
        variant={cardStyle}
        holoEnabled={holoEnabled}
        onClose={() => setZoomIndex(null)}
        onPrev={
          filteredCards.length > 1 && zoomIndex !== null
            ? () => setZoomIndex((zoomIndex - 1 + filteredCards.length) % filteredCards.length)
            : undefined
        }
        onNext={
          filteredCards.length > 1 && zoomIndex !== null
            ? () => setZoomIndex((zoomIndex + 1) % filteredCards.length)
            : undefined
        }
        onAddToSquad={onQuickAddToSquad}
        inSquad={zoomedCard ? activeSquadIds.includes(zoomedCard.id) : false}
      />
    </div>
  );
};
