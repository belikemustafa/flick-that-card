import React, { useCallback, useState } from 'react';
import { Menu } from 'lucide-react';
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
    <div className="h-dvh w-full overflow-hidden flex flex-col bg-white text-[#111111]">
      {/* Slim Clean White Studio + Manga Ink Top Bar (44px) */}
      <header className="h-11 px-3 sm:px-4 border-b-2 border-[#111111] bg-white flex items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 bg-[#111111] text-white text-xs font-black tracking-wider">
            FTC
          </span>
          <nav aria-label="Primary navigation" className="flex items-center gap-1">
            {([
              { id: 'arena', label: 'Arena' },
              { id: 'vault', label: 'Vault' },
              { id: 'builder', label: 'Squads' },
            ] as { id: ActiveTab; label: string }[]).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    playSfx('click', settings.soundEnabled, settings.soundVolume);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-[#111111]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-zinc-600 tabular-nums">
            {stats.wins}W–{stats.losses}L
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open Settings Sidebar"
            aria-expanded={sidebarOpen}
            className="w-8 h-8 rounded-lg border-[1.5px] border-[#111111] bg-white hover:bg-zinc-100 ftc-ink-shadow-xs flex items-center justify-center text-[#111111] cursor-pointer"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main View: Arena is strictly 100% single-screen (no scroll); Vault & Squads scroll internally */}
      <main
        className={`flex-1 min-h-0 w-full ${
          tab === 'arena' ? 'overflow-hidden' : 'overflow-y-auto'
        }`}
      >
        {tab === 'arena' && (
          <BattleArena
            playerSquadIds={activeSquadIds}
            settings={settings}
            onEditSquad={() => setTab('builder')}
            onMatchFinished={handleMatchFinished}
          />
        )}

        {tab === 'vault' && (
          <div className="max-w-6xl mx-auto px-3 sm:px-5 py-4">
            <CardVault
              cardStyle={settings.cardStyle}
              holoEnabled={settings.holoTiltEnabled}
              activeSquadIds={activeSquadIds}
              onQuickAddToSquad={handleQuickAddFromVault}
            />
          </div>
        )}

        {tab === 'builder' && (
          <div className="max-w-5xl mx-auto px-3 sm:px-5 py-4">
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
          </div>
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
