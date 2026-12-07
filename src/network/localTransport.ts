import { computeCpuAction } from '../ai/cpuDecision';
import { createInitialGameState, reduceGameState } from '../engine/reducer';
import {
  GameAction,
  GameEvent,
  GameState,
  LobbyPlayerSlot,
  LobbySettings,
  StampMessage,
} from '../types/game';
import { GameTransport, TransportCallbacks } from './transport';

export function getExpectedActorIds(state: GameState): string[] {
  if (state.phase === 'GAME_OVER') return [];
  if (state.phase === 'AUCTION' && state.auction) {
    const id = state.auction.turnOrder[state.auction.currentBidderIndex];
    return id ? [id] : [];
  }
  if (state.phase === 'NEGOTIATION' && state.negotiation) {
    return [state.negotiation.toPlayerId];
  }
  if (state.phase === 'BATTLE' && state.battle) {
    if (state.battle.pendingAtkCmd) {
      const defId =
        state.battle.currentAttackerSide === 'A'
          ? state.battle.defenderId
          : state.battle.attackerId;
      return [defId];
    }
    const atkId =
      state.battle.currentAttackerSide === 'A'
        ? state.battle.attackerId
        : state.battle.defenderId;
    return [atkId];
  }
  if (state.phase === 'BATTLE_RESULT' && state.battleResult) {
    return [state.battleResult.ackPlayerId];
  }
  if (state.phase === 'PVP_REWARD' && state.pvpRewardWinnerId) {
    return [state.pvpRewardWinnerId];
  }
  if (state.phase === 'PVP_REWARD_RESULT' && state.pvpRewardSummary) {
    return [state.pvpRewardSummary.ackPlayerId];
  }
  if (state.phase === 'TREASURE_EVENT' && state.treasure) {
    return [state.treasure.playerId];
  }
  const cur = state.players[state.currentPlayerIndex];
  return cur ? [cur.id] : [];
}

export const MAJOR_READ_EVENTS = new Set([
  'SHOP_BOUGHT',
  'SHOP_INVESTED',
  'SHOP_PAID',
  'SHOP_5X_BUYOUT',
  'AREA_MONOPOLY',
  'SALARY_PAID',
  'CHANCE_DRAWN',
  'RARE_LOOT',
  'CASINO_RESULT',
  'FIELD_BOSS_SPAWN',
  'FIELD_BOSS_ACTION',
  'FIELD_BOSS_LEAVE',
  'FIELD_BOSS_DEFEATED',
  'SPELL_CAST',
  'DARK_LORD_RISE',
  'DARK_LORD_REVERT',
  'BATTLE_END',
  'DIVIDEND_PAID',
  'STOCK_MOVED',
]);

export class LocalTransport implements GameTransport {
  private state: GameState;
  private callbacks: TransportCallbacks;
  private cpuTimer: number | null = null;
  private turnTimer: number | null = null;
  private speedMult: 0.7 | 1 | 2 = 1;
  private lastHadMajorEvent = false;
  private destroyed = false;

  constructor(
    settings: LobbySettings,
    slots: LobbyPlayerSlot[],
    callbacks: TransportCallbacks,
    initialState?: GameState,
  ) {
    this.callbacks = callbacks;
    this.state = initialState ?? createInitialGameState(settings, slots, Date.now());
    this.emitState([]);
    this.scheduleNextAutomation();
  }

  setSpeed(mult: 0.7 | 1 | 2) {
    this.speedMult = mult;
    this.scheduleNextAutomation();
  }

  private emitState(events: GameEvent[]) {
    if (this.destroyed) return;
    this.callbacks.onGameState(this.state, events);
  }

  private clearTimers() {
    if (this.cpuTimer !== null) {
      window.clearTimeout(this.cpuTimer);
      this.cpuTimer = null;
    }
    if (this.turnTimer !== null) {
      window.clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
  }

  private scheduleNextAutomation() {
    this.clearTimers();
    if (this.destroyed || this.state.phase === 'GAME_OVER') return;

    const actorIds = getExpectedActorIds(this.state);
    if (actorIds.length === 0) return;

    const actor = this.state.players.find((p) => p.id === actorIds[0]);
    if (!actor) return;

    const div = this.speedMult;

    // ターン終了フェーズは人間・CPU問わず「ひと呼吸ウェイト」を置いてから次ターンへ
    if (this.state.phase === 'TURN_END') {
      const baseWait = this.lastHadMajorEvent ? 1600 : 1150;
      const delay = Math.floor(baseWait / div);
      this.cpuTimer = window.setTimeout(() => {
        if (this.destroyed) return;
        this.sendAction({ type: 'END_TURN', playerId: actor.id });
      }, delay);
      return;
    }

    // ステップ移動中で一本道（分岐なし）の場合は人間・CPU問わず1マスずつ自動歩行
    if (
      this.state.phase === 'MOVING' &&
      this.state.stepMove &&
      !this.state.stepMove.awaitingBranchChoice &&
      this.state.stepMove.validNextTileIds.length === 1
    ) {
      const isFirstStepAfterDice = this.state.stepMove.trail.length <= 1;
      const delay = isFirstStepAfterDice ? Math.floor(950 / div) : Math.floor(280 / div);
      const nextTileId = this.state.stepMove.validNextTileIds[0];
      this.cpuTimer = window.setTimeout(() => {
        if (this.destroyed) return;
        this.sendAction({ type: 'STEP_FORWARD', playerId: actor.id, nextTileId });
      }, delay);
      return;
    }

    if (actor.isCpu || actor.isDisconnected) {
      const extraReadMs = this.lastHadMajorEvent ? 420 : 0;
      const baseDelay =
        (this.state.phase === 'BATTLE'
          ? 780
          : this.state.phase === 'MOVING' && (this.state.stepMove?.trail.length ?? 0) <= 1
            ? 950
            : 650) + extraReadMs;
      const delay = Math.floor(baseDelay / div);
      this.cpuTimer = window.setTimeout(() => {
        if (this.destroyed) return;
        const action = computeCpuAction(this.state, actor.id);
        if (action) {
          this.sendAction(action);
        }
      }, delay);
      return;
    }

    // 人間のターンタイマー設定がある場合
    const limitSec = this.state.settings.turnTimerSeconds;
    if (limitSec > 0) {
      this.turnTimer = window.setTimeout(() => {
        if (this.destroyed) return;
        const autoAction = computeCpuAction(this.state, actor.id);
        if (autoAction) {
          this.sendAction(autoAction);
        }
      }, limitSec * 1000);
    }
  }

  sendAction(action: GameAction) {
    if (this.destroyed) return;
    const { state: nextState, events } = reduceGameState(this.state, action);
    if (nextState === this.state) return;
    this.lastHadMajorEvent = events.some((e) => MAJOR_READ_EVENTS.has(e.type));
    this.state = nextState;
    this.emitState(events);
    this.scheduleNextAutomation();
  }

  sendStamp(stampId: string, text: string) {
    if (this.destroyed) return;
    const actorIds = getExpectedActorIds(this.state);
    const p =
      this.state.players.find((pl) => pl.id === actorIds[0] && !pl.isCpu) ??
      this.state.players.find((pl) => !pl.isCpu) ??
      this.state.players[0];
    const msg: StampMessage = {
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: p.id,
      playerName: p.name,
      stampId,
      text,
      timestamp: Date.now(),
    };
    this.callbacks.onStamp(msg);
  }

  destroy() {
    this.destroyed = true;
    this.clearTimers();
  }
}
