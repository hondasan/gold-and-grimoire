import Peer, { DataConnection } from 'peerjs';
import { computeCpuAction } from '../ai/cpuDecision';
import { createInitialGameState, reduceGameState } from '../engine/reducer';
import {
  GameAction,
  GameEvent,
  GameState,
  JobId,
  LobbyPlayerSlot,
  LobbySettings,
  StampMessage,
} from '../types/game';
import { getExpectedActorIds, MAJOR_READ_EVENTS } from './localTransport';
import {
  assignGuestToLobbyMembers,
  assignGuestToRunningGame,
  mergeHostSettingsMembers,
  resetRoomMembersForLobbyReturn,
  sanitizeHostInitialMembers,
  updateGuestInLobbyMembers,
} from './onlineRoomLogic';
import { GameTransport, RoomStatus, TransportCallbacks } from './transport';

export const HOST_SNAPSHOT_KEY = 'itadaki_host_snapshot_v1';

type WirePacket =
  | {
      kind: 'JOIN_REQUEST';
      name: string;
      characterId: string;
      jobId: JobId;
      reconnectToken: string;
    }
  | {
      kind: 'ROOM_STATE';
      members: LobbyPlayerSlot[];
      settings: LobbySettings;
      assignedPlayerId: string | null;
      gameStarted: boolean;
    }
  | {
      kind: 'STATE_SYNC';
      state: GameState;
      events: GameEvent[];
    }
  | {
      kind: 'ACTION_INTENT';
      action: GameAction;
    }
  | {
      kind: 'STAMP_BROADCAST';
      stamp: StampMessage;
    }
  | {
      kind: 'UPDATE_MEMBER';
      name: string;
      characterId: string;
      jobId: JobId;
    }
  | {
      kind: 'RETURN_TO_LOBBY';
    }
  | {
      kind: 'PING';
    };

function generateShortRoomId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'ITK-';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function loadSavedHostSnapshot(): GameState | null {
  try {
    const raw = localStorage.getItem(HOST_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.players || !parsed.tiles) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedHostSnapshot() {
  try {
    localStorage.removeItem(HOST_SNAPSHOT_KEY);
  } catch {
    // ignore
  }
}

export class PeerHostTransport implements GameTransport {
  private peer: Peer;
  private connections = new Map<string, DataConnection>(); // peerId -> conn
  private peerToPlayerId = new Map<string, string>(); // peerId -> p1..p4
  private callbacks: TransportCallbacks;
  private status: RoomStatus;
  private state: GameState | null = null;
  private cpuTimer: number | null = null;
  private turnTimer: number | null = null;
  private speedMult: 0.7 | 1 | 2 = 1;
  private lastHadMajorEvent = false;
  private destroyed = false;

  constructor(
    settings: LobbySettings,
    initialMembers: LobbyPlayerSlot[],
    callbacks: TransportCallbacks,
    resumedState?: GameState,
  ) {
    const roomId = generateShortRoomId();
    this.callbacks = callbacks;
    this.status = {
      mode: 'HOST',
      roomId,
      connectionState: 'CONNECTING',
      errorMessage: null,
      myPlayerId: 'p1',
      members: resumedState
        ? initialMembers.map((m) => ({ ...m }))
        : sanitizeHostInitialMembers(initialMembers),
      settings: { ...settings },
    };

    if (resumedState) {
      this.state = {
        ...resumedState,
        players: resumedState.players.map((p) =>
          p.id === 'p1' ? p : { ...p, isDisconnected: !p.isCpu },
        ),
      };
    }

    this.peer = new Peer(roomId, { debug: 1 });
    this.setupPeer();
    this.emitStatus();
  }

  private setupPeer() {
    this.peer.on('open', (id) => {
      if (this.destroyed) return;
      this.status = {
        ...this.status,
        roomId: id,
        connectionState: 'CONNECTED',
        errorMessage: null,
      };
      this.emitStatus();
      if (this.state) {
        this.callbacks.onGameState(this.state, []);
        this.scheduleAutomation();
      }
    });

    this.peer.on('connection', (conn) => {
      if (this.destroyed) return;
      this.connections.set(conn.peer, conn);

      conn.on('open', () => {
        if (this.destroyed) return;
        const pid = this.peerToPlayerId.get(conn.peer) ?? null;
        if (pid) {
          this.sendPacketSafe(conn, {
            kind: 'ROOM_STATE',
            members: this.status.members,
            settings: this.status.settings,
            assignedPlayerId: pid,
            gameStarted: Boolean(this.state),
          });
          if (this.state) {
            this.sendPacketSafe(conn, {
              kind: 'STATE_SYNC',
              state: this.state,
              events: [],
            });
          }
        }
      });

      conn.on('data', (raw) => {
        if (this.destroyed) return;
        const pkt = raw as WirePacket;
        this.handleClientPacket(conn, pkt);
      });

      conn.on('close', () => {
        this.handleClientDisconnect(conn.peer);
      });

      conn.on('error', () => {
        this.handleClientDisconnect(conn.peer);
      });
    });

    this.peer.on('error', (err) => {
      if (this.destroyed) return;
      this.status = {
        ...this.status,
        connectionState: 'ERROR',
        errorMessage: `通信エラー: ${err.message || err.type}`,
      };
      this.emitStatus();
    });
  }

  private sendPacketSafe(conn: DataConnection, pkt: WirePacket) {
    if (this.destroyed) return;
    if (conn.open) {
      conn.send(pkt);
      return;
    }
    conn.once('open', () => {
      if (!this.destroyed && conn.open) {
        conn.send(pkt);
      }
    });
  }

  private handleClientPacket(conn: DataConnection, pkt: WirePacket) {
    if (pkt.kind === 'JOIN_REQUEST') {
      if (this.state) {
        const { nextState, nextMembers, assignedPlayerId } =
          assignGuestToRunningGame(this.state, this.status.members, conn.peer, pkt);
        if (!assignedPlayerId) {
          this.sendPacketSafe(conn, {
            kind: 'ROOM_STATE',
            members: this.status.members,
            settings: this.status.settings,
            assignedPlayerId: null,
            gameStarted: true,
          });
          return;
        }
        this.peerToPlayerId.set(conn.peer, assignedPlayerId);
        this.state = nextState;
        this.status = {
          ...this.status,
          members: nextMembers,
        };
        this.emitStatus();
        this.sendPacketSafe(conn, {
          kind: 'ROOM_STATE',
          members: this.status.members,
          settings: this.status.settings,
          assignedPlayerId,
          gameStarted: true,
        });
        this.broadcastRoomState();
        this.broadcastGameState([]);
        this.scheduleAutomation();
        return;
      }

      // ロビー参加：空きCPU枠（slot 1..3）へ割り当て
      const { nextMembers, assignedPlayerId } = assignGuestToLobbyMembers(
        this.status.members,
        conn.peer,
        pkt,
      );
      if (!assignedPlayerId) {
        this.sendPacketSafe(conn, {
          kind: 'ROOM_STATE',
          members: this.status.members,
          settings: this.status.settings,
          assignedPlayerId: null,
          gameStarted: false,
        });
        return;
      }

      this.peerToPlayerId.set(conn.peer, assignedPlayerId);
      this.status = {
        ...this.status,
        members: nextMembers,
      };
      this.emitStatus();
      this.sendPacketSafe(conn, {
        kind: 'ROOM_STATE',
        members: this.status.members,
        settings: this.status.settings,
        assignedPlayerId,
        gameStarted: false,
      });
      this.broadcastRoomState();
      return;
    }

    if (pkt.kind === 'ACTION_INTENT' && this.state) {
      const senderPid = this.peerToPlayerId.get(conn.peer);
      if (!senderPid || pkt.action.playerId !== senderPid) return;
      this.applyValidatedAction(pkt.action);
      return;
    }

    if (pkt.kind === 'UPDATE_MEMBER' && !this.state) {
      const nextMembers = updateGuestInLobbyMembers(this.status.members, conn.peer, {
        name: pkt.name,
        characterId: pkt.characterId,
        jobId: pkt.jobId,
      });
      this.status = {
        ...this.status,
        members: nextMembers,
      };
      this.emitStatus();
      this.broadcastRoomState();
      return;
    }

    if (pkt.kind === 'STAMP_BROADCAST') {
      this.callbacks.onStamp(pkt.stamp);
      for (const c of this.connections.values()) {
        if (c.open) c.send(pkt);
      }
    }
  }

  private handleClientDisconnect(peerId: string) {
    this.connections.delete(peerId);
    const pid = this.peerToPlayerId.get(peerId);
    this.peerToPlayerId.delete(peerId);
    if (!pid) return;

    if (!this.state) {
      this.status = {
        ...this.status,
        members: this.status.members.map((m) =>
          m.peerId === peerId
            ? {
                ...m,
                isCpu: true,
                peerId: undefined,
                reconnectToken: `cpu_${m.slotIndex + 1}`,
                name: `CPU ${m.slotIndex}`,
              }
            : m,
        ),
      };
      this.emitStatus();
      this.broadcastRoomState();
      return;
    }

    // 試合中の切断はCPU自動代行に切り替え
    const player = this.state.players.find((p) => p.id === pid);
    if (player) {
      this.state = {
        ...this.state,
        players: this.state.players.map((p) =>
          p.id === pid ? { ...p, isDisconnected: true, isCpu: true } : p,
        ),
        logs: [
          ...this.state.logs,
          `【通信切断】${player.name}が切断したため、一時的にCPUが代行します。`,
        ],
      };
      this.broadcastGameState([]);
      this.scheduleAutomation();
    }
  }

  updateSettings(settings: LobbySettings, members: LobbyPlayerSlot[]) {
    this.status = {
      ...this.status,
      settings: { ...settings },
      members: mergeHostSettingsMembers(this.status.members, members),
    };
    this.emitStatus();
    this.broadcastRoomState();
  }

  startGame() {
    this.clearTimers();
    this.state = createInitialGameState(
      this.status.settings,
      this.status.members,
      Date.now(),
    );
    this.broadcastRoomState();
    this.broadcastGameState([]);
    this.scheduleAutomation();
  }

  returnToRoomLobby() {
    if (this.destroyed) return;
    this.clearTimers();
    this.state = null;
    this.status = {
      ...this.status,
      members: resetRoomMembersForLobbyReturn(
        this.status.members,
        new Set(this.connections.keys()),
      ),
    };
    this.emitStatus();
    for (const conn of this.connections.values()) {
      this.sendPacketSafe(conn, { kind: 'RETURN_TO_LOBBY' });
    }
    this.broadcastRoomState();
    this.callbacks.onReturnToRoomLobby?.();
  }

  private broadcastRoomState() {
    for (const [peerId, conn] of this.connections.entries()) {
      const pid = this.peerToPlayerId.get(peerId) ?? null;
      this.sendPacketSafe(conn, {
        kind: 'ROOM_STATE',
        members: this.status.members,
        settings: this.status.settings,
        assignedPlayerId: pid,
        gameStarted: Boolean(this.state),
      });
    }
  }

  private broadcastGameState(events: GameEvent[]) {
    if (!this.state) return;
    try {
      localStorage.setItem(HOST_SNAPSHOT_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage quota
    }
    this.callbacks.onGameState(this.state, events);
    for (const conn of this.connections.values()) {
      if (conn.open) {
        conn.send({
          kind: 'STATE_SYNC',
          state: this.state,
          events,
        } satisfies WirePacket);
      }
    }
  }

  private applyValidatedAction(action: GameAction) {
    if (!this.state || this.destroyed) return;
    const { state: nextState, events } = reduceGameState(this.state, action);
    if (nextState === this.state) return;
    this.lastHadMajorEvent = events.some((e) => MAJOR_READ_EVENTS.has(e.type));
    this.state = nextState;
    this.broadcastGameState(events);
    this.scheduleAutomation();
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

  setSpeed(mult: 0.7 | 1 | 2) {
    this.speedMult = mult;
    this.scheduleAutomation();
  }

  private scheduleAutomation() {
    this.clearTimers();
    if (!this.state || this.destroyed || this.state.phase === 'GAME_OVER') return;

    const actorIds = getExpectedActorIds(this.state);
    if (actorIds.length === 0) return;
    const actor = this.state.players.find((p) => p.id === actorIds[0]);
    if (!actor) return;

    const div = this.speedMult;

    if (this.state.phase === 'TURN_END') {
      const delay = Math.floor((this.lastHadMajorEvent ? 1600 : 1150) / div);
      this.cpuTimer = window.setTimeout(() => {
        if (!this.state || this.destroyed) return;
        this.applyValidatedAction({ type: 'END_TURN', playerId: actor.id });
      }, delay);
      return;
    }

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
        if (!this.state || this.destroyed) return;
        this.applyValidatedAction({ type: 'STEP_FORWARD', playerId: actor.id, nextTileId });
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
        if (!this.state || this.destroyed) return;
        const act = computeCpuAction(this.state, actor.id);
        if (act) this.applyValidatedAction(act);
      }, delay);
      return;
    }

    const limitSec = this.state.settings.turnTimerSeconds;
    if (limitSec > 0) {
      this.turnTimer = window.setTimeout(() => {
        if (!this.state || this.destroyed) return;
        const autoAct = computeCpuAction(this.state, actor.id);
        if (autoAct) this.applyValidatedAction(autoAct);
      }, limitSec * 1000);
    }
  }

  sendAction(action: GameAction) {
    if (!this.state || this.destroyed) return;
    if (action.playerId !== 'p1') return;
    this.applyValidatedAction(action);
  }

  sendStamp(stampId: string, text: string) {
    const p1 = this.state?.players.find((p) => p.id === 'p1');
    const stamp: StampMessage = {
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: 'p1',
      playerName: p1?.name ?? this.status.members[0]?.name ?? 'ホスト',
      stampId,
      text,
      timestamp: Date.now(),
    };
    this.callbacks.onStamp(stamp);
    for (const conn of this.connections.values()) {
      if (conn.open) {
        conn.send({ kind: 'STAMP_BROADCAST', stamp } satisfies WirePacket);
      }
    }
  }

  private emitStatus() {
    this.callbacks.onRoomStatus(this.status);
  }

  destroy() {
    this.destroyed = true;
    this.clearTimers();
    for (const conn of this.connections.values()) {
      conn.close();
    }
    this.connections.clear();
    this.peer.destroy();
  }
}

export class PeerClientTransport implements GameTransport {
  private peer: Peer;
  private conn: DataConnection | null = null;
  private callbacks: TransportCallbacks;
  private status: RoomStatus;
  private myName: string;
  private myCharId: string;
  private myJobId: JobId;
  private reconnectToken: string;
  private joinRetryTimer: number | null = null;
  private joinRetryCount = 0;
  private lastJoinSentAt = 0;
  private roomFull = false;
  private destroyed = false;

  constructor(
    roomId: string,
    playerName: string,
    characterId: string,
    jobId: JobId,
    reconnectToken: string,
    initialSettings: LobbySettings,
    callbacks: TransportCallbacks,
  ) {
    this.callbacks = callbacks;
    this.myName = playerName;
    this.myCharId = characterId;
    this.myJobId = jobId;
    this.reconnectToken = reconnectToken;
    this.status = {
      mode: 'CLIENT',
      roomId,
      connectionState: 'CONNECTING',
      errorMessage: null,
      myPlayerId: null,
      members: [],
      settings: initialSettings,
    };

    this.peer = new Peer({ debug: 1 });
    this.emitStatus();

    this.peer.on('open', () => {
      if (this.destroyed) return;
      const conn = this.peer.connect(roomId, { reliable: true });
      this.conn = conn;

      conn.on('open', () => {
        if (this.destroyed) return;
        this.status = { ...this.status, connectionState: 'CONNECTED', errorMessage: null };
        this.emitStatus();
        this.sendJoinRequest(true);
        this.clearJoinRetryTimer();
        this.joinRetryTimer = window.setInterval(() => {
          if (
            this.destroyed ||
            this.roomFull ||
            this.status.myPlayerId !== null ||
            this.joinRetryCount >= 10
          ) {
            this.clearJoinRetryTimer();
            return;
          }
          this.joinRetryCount += 1;
          this.sendJoinRequest();
        }, 1000);
      });

      conn.on('data', (raw) => {
        if (this.destroyed) return;
        const pkt = raw as WirePacket;
        if (pkt.kind === 'ROOM_STATE') {
          if (pkt.assignedPlayerId) {
            this.roomFull = false;
            this.clearJoinRetryTimer();
          } else {
            this.roomFull = true;
            this.clearJoinRetryTimer();
          }
          this.status = {
            ...this.status,
            members: pkt.members,
            settings: pkt.settings,
            myPlayerId: pkt.assignedPlayerId,
            errorMessage: pkt.assignedPlayerId ? null : '部屋が満員のため参加できませんでした',
          };
          this.emitStatus();
        } else if (pkt.kind === 'STATE_SYNC') {
          if (this.status.myPlayerId === null && !this.roomFull) {
            this.sendJoinRequest();
          }
          this.callbacks.onGameState(pkt.state, pkt.events);
        } else if (pkt.kind === 'STAMP_BROADCAST') {
          this.callbacks.onStamp(pkt.stamp);
        } else if (pkt.kind === 'RETURN_TO_LOBBY') {
          this.callbacks.onReturnToRoomLobby?.();
        }
      });

      conn.on('close', () => {
        this.clearJoinRetryTimer();
        if (this.destroyed) return;
        this.status = {
          ...this.status,
          connectionState: 'ERROR',
          errorMessage: 'ホストとの接続が切断されました。同じルームIDで再接続できます。',
        };
        this.emitStatus();
      });

      conn.on('error', (err) => {
        this.clearJoinRetryTimer();
        if (this.destroyed) return;
        this.status = {
          ...this.status,
          connectionState: 'ERROR',
          errorMessage: `接続エラー: ${err.message || err.type}`,
        };
        this.emitStatus();
      });
    });

    this.peer.on('error', (err) => {
      this.clearJoinRetryTimer();
      if (this.destroyed) return;
      this.status = {
        ...this.status,
        connectionState: 'ERROR',
        errorMessage: `部屋が見つからないか接続に失敗しました (${err.message || err.type})`,
      };
      this.emitStatus();
    });
  }

  private clearJoinRetryTimer() {
    if (this.joinRetryTimer !== null) {
      window.clearInterval(this.joinRetryTimer);
      this.joinRetryTimer = null;
    }
  }

  private sendJoinRequest(force = false) {
    if (!this.conn || !this.conn.open || this.destroyed || this.roomFull) return;
    const now = Date.now();
    if (!force && now - this.lastJoinSentAt < 500) return;
    this.lastJoinSentAt = now;
    this.conn.send({
      kind: 'JOIN_REQUEST',
      name: this.myName,
      characterId: this.myCharId,
      jobId: this.myJobId,
      reconnectToken: this.reconnectToken,
    } satisfies WirePacket);
  }

  sendAction(action: GameAction) {
    if (!this.conn || !this.conn.open || this.destroyed) return;
    this.conn.send({ kind: 'ACTION_INTENT', action } satisfies WirePacket);
  }

  updateMemberProfile(name: string, characterId: string, jobId: JobId) {
    this.myName = name;
    this.myCharId = characterId;
    this.myJobId = jobId;
    if (!this.conn || !this.conn.open || this.destroyed) return;
    this.conn.send({
      kind: 'UPDATE_MEMBER',
      name,
      characterId,
      jobId,
    } satisfies WirePacket);
  }

  sendStamp(stampId: string, text: string) {
    if (!this.conn || !this.conn.open || this.destroyed) return;
    const stamp: StampMessage = {
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: this.status.myPlayerId ?? 'p2',
      playerName: this.myName,
      stampId,
      text,
      timestamp: Date.now(),
    };
    this.conn.send({ kind: 'STAMP_BROADCAST', stamp } satisfies WirePacket);
  }

  private emitStatus() {
    this.callbacks.onRoomStatus(this.status);
  }

  destroy() {
    this.destroyed = true;
    this.clearJoinRetryTimer();
    this.conn?.close();
    this.peer.destroy();
  }
}
