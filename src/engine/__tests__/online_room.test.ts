import { describe, expect, it } from 'vitest';
import {
  assignGuestToLobbyMembers,
  assignGuestToRunningGame,
  mergeHostSettingsMembers,
  sanitizeHostInitialMembers,
} from '../../network/onlineRoomLogic';
import { LobbyPlayerSlot, LobbySettings } from '../../types/game';
import { createInitialGameState } from '../reducer';

function makeMembers(): LobbyPlayerSlot[] {
  return [
    {
      slotIndex: 0,
      name: 'ホスト',
      isCpu: false,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'BALANCED',
      characterId: 'crow',
      jobId: 'WARRIOR',
      reconnectToken: 'host_tok',
    },
    {
      slotIndex: 1,
      name: 'セラフィナ(CPU)',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'INVESTOR',
      characterId: 'seraphina',
      jobId: 'PRIEST',
      reconnectToken: 'cpu_2',
    },
    {
      slotIndex: 2,
      name: 'ヴァルキリア(CPU)',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'FIGHTER',
      characterId: 'valkyria',
      jobId: 'MAGE',
      reconnectToken: 'cpu_3',
    },
    {
      slotIndex: 3,
      name: 'ジョーカー(CPU)',
      isCpu: true,
      cpuDifficulty: 'NORMAL',
      cpuPersonality: 'TRICKSTER',
      characterId: 'joker',
      jobId: 'THIEF',
      reconnectToken: 'cpu_4',
    },
  ];
}

const DEFAULT_SETTINGS: LobbySettings = {
  mapId: 'simple_ring',
  victoryMode: 'TARGET_NET_WORTH',
  targetNetWorth: 12000,
  turnLimit: 50,
  bankruptcyMode: 'REVIVE',
  turnTimerSeconds: 0,
};

describe('オンライン参加・枠維持ロジック', () => {
  it('ローカルのホットシート設定(isCpu=false)があってもホスト部屋初期化時はslot 1..3が空きCPU枠になる', () => {
    const hotseatMembers = makeMembers().map((m, idx) =>
      idx === 1 ? { ...m, isCpu: false, name: 'プレイヤー2' } : m,
    );
    const sanitized = sanitizeHostInitialMembers(hotseatMembers);
    expect(sanitized[0].isCpu).toBe(false);
    expect(sanitized[1].isCpu).toBe(true);
    expect(sanitized[1].peerId).toBeUndefined();
    expect(sanitized[2].isCpu).toBe(true);
    expect(sanitized[3].isCpu).toBe(true);
  });

  it('ロビー参加でゲスト1・ゲスト2が順次p2・p3へ割り当てられ、同一キャラ衝突を自動回避する', () => {
    const base = sanitizeHostInitialMembers(makeMembers());

    // ゲスト1がホストと被る 'crow' で参加しても別キャラへ自動変更され、p2に割り当てられる
    const join1 = assignGuestToLobbyMembers(base, 'peer_guest_1', {
      name: 'アリス',
      characterId: 'crow',
      jobId: 'MAGE',
      reconnectToken: 'tok_alice',
    });
    expect(join1.assignedPlayerId).toBe('p2');
    expect(join1.nextMembers[1].isCpu).toBe(false);
    expect(join1.nextMembers[1].peerId).toBe('peer_guest_1');
    expect(join1.nextMembers[1].name).toBe('アリス');
    expect(join1.nextMembers[1].characterId).not.toBe('crow');

    // ゲスト2がp3へ割り当てられる
    const join2 = assignGuestToLobbyMembers(join1.nextMembers, 'peer_guest_2', {
      name: 'ボブ',
      characterId: 'nox',
      jobId: 'THIEF',
      reconnectToken: 'tok_bob',
    });
    expect(join2.assignedPlayerId).toBe('p3');
    expect(join2.nextMembers[2].isCpu).toBe(false);
    expect(join2.nextMembers[2].peerId).toBe('peer_guest_2');
    expect(join2.nextMembers[2].characterId).toBe('nox');
  });

  it('ゲスト参加後にホストが設定や他CPU枠を変更しても、参加済みゲスト枠が絶対にCPUへ戻されない', () => {
    const base = sanitizeHostInitialMembers(makeMembers());
    const joined = assignGuestToLobbyMembers(base, 'peer_guest_1', {
      name: 'アリス',
      characterId: 'lilith',
      jobId: 'MAGE',
      reconnectToken: 'tok_alice',
    });
    expect(joined.assignedPlayerId).toBe('p2');

    // LobbyScreenの古いローカルslots状態（slot 1がまだisCpu:trueのまま）を模倣してホスト設定更新
    const staleHostSlots = makeMembers().map((m, idx) =>
      idx === 0 ? { ...m, name: '新ホスト名' } : m,
    );
    const merged = mergeHostSettingsMembers(joined.nextMembers, staleHostSlots);

    expect(merged[0].name).toBe('新ホスト名');
    expect(merged[1].isCpu).toBe(false);
    expect(merged[1].peerId).toBe('peer_guest_1');
    expect(merged[1].name).toBe('アリス');
    expect(merged[1].characterId).toBe('lilith');
    expect(merged[2].isCpu).toBe(true);
    expect(merged[3].isCpu).toBe(true);
  });

  it('試合開始直後や途中参加(JOIN_REQUEST遅着)でも空きCPU枠を乗っ取り、isCpu=falseとして操作可能になる', () => {
    const base = sanitizeHostInitialMembers(makeMembers());
    const runningState = createInitialGameState(DEFAULT_SETTINGS, base, 12345);
    expect(runningState.players[1].isCpu).toBe(true);

    // 開始直後にJOIN_REQUESTが遅れて到着
    const lateJoin = assignGuestToRunningGame(runningState, base, 'peer_late_1', {
      name: 'チャーリー',
      characterId: 'astral',
      jobId: 'PRIEST',
      reconnectToken: 'tok_charlie',
    });
    expect(lateJoin.assignedPlayerId).toBe('p2');
    expect(lateJoin.nextState.players[1].isCpu).toBe(false);
    expect(lateJoin.nextState.players[1].isDisconnected).toBe(false);
    expect(lateJoin.nextState.players[1].name).toBe('チャーリー');
    expect(lateJoin.nextMembers[1].isCpu).toBe(false);
    expect(lateJoin.nextMembers[1].peerId).toBe('peer_late_1');

    // 切断後の reconnectToken 一致による再接続
    const disconnectedState = {
      ...lateJoin.nextState,
      players: lateJoin.nextState.players.map((p, i) =>
        i === 1 ? { ...p, isCpu: true, isDisconnected: true } : p,
      ),
    };
    const rejoin = assignGuestToRunningGame(
      disconnectedState,
      lateJoin.nextMembers,
      'peer_late_1_reconnected',
      {
        name: 'チャーリー',
        characterId: 'astral',
        jobId: 'PRIEST',
        reconnectToken: 'tok_charlie',
      },
    );
    expect(rejoin.assignedPlayerId).toBe('p2');
    expect(rejoin.nextState.players[1].isCpu).toBe(false);
    expect(rejoin.nextState.players[1].isDisconnected).toBe(false);
  });
});
