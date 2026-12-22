import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  loadActiveSquadIds,
  loadSavedSquads,
  loadSettings,
  loadStats,
  resetAllSavedData,
  saveActiveSquadIds,
  saveSavedSquads,
  saveSettings,
  saveStats,
} from '../storage';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('Defensive localStorage Persistence (Review Focus #4)', () => {
  let store: Storage;

  beforeEach(() => {
    store = createMemoryStorage();
  });

  it('returns Style 3 (fullart) and balanced defaults on empty storage', () => {
    const settings = loadSettings(store);
    expect(settings).toEqual(DEFAULT_SETTINGS);
    expect(settings.cardStyle).toBe('fullart');
    expect(settings.aiDifficulty).toBe('tactician');
    expect(settings.weaknessRule).toBe('balanced');
  });

  it('recovers safely from corrupted JSON and invalid enum fields', () => {
    store.setItem('ftc.settings.v1', '{broken-json');
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);

    store.setItem(
      'ftc.settings.v1',
      JSON.stringify({
        cardStyle: 'unknown-style',
        aiDifficulty: 'godmode',
        soundVolume: 999,
        soundEnabled: false,
      })
    );
    const recovered = loadSettings(store);
    expect(recovered.cardStyle).toBe('fullart');
    expect(recovered.aiDifficulty).toBe('tactician');
    expect(recovered.soundVolume).toBe(1);
    expect(recovered.soundEnabled).toBe(false);
  });

  it('filters out invalid or duplicate card IDs in saved squads and active squad', () => {
    store.setItem('ftc.activeSquad.v1', JSON.stringify(['nonexistent', 'naruto', 'naruto']));
    const active = loadActiveSquadIds(store);
    expect(active).toHaveLength(3);
    expect(new Set(active).size).toBe(3);

    store.setItem(
      'ftc.savedSquads.v1',
      JSON.stringify([
        { id: 'bad1', name: 'Bad', cardIds: ['missing', 'naruto', 'luffy'] },
        { id: 'bad2', name: 'Dupes', cardIds: ['naruto', 'naruto', 'luffy'] },
        { id: 'good1', name: 'Valid Trio', cardIds: ['naruto', 'luffy', 'gojo'] },
      ])
    );
    const squads = loadSavedSquads(store);
    expect(squads).toHaveLength(1);
    expect(squads[0].name).toBe('Valid Trio');
  });

  it('round-trips valid settings, squads, stats, and resets cleanly', () => {
    saveSettings({ ...DEFAULT_SETTINGS, cardStyle: 'gold', weaknessRule: 'classic' }, store);
    saveActiveSquadIds(['goku', 'gojo', 'levi'], store);
    saveSavedSquads([{ id: 's1', name: 'Aces', cardIds: ['goku', 'gojo', 'levi'] }], store);
    saveStats({ wins: 4, losses: 1, koCount: 14, matchesPlayed: 5, favorites: ['gojo'] }, store);

    expect(loadSettings(store).cardStyle).toBe('gold');
    expect(loadActiveSquadIds(store)).toEqual(['goku', 'gojo', 'levi']);
    expect(loadSavedSquads(store)).toHaveLength(1);
    expect(loadStats(store).wins).toBe(4);

    resetAllSavedData(store);
    expect(loadSettings(store).cardStyle).toBe('fullart');
    expect(loadStats(store).wins).toBe(0);
  });

  it('rejects Object.prototype property names like toString/constructor/valueOf in squads and favorites', () => {
    store.setItem('ftc.activeSquad.v1', JSON.stringify(['toString', 'constructor', 'valueOf']));
    const active = loadActiveSquadIds(store);
    expect(active).not.toContain('toString');
    expect(active).toHaveLength(3);

    store.setItem(
      'ftc.stats.v1',
      JSON.stringify({ wins: 1, losses: 0, koCount: 3, matchesPlayed: 1, favorites: ['toString', 'gojo'] })
    );
    expect(loadStats(store).favorites).toEqual(['gojo']);
  });

  it('recovers cleanly when Storage getItem/setItem/removeItem throw SecurityError', () => {
    const throwingStore: Storage = {
      get length() {
        return 0;
      },
      clear: () => {
        throw new Error('SecurityError');
      },
      getItem: () => {
        throw new Error('SecurityError');
      },
      key: () => null,
      removeItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };

    expect(() => loadSettings(throwingStore)).not.toThrow();
    expect(() => loadActiveSquadIds(throwingStore)).not.toThrow();
    expect(() => loadSavedSquads(throwingStore)).not.toThrow();
    expect(() => loadStats(throwingStore)).not.toThrow();
    expect(() => resetAllSavedData(throwingStore)).not.toThrow();
  });
});
