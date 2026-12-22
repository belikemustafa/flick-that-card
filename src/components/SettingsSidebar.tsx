import React, { useEffect, useState } from 'react';
import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type {
  AiDifficulty,
  AnimationSpeed,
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
  { id: 'fullart', label: 'Pocket Rainbow EX', hint: 'Grooved rainbow holo & floating text (Default)' },
  { id: 'classic', label: 'Classic Base Set', hint: 'Iconic yellow border & framed art' },
  { id: 'silver', label: 'Modern Silver Holo', hint: 'Brushed metallic silver trim' },
  { id: 'gold', label: 'Gold Secret Rare', hint: 'Obsidian stock & etched gold border' },
];

export const SettingsSidebar: React.FC<SettingsSidebarProps> = ({
  open,
  settings,
  onClose,
  onChange,
  onResetAll,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
        />
      )}

      <aside
        aria-label="Game Settings Sidebar"
        aria-hidden={!open}
        {...(!open ? { inert: true as unknown as boolean } : {})}
        className={`fixed top-0 right-0 z-50 h-dvh w-[min(340px,90vw)] bg-white border-l-2 border-[#111111] shadow-2xl flex flex-col text-[#111111] transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b-2 border-[#111111] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 bg-[#111111] text-white text-[10px] font-black">FTC</span>
            <h2 className="text-sm font-black uppercase tracking-tight">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings sidebar"
            className="w-8 h-8 rounded-lg border-[1.5px] border-[#111111] bg-white hover:bg-zinc-100 ftc-ink-shadow-xs flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Controls */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 text-xs">
          {/* Card Style */}
          <section className="space-y-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-zinc-500">
              Card Style
            </div>
            <div className="space-y-1.5">
              {STYLE_OPTIONS.map((opt) => {
                const active = settings.cardStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ cardStyle: opt.id })}
                    className={`w-full text-left px-3 py-2 rounded-xl border-[1.5px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-[#fafafa] text-[#111111] border-zinc-300 hover:border-[#111111]'
                    }`}
                  >
                    <div className="font-black">{opt.label}</div>
                    <div className={`text-[11px] ${active ? 'text-zinc-300' : 'text-zinc-500'}`}>
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Match Mode & Difficulty */}
          <section className="space-y-3 pt-3 border-t border-zinc-200">
            <div className="text-[11px] font-black uppercase tracking-wider text-zinc-500">
              Battle Rules
            </div>

            <div className="space-y-1.5">
              <span className="font-bold text-zinc-700 block">Opponent Mode</span>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { id: 'ai', label: 'VS Smart AI' },
                  { id: 'local2p', label: 'Local 2P' },
                ] as { id: MatchMode; label: string }[]).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChange({ matchMode: m.id })}
                    className={`py-2 rounded-xl border-[1.5px] font-black cursor-pointer ${
                      settings.matchMode === m.id
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-zinc-300 hover:border-[#111111]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {settings.matchMode === 'ai' && (
              <div className="space-y-1.5">
                <span className="font-bold text-zinc-700 block">AI Difficulty</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['rookie', 'tactician', 'ace'] as AiDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => onChange({ aiDifficulty: diff })}
                      className={`py-1.5 rounded-lg border-[1.5px] font-black capitalize cursor-pointer ${
                        settings.aiDifficulty === diff
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#111111] border-zinc-300 hover:border-[#111111]'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="font-bold text-zinc-700 block">Weakness Rule</span>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { id: 'balanced', label: 'Balanced (+30)' },
                  { id: 'classic', label: 'Classic (×2)' },
                ] as { id: WeaknessRule; label: string }[]).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onChange({ weaknessRule: w.id })}
                    className={`py-1.5 rounded-lg border-[1.5px] font-black cursor-pointer ${
                      settings.weaknessRule === w.id
                        ? 'bg-[#e11d48] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-zinc-300 hover:border-[#111111]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Audio & Motion */}
          <section className="space-y-3 pt-3 border-t border-zinc-200">
            <div className="text-[11px] font-black uppercase tracking-wider text-zinc-500">
              Audio &amp; Motion
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="font-bold flex items-center gap-1.5">
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#111111]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-zinc-400" />
                )}
                Sound Effects
              </span>
              <button
                type="button"
                role="switch"
                aria-label="Toggle sound effects"
                aria-checked={settings.soundEnabled}
                onClick={() => onChange({ soundEnabled: !settings.soundEnabled })}
                className={`w-11 h-6 rounded-full border border-[#111111] p-0.5 transition-colors cursor-pointer ${
                  settings.soundEnabled ? 'bg-[#111111]' : 'bg-zinc-200'
                }`}
              >
                <span
                  className={`block w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                    settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {settings.soundEnabled && (
              <label className="block space-y-1">
                <div className="flex justify-between text-zinc-500 font-semibold">
                  <span>Volume</span>
                  <span className="tabular-nums text-[#111111] font-bold">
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
                  className="w-full accent-[#111111]"
                />
              </label>
            )}

            <div className="flex items-center justify-between gap-3">
              <span className="font-bold">3D Holo Foil Tilt</span>
              <button
                type="button"
                role="switch"
                aria-label="Toggle 3D holo foil tilt"
                aria-checked={settings.holoTiltEnabled}
                onClick={() => onChange({ holoTiltEnabled: !settings.holoTiltEnabled })}
                className={`w-11 h-6 rounded-full border border-[#111111] p-0.5 transition-colors cursor-pointer ${
                  settings.holoTiltEnabled ? 'bg-[#111111]' : 'bg-zinc-200'
                }`}
              >
                <span
                  className={`block w-4.5 h-4.5 rounded-full bg-white transition-transform ${
                    settings.holoTiltEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="font-bold text-zinc-700 block">Animation Pace</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['normal', 'fast', 'reduced'] as AnimationSpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onChange({ animationSpeed: spd })}
                    className={`py-1.5 rounded-lg border-[1.5px] font-black capitalize cursor-pointer ${
                      settings.animationSpeed === spd
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'bg-white text-[#111111] border-zinc-300 hover:border-[#111111]'
                    }`}
                  >
                    {spd}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Collapsible Quick Rules */}
          <section className="pt-3 border-t border-zinc-200">
            <details className="rounded-xl bg-[#fafafa] border border-zinc-300 p-3">
              <summary className="font-black text-[#111111] cursor-pointer">
                How to Play (30s Guide)
              </summary>
              <ul className="mt-2 space-y-1.5 text-[11px] text-zinc-700 list-disc pl-4 leading-relaxed">
                <li><strong>Score 3 KOs</strong> to win. Match 2 or 3 cards from the same anime for bonus HP &amp; starting Energy.</li>
                <li><strong>Tap any skill right on your card</strong> (3 Attacks or 1 Defend) or swipe upward to flick.</li>
                <li><strong>Ultimates unlock Round 2</strong> so Turn 1 stays fair. Gain +2 Energy per turn (max 6).</li>
                <li><strong>Tag Swap</strong> a Bench fighter once per turn without ending your turn.</li>
              </ul>
            </details>
          </section>
        </div>

        {/* Footer Reset */}
        <div className="px-4 py-3 border-t border-zinc-200 bg-[#fafafa]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2 px-3 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Saved Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="flex-1 py-2 rounded-xl bg-[#e11d48] text-white font-black text-xs cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 py-2 rounded-xl bg-zinc-200 text-[#111111] font-bold text-xs cursor-pointer"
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
