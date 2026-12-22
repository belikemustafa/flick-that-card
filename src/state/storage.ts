import { CARDS_BY_ID, PRESET_SQUADS } from '../data/cards/index';
import type {
  AiDifficulty,
  AnimationSpeed,
  ArenaCardScale,
  CardStyleVariant,
  MatchMode,
  MatchSettings,
  PlayerStats,
  SavedSquad,
  WeaknessRule,
} from '../types/game';

const KEYS = {
  settings: 'ftc.settings.v1',
  activeSquad: 'ftc.activeSquad.v1',
  savedSquads: 'ftc.savedSquads.v1',
  stats: 'ftc.stats.v1',
} as const;

export const DEFAULT_SETTINGS: MatchSettings = {
  cardStyle: 'fullart',
  matchMode: 'ai',
  aiDifficulty: 'tactician',
  weaknessRule: 'balanced',
  soundEnabled: true,
  soundVolume: 0.45,
  animationSpeed: 'normal',
  holoTiltEnabled: true,
  arenaCardScale: 'large',
};

export const DEFAULT_STATS: PlayerStats = {
  wins: 0,
  losses: 0,
  koCount: 0,
  matchesPlayed: 0,
  favorites: [],
};

const VALID_STYLES = new Set<CardStyleVariant>(['fullart', 'classic', 'silver', 'gold']);
const VALID_MODES = new Set<MatchMode>(['ai', 'local2p']);
const VALID_DIFFS = new Set<AiDifficulty>(['rookie', 'tactician', 'ace']);
const VALID_WEAKNESS = new Set<WeaknessRule>(['balanced', 'classic']);
const VALID_ANIM = new Set<AnimationSpeed>(['normal', 'fast', 'reduced']);
const VALID_SCALE = new Set<ArenaCardScale>(['compact', 'large']);

function getStore(custom?: Storage): Storage | null {
  if (custom) return custom;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function safeGetItem(store: Storage | null, key: string): string | null {
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function safeRemoveItem(store: Storage | null, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Ignore storage security errors
  }
}

function safeParse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function isKnownCardId(id: unknown): id is string {
  return typeof id === 'string' && Object.hasOwn(CARDS_BY_ID, id);
}

export function isValidSquadIds(ids: unknown): ids is [string, string, string] {
  if (!Array.isArray(ids) || ids.length !== 3) return false;
  if (!ids.every((id) => isKnownCardId(id))) return false;
  return new Set(ids).size === 3;
}

export function loadSettings(customStore?: Storage): MatchSettings {
  const store = getStore(customStore);
  const parsed = safeParse(safeGetItem(store, KEYS.settings));
  if (!parsed || typeof parsed !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = parsed as Record<string, unknown>;
  const vol =
    typeof obj.soundVolume === 'number' && Number.isFinite(obj.soundVolume)
      ? Math.min(1, Math.max(0, obj.soundVolume))
      : DEFAULT_SETTINGS.soundVolume;

  return {
    cardStyle: VALID_STYLES.has(obj.cardStyle as CardStyleVariant)
      ? (obj.cardStyle as CardStyleVariant)
      : DEFAULT_SETTINGS.cardStyle,
    matchMode: VALID_MODES.has(obj.matchMode as MatchMode)
      ? (obj.matchMode as MatchMode)
      : DEFAULT_SETTINGS.matchMode,
    aiDifficulty: VALID_DIFFS.has(obj.aiDifficulty as AiDifficulty)
      ? (obj.aiDifficulty as AiDifficulty)
      : DEFAULT_SETTINGS.aiDifficulty,
    weaknessRule: VALID_WEAKNESS.has(obj.weaknessRule as WeaknessRule)
      ? (obj.weaknessRule as WeaknessRule)
      : DEFAULT_SETTINGS.weaknessRule,
    soundEnabled:
      typeof obj.soundEnabled === 'boolean' ? obj.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
    soundVolume: vol,
    animationSpeed: VALID_ANIM.has(obj.animationSpeed as AnimationSpeed)
      ? (obj.animationSpeed as AnimationSpeed)
      : DEFAULT_SETTINGS.animationSpeed,
    holoTiltEnabled:
      typeof obj.holoTiltEnabled === 'boolean'
        ? obj.holoTiltEnabled
        : DEFAULT_SETTINGS.holoTiltEnabled,
    arenaCardScale: VALID_SCALE.has(obj.arenaCardScale as ArenaCardScale)
      ? (obj.arenaCardScale as ArenaCardScale)
      : DEFAULT_SETTINGS.arenaCardScale,
  };
}

export function saveSettings(settings: MatchSettings, customStore?: Storage): void {
  const store = getStore(customStore);
  if (!store) return;
  try {
    store.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveSquadIds(customStore?: Storage): [string, string, string] {
  const store = getStore(customStore);
  const parsed = safeParse(safeGetItem(store, KEYS.activeSquad));
  if (isValidSquadIds(parsed)) {
    return parsed;
  }
  return [...PRESET_SQUADS[0].cardIds] as [string, string, string];
}

export function saveActiveSquadIds(ids: [string, string, string], customStore?: Storage): void {
  const store = getStore(customStore);
  if (!store || !isValidSquadIds(ids)) return;
  try {
    store.setItem(KEYS.activeSquad, JSON.stringify(ids));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedSquads(customStore?: Storage): SavedSquad[] {
  const store = getStore(customStore);
  const parsed = safeParse(safeGetItem(store, KEYS.savedSquads));
  if (!Array.isArray(parsed)) return [];
  const valid: SavedSquad[] = [];
  const seenIds = new Set<string>();
  for (const item of parsed) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as SavedSquad).id === 'string' &&
      (item as SavedSquad).id.trim().length > 0 &&
      !seenIds.has((item as SavedSquad).id) &&
      typeof (item as SavedSquad).name === 'string' &&
      (item as SavedSquad).name.trim().length > 0 &&
      isValidSquadIds((item as SavedSquad).cardIds)
    ) {
      seenIds.add((item as SavedSquad).id);
      valid.push({
        id: (item as SavedSquad).id,
        name: (item as SavedSquad).name.trim().slice(0, 32),
        cardIds: (item as SavedSquad).cardIds,
      });
    }
    if (valid.length >= 5) break;
  }
  return valid;
}

export function saveSavedSquads(squads: SavedSquad[], customStore?: Storage): void {
  const store = getStore(customStore);
  if (!store) return;
  try {
    store.setItem(KEYS.savedSquads, JSON.stringify(squads.slice(0, 5)));
  } catch {
    // Ignore quota errors
  }
}

export function loadStats(customStore?: Storage): PlayerStats {
  const store = getStore(customStore);
  const parsed = safeParse(safeGetItem(store, KEYS.stats));
  if (!parsed || typeof parsed !== 'object') {
    return { ...DEFAULT_STATS, favorites: [] };
  }
  const obj = parsed as Record<string, unknown>;
  const num = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  const favs = Array.isArray(obj.favorites)
    ? obj.favorites.filter((id): id is string => isKnownCardId(id))
    : [];

  return {
    wins: num(obj.wins),
    losses: num(obj.losses),
    koCount: num(obj.koCount),
    matchesPlayed: num(obj.matchesPlayed),
    favorites: Array.from(new Set(favs)),
  };
}

export function saveStats(stats: PlayerStats, customStore?: Storage): void {
  const store = getStore(customStore);
  if (!store) return;
  try {
    store.setItem(KEYS.stats, JSON.stringify(stats));
  } catch {
    // Ignore quota errors
  }
}

export function resetAllSavedData(customStore?: Storage): void {
  const store = getStore(customStore);
  if (!store) return;
  safeRemoveItem(store, KEYS.settings);
  safeRemoveItem(store, KEYS.activeSquad);
  safeRemoveItem(store, KEYS.savedSquads);
  safeRemoveItem(store, KEYS.stats);
}
