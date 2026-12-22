import { getCardById } from '../data/cards/index';
import { SERIES_META } from '../data/types';
import type {
  ActiveSlotBuffs,
  AnimeSeries,
  BattleLogEntry,
  CardDefinition,
  FighterState,
  MatchSettings,
  MatchState,
  PlayerState,
  SynergyInfo,
} from '../types/game';

export const MAX_ENERGY = 6;
export const PRIZES_TO_WIN = 3;

function emptySlotBuffs(): ActiveSlotBuffs {
  return {
    shield: 0,
    counterDamage: 0,
    reflectPct: 0,
    nextAttackBonus: 0,
    freeSwapReady: false,
  };
}

function cloneState(state: MatchState): MatchState {
  return {
    ...state,
    turnsTaken: [...state.turnsTaken] as [number, number],
    pendingReplacementFor: [...state.pendingReplacementFor],
    log: [...state.log],
    players: state.players.map((p) => ({
      ...p,
      slotBuffs: { ...p.slotBuffs },
      synergy: { ...p.synergy },
      fighters: p.fighters.map((f) => ({
        ...f,
        statuses: { ...f.statuses },
      })) as [FighterState, FighterState, FighterState],
    })) as [PlayerState, PlayerState],
  };
}

function appendLog(
  state: MatchState,
  actor: 0 | 1 | 'system',
  message: string,
  kind: BattleLogEntry['kind']
): void {
  state.log.push({
    id: state.nextLogId++,
    turn: state.turnNumber,
    actor,
    message,
    kind,
  });
  if (state.log.length > 80) {
    state.log.splice(0, state.log.length - 80);
  }
}

export function calculateSynergy(squad: readonly CardDefinition[]): SynergyInfo {
  const counts = new Map<AnimeSeries, number>();
  for (const card of squad) {
    counts.set(card.series, (counts.get(card.series) ?? 0) + 1);
  }
  let topSeries: AnimeSeries | null = null;
  let topCount = 0;
  for (const [series, count] of counts.entries()) {
    if (count > topCount) {
      topSeries = series;
      topCount = count;
    }
  }
  if (topSeries && topCount >= 3) {
    return {
      bonusHp: 15,
      bonusEnergy: 1,
      label: `${SERIES_META[topSeries].name} Full Set (+15 HP, +1 EN)`,
      series: topSeries,
      count: 3,
    };
  }
  if (topSeries && topCount === 2) {
    return {
      bonusHp: 10,
      bonusEnergy: 0,
      label: `${SERIES_META[topSeries].name} Duo (+10 HP)`,
      series: topSeries,
      count: 2,
    };
  }
  return {
    bonusHp: 0,
    bonusEnergy: 0,
    label: null,
    series: null,
    count: topCount,
  };
}

function buildPlayer(
  name: string,
  isAi: boolean,
  squadIds: [string, string, string]
): PlayerState {
  const cards = squadIds.map((id) => getCardById(id));
  const synergy = calculateSynergy(cards);

  const fighters = cards.map((card): FighterState => {
    const getsSynergyHp =
      synergy.bonusHp > 0 && (synergy.count >= 3 || card.series === synergy.series);
    const maxHp = card.hp + (getsSynergyHp ? synergy.bonusHp : 0);
    return {
      cardId: card.id,
      hp: maxHp,
      maxHp,
      statuses: { burnTurns: 0, bleedTurns: 0, staggered: false },
      ko: false,
      damageDealt: 0,
    };
  }) as [FighterState, FighterState, FighterState];

  return {
    name,
    isAi,
    fighters,
    activeIndex: 0,
    energy: 0,
    prizes: 0,
    slotBuffs: emptySlotBuffs(),
    swappedThisTurn: false,
    synergy,
  };
}

export function createMatch(
  p1SquadIds: [string, string, string],
  p2SquadIds: [string, string, string],
  settings: MatchSettings,
  rng: () => number = Math.random
): MatchState {
  const p1 = buildPlayer('Player 1', false, p1SquadIds);
  const p2 = buildPlayer(
    settings.matchMode === 'ai' ? `FTC AI (${settings.aiDifficulty})` : 'Player 2',
    settings.matchMode === 'ai',
    p2SquadIds
  );

  const p1Lead = getCardById(p1.fighters[0].cardId);
  const p2Lead = getCardById(p2.fighters[0].cardId);

  let firstPlayer: 0 | 1;
  if (p1Lead.speed > p2Lead.speed) {
    firstPlayer = 0;
  } else if (p2Lead.speed > p1Lead.speed) {
    firstPlayer = 1;
  } else {
    firstPlayer = rng() < 0.5 ? 0 : 1;
  }
  const secondPlayer: 0 | 1 = firstPlayer === 0 ? 1 : 0;

  const players: [PlayerState, PlayerState] = [p1, p2];
  // Opening energy balance: first mover starts at 1 (+1 full synergy), second starts at 2 (+1 full synergy)
  players[firstPlayer].energy = Math.min(MAX_ENERGY, 1 + players[firstPlayer].synergy.bonusEnergy);
  players[secondPlayer].energy = Math.min(MAX_ENERGY, 2 + players[secondPlayer].synergy.bonusEnergy);

  const state: MatchState = {
    phase: 'playing',
    round: 1,
    turnNumber: 1,
    activePlayer: firstPlayer,
    turnsTaken: [0, 0],
    players,
    pendingReplacementFor: [],
    advanceTurnAfterReplacement: false,
    winner: null,
    weaknessRule: settings.weaknessRule,
    log: [],
    lastAction: null,
    nextLogId: 1,
  };

  const leadName = getCardById(players[firstPlayer].fighters[0].cardId).name;
  appendLog(
    state,
    'system',
    `Duel begins! ${players[firstPlayer].name}'s ${leadName} (SPD ${getCardById(players[firstPlayer].fighters[0].cardId).speed}) moves first. Ultimates unlock on Round 2.`,
    'info'
  );

  return state;
}

export function getHealthyBenchIndices(player: PlayerState): number[] {
  const indices: number[] = [];
  for (let i = 0; i < player.fighters.length; i++) {
    if (i !== player.activeIndex && !player.fighters[i].ko) {
      indices.push(i);
    }
  }
  return indices;
}

export function canUseAttack(
  state: MatchState,
  attackIndex: 0 | 1 | 2
): { allowed: boolean; reason?: string } {
  if (state.phase !== 'playing') {
    return { allowed: false, reason: 'Match is not accepting actions.' };
  }
  const player = state.players[state.activePlayer];
  const fighter = player.fighters[player.activeIndex];
  if (fighter.ko) {
    return { allowed: false, reason: 'Active fighter is KO.' };
  }
  const card = getCardById(fighter.cardId);
  const move = card.attacks[attackIndex];
  if (attackIndex === 2 && state.round < 2) {
    return { allowed: false, reason: 'Ultimates unlock on Round 2.' };
  }
  if (player.energy < move.cost) {
    return { allowed: false, reason: `Needs ${move.cost} Energy.` };
  }
  return { allowed: true };
}

export function canUseDefend(state: MatchState): { allowed: boolean; reason?: string } {
  if (state.phase !== 'playing') {
    return { allowed: false, reason: 'Match is not accepting actions.' };
  }
  const player = state.players[state.activePlayer];
  const fighter = player.fighters[player.activeIndex];
  if (fighter.ko) {
    return { allowed: false, reason: 'Active fighter is KO.' };
  }
  const card = getCardById(fighter.cardId);
  if (player.energy < card.defend.cost) {
    return { allowed: false, reason: `Needs ${card.defend.cost} Energy.` };
  }
  return { allowed: true };
}

export function canTagSwap(
  state: MatchState,
  benchIndex: number
): { allowed: boolean; reason?: string; cost?: number } {
  if (state.phase !== 'playing') {
    return { allowed: false, reason: 'Match is not accepting actions.' };
  }
  const player = state.players[state.activePlayer];
  if (player.swappedThisTurn) {
    return { allowed: false, reason: 'Already swapped once this turn.' };
  }
  if (benchIndex < 0 || benchIndex >= player.fighters.length || benchIndex === player.activeIndex) {
    return { allowed: false, reason: 'Invalid bench slot.' };
  }
  if (player.fighters[benchIndex].ko) {
    return { allowed: false, reason: 'Bench fighter is KO.' };
  }
  const activeCard = getCardById(player.fighters[player.activeIndex].cardId);
  const cost = player.slotBuffs.freeSwapReady ? 0 : activeCard.flickCost;
  if (player.energy < cost) {
    return { allowed: false, reason: `Needs ${cost} Energy to flick-swap.` };
  }
  return { allowed: true, cost };
}

export interface DamageCalculation {
  rawDamage: number;
  finalDamage: number;
  shieldBlocked: number;
  wasWeakness: boolean;
  wasResistance: boolean;
  coinHeads?: number;
}

export function computeAttackDamage(
  state: MatchState,
  actorIdx: 0 | 1,
  attackIndex: 0 | 1 | 2,
  rng: () => number = Math.random
): DamageCalculation {
  const defenderIdx: 0 | 1 = actorIdx === 0 ? 1 : 0;
  const attackerPlayer = state.players[actorIdx];
  const defenderPlayer = state.players[defenderIdx];
  const attackerFighter = attackerPlayer.fighters[attackerPlayer.activeIndex];
  const defenderFighter = defenderPlayer.fighters[defenderPlayer.activeIndex];
  const attackerCard = getCardById(attackerFighter.cardId);
  const defenderCard = getCardById(defenderFighter.cardId);
  const move = attackerCard.attacks[attackIndex];

  let dmg = move.damage;
  let coinHeads: number | undefined;

  switch (move.effect.kind) {
    case 'quickStrike':
      if (attackerCard.speed > defenderCard.speed) {
        dmg += move.effect.bonus;
      }
      break;
    case 'execute':
      if (defenderFighter.hp / defenderFighter.maxHp < move.effect.thresholdPct / 100) {
        dmg += move.effect.bonus;
      }
      break;
    case 'bleedBonus':
      if (defenderFighter.statuses.bleedTurns > 0) {
        dmg += move.effect.bonus;
      }
      break;
    case 'benchScale': {
      const aliveBench = getHealthyBenchIndices(attackerPlayer).length;
      dmg += aliveBench * move.effect.perAlly;
      break;
    }
    case 'coinFlip': {
      let heads = 0;
      for (let i = 0; i < move.effect.coins; i++) {
        if (rng() >= 0.5) heads++;
      }
      coinHeads = heads;
      dmg += heads * move.effect.perHeads;
      break;
    }
    default:
      break;
  }

  // Active-slot next-attack bonus
  dmg += attackerPlayer.slotBuffs.nextAttackBonus;

  // Type matchups
  const wasWeakness = defenderCard.weakness === attackerCard.type;
  const wasResistance = defenderCard.resistance === attackerCard.type;

  if (wasWeakness) {
    if (state.weaknessRule === 'classic') {
      dmg = dmg * 2;
    } else {
      dmg += 30;
    }
  }
  if (wasResistance) {
    dmg = Math.max(0, dmg - 20);
  }

  // Attacker Stagger debuff
  if (attackerFighter.statuses.staggered) {
    dmg = Math.max(0, dmg - 15);
  }

  const rawDamage = Math.max(0, Math.round(dmg));

  // Defender Shield resolution
  let effectiveShield = defenderPlayer.slotBuffs.shield;
  if (move.effect.kind === 'ignoreDefense' || move.effect.kind === 'guardShatter') {
    effectiveShield = 0;
  } else if (move.effect.kind === 'pierce') {
    effectiveShield = Math.max(0, effectiveShield - move.effect.amount);
  }

  const shieldBlocked = Math.min(rawDamage, effectiveShield);
  const finalDamage = Math.max(0, rawDamage - shieldBlocked);

  return {
    rawDamage,
    finalDamage,
    shieldBlocked,
    wasWeakness,
    wasResistance,
    coinHeads,
  };
}

function finalizeTurnOrReplacements(state: MatchState, actingPlayer: 0 | 1): MatchState {
  // Check immediate 3-prize victory (acting player priority on double 3rd-KO)
  const otherPlayer: 0 | 1 = actingPlayer === 0 ? 1 : 0;
  if (state.players[actingPlayer].prizes >= PRIZES_TO_WIN) {
    state.phase = 'finished';
    state.winner = actingPlayer;
    state.pendingReplacementFor = [];
    appendLog(state, 'system', `${state.players[actingPlayer].name} claims 3 KOs and wins the duel!`, 'victory');
    return state;
  }
  if (state.players[otherPlayer].prizes >= PRIZES_TO_WIN) {
    state.phase = 'finished';
    state.winner = otherPlayer;
    state.pendingReplacementFor = [];
    appendLog(state, 'system', `${state.players[otherPlayer].name} claims 3 KOs and wins the duel!`, 'victory');
    return state;
  }

  // Collect any active fighter KOs that need bench replacement
  const pending: (0 | 1)[] = [];
  for (const idx of [otherPlayer, actingPlayer] as const) {
    const p = state.players[idx];
    if (p.fighters[p.activeIndex].ko && getHealthyBenchIndices(p).length > 0) {
      pending.push(idx);
    }
  }

  if (pending.length > 0) {
    state.phase = 'needs_replacement';
    state.pendingReplacementFor = pending;
    state.advanceTurnAfterReplacement = true;
    return state;
  }

  return advanceToNextTurn(state);
}

function advanceToNextTurn(state: MatchState): MatchState {
  const prevPlayer = state.activePlayer;
  state.turnsTaken[prevPlayer] += 1;
  state.players[prevPlayer].swappedThisTurn = false;

  const nextPlayer: 0 | 1 = prevPlayer === 0 ? 1 : 0;
  state.activePlayer = nextPlayer;
  state.turnNumber += 1;

  // Round advances once both players have completed a round of turns
  state.round = Math.min(state.turnsTaken[0], state.turnsTaken[1]) + 1;

  const incoming = state.players[nextPlayer];
  // Clear incoming player's own previous defensive shield/counter/reflect at start of their turn
  // Keep nextAttackBonus & freeSwapReady until consumed!
  incoming.slotBuffs.shield = 0;
  incoming.slotBuffs.counterDamage = 0;
  incoming.slotBuffs.reflectPct = 0;

  // Energy regen (+2 Energy after each player's opening turn)
  if (state.turnsTaken[nextPlayer] > 0) {
    incoming.energy = Math.min(MAX_ENERGY, incoming.energy + 2);
  }

  // Status ticks on incoming player's active fighter (Burn & Bleed pause while benched)
  const activeFighter = incoming.fighters[incoming.activeIndex];
  const activeCard = getCardById(activeFighter.cardId);

  if (!activeFighter.ko && activeFighter.statuses.burnTurns > 0) {
    activeFighter.hp = Math.max(0, activeFighter.hp - 10);
    activeFighter.statuses.burnTurns -= 1;
    appendLog(state, nextPlayer, `${activeCard.name} suffers 10 Burn damage.`, 'status');
  }
  if (!activeFighter.ko && activeFighter.hp > 0 && activeFighter.statuses.bleedTurns > 0) {
    activeFighter.hp = Math.max(0, activeFighter.hp - 10);
    activeFighter.statuses.bleedTurns -= 1;
    appendLog(state, nextPlayer, `${activeCard.name} suffers 10 Bleed damage.`, 'status');
  }

  if (!activeFighter.ko && activeFighter.hp <= 0) {
    activeFighter.ko = true;
    state.players[prevPlayer].prizes += 1;
    appendLog(state, 'system', `${activeCard.name} succumbed to status damage! KO!`, 'ko');
    if (state.players[prevPlayer].prizes >= PRIZES_TO_WIN) {
      state.phase = 'finished';
      state.winner = prevPlayer;
      appendLog(state, 'system', `${state.players[prevPlayer].name} claims 3 KOs and wins the duel!`, 'victory');
      return state;
    }
    if (getHealthyBenchIndices(incoming).length > 0) {
      state.phase = 'needs_replacement';
      state.pendingReplacementFor = [nextPlayer];
      state.advanceTurnAfterReplacement = false;
      return state;
    }
  }

  state.phase = 'playing';
  return state;
}

export function executeAttack(
  prevState: MatchState,
  attackIndex: 0 | 1 | 2,
  rng: () => number = Math.random
): MatchState {
  const check = canUseAttack(prevState, attackIndex);
  if (!check.allowed) {
    return prevState;
  }

  const state = cloneState(prevState);
  const actorIdx = state.activePlayer;
  const defenderIdx: 0 | 1 = actorIdx === 0 ? 1 : 0;
  const attackerPlayer = state.players[actorIdx];
  const defenderPlayer = state.players[defenderIdx];
  const attackerFighter = attackerPlayer.fighters[attackerPlayer.activeIndex];
  const defenderFighter = defenderPlayer.fighters[defenderPlayer.activeIndex];
  const attackerCard = getCardById(attackerFighter.cardId);
  const defenderCard = getCardById(defenderFighter.cardId);
  const move = attackerCard.attacks[attackIndex];

  // Spend energy & compute damage
  attackerPlayer.energy -= move.cost;
  const calc = computeAttackDamage(state, actorIdx, attackIndex, rng);

  // Consume one-shot attacker buffs/debuffs
  attackerPlayer.slotBuffs.nextAttackBonus = 0;
  attackerFighter.statuses.staggered = false;

  // Shatter defender shield if Guard Shatter
  if (move.effect.kind === 'guardShatter' && defenderPlayer.slotBuffs.shield > 0) {
    defenderPlayer.slotBuffs.shield = 0;
  } else if (calc.shieldBlocked > 0) {
    defenderPlayer.slotBuffs.shield = Math.max(0, defenderPlayer.slotBuffs.shield - calc.shieldBlocked);
  }

  // Apply HP damage
  defenderFighter.hp = Math.max(0, defenderFighter.hp - calc.finalDamage);
  attackerFighter.damageDealt += calc.finalDamage;

  const extraTags: string[] = [];
  if (calc.wasWeakness) extraTags.push('WEAKNESS!');
  if (calc.wasResistance) extraTags.push('RESISTED');
  if (calc.shieldBlocked > 0) extraTags.push(`${calc.shieldBlocked} blocked`);
  if (calc.coinHeads !== undefined) extraTags.push(`${calc.coinHeads} heads`);

  appendLog(
    state,
    actorIdx,
    `${attackerCard.name} used ${move.name} for ${calc.finalDamage} DMG${extraTags.length ? ` (${extraTags.join(', ')})` : ''}.`,
    'attack'
  );

  // Apply secondary attack effects
  let healAmt = 0;
  switch (move.effect.kind) {
    case 'energy':
      attackerPlayer.energy = Math.min(MAX_ENERGY, attackerPlayer.energy + move.effect.amount);
      break;
    case 'cleanse':
      attackerFighter.statuses = { burnTurns: 0, bleedTurns: 0, staggered: false };
      break;
    case 'selfShield':
      attackerPlayer.slotBuffs.shield += move.effect.amount;
      break;
    case 'lifesteal':
      if (calc.finalDamage > 0) {
        const before = attackerFighter.hp;
        attackerFighter.hp = Math.min(attackerFighter.maxHp, attackerFighter.hp + move.effect.amount);
        healAmt = attackerFighter.hp - before;
      }
      break;
    case 'burn':
      if (defenderFighter.hp > 0) {
        defenderFighter.statuses.burnTurns = Math.max(defenderFighter.statuses.burnTurns, move.effect.turns);
      }
      break;
    case 'bleed':
      if (defenderFighter.hp > 0) {
        defenderFighter.statuses.bleedTurns = Math.max(defenderFighter.statuses.bleedTurns, move.effect.turns);
      }
      break;
    case 'stagger':
      if (defenderFighter.hp > 0) {
        defenderFighter.statuses.staggered = true;
      }
      break;
    default:
      break;
  }

  // Defender KO check before recoil/counter so scoring 3rd KO wins cleanly
  if (defenderFighter.hp <= 0) {
    defenderFighter.ko = true;
    attackerPlayer.prizes += 1;
    appendLog(state, 'system', `${defenderCard.name} is KO'd! ${attackerPlayer.name} scores a Prize Point (${attackerPlayer.prizes}/3).`, 'ko');
  }

  // Trigger Defender Counter / Reflect (if attack connected and match isn't already won by 3rd KO)
  if (attackerPlayer.prizes < PRIZES_TO_WIN && calc.rawDamage > 0) {
    if (defenderPlayer.slotBuffs.counterDamage > 0) {
      const counterDmg = defenderPlayer.slotBuffs.counterDamage;
      attackerFighter.hp = Math.max(0, attackerFighter.hp - counterDmg);
      defenderPlayer.slotBuffs.counterDamage = 0;
      appendLog(state, defenderIdx, `${defenderCard.name}'s Counter strikes back for ${counterDmg} DMG!`, 'defend');
    }
    if (defenderPlayer.slotBuffs.reflectPct > 0 && calc.rawDamage > 0) {
      const reflected = Math.max(5, Math.round((calc.rawDamage * defenderPlayer.slotBuffs.reflectPct) / 100));
      attackerFighter.hp = Math.max(0, attackerFighter.hp - reflected);
      defenderPlayer.slotBuffs.reflectPct = 0;
      appendLog(state, defenderIdx, `${defenderCard.name} reflects ${reflected} DMG back!`, 'defend');
    }
  }

  // Apply Recoil damage to attacker (unless attacker already won with 3rd KO)
  if (attackerPlayer.prizes < PRIZES_TO_WIN && move.effect.kind === 'recoil') {
    attackerFighter.hp = Math.max(0, attackerFighter.hp - move.effect.amount);
    appendLog(state, actorIdx, `${attackerCard.name} takes ${move.effect.amount} recoil DMG.`, 'status');
  }

  // Attacker self-KO check (from recoil / counter / reflect)
  if (!attackerFighter.ko && attackerFighter.hp <= 0) {
    attackerFighter.ko = true;
    defenderPlayer.prizes += 1;
    appendLog(state, 'system', `${attackerCard.name} went down from recoil/counter! ${defenderPlayer.name} scores a Prize Point (${defenderPlayer.prizes}/3).`, 'ko');
  }

  state.lastAction = {
    id: state.nextLogId,
    actor: actorIdx,
    target: defenderIdx,
    kind: defenderFighter.ko ? 'ko' : attackIndex === 2 ? 'ultimate' : 'attack',
    label: move.name,
    damage: calc.finalDamage,
    heal: healAmt || undefined,
    wasWeakness: calc.wasWeakness,
    wasResistance: calc.wasResistance,
  };

  return finalizeTurnOrReplacements(state, actorIdx);
}

export function executeDefend(prevState: MatchState): MatchState {
  const check = canUseDefend(prevState);
  if (!check.allowed) {
    return prevState;
  }

  const state = cloneState(prevState);
  const actorIdx = state.activePlayer;
  const player = state.players[actorIdx];
  const fighter = player.fighters[player.activeIndex];
  const card = getCardById(fighter.cardId);
  const def = card.defend;

  player.energy -= def.cost;
  player.slotBuffs.shield += def.shield;

  let healAmt = 0;
  switch (def.effect.kind) {
    case 'counter':
      player.slotBuffs.counterDamage = Math.max(player.slotBuffs.counterDamage, def.effect.amount);
      break;
    case 'reflect':
      player.slotBuffs.reflectPct = Math.max(player.slotBuffs.reflectPct, def.effect.pct);
      break;
    case 'heal': {
      const before = fighter.hp;
      fighter.hp = Math.min(fighter.maxHp, fighter.hp + def.effect.amount);
      healAmt = fighter.hp - before;
      break;
    }
    case 'energy':
      player.energy = Math.min(MAX_ENERGY, player.energy + def.effect.amount);
      break;
    case 'nextAttackBuff':
      player.slotBuffs.nextAttackBonus += def.effect.amount;
      break;
    case 'freeSwap':
      player.slotBuffs.freeSwapReady = true;
      break;
  }

  appendLog(
    state,
    actorIdx,
    `${card.name} defended with ${def.name} (+${def.shield} Shield${healAmt ? `, +${healAmt} HP` : ''}).`,
    'defend'
  );

  state.lastAction = {
    id: state.nextLogId,
    actor: actorIdx,
    target: actorIdx,
    kind: 'defend',
    label: def.name,
    shield: def.shield,
    heal: healAmt || undefined,
  };

  return finalizeTurnOrReplacements(state, actorIdx);
}

export function executeTagSwap(prevState: MatchState, benchIndex: number): MatchState {
  const check = canTagSwap(prevState, benchIndex);
  if (!check.allowed) {
    return prevState;
  }

  const state = cloneState(prevState);
  const actorIdx = state.activePlayer;
  const player = state.players[actorIdx];
  const outgoingFighter = player.fighters[player.activeIndex];
  const outgoingCard = getCardById(outgoingFighter.cardId);
  const incomingCard = getCardById(player.fighters[benchIndex].cardId);

  const cost = check.cost ?? 0;
  player.energy -= cost;
  const usedFreeSwap = player.slotBuffs.freeSwapReady;
  if (usedFreeSwap) {
    player.slotBuffs.freeSwapReady = false;
    player.slotBuffs.shield += 25;
  }

  // Clear Stagger on swap; Burn & Bleed remain paused on bench; Active-slot buffs persist!
  outgoingFighter.statuses.staggered = false;
  player.activeIndex = benchIndex;
  player.swappedThisTurn = true;

  appendLog(
    state,
    actorIdx,
    `${player.name} flick-swapped ${outgoingCard.name} out for ${incomingCard.name} (${usedFreeSwap ? 'Free Swap, +25 Cover Shield' : `${cost} EN`}).`,
    'swap'
  );

  state.lastAction = {
    id: state.nextLogId,
    actor: actorIdx,
    target: actorIdx,
    kind: 'swap',
    label: `Tag In: ${incomingCard.name}`,
  };

  return state;
}

export function executeCharge(prevState: MatchState): MatchState {
  if (prevState.phase !== 'playing') {
    return prevState;
  }
  const state = cloneState(prevState);
  const actorIdx = state.activePlayer;
  const player = state.players[actorIdx];
  const card = getCardById(player.fighters[player.activeIndex].cardId);

  player.energy = Math.min(MAX_ENERGY, player.energy + 1);
  player.slotBuffs.shield += 15;

  appendLog(
    state,
    actorIdx,
    `${card.name} focused Energy (+1 EN, +15 Shield).`,
    'defend'
  );

  state.lastAction = {
    id: state.nextLogId,
    actor: actorIdx,
    target: actorIdx,
    kind: 'charge',
    label: 'Focus Charge',
    shield: 15,
  };

  return finalizeTurnOrReplacements(state, actorIdx);
}

export function selectReplacement(
  prevState: MatchState,
  playerIndex: 0 | 1,
  benchIndex: number
): MatchState {
  if (prevState.phase !== 'needs_replacement') {
    return prevState;
  }
  if (!prevState.pendingReplacementFor.includes(playerIndex)) {
    return prevState;
  }
  const targetPlayer = prevState.players[playerIndex];
  if (
    benchIndex < 0 ||
    benchIndex >= targetPlayer.fighters.length ||
    targetPlayer.fighters[benchIndex].ko
  ) {
    return prevState;
  }

  const state = cloneState(prevState);
  const player = state.players[playerIndex];
  player.activeIndex = benchIndex;
  // Fresh fighter entering after KO gets a clean slot (old shield cleared)
  player.slotBuffs.shield = 0;
  player.slotBuffs.counterDamage = 0;
  player.slotBuffs.reflectPct = 0;

  const incomingCard = getCardById(player.fighters[benchIndex].cardId);
  appendLog(state, playerIndex, `${player.name} flicked ${incomingCard.name} onto the arena!`, 'swap');

  state.pendingReplacementFor = state.pendingReplacementFor.filter((p) => p !== playerIndex);

  if (state.pendingReplacementFor.length > 0) {
    return state;
  }

  const shouldAdvance = state.advanceTurnAfterReplacement;
  state.advanceTurnAfterReplacement = false;

  if (!shouldAdvance) {
    state.phase = 'playing';
    return state;
  }

  return advanceToNextTurn(state);
}
