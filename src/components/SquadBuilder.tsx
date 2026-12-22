import React, { useMemo, useState } from 'react';
import { Check, PackageOpen, Save, Search, Shuffle, Sparkles, Swords, Trash2 } from 'lucide-react';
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
      // Swap positions if already in squad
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
    <div className="space-y-6">
      {/* Active 3-Card Squad Bar */}
      <section className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-black tracking-tight">Squad Builder (3v3)</h1>
            <p className="text-xs text-slate-400">
              Pick a slot below, then click any character from the 80-card roster to assign them. Slot 1 is your Opening Lead.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRipBooster}
              className="px-3.5 py-2 rounded-xl bg-fuchsia-600/25 hover:bg-fuchsia-600/35 border border-fuchsia-400/50 text-fuchsia-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <PackageOpen className="w-4 h-4" />
              Rip Mystery Pack
            </button>
            <button
              type="button"
              onClick={onLaunchBattle}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/25"
            >
              <Swords className="w-4 h-4" />
              Battle With Squad
            </button>
          </div>
        </div>

        {/* 3 Active Squad Slots */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {activeCards.map((card, idx) => {
            const isSelected = selectedSlot === idx;
            return (
              <div
                key={`${card.id}-${idx}`}
                className={`rounded-2xl p-3 border transition-all flex flex-col items-center gap-2.5 ${
                  isSelected
                    ? 'bg-indigo-500/15 border-indigo-400 shadow-lg shadow-indigo-500/10'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="w-full flex items-center justify-between text-xs">
                  <span className="font-black uppercase tracking-wider text-slate-300">
                    {idx === 0 ? 'Lead (Slot 1)' : `Bench (Slot ${idx + 1})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSlot(idx as 0 | 1 | 2)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                      isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {isSelected ? 'Editing' : 'Replace'}
                  </button>
                </div>
                <PokemonA5Card
                  card={card}
                  variant={cardStyle}
                  size="sm"
                  holoEnabled={holoEnabled}
                  selected={isSelected}
                  onClick={() => setSelectedSlot(idx as 0 | 1 | 2)}
                />
              </div>
            );
          })}
        </div>

        {/* Synergy & Save Bar */}
        <div className="pt-3 border-t border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold border ${
                synergy.label
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {synergy.label ?? 'Crossover Squad (No Same-Anime Synergy)'}
            </span>
            <span className="text-slate-400">
              Types:{' '}
              {activeCards.map((c, i) => (
                <span key={c.id} className="text-slate-200 font-semibold">
                  {ELEMENT_META[c.type].symbol} {ELEMENT_META[c.type].label}
                  {i < 2 ? ' • ' : ''}
                </span>
              ))}
            </span>
          </div>

          <form onSubmit={handleSave} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={28}
              value={squadName}
              onChange={(e) => setSquadName(e.target.value)}
              placeholder="Name & save squad..."
              aria-label="Squad name"
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 w-44"
            />
            <button
              type="submit"
              disabled={!squadName.trim() || savedSquads.length >= 5}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-slate-100 flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save ({savedSquads.length}/5)
            </button>
          </form>
        </div>
      </section>

      {/* Mystery 3-Card Booster Pack Showcase */}
      {boosterPack && (
        <section className="rounded-2xl bg-gradient-to-br from-fuchsia-950/60 via-slate-900 to-indigo-950/60 border border-fuchsia-500/40 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-fuchsia-200 flex items-center gap-2">
                <PackageOpen className="w-4 h-4" />
                Mystery Booster Pull!
              </h2>
              <p className="text-xs text-slate-300">Fresh random 3-fighter pack ready to battle.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRipBooster}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Rip Another
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateActiveSquad(boosterPack);
                  setBoosterPack(null);
                  onLaunchBattle();
                }}
                className="px-3.5 py-1.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-xs font-black text-white cursor-pointer"
              >
                Equip &amp; Battle!
              </button>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-4">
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

      {/* Mono-Anime Presets & Saved Squads */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
            8 Mono-Anime Presets (Full Set Synergy)
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {PRESET_SQUADS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onUpdateActiveSquad([...p.cardIds] as [string, string, string])}
                className="text-left px-3 py-2 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-800 hover:border-indigo-400/60 transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-white truncate">{p.name}</div>
                <div className="text-[11px] text-slate-400 truncate">
                  {p.cardIds.map((id) => getCardById(id).name.split(' ')[0]).join(' • ')}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Your Saved Squads ({savedSquads.length}/5)
          </h2>
          {savedSquads.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No custom squads saved yet. Build a 3-card squad above and save it for 1-click reuse!
            </p>
          ) : (
            <div className="space-y-2">
              {savedSquads.map((sq) => (
                <div
                  key={sq.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800"
                >
                  <button
                    type="button"
                    onClick={() => onUpdateActiveSquad([...sq.cardIds] as [string, string, string])}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div className="text-xs font-bold text-white truncate">{sq.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {sq.cardIds.map((id) => getCardById(id).name).join(' • ')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedSquad(sq.id)}
                    aria-label={`Delete ${sq.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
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
      <section className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-black text-white">
            Pick Fighter for Slot {selectedSlot + 1}
          </h2>
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter 80 fighters..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSeriesFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap cursor-pointer ${
              seriesFilter === 'all'
                ? 'bg-indigo-600 text-white border-indigo-400'
                : 'bg-slate-950 text-slate-300 border-slate-700'
            }`}
          >
            All (80)
          </button>
          {SERIES_LIST.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeriesFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap cursor-pointer ${
                seriesFilter === s
                  ? 'bg-indigo-600 text-white border-indigo-400'
                  : 'bg-slate-950 text-slate-300 border-slate-700'
              }`}
            >
              {SERIES_META[s].shortName}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 justify-items-center">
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
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow">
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
