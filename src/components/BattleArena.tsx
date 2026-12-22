import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BatteryCharging,
  Lock,
  RefreshCw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { playSfx } from '../audio/sfx';
import { getCardById, PRESET_SQUADS } from '../data/cards/index';
import { ELEMENT_META } from '../data/types';
import { chooseAiAction, chooseAiReplacement } from '../engine/ai';
import {
  canTagSwap,
  canUseAttack,
  canUseDefend,
  computeAttackDamage,
  createMatch,
  executeAttack,
  executeCharge,
  executeDefend,
  executeTagSwap,
  getHealthyBenchIndices,
  MAX_ENERGY,
  selectReplacement,
} from '../engine/combat';
import type { MatchSettings, MatchState } from '../types/game';
import { PokemonA5Card } from './PokemonA5Card';

interface BattleArenaProps {
  playerSquadIds: [string, string, string];
  settings: MatchSettings;
  onEditSquad: () => void;
  onMatchFinished: (didPlayer1Win: boolean, player1KOs: number) => void;
}

function pickRandomEnemyPreset(excludeIds: [string, string, string]): string {
  const candidates = PRESET_SQUADS.filter(
    (p) => p.cardIds.join(',') !== excludeIds.join(',')
  );
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? PRESET_SQUADS[1];
  return chosen.id;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  playerSquadIds,
  settings,
  onEditSquad,
  onMatchFinished,
}) => {
  const [enemyPresetId, setEnemyPresetId] = useState<string>(() =>
    pickRandomEnemyPreset(playerSquadIds)
  );

  const enemySquadIds = useMemo<[string, string, string]>(() => {
    const found = PRESET_SQUADS.find((p) => p.id === enemyPresetId) ?? PRESET_SQUADS[1];
    return [...found.cardIds] as [string, string, string];
  }, [enemyPresetId]);

  const [match, setMatch] = useState<MatchState>(() =>
    createMatch(playerSquadIds, enemySquadIds, settings)
  );

  // Busy lock + synchronous ref prevents double-click / multi-flick race conditions (Review Focus #3)
  const [isBusy, setIsBusy] = useState(false);
  const busyRef = useRef(false);
  const actionTimerRef = useRef<number | null>(null);
  const matchGenRef = useRef(0);
  const [flickedActor, setFlickedActor] = useState<0 | 1 | null>(null);
  const [hitTarget, setHitTarget] = useState<0 | 1 | null>(null);
  const [shieldTarget, setShieldTarget] = useState<0 | 1 | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [flickPrimed, setFlickPrimed] = useState(false);
  const [passVeilFor, setPassVeilFor] = useState<0 | 1 | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const dragStartY = useRef<number | null>(null);
  const reportedMatchRef = useRef(false);

  const clearPendingActionTimer = () => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
  };

  useEffect(() => clearPendingActionTimer, []);

  const animDelayMs =
    settings.animationSpeed === 'reduced' ? 90 : settings.animationSpeed === 'fast' ? 240 : 480;
  const aiThinkMs =
    settings.animationSpeed === 'reduced' ? 180 : settings.animationSpeed === 'fast' ? 360 : 680;

  // Sync live weaknessRule setting into current match
  useEffect(() => {
    setMatch((prev) =>
      prev.weaknessRule === settings.weaknessRule
        ? prev
        : { ...prev, weaknessRule: settings.weaknessRule }
    );
  }, [settings.weaknessRule]);

  // Reset match if user edits their squad, changes opponent preset, or toggles AI/2P mode
  const resetKey = `${playerSquadIds.join('|')}__${enemyPresetId}__${settings.matchMode}`;
  const lastResetKey = useRef(resetKey);
  useEffect(() => {
    if (lastResetKey.current !== resetKey) {
      lastResetKey.current = resetKey;
      matchGenRef.current += 1;
      clearPendingActionTimer();
      reportedMatchRef.current = false;
      busyRef.current = false;
      setIsBusy(false);
      setFlickPrimed(false);
      setPassVeilFor(null);
      setMatch(createMatch(playerSquadIds, enemySquadIds, settings));
    }
  }, [resetKey, playerSquadIds, enemySquadIds, settings]);

  // Report win/loss stats once per finished match
  useEffect(() => {
    if (match.phase === 'finished' && match.winner !== null && !reportedMatchRef.current) {
      reportedMatchRef.current = true;
      playSfx('victory', settings.soundEnabled, settings.soundVolume);
      onMatchFinished(match.winner === 0, match.players[0].prizes);
    }
  }, [match.phase, match.winner, match.players, onMatchFinished, settings.soundEnabled, settings.soundVolume]);

  // Trigger visual/audio feedback whenever match.lastAction changes
  const lastPlayedActionIdRef = useRef<number | null>(null);
  useEffect(() => {
    const act = match.lastAction;
    if (!act || lastPlayedActionIdRef.current === act.id) return;
    lastPlayedActionIdRef.current = act.id;

    if (act.kind === 'attack' || act.kind === 'ultimate' || act.kind === 'ko') {
      setFlickedActor(act.actor);
      setHitTarget(act.target);
      playSfx(
        act.kind === 'ko' ? 'ko' : act.kind === 'ultimate' ? 'ultimate' : 'attack',
        settings.soundEnabled,
        settings.soundVolume
      );
    } else if (act.kind === 'defend' || act.kind === 'charge') {
      setShieldTarget(act.actor);
      playSfx('defend', settings.soundEnabled, settings.soundVolume);
    } else if (act.kind === 'swap') {
      setFlickedActor(act.actor);
      playSfx('swap', settings.soundEnabled, settings.soundVolume);
    }

    const timer = window.setTimeout(() => {
      setFlickedActor(null);
      setHitTarget(null);
      setShieldTarget(null);
    }, animDelayMs + 80);

    return () => window.clearTimeout(timer);
  }, [match.lastAction, animDelayMs, settings.soundEnabled, settings.soundVolume]);

  // AI turn & AI KO replacement automation
  useEffect(() => {
    if (match.phase === 'finished') return;

    // Auto-select bench replacement for AI player
    if (match.phase === 'needs_replacement') {
      const nextWho = match.pendingReplacementFor[0];
      if (nextWho !== undefined && match.players[nextWho].isAi) {
        busyRef.current = true;
        setIsBusy(true);
        const timer = window.setTimeout(() => {
          const benchIdx = chooseAiReplacement(match, nextWho, settings.aiDifficulty);
          setMatch((curr) => selectReplacement(curr, nextWho, benchIdx));
          busyRef.current = false;
          setIsBusy(false);
        }, aiThinkMs);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    // AI action turn
    if (match.phase === 'playing' && match.players[match.activePlayer].isAi) {
      busyRef.current = true;
      setIsBusy(true);
      const timer = window.setTimeout(() => {
        const decision = chooseAiAction(match, settings.aiDifficulty);
        setMatch((curr) => {
          if (curr.phase !== 'playing' || !curr.players[curr.activePlayer].isAi) return curr;
          if (decision.type === 'attack') return executeAttack(curr, decision.index);
          if (decision.type === 'defend') return executeDefend(curr);
          if (decision.type === 'swap') return executeTagSwap(curr, decision.benchIndex);
          return executeCharge(curr);
        });
        busyRef.current = false;
        setIsBusy(false);
      }, aiThinkMs);
      return () => window.clearTimeout(timer);
    }
  }, [match, settings.aiDifficulty, aiThinkMs]);

  const startFreshMatch = (nextEnemyId?: string) => {
    const resolvedEnemyId = nextEnemyId ?? enemyPresetId;
    matchGenRef.current += 1;
    clearPendingActionTimer();
    lastResetKey.current = `${playerSquadIds.join('|')}__${resolvedEnemyId}__${settings.matchMode}`;
    if (nextEnemyId) setEnemyPresetId(nextEnemyId);
    const enemyPreset = PRESET_SQUADS.find((p) => p.id === resolvedEnemyId) ?? PRESET_SQUADS[1];
    reportedMatchRef.current = false;
    lastPlayedActionIdRef.current = null;
    busyRef.current = false;
    setIsBusy(false);
    setFlickPrimed(false);
    setPassVeilFor(null);
    playSfx('flick', settings.soundEnabled, settings.soundVolume);
    setMatch(
      createMatch(
        playerSquadIds,
        [...enemyPreset.cardIds] as [string, string, string],
        settings
      )
    );
  };

  // Determine which side sits at the bottom (human active side in 2P, or Player 1 in VS AI)
  const viewerIdx: 0 | 1 =
    settings.matchMode === 'local2p' ? match.activePlayer : 0;
  const topIdx: 0 | 1 = viewerIdx === 0 ? 1 : 0;

  const bottomPlayer = match.players[viewerIdx];
  const topPlayer = match.players[topIdx];
  const bottomActive = bottomPlayer.fighters[bottomPlayer.activeIndex];
  const topActive = topPlayer.fighters[topPlayer.activeIndex];
  const bottomCard = getCardById(bottomActive.cardId);
  const topCard = getCardById(topActive.cardId);

  const isHumanTurn =
    match.phase === 'playing' &&
    !match.players[match.activePlayer].isAi &&
    !isBusy &&
    passVeilFor === null;

  const applyHumanTurnAction = (updater: (curr: MatchState) => MatchState, endsTurn: boolean) => {
    if (!isHumanTurn || busyRef.current) return;
    busyRef.current = true;
    setIsBusy(true);
    setFlickPrimed(false);

    const genAtAction = matchGenRef.current;
    const prevActor = match.activePlayer;
    let nextActor: 0 | 1 = prevActor;
    let nextPhase: MatchState['phase'] = match.phase;

    setMatch((curr) => {
      const next = updater(curr);
      nextActor = next.activePlayer;
      nextPhase = next.phase;
      return next;
    });

    clearPendingActionTimer();
    actionTimerRef.current = window.setTimeout(() => {
      actionTimerRef.current = null;
      if (matchGenRef.current !== genAtAction) return;
      busyRef.current = false;
      setIsBusy(false);
      if (
        endsTurn &&
        settings.matchMode === 'local2p' &&
        nextPhase === 'playing' &&
        nextActor !== prevActor
      ) {
        setPassVeilFor(nextActor);
      }
    }, Math.min(260, animDelayMs));
  };

  // Drag-up-to-flick pointer gesture on Active A5 Card
  const handleCardPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!isHumanTurn) return;
    dragStartY.current = e.clientY;
    setDragOffsetY(0);
  };

  const handleCardPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (dragStartY.current === null || !isHumanTurn) return;
    const dy = e.clientY - dragStartY.current;
    if (dy < 0) {
      setDragOffsetY(Math.max(-64, dy));
    }
  };

  const handleCardPointerUp: React.PointerEventHandler<HTMLDivElement> = () => {
    if (dragStartY.current === null) return;
    const draggedUp = dragOffsetY <= -36;
    dragStartY.current = null;
    setDragOffsetY(0);
    if (draggedUp && isHumanTurn) {
      playSfx('flick', settings.soundEnabled, settings.soundVolume);
      setFlickedActor(viewerIdx);
      setFlickPrimed(true);
      window.setTimeout(() => setFlickedActor(null), 500);
    }
  };

  const humanReplacementNeeded =
    match.phase === 'needs_replacement' &&
    match.pendingReplacementFor[0] !== undefined &&
    !match.players[match.pendingReplacementFor[0]].isAi
      ? match.pendingReplacementFor[0]
      : null;

  const cardSize = settings.arenaCardScale === 'large' ? 'md' : 'sm';
  const defCheck = canUseDefend(match);

  // Compute MVP card for Match Summary
  const mvpFighter = useMemo(() => {
    const all = [...match.players[0].fighters, ...match.players[1].fighters];
    return all.reduce((best, f) => (f.damageDealt > best.damageDealt ? f : best), all[0]);
  }, [match.players]);

  const energyOrbs = (energy: number) => (
    <div className="flex items-center gap-1" aria-label={`${energy} of ${MAX_ENERGY} Energy`}>
      {Array.from({ length: MAX_ENERGY }).map((_, i) => (
        <span
          key={i}
          className={`w-3.5 h-3.5 rounded-full border transition-all ${
            i < energy
              ? 'bg-amber-400 border-amber-200 shadow-sm shadow-amber-400/60 scale-105'
              : 'bg-slate-800 border-slate-700'
          }`}
        />
      ))}
      <span className="ml-1 text-xs font-black text-amber-300 tabular-nums">
        {energy}/{MAX_ENERGY}
      </span>
    </div>
  );

  const prizeStars = (prizes: number) => (
    <div className="flex items-center gap-1" aria-label={`${prizes} of 3 Prize KOs`}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`text-sm leading-none ${
            i < prizes ? 'text-amber-400 drop-shadow' : 'text-slate-700'
          }`}
        >
          ★
        </span>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Compact Arena Top Utility Strip */}
      <div className="rounded-2xl bg-slate-900/75 border border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full font-black bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
            Round {match.round} • Turn {match.turnNumber}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full font-bold border ${
              match.round >= 2
                ? 'bg-amber-500/15 text-amber-200 border-amber-400/35'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {match.round >= 2 ? '⚡ Ultimates Unlocked' : '🔒 Ultimates unlock Round 2'}
          </span>
          <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full font-semibold bg-slate-800/80 text-slate-300 border border-slate-700">
            Weakness: {settings.weaknessRule === 'classic' ? 'Classic ×2' : 'Balanced +30'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={enemyPresetId}
            onChange={(e) => startFreshMatch(e.target.value)}
            aria-label="Choose opponent squad"
            className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            {PRESET_SQUADS.map((p) => (
              <option key={p.id} value={p.id}>
                vs {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowLog((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              showLog
                ? 'bg-indigo-600/25 border-indigo-400 text-indigo-200'
                : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            Log ({match.log.length})
          </button>

          <button
            type="button"
            onClick={() => startFreshMatch()}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            New Duel
          </button>
        </div>
      </div>

      {/* Main Arena Stage */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 items-start">
        {/* Left/Center: Dual A5 Card Battlefield */}
        <div className="rounded-3xl bg-gradient-to-b from-slate-900/90 via-slate-950/95 to-slate-900/90 border border-slate-800 p-4 sm:p-6 space-y-5 relative overflow-hidden">
          {/* Top / Opponent HUD + Card */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Opponent Info + Bench */}
            <div className="w-full md:w-56 space-y-2.5 order-2 md:order-1">
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-rose-300 truncate">{topPlayer.name}</span>
                  {prizeStars(topPlayer.prizes)}
                </div>
                {energyOrbs(topPlayer.energy)}
                {topPlayer.synergy.label && (
                  <div className="text-[11px] font-semibold text-emerald-300 truncate">
                    ✦ {topPlayer.synergy.label}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center md:justify-start gap-2">
                {topPlayer.fighters.map((f, idx) =>
                  idx === topPlayer.activeIndex ? null : (
                    <PokemonA5Card
                      key={`${f.cardId}-${idx}`}
                      card={getCardById(f.cardId)}
                      variant={settings.cardStyle}
                      size="xs"
                      currentHp={f.hp}
                      maxHp={f.maxHp}
                      dimmed={f.ko}
                    />
                  )
                )}
              </div>
            </div>

            {/* Opponent Active A5 Card */}
            <div className="relative order-1 md:order-2">
              <PokemonA5Card
                key={topCard.id}
                card={topCard}
                variant={settings.cardStyle}
                size={cardSize}
                holoEnabled={settings.holoTiltEnabled}
                currentHp={topActive.hp}
                maxHp={topActive.maxHp}
                shield={topPlayer.slotBuffs.shield}
                statuses={topActive.statuses}
                dimmed={topActive.ko}
                animClass={
                  flickedActor === topIdx
                    ? 'ftc-flick-down'
                    : hitTarget === topIdx
                      ? 'ftc-hit-shake'
                      : shieldTarget === topIdx
                        ? 'ftc-shield-pulse'
                        : ''
                }
              />
              {match.lastAction && match.lastAction.target === topIdx && (
                <div
                  key={match.lastAction.id}
                  className="ftc-float-callout pointer-events-none absolute left-1/2 top-1/3 z-30 px-3 py-1 rounded-full bg-slate-950/90 border border-white/25 text-sm font-black whitespace-nowrap shadow-xl"
                >
                  {match.lastAction.damage !== undefined && (
                    <span className={match.lastAction.wasWeakness ? 'text-rose-400' : 'text-amber-300'}>
                      -{match.lastAction.damage} HP {match.lastAction.wasWeakness ? 'WEAK!' : ''}
                    </span>
                  )}
                  {match.lastAction.shield !== undefined && (
                    <span className="text-cyan-300">+{match.lastAction.shield} SHIELD</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Center Clash Divider */}
          <div className="relative flex items-center justify-center py-1">
            <div className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
            <div className="relative z-10 px-4 py-1.5 rounded-full bg-slate-900 border border-indigo-500/40 shadow-lg flex items-center gap-2 text-xs font-black">
              <Swords className="w-3.5 h-3.5 text-indigo-400" />
              {match.phase === 'finished' ? (
                <span className="text-amber-300">
                  {match.winner !== null ? `${match.players[match.winner].name} Wins!` : 'Match Finished'}
                </span>
              ) : match.players[match.activePlayer].isAi ? (
                <span className="text-rose-300">Opponent Thinking...</span>
              ) : (
                <span className="text-emerald-300">
                  {bottomPlayer.name}&apos;s Turn — Drag Up or Pick a Move
                </span>
              )}
            </div>
          </div>

          {/* Bottom / Active Player Card + Bench */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Active Player A5 Card (Drag-Up-To-Flick Enabled!) */}
            <div className="relative flex flex-col items-center gap-2">
              <div
                style={{
                  transform: dragOffsetY ? `translateY(${dragOffsetY}px) scale(1.02)` : undefined,
                  transition: dragOffsetY ? 'none' : 'transform 0.2s ease',
                  touchAction: 'none',
                }}
              >
                <PokemonA5Card
                  key={bottomCard.id}
                  card={bottomCard}
                  variant={settings.cardStyle}
                  size={cardSize}
                  holoEnabled={settings.holoTiltEnabled}
                  currentHp={bottomActive.hp}
                  maxHp={bottomActive.maxHp}
                  shield={bottomPlayer.slotBuffs.shield}
                  statuses={bottomActive.statuses}
                  selected={flickPrimed}
                  dimmed={bottomActive.ko}
                  onPointerDown={handleCardPointerDown}
                  onPointerMove={handleCardPointerMove}
                  onPointerUp={handleCardPointerUp}
                  animClass={
                    flickedActor === viewerIdx
                      ? 'ftc-flick-up'
                      : hitTarget === viewerIdx
                        ? 'ftc-hit-shake'
                        : shieldTarget === viewerIdx
                          ? 'ftc-shield-pulse'
                          : ''
                  }
                />
              </div>

              {isHumanTurn && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('flick', settings.soundEnabled, settings.soundVolume);
                    setFlickedActor(viewerIdx);
                    setFlickPrimed(true);
                    window.setTimeout(() => setFlickedActor(null), 500);
                  }}
                  className="px-3 py-1 rounded-full bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/50 text-indigo-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  {flickPrimed ? 'Card Flicked! Choose Skill →' : 'Drag Up or Click to Flick Card'}
                </button>
              )}

              {match.lastAction && match.lastAction.target === viewerIdx && (
                <div
                  key={match.lastAction.id}
                  className="ftc-float-callout pointer-events-none absolute left-1/2 top-1/3 z-30 px-3 py-1 rounded-full bg-slate-950/90 border border-white/25 text-sm font-black whitespace-nowrap shadow-xl"
                >
                  {match.lastAction.damage !== undefined && (
                    <span className="text-rose-400">-{match.lastAction.damage} HP</span>
                  )}
                  {match.lastAction.shield !== undefined && (
                    <span className="text-cyan-300">+{match.lastAction.shield} SHIELD</span>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Player HUD + Clickable Bench Tag Swap */}
            <div className="w-full md:w-64 space-y-2.5">
              <div className="rounded-2xl bg-slate-900/85 border border-slate-800 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-indigo-300 truncate">{bottomPlayer.name}</span>
                  {prizeStars(bottomPlayer.prizes)}
                </div>
                {energyOrbs(bottomPlayer.energy)}
                <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
                  {bottomPlayer.slotBuffs.nextAttackBonus > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 font-bold">
                      +{bottomPlayer.slotBuffs.nextAttackBonus} Next ATK
                    </span>
                  )}
                  {bottomPlayer.slotBuffs.freeSwapReady && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 font-bold">
                      Free Swap Ready!
                    </span>
                  )}
                  {bottomPlayer.synergy.label && (
                    <span className="text-emerald-300 font-semibold truncate">
                      ✦ {bottomPlayer.synergy.label}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                  <span>Bench (Click to Tag Swap)</span>
                  <span className="text-amber-300">
                    {bottomPlayer.slotBuffs.freeSwapReady ? 'FREE' : `Cost: ${bottomCard.flickCost} EN`}
                  </span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-2">
                  {bottomPlayer.fighters.map((f, idx) => {
                    if (idx === bottomPlayer.activeIndex) return null;
                    const swapCheck = canTagSwap(match, idx);
                    const clickable = isHumanTurn && swapCheck.allowed;
                    return (
                      <div key={`${f.cardId}-${idx}`} className="flex flex-col items-center gap-1">
                        <PokemonA5Card
                          card={getCardById(f.cardId)}
                          variant={settings.cardStyle}
                          size="xs"
                          currentHp={f.hp}
                          maxHp={f.maxHp}
                          dimmed={f.ko || (!clickable && isHumanTurn)}
                          onClick={
                            clickable
                              ? () => applyHumanTurnAction((curr) => executeTagSwap(curr, idx), false)
                              : undefined
                          }
                        />
                        <span className="text-[10px] font-bold text-slate-400">
                          {f.ko ? 'KO' : clickable ? 'Tag In' : swapCheck.reason}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Local 2P Pass-and-Play Veil */}
          {passVeilFor !== null && match.phase === 'playing' && (
            <div className="absolute inset-0 z-30 bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-indigo-400" />
              <h2 className="text-2xl font-black text-white">
                {match.players[passVeilFor].name}&apos;s Turn
              </h2>
              <p className="text-sm text-slate-300 max-w-sm">
                Hand over the controls so {match.players[passVeilFor].name} can flick their active card.
              </p>
              <button
                type="button"
                onClick={() => setPassVeilFor(null)}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm cursor-pointer"
              >
                Ready to Play
              </button>
            </div>
          )}

          {/* Forced KO Bench Replacement Modal */}
          {humanReplacementNeeded !== null && (
            <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4">
              <h2 className="text-xl font-black text-amber-300">
                {match.players[humanReplacementNeeded].name} — Flick Your Next Fighter!
              </h2>
              <p className="text-xs text-slate-300">
                Choose a healthy Bench card to enter the Clash Mat (0 Energy cost).
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                {getHealthyBenchIndices(match.players[humanReplacementNeeded]).map((bIdx) => {
                  const fighter = match.players[humanReplacementNeeded].fighters[bIdx];
                  return (
                    <button
                      key={bIdx}
                      type="button"
                      onClick={() => {
                        playSfx('flick', settings.soundEnabled, settings.soundVolume);
                        setMatch((curr) => selectReplacement(curr, humanReplacementNeeded, bIdx));
                      }}
                      className="cursor-pointer transition-transform hover:-translate-y-1"
                    >
                      <PokemonA5Card
                        card={getCardById(fighter.cardId)}
                        variant={settings.cardStyle}
                        size="sm"
                        currentHp={fighter.hp}
                        maxHp={fighter.maxHp}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Victory / Defeat Match Summary Overlay */}
          {match.phase === 'finished' && match.winner !== null && (
            <div className="absolute inset-0 z-30 bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4">
              <Trophy className="w-12 h-12 text-amber-400" />
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  {match.winner === 0 ? 'Victory!' : `${match.players[match.winner].name} Wins!`}
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  Final KOs: <strong>{match.players[0].prizes}</strong> – <strong>{match.players[1].prizes}</strong> in {match.turnNumber} turns
                </p>
                {mvpFighter && (
                  <p className="text-xs text-indigo-300 mt-1">
                    MVP: <strong>{getCardById(mvpFighter.cardId).name}</strong> ({mvpFighter.damageDealt} total damage)
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startFreshMatch()}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs cursor-pointer"
                >
                  Rematch
                </button>
                <button
                  type="button"
                  onClick={() => startFreshMatch(pickRandomEnemyPreset(playerSquadIds))}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs cursor-pointer"
                >
                  New Random Opponent
                </button>
                <button
                  type="button"
                  onClick={onEditSquad}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Edit Squad
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Command Column: 3 Attacks + 1 Defend + Focus Charge + Optional Battle Log */}
        <div className="space-y-4">
          <div className="rounded-3xl bg-slate-900/85 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {bottomCard.name} • {ELEMENT_META[bottomCard.type].symbol} {ELEMENT_META[bottomCard.type].label}
                </div>
                <h2 className="text-sm font-black text-white">3 Attacks &amp; 1 Defend Skill</h2>
              </div>
              <span className="text-xs font-black text-amber-300">
                {bottomPlayer.energy} EN
              </span>
            </div>

            {/* 3 Attack Buttons */}
            <div className="space-y-2">
              {bottomCard.attacks.map((atk, idx) => {
                const atkIdx = idx as 0 | 1 | 2;
                const check = canUseAttack(match, atkIdx);
                const est = computeAttackDamage(match, viewerIdx, atkIdx, () => 0.5);
                const enabled = isHumanTurn && check.allowed;

                return (
                  <button
                    key={atk.name}
                    type="button"
                    disabled={!enabled}
                    onClick={() =>
                      applyHumanTurnAction((curr) => executeAttack(curr, atkIdx), true)
                    }
                    className={`w-full text-left rounded-2xl p-3 border transition-all ${
                      enabled
                        ? idx === 2
                          ? 'bg-gradient-to-r from-amber-500/20 to-rose-500/20 border-amber-400/60 hover:border-amber-300 cursor-pointer'
                          : 'bg-slate-800/80 border-slate-700 hover:border-indigo-400 cursor-pointer'
                        : 'bg-slate-950/60 border-slate-800/80 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-white flex items-center gap-1.5 truncate">
                        {idx === 2 && match.round < 2 ? (
                          <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        ) : (
                          <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                        {atk.name}
                      </span>
                      <span className="shrink-0 flex items-center gap-1.5">
                        {est.wasWeakness && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 text-[10px] font-black">
                            WEAK
                          </span>
                        )}
                        {est.wasResistance && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 text-[10px] font-black">
                            RES
                          </span>
                        )}
                        <span className="text-sm font-black text-amber-300 tabular-nums">
                          {est.finalDamage}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="truncate">{atk.description}</span>
                      <span className="shrink-0 font-bold text-slate-200">{atk.cost} EN</span>
                    </div>
                    {!check.allowed && check.reason && (
                      <div className="mt-1 text-[10px] font-bold text-amber-400/90">
                        {check.reason}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 1 Defend Skill Button */}
            <button
              type="button"
              disabled={!isHumanTurn || !defCheck.allowed}
              onClick={() => applyHumanTurnAction((curr) => executeDefend(curr), true)}
              className={`w-full text-left rounded-2xl p-3 border transition-all ${
                isHumanTurn && defCheck.allowed
                  ? 'bg-cyan-500/15 border-cyan-400/60 hover:border-cyan-300 cursor-pointer'
                  : 'bg-slate-950/60 border-slate-800/80 opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-cyan-200 flex items-center gap-1.5 truncate">
                  <Shield className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  DEFEND • {bottomCard.defend.name}
                </span>
                <span className="text-xs font-black text-cyan-200 shrink-0">
                  +{bottomCard.defend.shield} BLK • 1 EN
                </span>
              </div>
              <p className="mt-1 text-[11px] text-cyan-100/80">{bottomCard.defend.description}</p>
            </button>

            {/* Focus Charge / Pass (Always Legal on Human Turn -> Zero Soft-Locks) */}
            <button
              type="button"
              disabled={!isHumanTurn}
              onClick={() => applyHumanTurnAction((curr) => executeCharge(curr), true)}
              className="w-full py-2 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <BatteryCharging className="w-4 h-4 text-emerald-400" />
              Focus Charge (+1 Energy &amp; +15 Shield)
            </button>
          </div>

          {/* Collapsible Battle Log */}
          {showLog && (
            <div className="rounded-3xl bg-slate-900/85 border border-slate-800 p-4 space-y-2">
              <div className="text-xs font-black uppercase tracking-wider text-slate-400">
                Battle Log
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 text-xs">
                {[...match.log].reverse().map((entry) => (
                  <div
                    key={entry.id}
                    className={`rounded-lg px-2.5 py-1.5 border text-[11px] leading-snug ${
                      entry.kind === 'ko' || entry.kind === 'victory'
                        ? 'bg-amber-500/15 border-amber-400/40 text-amber-200 font-bold'
                        : entry.kind === 'defend'
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-100'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="text-slate-500 font-mono mr-1.5">T{entry.turn}</span>
                    {entry.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
