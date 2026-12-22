import React, { useCallback, useState } from 'react';
import { Layers, Settings, Sparkles, Swords, Trophy, Users } from 'lucide-react';
import { playSfx } from './audio/sfx';
import { BattleArena } from './components/BattleArena';
import { CardVault } from './components/CardVault';
import { SettingsSidebar } from './components/SettingsSidebar';
import { SquadBuilder } from './components/SquadBuilder';
import {
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  loadActiveSquadIds,
  loadSavedSquads,
  loadSettings,
  loadStats,
  resetAllSavedData,
  saveActiveSquadIds,
  saveSavedSquads,
  saveSettings,
  saveStats,
} from './state/storage';
import type { MatchSettings, PlayerStats, SavedSquad } from './types/game';

type ActiveTab = 'arena' | 'vault' | 'builder';

export const App: React.FC = () => {
  const [tab, setTab] = useState<ActiveTab>('arena');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [settings, setSettings] = useState<MatchSettings>(() => loadSettings());
  const [activeSquadIds, setActiveSquadIds] = useState<[string, string, string]>(() =>
    loadActiveSquadIds()
  );
  const [savedSquads, setSavedSquads] = useState<SavedSquad[]>(() => loadSavedSquads());
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());

  const handleSettingsChange = useCallback((patch: Partial<MatchSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      playSfx('click', next.soundEnabled, next.soundVolume);
      return next;
    });
  }, []);

  const handleUpdateSquad = useCallback((ids: [string, string, string]) => {
    setActiveSquadIds(ids);
    saveActiveSquadIds(ids);
  }, []);

  const handleQuickAddFromVault = useCallback(
    (cardId: string) => {
      if (activeSquadIds.includes(cardId)) return;
      const next: [string, string, string] = [activeSquadIds[0], activeSquadIds[1], cardId];
      handleUpdateSquad(next);
      playSfx('click', settings.soundEnabled, settings.soundVolume);
    },
    [activeSquadIds, handleUpdateSquad, settings.soundEnabled, settings.soundVolume]
  );

  const handleSaveSquad = useCallback((name: string, cardIds: [string, string, string]) => {
    setSavedSquads((prev) => {
      const next = [
        ...prev,
        { id: `sq-${Date.now()}`, name: name.trim().slice(0, 32), cardIds },
      ].slice(0, 5);
      saveSavedSquads(next);
      return next;
    });
  }, []);

  const handleDeleteSavedSquad = useCallback((id: string) => {
    setSavedSquads((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveSavedSquads(next);
      return next;
    });
  }, []);

  const handleMatchFinished = useCallback((didPlayer1Win: boolean, player1KOs: number) => {
    setStats((prev) => {
      const next: PlayerStats = {
        ...prev,
        wins: prev.wins + (didPlayer1Win ? 1 : 0),
        losses: prev.losses + (didPlayer1Win ? 0 : 1),
        koCount: prev.koCount + player1KOs,
        matchesPlayed: prev.matchesPlayed + 1,
      };
      saveStats(next);
      return next;
    });
  }, []);

  const handleResetAll = useCallback(() => {
    resetAllSavedData();
    setSettings({ ...DEFAULT_SETTINGS });
    setActiveSquadIds(loadActiveSquadIds());
    setSavedSquads([]);
    setStats({ ...DEFAULT_STATS, favorites: [] });
  }, []);

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Clean, Simple Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400 flex items-center justify-center shadow-lg shadow-indigo-500/25 shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black tracking-tight text-white truncate">
                Flick That Card <span className="text-indigo-400">(FTC)</span>
              </div>
              <div className="hidden sm:block text-[11px] text-slate-400 leading-none">
                8 Anime Sets • 80 A5 Cards • 3v3 Tactical Arena
              </div>
            </div>
          </div>

          {/* 3 Clean View Tabs */}
          <nav aria-label="Primary navigation" className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            {([
              { id: 'arena', label: 'Arena', icon: Swords },
              { id: 'vault', label: 'Vault (80)', icon: Layers },
              { id: 'builder', label: 'Squads', icon: Users },
            ] as { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[]).map(
              (item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      playSfx('click', settings.soundEnabled, settings.soundVolume);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              }
            )}
          </nav>

          {/* Record Pill + Settings Sidebar Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {stats.wins}W – {stats.losses}L
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open Settings Sidebar"
              aria-expanded={sidebarOpen}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-100 flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-4 h-4 text-indigo-400" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5">
        {tab === 'arena' && (
          <BattleArena
            playerSquadIds={activeSquadIds}
            settings={settings}
            onEditSquad={() => setTab('builder')}
            onMatchFinished={handleMatchFinished}
          />
        )}

        {tab === 'vault' && (
          <CardVault
            cardStyle={settings.cardStyle}
            holoEnabled={settings.holoTiltEnabled}
            activeSquadIds={activeSquadIds}
            onQuickAddToSquad={handleQuickAddFromVault}
          />
        )}

        {tab === 'builder' && (
          <SquadBuilder
            activeSquadIds={activeSquadIds}
            savedSquads={savedSquads}
            cardStyle={settings.cardStyle}
            holoEnabled={settings.holoTiltEnabled}
            onUpdateActiveSquad={handleUpdateSquad}
            onSaveSquad={handleSaveSquad}
            onDeleteSavedSquad={handleDeleteSavedSquad}
            onLaunchBattle={() => setTab('arena')}
          />
        )}
      </main>

      {/* Dedicated Collapsible Settings Sidebar */}
      <SettingsSidebar
        open={sidebarOpen}
        settings={settings}
        onClose={() => setSidebarOpen(false)}
        onChange={handleSettingsChange}
        onResetAll={handleResetAll}
      />
    </div>
  );
};

export default App;
