import React, { useMemo, useState } from 'react';
import { Filter, Search, Sparkles } from 'lucide-react';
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
        card.subtitle.toLowerCase().includes(q) ||
        SERIES_META[card.series].name.toLowerCase().includes(q) ||
        card.attacks.some((a) => a.name.toLowerCase().includes(q)) ||
        card.defend.name.toLowerCase().includes(q)
      );
    });
  }, [seriesFilter, elementFilter, rarityFilter, query]);

  const zoomedCard: CardDefinition | null =
    zoomIndex !== null && filteredCards[zoomIndex] ? filteredCards[zoomIndex] : null;

  return (
    <div className="space-y-5">
      {/* Compact Header & Search Controls */}
      <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-black tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Card Vault — 80 A5 Cards
            </h1>
            <p className="text-xs text-slate-400">
              Click any card for True A5 Collector Zoom with arrow-key browsing. Showing{' '}
              <strong className="text-slate-200">{filteredCards.length}</strong> of 80 cards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search character or move..."
                aria-label="Search cards"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={elementFilter}
                onChange={(e) => setElementFilter(e.target.value as ElementType | 'all')}
                aria-label="Filter by element type"
                className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 cursor-pointer"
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
                className="px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                <option value="all">All Rarities</option>
                <option value="UR">UR</option>
                <option value="SSR">SSR</option>
                <option value="SR">SR</option>
                <option value="R">R</option>
              </select>
            </div>
          </div>
        </div>

        {/* 8 Anime Set Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSeriesFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap cursor-pointer transition-colors ${
              seriesFilter === 'all'
                ? 'bg-indigo-600 text-white border-indigo-400'
                : 'bg-slate-950/70 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            All Sets (80)
          </button>
          {SERIES_LIST.map((series) => (
            <button
              key={series}
              type="button"
              onClick={() => setSeriesFilter(series)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap cursor-pointer transition-colors ${
                seriesFilter === series
                  ? 'bg-indigo-600 text-white border-indigo-400'
                  : 'bg-slate-950/70 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {SERIES_META[series].name} (10)
            </button>
          ))}
        </div>
      </div>

      {/* Card Grid */}
      {filteredCards.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/50 border border-slate-800 p-12 text-center space-y-2">
          <p className="text-sm font-bold text-slate-200">No cards match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setSeriesFilter('all');
              setElementFilter('all');
              setRarityFilter('all');
              setQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 justify-items-center">
          {filteredCards.map((card, idx) => (
            <PokemonA5Card
              key={card.id}
              card={card}
              variant={cardStyle}
              size="md"
              holoEnabled={holoEnabled}
              selected={activeSquadIds.includes(card.id)}
              onClick={() => setZoomIndex(idx)}
            />
          ))}
        </div>
      )}

      {/* True A5 Collector Zoom Dialog */}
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
