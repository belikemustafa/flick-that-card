import { describe, expect, it } from 'vitest';
import { chooseAiAction, chooseAiReplacement } from '../ai';
import {
  createMatch,
  executeAttack,
  executeCharge,
  executeDefend,
  executeTagSwap,
  selectReplacement,
} from '../combat';
import { PRESET_SQUADS } from '../../data/cards/index';
import type { AiDifficulty, MatchSettings } from '../../types/game';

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

describe('3-Tier AI Opponent', () => {
  it('picks a guaranteed lethal KO attack on tactician and ace tiers', () => {
    const state = createMatch(
      ['levi', 'luffy', 'goku'],
      ['gaara', 'zoro', 'denji'],
      BASE_SETTINGS
    );
    state.round = 2;
    state.players[0].energy = 3;
    state.players[1].fighters[0].hp = 30; // Attack 0 (30+10 Quick Strike) is lethal!

    const tactDecision = chooseAiAction(state, 'tactician', () => 0.5);
    const aceDecision = chooseAiAction(state, 'ace', () => 0.5);
    expect(tactDecision.type).toBe('attack');
    expect(aceDecision.type).toBe('attack');
  });

  it('defends or swaps when low HP against a charged opponent on ace tier', () => {
    const state = createMatch(
      ['tanjiro', 'rengoku', 'giyu'], // Tanjiro (water, weak to ki)
      ['goku', 'vegeta', 'gohan'], // Goku (ki)
      BASE_SETTINGS
    );
    state.round = 2;
    state.activePlayer = 0;
    state.players[0].energy = 2;
    state.players[0].fighters[0].hp = 55;
    state.players[1].energy = 4; // Goku can Spirit Bomb or Kamehameha!

    const decision = chooseAiAction(state, 'ace', () => 0.5);
    expect(['defend', 'swap']).toContain(decision.type);
  });

  it('completes 60 full AI-vs-AI stress matches cleanly across all difficulties, presets, and weakness modes', () => {
    const difficulties: AiDifficulty[] = ['rookie', 'tactician', 'ace'];
    let seed = 1337;
    const seededRng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    let completed = 0;
    for (let m = 0; m < 60; m++) {
      const p1Preset = PRESET_SQUADS[m % PRESET_SQUADS.length];
      const p2Preset = PRESET_SQUADS[(m + 3) % PRESET_SQUADS.length];
      const diff = difficulties[m % difficulties.length];
      const weaknessRule = m % 2 === 0 ? 'balanced' : 'classic';

      let state = createMatch(
        p1Preset.cardIds,
        p2Preset.cardIds,
        { ...BASE_SETTINGS, aiDifficulty: diff, weaknessRule },
        seededRng
      );

      let safetySteps = 0;
      while (state.phase !== 'finished' && safetySteps < 200) {
        safetySteps++;
        if (state.phase === 'needs_replacement') {
          const who = state.pendingReplacementFor[0];
          const benchIdx = chooseAiReplacement(state, who, diff);
          const next = selectReplacement(state, who, benchIdx);
          expect(next).not.toBe(state);
          state = next;
          continue;
        }

        const decision = chooseAiAction(state, diff, seededRng);
        let next = state;
        if (decision.type === 'attack') {
          next = executeAttack(state, decision.index, seededRng);
        } else if (decision.type === 'defend') {
          next = executeDefend(state);
        } else if (decision.type === 'swap') {
          next = executeTagSwap(state, decision.benchIndex);
        } else {
          next = executeCharge(state);
        }
        expect(next, `Match ${m} step ${safetySteps} produced no-op for ${JSON.stringify(decision)}`).not.toBe(state);
        state = next;
      }

      expect(state.phase, `Match ${m} (${p1Preset.name} vs ${p2Preset.name}) did not finish`).toBe('finished');
      expect([0, 1]).toContain(state.winner);
      completed++;
    }

    expect(completed).toBe(60);
  });
});
