import { getCardById } from '../data/cards/index';
import type { AiDifficulty, MatchState } from '../types/game';
import {
  canTagSwap,
  canUseAttack,
  canUseDefend,
  computeAttackDamage,
  getHealthyBenchIndices,
} from './combat';

export type AiDecision =
  | { type: 'attack'; index: 0 | 1 | 2 }
  | { type: 'defend' }
  | { type: 'swap'; benchIndex: number }
  | { type: 'charge' };

function matchupScore(attackerId: string, defenderId: string): number {
  const atk = getCardById(attackerId);
  const def = getCardById(defenderId);
  let score = 0;
  if (def.weakness === atk.type) score += 35;
  if (def.resistance === atk.type) score -= 20;
  if (atk.weakness === def.type) score -= 35;
  if (atk.resistance === def.type) score += 20;
  return score;
}

export function chooseAiReplacement(
  state: MatchState,
  playerIndex: 0 | 1,
  difficulty: AiDifficulty
): number {
  const player = state.players[playerIndex];
  const opponent = state.players[playerIndex === 0 ? 1 : 0];
  const bench = getHealthyBenchIndices(player);

  if (bench.length === 0) {
    throw new Error(`No healthy bench cards left for player ${playerIndex}`);
  }
  if (bench.length === 1 || difficulty === 'rookie') {
    return bench[0];
  }

  const oppCardId = opponent.fighters[opponent.activeIndex].cardId;
  let bestIdx = bench[0];
  let bestScore = -Infinity;

  for (const idx of bench) {
    const f = player.fighters[idx];
    const hpRatio = f.hp / f.maxHp;
    const score = matchupScore(f.cardId, oppCardId) + hpRatio * 30;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }

  return bestIdx;
}

export function chooseAiAction(
  state: MatchState,
  difficulty: AiDifficulty,
  rng: () => number = Math.random
): AiDecision {
  const actorIdx = state.activePlayer;
  const defenderIdx: 0 | 1 = actorIdx === 0 ? 1 : 0;
  const player = state.players[actorIdx];
  const opponent = state.players[defenderIdx];
  const activeFighter = player.fighters[player.activeIndex];
  const oppFighter = opponent.fighters[opponent.activeIndex];
  const activeCard = getCardById(activeFighter.cardId);
  const oppCard = getCardById(oppFighter.cardId);

  const legalAttacks: (0 | 1 | 2)[] = ([0, 1, 2] as const).filter(
    (idx) => canUseAttack(state, idx).allowed
  );
  const defendAllowed = canUseDefend(state).allowed;
  const legalSwaps = getHealthyBenchIndices(player).filter((b) => canTagSwap(state, b).allowed);

  // Rookie: playful, slightly randomized legal choices biased toward attacking
  if (difficulty === 'rookie') {
    if (legalAttacks.length > 0 && rng() < 0.72) {
      const idx = legalAttacks[Math.floor(rng() * legalAttacks.length)];
      return { type: 'attack', index: idx };
    }
    if (defendAllowed && rng() < 0.55) {
      return { type: 'defend' };
    }
    if (legalAttacks.length > 0) {
      return { type: 'attack', index: legalAttacks[0] };
    }
    return { type: 'charge' };
  }

  // Score all legal attacks deterministically (use neutral 0.5 coin expectation for scoring)
  let lethalAttack: { index: 0 | 1 | 2; cost: number } | null = null;
  let bestAttack: { index: 0 | 1 | 2; score: number; damage: number } | null = null;

  for (const idx of legalAttacks) {
    const move = activeCard.attacks[idx];
    const calc = computeAttackDamage(state, actorIdx, idx, () => 0.5);
    const dmg = calc.finalDamage;

    // Immediate KO check (prefer cheapest lethal)
    if (dmg >= oppFighter.hp) {
      // Avoid self-KO recoil if another lethal exists
      const selfKoRisk = move.effect.kind === 'recoil' && activeFighter.hp <= move.effect.amount;
      if (!lethalAttack || (!selfKoRisk && move.cost < lethalAttack.cost)) {
        lethalAttack = { index: idx, cost: move.cost };
      }
    }

    let score = dmg;
    if (move.effect.kind === 'burn' && oppFighter.statuses.burnTurns === 0) score += 16;
    if (move.effect.kind === 'bleed' && oppFighter.statuses.bleedTurns === 0) score += 16;
    if (move.effect.kind === 'stagger' && !oppFighter.statuses.staggered) score += 14;
    if (move.effect.kind === 'energy') score += 15;
    if (move.effect.kind === 'lifesteal' && activeFighter.hp < activeFighter.maxHp - 15) score += 14;
    if (move.effect.kind === 'selfShield') score += 12;
    if (move.effect.kind === 'cleanse' && (activeFighter.statuses.burnTurns > 0 || activeFighter.statuses.bleedTurns > 0 || activeFighter.statuses.staggered)) {
      score += 20;
    }
    if (move.effect.kind === 'recoil' && activeFighter.hp <= move.effect.amount + 10) {
      score -= 40;
    }
    // Slight efficiency bonus for higher damage-per-energy
    score += dmg / (move.cost * 3);

    if (!bestAttack || score > bestAttack.score) {
      bestAttack = { index: idx, score, damage: dmg };
    }
  }

  // Always take a clean lethal KO!
  if (lethalAttack) {
    return { type: 'attack', index: lethalAttack.index };
  }

  const hpPct = activeFighter.hp / activeFighter.maxHp;
  const badMatchup = activeCard.weakness === oppCard.type;
  const oppThreatensUlt = state.round >= 2 && opponent.energy >= 3;

  // Ace-tier proactive bench swap when facing a bad Weakness matchup or low HP
  if (difficulty === 'ace' && legalSwaps.length > 0 && (badMatchup || hpPct < 0.35)) {
    const currentMatch = matchupScore(activeFighter.cardId, oppFighter.cardId);
    let bestBench: { idx: number; score: number } | null = null;
    for (const bIdx of legalSwaps) {
      const bf = player.fighters[bIdx];
      const mScore = matchupScore(bf.cardId, oppFighter.cardId) + (bf.hp / bf.maxHp) * 25;
      if (mScore > currentMatch + 25 && (!bestBench || mScore > bestBench.score)) {
        bestBench = { idx: bIdx, score: mScore };
      }
    }
    // Only swap if we'll still have >= 1 energy left to act (or free swap)
    if (bestBench) {
      const swapCost = canTagSwap(state, bestBench.idx).cost ?? 99;
      if (player.energy - swapCost >= 1) {
        return { type: 'swap', benchIndex: bestBench.idx };
      }
    }
  }

  // Defensive awareness when low HP or opponent threatens an Ultimate
  if (defendAllowed) {
    const shouldDefend =
      (hpPct < 0.45 && oppThreatensUlt) ||
      (difficulty === 'ace' && badMatchup && hpPct < 0.55 && oppThreatensUlt) ||
      (hpPct < 0.32 && activeCard.defend.effect.kind === 'heal');

    if (shouldDefend && (!bestAttack || bestAttack.damage < oppFighter.hp * 0.65)) {
      return { type: 'defend' };
    }
  }

  // Otherwise fire best attack
  if (bestAttack) {
    return { type: 'attack', index: bestAttack.index };
  }

  // Fallback: Defend if affordable, else Charge/Pass
  if (defendAllowed && rng() < 0.5) {
    return { type: 'defend' };
  }
  return { type: 'charge' };
}
