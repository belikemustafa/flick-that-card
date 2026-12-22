import type { AnimeSeries, ElementType } from '../types/game';

export interface ElementMeta {
  id: ElementType;
  label: string;
  symbol: string;
  color: string;
  classicBg1: string;
  classicBg2: string;
  modernBg1: string;
  modernBg2: string;
  glow: string;
}

export interface SeriesMeta {
  id: AnimeSeries;
  name: string;
  shortName: string;
  accent: string;
  tagline: string;
}

export const SERIES_LIST: readonly AnimeSeries[] = [
  'naruto',
  'onepiece',
  'berserk',
  'chainsawman',
  'aot',
  'dragonball',
  'demonslayer',
  'jjk',
] as const;

export const SERIES_META: Record<AnimeSeries, SeriesMeta> = {
  naruto: {
    id: 'naruto',
    name: 'Naruto',
    shortName: 'Naruto',
    accent: '#f97316',
    tagline: 'Shinobi legends & chakra arts',
  },
  onepiece: {
    id: 'onepiece',
    name: 'One Piece',
    shortName: 'One Piece',
    accent: '#ef4444',
    tagline: 'Grand Line captains & Haki masters',
  },
  berserk: {
    id: 'berserk',
    name: 'Berserk',
    shortName: 'Berserk',
    accent: '#dc2626',
    tagline: 'Iron will under the crimson Eclipse',
  },
  chainsawman: {
    id: 'chainsawman',
    name: 'Chainsaw Man',
    shortName: 'CSM',
    accent: '#f59e0b',
    tagline: 'Devil hunters & hybrid contracts',
  },
  aot: {
    id: 'aot',
    name: 'Attack on Titan',
    shortName: 'AOT',
    accent: '#10b981',
    tagline: 'Scout Regiment blades & Titans',
  },
  dragonball: {
    id: 'dragonball',
    name: 'Dragon Ball',
    shortName: 'Dragon Ball',
    accent: '#3b82f6',
    tagline: 'Limit-breaking Saiyans & cosmic power',
  },
  demonslayer: {
    id: 'demonslayer',
    name: 'Demon Slayer',
    shortName: 'Demon Slayer',
    accent: '#14b8a6',
    tagline: 'Breathing styles & Nichirin steel',
  },
  jjk: {
    id: 'jjk',
    name: 'Jujutsu Kaisen',
    shortName: 'JJK',
    accent: '#a855f7',
    tagline: 'Cursed techniques & Domain mastery',
  },
};

export const ELEMENT_META: Record<ElementType, ElementMeta> = {
  chakra: {
    id: 'chakra',
    label: 'Chakra',
    symbol: '✦',
    color: '#f97316',
    classicBg1: '#fed7aa',
    classicBg2: '#fb923c',
    modernBg1: '#fff7ed',
    modernBg2: '#fdba74',
    glow: 'rgba(249, 115, 22, 0.55)',
  },
  flame: {
    id: 'flame',
    label: 'Flame',
    symbol: '🔥',
    color: '#ef4444',
    classicBg1: '#fecaca',
    classicBg2: '#f87171',
    modernBg1: '#fef2f2',
    modernBg2: '#fca5a5',
    glow: 'rgba(239, 68, 68, 0.55)',
  },
  darksteel: {
    id: 'darksteel',
    label: 'Dark Steel',
    symbol: '⚔',
    color: '#991b1b',
    classicBg1: '#d6d3d1',
    classicBg2: '#78716c',
    modernBg1: '#f5f5f4',
    modernBg2: '#a8a29e',
    glow: 'rgba(220, 38, 38, 0.58)',
  },
  blood: {
    id: 'blood',
    label: 'Blood',
    symbol: '⚙',
    color: '#d97706',
    classicBg1: '#fde68a',
    classicBg2: '#f59e0b',
    modernBg1: '#fffbeb',
    modernBg2: '#fcd34d',
    glow: 'rgba(245, 158, 11, 0.55)',
  },
  wind: {
    id: 'wind',
    label: 'Wind',
    symbol: '❖',
    color: '#059669',
    classicBg1: '#a7f3d0',
    classicBg2: '#34d399',
    modernBg1: '#ecfdf5',
    modernBg2: '#6ee7b7',
    glow: 'rgba(16, 185, 129, 0.55)',
  },
  ki: {
    id: 'ki',
    label: 'Ki',
    symbol: '⚡',
    color: '#2563eb',
    classicBg1: '#bfdbfe',
    classicBg2: '#60a5fa',
    modernBg1: '#eff6ff',
    modernBg2: '#93c5fd',
    glow: 'rgba(59, 130, 246, 0.6)',
  },
  water: {
    id: 'water',
    label: 'Water',
    symbol: '💧',
    color: '#0d9488',
    classicBg1: '#99f6e4',
    classicBg2: '#2dd4bf',
    modernBg1: '#f0fdfa',
    modernBg2: '#5eead4',
    glow: 'rgba(20, 184, 166, 0.55)',
  },
  cursed: {
    id: 'cursed',
    label: 'Cursed',
    symbol: '☾',
    color: '#9333ea',
    classicBg1: '#e9d5ff',
    classicBg2: '#c084fc',
    modernBg1: '#faf5ff',
    modernBg2: '#d8b4fe',
    glow: 'rgba(168, 85, 247, 0.6)',
  },
};
