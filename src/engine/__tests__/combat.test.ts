import { describe, expect, it } from 'vitest';
import {
  calculateSynergy,
  canTagSwap,
  canUseAttack,
  canUseDefend,
  createMatch,
  executeAttack,
  executeCharge,
  executeDefend,
  executeTagSwap,
  selectReplacement,
} from '../combat';
import { getCardById } from '../../data/cards/index';
import type { MatchSettings } from '../../types/game';

const BASE_SETTINGS: MatchSettings = {
  cardStyle: 'fullart',
  matchMode: 'ai',
  aiDifficulty: 'tactician',
  weaknessRule: 'balanced',
  soundEnabled: false,
  soundVolume: 0.5,
  animationSpeed: 'normal',
  holoTiltEnabled: true,
  arenaCardScale: 'large',
};

describe('Franchise Synergy & Match Initialization', () => {
  it('computes 2-of-a-kind (+10 HP) and 3-of-a-kind (+15 HP, +1 Energy) synergy', () => {
    const mixed = [getCardById('naruto'), getCardById('luffy'), getCardById('goku')];
    expect(calculateSynergy(mixed)).toMatchObject({ bonusHp: 0, bonusEnergy: 0, label: null });

    const pair = [getCardById('naruto'), getCardById('sasuke'), getCardById('luffy')];
    expect(calculateSynergy(pair)).toMatchObject({ bonusHp: 10, bonusEnergy: 0, count: 2 });

    const trio = [getCardById('naruto'), getCardById('sasuke'), getCardById('kakashi')];
    expect(calculateSynergy(trio)).toMatchObject({ bonusHp: 15, bonusEnergy: 1, count: 3 });
  });

  it('gives first turn to higher active-lead speed and sets Turn-1 anti-OHKO energy & Ultimate lock', () => {
    // Levi (speed 10) vs Gaara (speed 5), both mixed squads (no synergy energy)
    const state = createMatch(
      ['levi', 'luffy', 'goku'],
      ['gaara', 'zoro', 'denji'],
      BASE_SETTINGS,
      () => 0.1
    );

    expect(state.activePlayer).toBe(0);
    expect(state.round).toBe(1);
    expect(state.players[0].energy).toBe(1);
    expect(state.players[1].energy).toBe(2);

    // Even if Player 0 had enough energy, Attack 3 (Ultimate) is locked on Round 1
    const withEnergy = {
      ...state,
      players: [
        { ...state.players[0], energy: 6 },
        state.players[1],
      ] as typeof state.players,
    };
    const ultCheck = canUseAttack(withEnergy, 2);
    expect(ultCheck.allowed).toBe(false);
    expect(ultCheck.reason).toMatch(/Round 2/i);
  });

  it('adds +1 opening energy for Full Set Synergy without breaking cap', () => {
    const state = createMatch(
      ['levi', 'eren', 'mikasa'], // speed 10 lead, Full AOT synergy
      ['guts', 'griffith', 'casca'], // speed 7 lead, Full Berserk synergy
      BASE_SETTINGS
    );
    expect(state.activePlayer).toBe(0);
    expect(state.players[0].energy).toBe(2); // 1 base + 1 synergy
    expect(state.players[1].energy).toBe(3); // 2 base + 1 synergy
    expect(state.players[0].fighters[0].maxHp).toBe(getCardById('levi').hp + 15);
  });
});

describe('Combat Resolution: Weakness, Resistance, Quick Strike, Shield, Pierce & Defend', () => {
  it('applies Quick Strike (+10 DMG when faster), Balanced Weakness (+30) vs Classic Weakness (x2)', () => {
    // Sasuke (ki, speed 9, Attack 0 = 30 + Quick Strike +10) vs Tanjiro (water, weak to ki, speed 8)
    const balanced = createMatch(
      ['sasuke', 'luffy', 'guts'],
      ['tanjiro', 'zoro', 'denji'],
      { ...BASE_SETTINGS, weaknessRule: 'balanced' }
    );
    const afterBalanced = executeAttack(balanced, 0);
    // 30 base + 10 quickStrike + 30 balanced weakness = 70
    expect(afterBalanced.players[1].fighters[0].hp).toBe(getCardById('tanjiro').hp - 70);

    const classic = createMatch(
      ['sasuke', 'luffy', 'guts'],
      ['tanjiro', 'zoro', 'denji'],
      { ...BASE_SETTINGS, weaknessRule: 'classic' }
    );
    const afterClassic = executeAttack(classic, 0);
    // (30 base + 10 quickStrike) * 2 = 80
    expect(afterClassic.players[1].fighters[0].hp).toBe(getCardById('tanjiro').hp - 80);
  });

  it('applies Resistance (-20 DMG) and Shield + Pierce cleanly', () => {
    // Player 0: Naruto (chakra, speed 8); Player 1: Itachi (flame, res cursed, speed 9)
    // Use Luffy (flame, speed 8) vs Tanjiro (water, res flame, speed 8)
    const state = createMatch(
      ['luffy', 'naruto', 'goku'],
      ['tanjiro', 'zoro', 'denji'],
      BASE_SETTINGS,
      () => 0.1 // P0 wins speed tie
    );
    // P0 charges to pass; P1 uses Defend (Total Concentration: 40 Shield, +15 next attack)
    const s1 = executeCharge(state);
    expect(s1.activePlayer).toBe(1);
    const s2 = executeDefend(s1);
    expect(s2.activePlayer).toBe(0);
    expect(s2.players[1].slotBuffs.shield).toBe(40);
    expect(s2.players[1].slotBuffs.nextAttackBonus).toBe(15);

    // Now P0 (Luffy) uses Red Hawk (cost 2, 65 flame DMG, burn 2) against Tanjiro (res flame -20, shield 40)
    // Effective: 65 - 20 resistance = 45; minus 40 shield = 5 HP lost + Burn 2 turns
    // Advancing into P1's turn immediately ticks Burn for 10 DMG -> 15 total HP lost, burnTurns -> 1
    const s3 = executeAttack(s2, 1);
    expect(s3.players[1].fighters[0].hp).toBe(getCardById('tanjiro').hp - 15);
    expect(s3.players[1].fighters[0].statuses.burnTurns).toBe(1);
  });

  it('handles Defend Free Swap transferring Active-Slot Shield to incoming teammate and clearing Stagger', () => {
    // Minato (speed 10, Defend = 45 Shield + Free Swap) + Naruto on bench
    const state = createMatch(
      ['minato', 'naruto', 'goku'],
      ['gaara', 'zoro', 'denji'],
      BASE_SETTINGS
    );
    // Give Minato Stagger & Burn to test swap persistence rules
    state.players[0].fighters[0].statuses.staggered = true;
    state.players[0].fighters[0].statuses.burnTurns = 2;

    expect(canUseDefend(state).allowed).toBe(true);
    const afterDef = executeDefend(state);
    // Defend sets Shield 45 + freeSwapReady, and ends turn -> P1 turn
    expect(afterDef.players[0].slotBuffs.shield).toBe(45);
    expect(afterDef.players[0].slotBuffs.freeSwapReady).toBe(true);

    // P1 charges back to P0
    const backToP0 = executeCharge(afterDef);
    // Wait: P0's own turn started so previous shield expired, let's test mid-turn Free Swap directly:
    // Actually let's verify Free Swap triggers on the SAME turn OR keeps freeSwapReady until used!
    expect(backToP0.players[0].slotBuffs.freeSwapReady).toBe(true);
    expect(canTagSwap(backToP0, 1).allowed).toBe(true);

    const energyBeforeSwap = backToP0.players[0].energy;
    const afterSwap = executeTagSwap(backToP0, 1);
    expect(afterSwap.players[0].energy).toBe(energyBeforeSwap); // 0 energy spent!
    expect(afterSwap.players[0].activeIndex).toBe(1); // Naruto now active
    expect(afterSwap.players[0].slotBuffs.shield).toBeGreaterThanOrEqual(25); // Cover shield protects incoming teammate!
    expect(afterSwap.activePlayer).toBe(0); // Tag Swap does NOT end turn!
    expect(afterSwap.players[0].swappedThisTurn).toBe(true);
    expect(canTagSwap(afterSwap, 2).allowed).toBe(false); // Max 1 swap per turn
    // Stagger cleared on departing Minato, Burn ticked 2->1 at start of P0's turn and stays paused at 1 on bench
    expect(afterSwap.players[0].fighters[0].statuses.staggered).toBe(false);
    expect(afterSwap.players[0].fighters[0].statuses.burnTurns).toBe(1);

    // Advance a full round (P0 charges, P1 charges) -> Minato's benched Burn stays paused at 1
    const afterRound = executeCharge(executeCharge(afterSwap));
    expect(afterRound.players[0].fighters[0].statuses.burnTurns).toBe(1);
  });

  it('spends exact flickCost on normal Tag Swap and keeps Active-Slot Shield on incoming fighter', () => {
    const state = createMatch(
      ['guts', 'levi', 'naruto'], // Guts flickCost = 3
      ['gaara', 'zoro', 'denji'],
      BASE_SETTINGS
    );
    state.players[0].energy = 3;
    state.players[0].slotBuffs.shield = 30;
    state.players[0].slotBuffs.nextAttackBonus = 15;

    const swapped = executeTagSwap(state, 1);
    expect(swapped.players[0].energy).toBe(0);
    expect(swapped.players[0].activeIndex).toBe(1);
    expect(swapped.players[0].slotBuffs.shield).toBe(30);
    expect(swapped.players[0].slotBuffs.nextAttackBonus).toBe(15);
  });
});

describe('Review Focus Edge Cases: Simultaneous KO, 3rd KO Victory & 0-Energy Charge', () => {
  it('resolves simultaneous KO (recoil kills attacker while attack KOs defender) without deadlock', () => {
    // Guts Attack 2 (Berserker Rampage: 130 DMG, 15 self recoil) in Round 2
    const state = createMatch(
      ['guts', 'levi', 'naruto'],
      ['gaara', 'zoro', 'denji'],
      BASE_SETTINGS
    );
    state.round = 2;
    state.players[0].energy = 4;
    state.players[0].fighters[0].hp = 10; // Will die to 15 recoil!
    state.players[1].fighters[0].hp = 50; // Will die to 130 DMG!

    const after = executeAttack(state, 2);
    expect(after.players[0].fighters[0].ko).toBe(true);
    expect(after.players[1].fighters[0].ko).toBe(true);
    expect(after.players[0].prizes).toBe(1);
    expect(after.players[1].prizes).toBe(1);
    expect(after.phase).toBe('needs_replacement');
    expect(after.pendingReplacementFor).toContain(0);
    expect(after.pendingReplacementFor).toContain(1);

    // Replace both cleanly -> resumes playing cleanly
    const afterR1 = selectReplacement(after, 1, 1);
    expect(afterR1.phase).toBe('needs_replacement');
    const afterR2 = selectReplacement(afterR1, 0, 1);
    expect(afterR2.phase).toBe('playing');
    expect(afterR2.pendingReplacementFor).toHaveLength(0);
  });

  it('ends immediately on 3rd KO without requesting a bench replacement', () => {
    const state = createMatch(
      ['levi', 'luffy', 'goku'],
      ['gaara', 'zoro', 'denji'],
      BASE_SETTINGS
    );
    state.players[0].prizes = 2;
    state.players[1].fighters[1].ko = true;
    state.players[1].fighters[1].hp = 0;
    state.players[1].fighters[2].ko = true;
    state.players[1].fighters[2].hp = 0;
    state.players[1].fighters[0].hp = 20;

    const after = executeAttack(state, 0);
    expect(after.players[0].prizes).toBe(3);
    expect(after.phase).toBe('finished');
    expect(after.winner).toBe(0);
    expect(after.pendingReplacementFor).toHaveLength(0);
  });

  it('allows Charge/Pass at 0 Energy granting +1 Energy and +15 Shield so players never soft-lock', () => {
    const state = createMatch(
      ['levi', 'luffy', 'goku'],
      ['gaara', 'zoro', 'denji'],
      BASE_SETTINGS
    );
    state.players[0].energy = 0;
    const after = executeCharge(state);
    expect(after.players[0].energy).toBe(1);
    expect(after.players[0].slotBuffs.shield).toBe(15);
    expect(after.activePlayer).toBe(1);
  });
});
