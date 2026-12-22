export type AnimeSeries =
  | 'naruto'
  | 'onepiece'
  | 'berserk'
  | 'chainsawman'
  | 'aot'
  | 'dragonball'
  | 'demonslayer'
  | 'jjk';

export type ElementType =
  | 'chakra'
  | 'flame'
  | 'darksteel'
  | 'blood'
  | 'wind'
  | 'ki'
  | 'water'
  | 'cursed';

export type CardStyleVariant = 'fullart' | 'classic' | 'silver' | 'gold';

export type Rarity = 'R' | 'SR' | 'SSR' | 'UR';

export type AiDifficulty = 'rookie' | 'tactician' | 'ace';

export type MatchMode = 'ai' | 'local2p';

export type WeaknessRule = 'balanced' | 'classic';

export type AnimationSpeed = 'normal' | 'fast' | 'reduced';

export type ArenaCardScale = 'compact' | 'large';

export type AttackEffect =
  | { kind: 'none' }
  | { kind: 'energy'; amount: number }
  | { kind: 'bleed'; turns: number }
  | { kind: 'burn'; turns: number }
  | { kind: 'quickStrike'; bonus: number }
  | { kind: 'cleanse' }
  | { kind: 'coinFlip'; coins: number; perHeads: number }
  | { kind: 'pierce'; amount: number }
  | { kind: 'lifesteal'; amount: number }
  | { kind: 'selfShield'; amount: number }
  | { kind: 'stagger' }
  | { kind: 'execute'; thresholdPct: number; bonus: number }
  | { kind: 'ignoreDefense' }
  | { kind: 'recoil'; amount: number }
  | { kind: 'benchScale'; perAlly: number }
  | { kind: 'guardShatter' }
  | { kind: 'bleedBonus'; bonus: number };

export type DefendEffect =
  | { kind: 'counter'; amount: number }
  | { kind: 'reflect'; pct: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'energy'; amount: number }
  | { kind: 'nextAttackBuff'; amount: number }
  | { kind: 'freeSwap' };

export interface AttackMove {
  name: string;
  cost: 1 | 2 | 3 | 4;
  damage: number;
  description: string;
  effect: AttackEffect;
}

export interface DefendMove {
  name: string;
  cost: 1;
  shield: number;
  description: string;
  effect: DefendEffect;
}

export interface CardDefinition {
  id: string;
  number: string; // "001/080" .. "080/080"
  name: string;
  series: AnimeSeries;
  stage: string;
  subtitle: string;
  rarity: Rarity;
  hp: number;
  speed: number; // 1..10
  type: ElementType;
  weakness: ElementType;
  resistance: ElementType;
  flickCost: 1 | 2 | 3;
  artUrl: string;
  isAceArt?: boolean;
  attacks: [AttackMove, AttackMove, AttackMove];
  defend: DefendMove;
}

export interface PresetSquad {
  id: string;
  name: string;
  series: AnimeSeries;
  cardIds: [string, string, string];
}

export interface SavedSquad {
  id: string;
  name: string;
  cardIds: [string, string, string];
}

export interface FighterStatuses {
  burnTurns: number;
  bleedTurns: number;
  staggered: boolean;
}

export interface FighterState {
  cardId: string;
  hp: number;
  maxHp: number;
  statuses: FighterStatuses;
  ko: boolean;
  damageDealt: number;
}

export interface ActiveSlotBuffs {
  shield: number;
  counterDamage: number;
  reflectPct: number;
  nextAttackBonus: number;
  freeSwapReady: boolean;
}

export interface SynergyInfo {
  bonusHp: number;
  bonusEnergy: number;
  label: string | null;
  series: AnimeSeries | null;
  count: number;
}

export interface PlayerState {
  name: string;
  isAi: boolean;
  fighters: [FighterState, FighterState, FighterState];
  activeIndex: number;
  energy: number;
  prizes: number;
  slotBuffs: ActiveSlotBuffs;
  swappedThisTurn: boolean;
  synergy: SynergyInfo;
}

export interface BattleLogEntry {
  id: number;
  turn: number;
  actor: 0 | 1 | 'system';
  message: string;
  kind: 'info' | 'attack' | 'defend' | 'ko' | 'swap' | 'status' | 'victory';
}

export interface LastActionFeedback {
  id: number;
  actor: 0 | 1;
  target: 0 | 1;
  kind: 'attack' | 'ultimate' | 'defend' | 'swap' | 'charge' | 'ko';
  label: string;
  damage?: number;
  shield?: number;
  heal?: number;
  wasWeakness?: boolean;
  wasResistance?: boolean;
}

export interface MatchSettings {
  cardStyle: CardStyleVariant;
  matchMode: MatchMode;
  aiDifficulty: AiDifficulty;
  weaknessRule: WeaknessRule;
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  animationSpeed: AnimationSpeed;
  holoTiltEnabled: boolean;
  arenaCardScale: ArenaCardScale;
}

export interface MatchState {
  phase: 'playing' | 'needs_replacement' | 'finished';
  round: number; // increments after both players act; Round 2 unlocks Ultimates
  turnNumber: number; // 1, 2, 3...
  activePlayer: 0 | 1;
  turnsTaken: [number, number];
  players: [PlayerState, PlayerState];
  pendingReplacementFor: (0 | 1)[];
  advanceTurnAfterReplacement: boolean;
  winner: 0 | 1 | null;
  weaknessRule: WeaknessRule;
  log: BattleLogEntry[];
  lastAction: LastActionFeedback | null;
  nextLogId: number;
}

export interface PlayerStats {
  wins: number;
  losses: number;
  koCount: number;
  matchesPlayed: number;
  favorites: string[];
}
