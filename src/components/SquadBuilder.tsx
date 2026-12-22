import React, { useMemo, useState } from 'react';
import { Check, PackageOpen, Save, Search, Shuffle, Trash2 } from 'lucide-react';
import { ALL_CARDS, getCardById, PRESET_SQUADS } from '../data/cards/index';
import { ELEMENT_META, SERIES_LIST, SERIES_META } from '../data/types';
import { calculateSynergy } from '../engine/combat';
import type { AnimeSeries, CardStyleVariant, SavedSquad } from '../types/game';
import { PokemonA5Card } from './PokemonA5Card';

interface SquadBuilderProps {
  activeSquadIds: [string, string, string];
  savedSquads: SavedSquad[];
  cardStyle: CardStyleVariant;
  holoEnabled: boolean;
  onUpdateActiveSquad: (ids: [string, string, string]) => void;
  onSaveSquad: (name: string, ids: [string, string, string]) => void;
  onDeleteSavedSquad: (id: string) => void;
  onLaunchBattle: () => void;
}

export const SquadBuilder: React.FC<SquadBuilderProps> = ({
  activeSquadIds,
  savedSquads,
  cardStyle,
  holoEnabled,
  onUpdateActiveSquad,
  onSaveSquad,
  onDeleteSavedSquad,
  onLaunchBattle,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<0 | 1 | 2>(0);
  const [seriesFilter, setSeriesFilter] = useState<AnimeSeries | 'all'>('all');
  const [search, setSearch] = useState('');
  const [squadName, setSquadName] = useState('');
  const [boosterPack, setBoosterPack] = useState<[string, string, string] | null>(null);

  const activeCards = activeSquadIds.map((id) => getCardById(id));
  const synergy = calculateSynergy(activeCards);

  const filteredPool = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_CARDS.filter((c) => {
      if (seriesFilter !== 'all' && c.series !== seriesFilter) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || SERIES_META[c.series].name.toLowerCase().includes(q);
    });
  }, [seriesFilter, search]);

  const assignCardToSlot = (cardId: string) => {
    const existingIdx = activeSquadIds.indexOf(cardId);
    const next = [...activeSquadIds] as [string, string, string];
    if (existingIdx !== -1) {
      const prev = next[selectedSlot];
      next[selectedSlot] = cardId;
      next[existingIdx] = prev;
    } else {
      next[selectedSlot] = cardId;
    }
    onUpdateActiveSquad(next);
    setSelectedSlot(((selectedSlot + 1) % 3) as 0 | 1 | 2);
  };

  const handleRipBooster = () => {
    const pool = [...ALL_CARDS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setBoosterPack([pool[0].id, pool[1].id, pool[2].id]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = squadName.trim();
    if (!trimmed) return;
    onSaveSquad(trimmed, activeSquadIds);
    setSquadName('');
  };

  return (
    <div className="space-y-5">
      {/* Active 3-Card Squad */}
      <section className="rounded-2xl bg-[#fafafa] border-2 border-[#111111] ftc-ink-shadow-xs p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h1 className="text-lg font-black tracking-tight">Squad Builder (3v3)</h1>
            <p className="text-xs text-zinc-600">
              Select a slot, then tap any character below. Slot 1 leads Turn 1.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRipBooster}
              className="px-3 py-1.5 rounded-xl bg-white border-[1.5px] border-[#111111] ftc-ink-shadow-xs text-xs font-black flex items-center gap-1.5 cursor-pointer hover:bg-zinc-50"
            >
              <PackageOpen className="w-3.5 h-3.5" />
              Mystery Pack
            </button>
            <button
              type="button"
              onClick={onLaunchBattle}
              className="px-4 py-1.5 rounded-xl bg-[#111111] hover:bg-zinc-800 text-white text-xs font-black cursor-pointer"
            >
              Battle Now →
            </button>
          </div>
        </div>

        {/* 3 Active Slots */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 justify-items-center">
          {activeCards.map((card, idx) => {
            const isSelected = selectedSlot === idx;
            return (
              <div
                key={`${card.id}-${idx}`}
                className={`w-full rounded-xl p-2 border-[1.5px] flex flex-col items-center gap-1.5 transition-colors ${
                  isSelected
                    ? 'bg-white border-[#111111] ftc-ink-shadow-xs'
                    : 'bg-white/60 border-zinc-200'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[11px] font-black">
                  <span className="truncate">{idx === 0 ? 'Lead' : `Bench ${idx}`}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSlot(idx as 0 | 1 | 2)}
                    className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                      isSelected ? 'bg-[#111111] text-white' : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    {isSelected ? 'Edit' : 'Pick'}
                  </button>
                </div>
                <PokemonA5Card
                  card={card}
                  variant={cardStyle}
                  size="xs"
                  eagerArt
                  selected={isSelected}
                  onClick={() => setSelectedSlot(idx as 0 | 1 | 2)}
                />
                <div className="text-[10px] font-bold text-zinc-600 text-center truncate w-full">
                  {card.hp} HP • {ELEMENT_META[card.type].symbol}
                </div>
              </div>
            );
          })}
        </div>

        {/* Synergy & Save Row */}
        <div className="pt-3 border-t border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full font-bold border ${
              synergy.label
                ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                : 'bg-zinc-100 border-zinc-300 text-zinc-600'
            }`}
          >
            {synergy.label ?? 'Crossover Squad (No Same-Anime Bonus)'}
          </span>

          <form onSubmit={handleSave} className="flex items-center gap-1.5">
            <input
              type="text"
              maxLength={28}
              value={squadName}
              onChange={(e) => setSquadName(e.target.value)}
              placeholder="Save squad name..."
              aria-label="Squad name"
              className="px-2.5 py-1.5 rounded-xl bg-white border border-zinc-300 focus:border-[#111111] text-xs w-40 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!squadName.trim() || savedSquads.length >= 5}
              className="px-3 py-1.5 rounded-xl bg-[#111111] disabled:opacity-35 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save ({savedSquads.length}/5)
            </button>
          </form>
        </div>
      </section>

      {/* Mystery 3-Card Booster Pack */}
      {boosterPack && (
        <section className="rounded-2xl bg-white border-2 border-[#111111] ftc-ink-shadow p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black">Mystery Booster Pull!</h2>
              <p className="text-xs text-zinc-600">Random 3-fighter pack ready for battle.</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRipBooster}
                className="px-2.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Again
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateActiveSquad(boosterPack);
                  setBoosterPack(null);
                  onLaunchBattle();
                }}
                className="px-3 py-1.5 rounded-xl bg-[#e11d48] text-white text-xs font-black cursor-pointer"
              >
                Equip &amp; Battle
              </button>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {boosterPack.map((id) => (
              <PokemonA5Card
                key={id}
                card={getCardById(id)}
                variant={cardStyle}
                size="sm"
                holoEnabled={holoEnabled}
                animClass="ftc-flick-up"
              />
            ))}
          </div>
        </section>
      )}

      {/* Presets & Saved Squads */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#fafafa] border border-zinc-200 p-3.5 space-y-2">
          <h2 className="text-[11px] font-black uppercase tracking-wider text-zinc-500">
            8 Anime Presets (Full Synergy)
          </h2>
          <div className="grid grid-cols-2 gap-1.5">
            {PRESET_SQUADS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onUpdateActiveSquad([...p.cardIds] as [string, string, string])}
                className="text-left px-2.5 py-2 rounded-xl bg-white hover:border-[#111111] border border-zinc-300 transition-colors cursor-pointer"
              >
                <div className="text-xs font-black truncate">{p.name}</div>
                <div className="text-[10px] text-zinc-500 truncate">
                  {p.cardIds.map((id) => getCardById(id).name.split(' ')[0]).join(' • ')}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#fafafa] border border-zinc-200 p-3.5 space-y-2">
          <h2 className="text-[11px] font-black uppercase tracking-wider text-zinc-500">
            Saved Squads ({savedSquads.length}/5)
          </h2>
          {savedSquads.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              Save a custom 3-card squad above for quick reuse.
            </p>
          ) : (
            <div className="space-y-1.5">
              {savedSquads.map((sq) => (
                <div
                  key={sq.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white border border-zinc-300"
                >
                  <button
                    type="button"
                    onClick={() => onUpdateActiveSquad([...sq.cardIds] as [string, string, string])}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="text-xs font-black truncate">{sq.name}</div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {sq.cardIds.map((id) => getCardById(id).name).join(' • ')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedSquad(sq.id)}
                    aria-label={`Delete ${sq.name}`}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-[#e11d48] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Roster Picker */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-black">Pick Fighter for Slot {selectedSlot + 1}</h2>
          <div className="relative sm:w-56">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter 80 fighters..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#fafafa] border-[1.5px] border-zinc-300 text-xs"
            />
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSeriesFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-bold border-[1.5px] whitespace-nowrap cursor-pointer ${
              seriesFilter === 'all'
                ? 'bg-[#111111] text-white border-[#111111]'
                : 'bg-white text-zinc-700 border-zinc-300'
            }`}
          >
            All (80)
          </button>
          {SERIES_LIST.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeriesFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-bold border-[1.5px] whitespace-nowrap cursor-pointer ${
                seriesFilter === s
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-zinc-700 border-zinc-300'
              }`}
            >
              {SERIES_META[s].shortName}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7 gap-2.5 justify-items-center">
          {filteredPool.map((card) => {
            const inSquad = activeSquadIds.includes(card.id);
            return (
              <div key={card.id} className="relative">
                <PokemonA5Card
                  card={card}
                  variant={cardStyle}
                  size="xs"
                  selected={inSquad}
                  onClick={() => assignCardToSlot(card.id)}
                />
                {inSquad && (
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#111111] text-white flex items-center justify-center shadow">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
