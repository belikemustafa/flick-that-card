import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, RefreshCw, ScrollText, X } from 'lucide-react';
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
import { CardZoomModal } from './CardZoomModal';
import { PokemonA5Card, type CardMoveInteraction } from './PokemonA5Card';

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

  const [isBusy, setIsBusy] = useState(false);
  const busyRef = useRef(false);
  const actionTimerRef = useRef<number | null>(null);
  const flickTimerRef = useRef<number | null>(null);
  const matchGenRef = useRef(0);

  const [flickedActor, setFlickedActor] = useState<0 | 1 | null>(null);
  const [hitTarget, setHitTarget] = useState<0 | 1 | null>(null);
  const [shieldTarget, setShieldTarget] = useState<0 | 1 | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [inspectOpponent, setInspectOpponent] = useState(false);
  const [passVeilFor, setPassVeilFor] = useState<0 | 1 | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  const dragStartY = useRef<number | null>(null);
  const reportedMatchRef = useRef(false);
  const lastPlayedActionIdRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    if (flickTimerRef.current !== null) {
      window.clearTimeout(flickTimerRef.current);
      flickTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const animDelayMs =
    settings.animationSpeed === 'reduced' ? 90 : settings.animationSpeed === 'fast' ? 220 : 420;
  const aiThinkMs =
    settings.animationSpeed === 'reduced' ? 180 : settings.animationSpeed === 'fast' ? 340 : 620;

  useEffect(() => {
    setMatch((prev) =>
      prev.weaknessRule === settings.weaknessRule
        ? prev
        : { ...prev, weaknessRule: settings.weaknessRule }
    );
  }, [settings.weaknessRule]);

  const resetKey = `${playerSquadIds.join('|')}__${enemyPresetId}__${settings.matchMode}`;
  const lastResetKey = useRef(resetKey);
  useEffect(() => {
    if (lastResetKey.current !== resetKey) {
      lastResetKey.current = resetKey;
      matchGenRef.current += 1;
      clearTimers();
      reportedMatchRef.current = false;
      lastPlayedActionIdRef.current = null;
      busyRef.current = false;
      setIsBusy(false);
      setPassVeilFor(null);
      setMatch(createMatch(playerSquadIds, enemySquadIds, settings));
    }
  }, [resetKey, playerSquadIds, enemySquadIds, settings]);

  useEffect(() => {
    if (match.phase === 'finished' && match.winner !== null && !reportedMatchRef.current) {
      reportedMatchRef.current = true;
      playSfx('victory', settings.soundEnabled, settings.soundVolume);
      onMatchFinished(match.winner === 0, match.players[0].prizes);
    }
  }, [match.phase, match.winner, match.players, onMatchFinished, settings.soundEnabled, settings.soundVolume]);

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

  // AI turn & replacement automation
  useEffect(() => {
    if (match.phase === 'finished') return;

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
    clearTimers();
    lastResetKey.current = `${playerSquadIds.join('|')}__${resolvedEnemyId}__${settings.matchMode}`;
    if (nextEnemyId) setEnemyPresetId(nextEnemyId);
    const enemyPreset = PRESET_SQUADS.find((p) => p.id === resolvedEnemyId) ?? PRESET_SQUADS[1];
    reportedMatchRef.current = false;
    lastPlayedActionIdRef.current = null;
    busyRef.current = false;
    setIsBusy(false);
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

  const viewerIdx: 0 | 1 = settings.matchMode === 'local2p' ? match.activePlayer : 0;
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

    if (actionTimerRef.current !== null) window.clearTimeout(actionTimerRef.current);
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
    }, Math.min(240, animDelayMs));
  };

  // Drag-up-to-flick gesture with pointer capture & cancel safety
  const handleCardPointerDown: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (!isHumanTurn) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartY.current = e.clientY;
    setDragOffsetY(0);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleCardPointerMove: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (dragStartY.current === null || !isHumanTurn) return;
    const dy = e.clientY - dragStartY.current;
    if (dy < 0) setDragOffsetY(Math.max(-52, dy));
  };

  const handleCardPointerEnd: React.PointerEventHandler<HTMLDivElement> = (e) => {
    if (dragStartY.current === null) return;
    const dy = e.clientY - dragStartY.current;
    dragStartY.current = null;
    setDragOffsetY(0);
    if (dy <= -36 && isHumanTurn) {
      playSfx('flick', settings.soundEnabled, settings.soundVolume);
      setFlickedActor(viewerIdx);
      if (flickTimerRef.current !== null) window.clearTimeout(flickTimerRef.current);
      flickTimerRef.current = window.setTimeout(() => {
        flickTimerRef.current = null;
        setFlickedActor(null);
      }, 460);
    }
  };

  const handleCardPointerCancel = () => {
    dragStartY.current = null;
    setDragOffsetY(0);
  };

  // Direct on-card interactive moves (Name & 3 Attacks + 1 Defend live right ON the card!)
  const isMyActiveTurn = match.activePlayer === viewerIdx;
  const moveInteraction: CardMoveInteraction = {
    attackStates: ([0, 1, 2] as const).map((idx) => {
      const check = isMyActiveTurn ? canUseAttack(match, idx) : { allowed: false };
      const est = computeAttackDamage(match, viewerIdx, idx, () => 0.5);
      return {
        enabled: isHumanTurn && check.allowed,
        damage: est.finalDamage,
        isWeakness: est.wasWeakness,
        isResistance: est.wasResistance,
        locked: idx === 2 && match.round < 2,
        reason: isMyActiveTurn ? check.reason : undefined,
      };
    }) as CardMoveInteraction['attackStates'],
    defendState: {
      enabled: isHumanTurn && isMyActiveTurn && canUseDefend(match).allowed,
      reason: isMyActiveTurn ? canUseDefend(match).reason : undefined,
    },
    onAttack: (idx) => applyHumanTurnAction((curr) => executeAttack(curr, idx), true),
    onDefend: () => applyHumanTurnAction((curr) => executeDefend(curr), true),
  };

  const humanReplacementNeeded =
    match.phase === 'needs_replacement' &&
    match.pendingReplacementFor[0] !== undefined &&
    !match.players[match.pendingReplacementFor[0]].isAi
      ? match.pendingReplacementFor[0]
      : null;

  const mvpFighter = useMemo(() => {
    const all = [...match.players[0].fighters, ...match.players[1].fighters];
    return all.reduce((best, f) => (f.damageDealt > best.damageDealt ? f : best), all[0]);
  }, [match.players]);

  const topHpPct = Math.max(0, Math.min(100, Math.round((topActive.hp / topActive.maxHp) * 100)));
  const bottomHpPct = Math.max(
    0,
    Math.min(100, Math.round((bottomActive.hp / bottomActive.maxHp) * 100))
  );
  const weakEl = ELEMENT_META[bottomCard.weakness];
  const resEl = ELEMENT_META[bottomCard.resistance];

  return (
    <div className="h-full w-full max-w-[460px] mx-auto px-3 py-2 flex flex-col justify-between gap-2 overflow-hidden relative bg-white">
      {/* 1. OUTSIDE TOP: Opponent Strip + Slim Match Bar */}
      <div className="space-y-1.5 shrink-0">
        {/* Opponent Compact Strip */}
        <div
          className={`rounded-2xl bg-[#f7f7f8] border-[1.5px] border-[#111111] ftc-ink-shadow-xs px-2.5 py-2 flex items-center justify-between gap-2 transition-transform ${
            hitTarget === topIdx ? 'ftc-hit-shake' : shieldTarget === topIdx ? 'ftc-shield-pulse' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setInspectOpponent(true)}
              aria-label={`Inspect ${topCard.name}`}
              className="relative w-10 h-10 rounded-xl overflow-hidden border-[1.5px] border-[#111111] shrink-0 bg-zinc-900 cursor-pointer"
            >
              <img
                src={topCard.artUrl}
                alt={topCard.name}
                referrerPolicy={topCard.artUrl.startsWith('http') ? 'no-referrer' : undefined}
                className="w-full h-full object-cover object-top"
              />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-[#111111] truncate">{topCard.name}</span>
                <span className="text-[11px] font-bold text-[#e11d48] shrink-0">
                  {'★'.repeat(topPlayer.prizes)}
                  <span className="text-zinc-300">{'★'.repeat(3 - topPlayer.prizes)}</span>
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="w-24 sm:w-28 h-2 rounded-full bg-zinc-200 border border-[#111111]/20 overflow-hidden shrink-0">
                  <div
                    className={`h-full transition-all duration-300 ${
                      topHpPct > 50 ? 'bg-[#e11d48]' : topHpPct > 25 ? 'bg-amber-500' : 'bg-rose-700'
                    }`}
                    style={{ width: `${topHpPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-black text-[#111111] tabular-nums shrink-0">
                  {topActive.hp}/{topActive.maxHp}
                </span>
              </div>
              {/* Opponent statuses & shield */}
              <div className="flex flex-wrap items-center gap-1 mt-0.5 text-[10px] font-bold text-zinc-600">
                <span>{topPlayer.energy}/{MAX_ENERGY} EN</span>
                <span>•</span>
                <span>{getHealthyBenchIndices(topPlayer).length} Bench</span>
                {topPlayer.slotBuffs.shield > 0 && (
                  <span className="px-1 rounded bg-sky-100 text-sky-800 border border-sky-300">
                    🛡 {topPlayer.slotBuffs.shield}
                  </span>
                )}
                {topActive.statuses.burnTurns > 0 && (
                  <span className="px-1 rounded bg-orange-100 text-orange-800">🔥 {topActive.statuses.burnTurns}</span>
                )}
                {topActive.statuses.bleedTurns > 0 && (
                  <span className="px-1 rounded bg-rose-100 text-rose-800">🩸 {topActive.statuses.bleedTurns}</span>
                )}
                {topActive.statuses.staggered && (
                  <span className="px-1 rounded bg-amber-100 text-amber-800">⚡ -15</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setInspectOpponent(true)}
            className="px-2 py-1 rounded-lg bg-white border border-zinc-300 hover:border-[#111111] text-[11px] font-bold text-[#111111] flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Eye className="w-3 h-3" />
            Card
          </button>
        </div>

        {/* Tiny Match Controls & Turn Status Line */}
        <div className="flex items-center justify-between gap-1.5 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-2 py-0.5 rounded-full bg-[#111111] text-white font-black shrink-0">
              R{match.round}
            </span>
            <span className="font-bold text-zinc-700 truncate">
              {match.players[match.activePlayer].isAi
                ? 'AI thinking...'
                : match.round < 2
                  ? 'Your Turn (Ult R2)'
                  : 'Your Turn • Tap Skill'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <select
              value={enemyPresetId}
              onChange={(e) => startFreshMatch(e.target.value)}
              aria-label="Choose opponent squad"
              className="px-1.5 py-0.5 rounded-md bg-zinc-100 border border-zinc-300 text-[11px] font-bold text-[#111111] max-w-[116px] cursor-pointer"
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
              aria-label="Toggle Battle Log"
              className={`p-1 rounded-md border cursor-pointer ${
                showLog
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#111111] border-zinc-300 hover:border-[#111111]'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => startFreshMatch()}
              aria-label="Start new duel"
              className="p-1 rounded-md bg-white border border-zinc-300 hover:border-[#111111] text-[#111111] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. CENTERPIECE: HUGE A5 RAINBOW EX CARD (ONLY Name + Art + 3 Attacks + 1 Defend!) */}
      <div className="flex-1 min-h-0 flex items-center justify-center relative py-0.5">
        <div
          className="h-full max-h-[500px] flex items-center justify-center"
          style={{
            transform: dragOffsetY ? `translateY(${dragOffsetY}px) scale(1.015)` : undefined,
            transition: dragOffsetY ? 'none' : 'transform 0.18s ease',
            touchAction: 'none',
          }}
        >
          <PokemonA5Card
            key={bottomCard.id}
            card={bottomCard}
            variant={settings.cardStyle}
            size="fill"
            eagerArt
            holoEnabled={settings.holoTiltEnabled}
            dimmed={bottomActive.ko}
            interactiveMoves={moveInteraction}
            onPointerDown={handleCardPointerDown}
            onPointerMove={handleCardPointerMove}
            onPointerUp={handleCardPointerEnd}
            onPointerCancel={handleCardPointerCancel}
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

        {/* Floating Action Callout */}
        {match.lastAction && (
          <div
            key={match.lastAction.id}
            className="ftc-float-callout pointer-events-none absolute left-1/2 top-1/2 z-30 px-3 py-1 rounded-full bg-white border-2 border-[#111111] ftc-ink-shadow-xs text-xs font-black whitespace-nowrap text-[#111111]"
          >
            {match.lastAction.damage !== undefined && (
              <span className={match.lastAction.wasWeakness ? 'text-[#e11d48]' : 'text-[#111111]'}>
                {match.lastAction.target === topIdx ? 'HIT ' : 'TOOK '}-{match.lastAction.damage} HP
                {match.lastAction.wasWeakness ? ' WEAK!' : ''}
              </span>
            )}
            {match.lastAction.shield !== undefined && (
              <span className="text-[#0284c7]">+{match.lastAction.shield} SHIELD</span>
            )}
            {match.lastAction.kind === 'swap' && <span>{match.lastAction.label}</span>}
          </div>
        )}
      </div>

      {/* 3. OUTSIDE BOTTOM: Your HP, Energy, Prizes, Matchup, Bench Swaps & Focus Charge */}
      <div className="pt-2 border-t-2 border-[#111111] bg-white space-y-1.5 shrink-0">
        {/* Player Vitals Row (Outside Card) */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-black text-[#111111] tabular-nums shrink-0">
              {bottomActive.hp}/{bottomActive.maxHp} HP
            </span>
            <div className="w-20 sm:w-24 h-2 rounded-full bg-zinc-200 border border-[#111111]/20 overflow-hidden shrink-0">
              <div
                className={`h-full transition-all duration-300 ${
                  bottomHpPct > 50 ? 'bg-emerald-600' : bottomHpPct > 25 ? 'bg-amber-500' : 'bg-[#e11d48]'
                }`}
                style={{ width: `${bottomHpPct}%` }}
              />
            </div>
            {bottomPlayer.slotBuffs.shield > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-400 text-[10px] font-black shrink-0">
                🛡 {bottomPlayer.slotBuffs.shield}
              </span>
            )}
            {bottomPlayer.slotBuffs.nextAttackBonus > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-400 text-[10px] font-black shrink-0">
                +{bottomPlayer.slotBuffs.nextAttackBonus} ATK
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-black">
            <span className="text-[#e11d48] tabular-nums">{bottomPlayer.energy}/{MAX_ENERGY} EN</span>
            <span className="text-zinc-400">•</span>
            <span className="text-amber-500" title="Your Prize KOs">
              {'★'.repeat(bottomPlayer.prizes)}
              <span className="text-zinc-300">{'★'.repeat(3 - bottomPlayer.prizes)}</span>
            </span>
            <span className="text-zinc-400 hidden sm:inline">•</span>
            <span className="text-zinc-600 font-bold hidden sm:inline">
              W:{weakEl.symbol} R:{resEl.symbol}
            </span>
          </div>
        </div>

        {/* Statuses / Synergy micro-strip if active */}
        {(bottomActive.statuses.burnTurns > 0 ||
          bottomActive.statuses.bleedTurns > 0 ||
          bottomActive.statuses.staggered ||
          bottomPlayer.slotBuffs.freeSwapReady ||
          bottomPlayer.synergy.label) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
            {bottomActive.statuses.burnTurns > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 border border-orange-300">
                🔥 Burn {bottomActive.statuses.burnTurns}T
              </span>
            )}
            {bottomActive.statuses.bleedTurns > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300">
                🩸 Bleed {bottomActive.statuses.bleedTurns}T
              </span>
            )}
            {bottomActive.statuses.staggered && (
              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                ⚡ Staggered (-15)
              </span>
            )}
            {bottomPlayer.slotBuffs.freeSwapReady && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-400">
                Free Swap (+25 Shield) Ready!
              </span>
            )}
            {bottomPlayer.synergy.label && (
              <span className="text-zinc-500 truncate">✦ {bottomPlayer.synergy.label}</span>
            )}
          </div>
        )}

        {/* Bench Tag Swaps + Focus Charge Row (Outside Card) */}
        <div className="flex items-center gap-1.5 text-xs">
          {bottomPlayer.fighters.map((f, idx) => {
            if (idx === bottomPlayer.activeIndex) return null;
            const c = getCardById(f.cardId);
            const swapCheck = isMyActiveTurn ? canTagSwap(match, idx) : { allowed: false };
            const clickable = isHumanTurn && swapCheck.allowed;
            const costLabel = bottomPlayer.slotBuffs.freeSwapReady ? 'FREE' : `${bottomCard.flickCost}★`;

            return (
              <button
                key={`${f.cardId}-${idx}`}
                type="button"
                disabled={!clickable}
                onClick={() => applyHumanTurnAction((curr) => executeTagSwap(curr, idx), false)}
                className={`flex-1 min-w-0 px-2 py-1.5 rounded-xl border-[1.5px] text-left transition-colors ${
                  clickable
                    ? 'bg-white border-[#111111] ftc-ink-shadow-xs hover:bg-zinc-50 cursor-pointer'
                    : 'bg-zinc-100 border-zinc-200 text-zinc-400 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-black truncate">{c.name.split(' ')[0]}</span>
                  <span className="text-[10px] font-bold text-zinc-500 shrink-0">
                    {f.ko ? 'KO' : costLabel}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-zinc-500 tabular-nums">
                  {f.ko ? 'Defeated' : `${f.hp}/${f.maxHp} HP`}
                </div>
              </button>
            );
          })}

          <button
            type="button"
            disabled={!isHumanTurn}
            onClick={() => applyHumanTurnAction((curr) => executeCharge(curr), true)}
            className="px-3 py-1.5 rounded-xl bg-[#111111] hover:bg-zinc-800 disabled:opacity-40 text-white font-black text-center shrink-0 cursor-pointer"
          >
            <div className="text-[11px] leading-tight">+1 EN</div>
            <div className="text-[9px] text-zinc-300 font-semibold leading-tight">+15 BLK</div>
          </button>
        </div>
      </div>

      {/* Collapsible Battle Log Sheet */}
      {showLog && (
        <div className="absolute inset-x-3 bottom-24 z-30 rounded-2xl bg-white border-2 border-[#111111] ftc-ink-shadow p-3 space-y-2 max-h-[45%] flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase">Battle Log</span>
            <button
              type="button"
              onClick={() => setShowLog(false)}
              className="p-1 rounded-md bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
              aria-label="Close battle log"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-y-auto space-y-1 text-[11px]">
            {[...match.log].reverse().map((entry) => (
              <div
                key={entry.id}
                className={`px-2 py-1 rounded-lg border ${
                  entry.kind === 'ko' || entry.kind === 'victory'
                    ? 'bg-rose-50 border-rose-300 font-bold text-rose-900'
                    : entry.kind === 'defend'
                      ? 'bg-sky-50 border-sky-200 text-sky-900'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-700'
                }`}
              >
                <span className="font-mono text-zinc-400 mr-1">T{entry.turn}</span>
                {entry.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Opponent Full A5 Card Inspector */}
      <CardZoomModal
        card={inspectOpponent ? topCard : null}
        variant={settings.cardStyle}
        holoEnabled={settings.holoTiltEnabled}
        onClose={() => setInspectOpponent(false)}
      />

      {/* Local 2P Pass-and-Play Handoff Veil */}
      {passVeilFor !== null && match.phase === 'playing' && (
        <div className="absolute inset-0 z-30 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="px-3 py-1 bg-[#111111] text-white text-xs font-black uppercase">
            Pass &amp; Play
          </div>
          <h2 className="text-2xl font-black text-[#111111]">
            {match.players[passVeilFor].name}&apos;s Turn
          </h2>
          <p className="text-xs text-zinc-600 max-w-xs">
            Hand the phone over so {match.players[passVeilFor].name} can flick their active card.
          </p>
          <button
            type="button"
            onClick={() => setPassVeilFor(null)}
            className="px-6 py-2.5 rounded-xl bg-[#111111] hover:bg-zinc-800 text-white font-black text-xs cursor-pointer"
          >
            Ready
          </button>
        </div>
      )}

      {/* Forced KO Bench Replacement Overlay */}
      {humanReplacementNeeded !== null && (
        <div className="absolute inset-0 z-30 bg-white/96 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center space-y-3">
          <h2 className="text-lg font-black text-[#111111]">
            Flick Your Next Fighter
          </h2>
          <p className="text-xs text-zinc-600">
            Pick a healthy Bench card to enter the arena (0 EN).
          </p>
          <div className="flex items-center justify-center gap-3">
            {getHealthyBenchIndices(match.players[humanReplacementNeeded]).map((bIdx) => {
              const fighter = match.players[humanReplacementNeeded].fighters[bIdx];
              const card = getCardById(fighter.cardId);
              return (
                <button
                  key={bIdx}
                  type="button"
                  onClick={() => {
                    playSfx('flick', settings.soundEnabled, settings.soundVolume);
                    setMatch((curr) => selectReplacement(curr, humanReplacementNeeded, bIdx));
                  }}
                  className="flex flex-col items-center gap-1 cursor-pointer hover:-translate-y-1 transition-transform"
                >
                  <PokemonA5Card card={card} variant={settings.cardStyle} size="xs" eagerArt />
                  <span className="text-xs font-black text-[#111111]">
                    {fighter.hp}/{fighter.maxHp} HP
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Victory / Defeat Overlay */}
      {match.phase === 'finished' && match.winner !== null && (
        <div className="absolute inset-0 z-30 bg-white/96 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
          <span className="px-3 py-1 bg-[#111111] text-white text-xs font-black uppercase">
            Match Complete
          </span>
          <div>
            <h2 className="text-3xl font-black text-[#111111]">
              {match.winner === 0 ? 'You Win!' : `${match.players[match.winner].name} Wins`}
            </h2>
            <p className="text-xs text-zinc-600 mt-1">
              Final KOs: <strong>{match.players[0].prizes}</strong> –{' '}
              <strong>{match.players[1].prizes}</strong> in {match.turnNumber} turns
            </p>
            {mvpFighter && (
              <p className="text-xs font-bold text-[#e11d48] mt-1">
                MVP: {getCardById(mvpFighter.cardId).name} ({mvpFighter.damageDealt} DMG)
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => startFreshMatch()}
              className="px-5 py-2.5 rounded-xl bg-[#111111] hover:bg-zinc-800 text-white font-black text-xs cursor-pointer"
            >
              Rematch
            </button>
            <button
              type="button"
              onClick={() => startFreshMatch(pickRandomEnemyPreset(playerSquadIds))}
              className="px-4 py-2.5 rounded-xl bg-white border-2 border-[#111111] ftc-ink-shadow-xs text-[#111111] font-black text-xs cursor-pointer"
            >
              New Rival
            </button>
            <button
              type="button"
              onClick={onEditSquad}
              className="px-4 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-[#111111] font-bold text-xs cursor-pointer"
            >
              Edit Squad
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
