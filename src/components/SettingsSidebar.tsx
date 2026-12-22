import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
  Palette,
  RotateCcw,
  Settings,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AiDifficulty,
  AnimationSpeed,
  ArenaCardScale,
  CardStyleVariant,
  MatchMode,
  MatchSettings,
  WeaknessRule,
} from '../types/game';

interface SettingsSidebarProps {
  open: boolean;
  settings: MatchSettings;
  onClose: () => void;
  onChange: (patch: Partial<MatchSettings>) => void;
  onResetAll: () => void;
}

const STYLE_OPTIONS: { id: CardStyleVariant; label: string; hint: string }[] = [
  { id: 'fullart', label: 'Style 3 — Full-Art EX', hint: 'Edge-to-edge holo (Default)' },
  { id: 'classic', label: 'Style 1 — Classic Base', hint: 'Iconic yellow Pokémon border' },
  { id: 'silver', label: 'Style 2 — Modern Silver', hint: 'Scarlet & Violet metallic trim' },
  { id: 'gold', label: 'Style 4 — Gold Rare', hint: 'Obsidian & etched gold frame' },
];

export const SettingsSidebar: React.FC<SettingsSidebarProps> = ({
  open,
  settings,
  onClose,
  onChange,
  onResetAll,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      {/* Backdrop overlay when open */}
      {open && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-xs transition-opacity"
        />
      )}

      <aside
        aria-label="Game Settings Sidebar"
        aria-hidden={!open}
        className={`fixed top-0 right-0 z-50 h-dvh w-[min(360px,92vw)] bg-slate-900/98 border-l border-slate-700/80 shadow-2xl flex flex-col transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Sidebar Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-white">FTC Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings sidebar"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Controls */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-xs">
          {/* Card Style Variant */}
          <section className="space-y-2">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-400">
              <Palette className="w-3.5 h-3.5 text-fuchsia-400" />
              A5 Card Style Variant
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {STYLE_OPTIONS.map((opt) => {
                const active = settings.cardStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ cardStyle: opt.id })}
                    className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600/25 border-indigo-400 text-white'
                        : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="font-bold">{opt.label}</div>
                    <div className="text-[11px] text-slate-400">{opt.hint}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Match Mode & Difficulty */}
          <section className="space-y-3 pt-3 border-t border-slate-800">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-400">
              <Swords className="w-3.5 h-3.5 text-amber-400" />
              Duel Rules & Opponent
            </div>

            <div className="space-y-1.5">
              <span className="text-slate-300 font-semibold block">Match Mode</span>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { id: 'ai', label: 'VS Smart AI', icon: Bot },
                  { id: 'local2p', label: 'Local 2P', icon: Users },
                ] as { id: MatchMode; label: string; icon: React.ComponentType<{ className?: string }> }[]).map(
                  (m) => {
                    const Icon = m.icon;
                    const active = settings.matchMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChange({ matchMode: m.id })}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border font-bold cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-400'
                            : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {m.label}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {settings.matchMode === 'ai' && (
              <div className="space-y-1.5">
                <span className="text-slate-300 font-semibold block">AI Difficulty</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['rookie', 'tactician', 'ace'] as AiDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => onChange({ aiDifficulty: diff })}
                      className={`py-1.5 rounded-lg border font-bold capitalize cursor-pointer ${
                        settings.aiDifficulty === diff
                          ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                          : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-slate-300 font-semibold block">Weakness Multiplier</span>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { id: 'balanced', label: 'Balanced (+30)' },
                  { id: 'classic', label: 'Classic (×2)' },
                ] as { id: WeaknessRule; label: string }[]).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onChange({ weaknessRule: w.id })}
                    className={`py-1.5 rounded-lg border font-bold cursor-pointer ${
                      settings.weaknessRule === w.id
                        ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                        : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Audio & Visual Polish */}
          <section className="space-y-3 pt-3 border-t border-slate-800">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-400">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              Audio, Motion & Scale
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-sky-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                Sound Effects
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.soundEnabled}
                onClick={() => onChange({ soundEnabled: !settings.soundEnabled })}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                  settings.soundEnabled ? 'bg-indigo-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {settings.soundEnabled && (
              <label className="block space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>SFX Volume</span>
                  <span className="tabular-nums font-bold text-slate-200">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) => onChange({ soundVolume: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </label>
            )}

            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-slate-200">3D Holo Foil Tilt</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.holoTiltEnabled}
                onClick={() => onChange({ holoTiltEnabled: !settings.holoTiltEnabled })}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                  settings.holoTiltEnabled ? 'bg-indigo-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    settings.holoTiltEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="text-slate-300 font-semibold block">Animation Pace</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['normal', 'fast', 'reduced'] as AnimationSpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onChange({ animationSpeed: spd })}
                    className={`py-1.5 rounded-lg border font-bold capitalize cursor-pointer ${
                      settings.animationSpeed === spd
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                        : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {spd}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-slate-300 font-semibold block">Arena Card Size</span>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { id: 'compact', label: 'Compact' },
                  { id: 'large', label: 'A5 Collector' },
                ] as { id: ArenaCardScale; label: string }[]).map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onChange({ arenaCardScale: sc.id })}
                    className={`py-1.5 rounded-lg border font-bold cursor-pointer ${
                      settings.arenaCardScale === sc.id
                        ? 'bg-indigo-500/25 border-indigo-400 text-indigo-200'
                        : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Collapsible Quick Rules Guide */}
          <section className="pt-3 border-t border-slate-800">
            <details className="rounded-xl bg-slate-800/60 border border-slate-700/80 p-3">
              <summary className="font-bold text-slate-100 flex items-center gap-2 cursor-pointer list-none">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                30-Second How to Play
              </summary>
              <ul className="mt-2.5 space-y-1.5 text-[11px] text-slate-300 list-disc pl-4 leading-relaxed">
                <li><strong>3v3 Squads:</strong> Score <strong>3 KOs</strong> to win. Match 2 or 3 cards from the same anime for bonus HP &amp; starting Energy.</li>
                <li><strong>Flick &amp; Act:</strong> Drag your Active A5 card upward (or click a move) to strike with one of its <strong>3 Attacks</strong> or guard with its <strong>Defend Skill</strong>.</li>
                <li><strong>Energy &amp; Ultimates:</strong> Gain +2 Energy per turn (max 6). Attack 3 (Ultimate) unlocks on <strong>Round 2</strong>.</li>
                <li><strong>Tag Swaps:</strong> Spend your card&apos;s Flick Cost (★) once per turn to swap in a Bench ally without ending your turn. Shields stay on the Active Slot!</li>
                <li><strong>Matchups:</strong> Hit enemy <strong>Weakness</strong> for bonus damage; <strong>Resistance</strong> reduces damage by 20.</li>
              </ul>
            </details>
          </section>
        </div>

        {/* Footer: Reset Saved Data */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/60">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2 px-3 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Saved Data &amp; Settings
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
