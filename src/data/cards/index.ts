import type { AnimeSeries, CardDefinition, PresetSquad } from '../../types/game';
import { NARUTO_CARDS } from './naruto';
import { ONEPIECE_CARDS } from './onepiece';
import { BERSERK_CARDS } from './berserk';
import { CHAINSAWMAN_CARDS } from './chainsawman';
import { AOT_CARDS } from './aot';
import { DRAGONBALL_CARDS } from './dragonball';
import { DEMONSLAYER_CARDS } from './demonslayer';
import { JJK_CARDS } from './jjk';

export const CARDS_BY_SERIES: Record<AnimeSeries, CardDefinition[]> = {
  naruto: NARUTO_CARDS,
  onepiece: ONEPIECE_CARDS,
  berserk: BERSERK_CARDS,
  chainsawman: CHAINSAWMAN_CARDS,
  aot: AOT_CARDS,
  dragonball: DRAGONBALL_CARDS,
  demonslayer: DEMONSLAYER_CARDS,
  jjk: JJK_CARDS,
};

export const ALL_CARDS: readonly CardDefinition[] = [
  ...NARUTO_CARDS,
  ...ONEPIECE_CARDS,
  ...BERSERK_CARDS,
  ...CHAINSAWMAN_CARDS,
  ...AOT_CARDS,
  ...DRAGONBALL_CARDS,
  ...DEMONSLAYER_CARDS,
  ...JJK_CARDS,
];

export const CARDS_BY_ID: Record<string, CardDefinition> = Object.fromEntries(
  ALL_CARDS.map((card) => [card.id, card])
);

export const PRESET_SQUADS: PresetSquad[] = [
  { id: 'preset-naruto', name: 'Team 7 Legends', series: 'naruto', cardIds: ['naruto', 'sasuke', 'kakashi'] },
  { id: 'preset-onepiece', name: 'Monster Trio', series: 'onepiece', cardIds: ['luffy', 'zoro', 'sanji'] },
  { id: 'preset-berserk', name: 'Band of the Eclipse', series: 'berserk', cardIds: ['guts', 'griffith', 'skullknight'] },
  { id: 'preset-chainsawman', name: 'Special Division 4', series: 'chainsawman', cardIds: ['denji', 'power', 'aki'] },
  { id: 'preset-aot', name: 'Scout Vanguard', series: 'aot', cardIds: ['levi', 'eren', 'mikasa'] },
  { id: 'preset-dragonball', name: 'Saiyan Pride', series: 'dragonball', cardIds: ['goku', 'vegeta', 'gohan'] },
  { id: 'preset-demonslayer', name: 'Demon Slayer Trio', series: 'demonslayer', cardIds: ['tanjiro', 'nezuko', 'rengoku'] },
  { id: 'preset-jjk', name: 'Tokyo Jujutsu Aces', series: 'jjk', cardIds: ['gojo', 'yuji', 'sukuna'] },
];

export function getCardById(id: string): CardDefinition {
  if (!Object.hasOwn(CARDS_BY_ID, id)) {
    throw new Error(`Unknown card ID: ${id}`);
  }
  return CARDS_BY_ID[id];
}
