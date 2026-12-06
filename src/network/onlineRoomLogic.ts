import { CHARACTERS } from '../data/characters';
import { GameState, JobId, LobbyPlayerSlot } from '../types/game';

export const MAX_PLAYER_NAME_LENGTH = 10;

export function sanitizePlayerName(name: string, fallback = ''): string {
  const trimmed = name.trim().slice(0, MAX_PLAYER_NAME_LENGTH);
  return trimmed || fallback.slice(0, MAX_PLAYER_NAME_LENGTH);
}

export interface JoinRequestPayload {
  name: string;
  characterId: string;
  jobId: JobId;
  reconnectToken: string;
}

function pickUniqueCharId(preferredId: string, usedIds: Set<string>): string {
  if (!usedIds.has(preferredId) && CHARACTERS.some((c) => c.id === preferredId)) {
    return preferredId;
  }
  return CHARACTERS.find((c) => !usedIds.has(c.id))?.id ?? preferredId;
}

/**
 * 新規オンライン部屋作成時、ローカルのホットシート設定(isCpu=false)が
 * ゲスト参加枠(slot 1..3)へ漏れないように正規化する。
 */
export function sanitizeHostInitialMembers(members: LobbyPlayerSlot[]): LobbyPlayerSlot[] {
  const usedChars = new Set<string>();
  return members.map((m, idx) => {
    const uniqueCharId = pickUniqueCharId(m.characterId, usedChars);
    usedChars.add(uniqueCharId);
    const charName = CHARACTERS.find((c) => c.id === uniqueCharId)?.name ?? 'CPU';
    if (idx === 0) {
      return {
        ...m,
        name: sanitizePlayerName(m.name, charName),
        slotIndex: 0,
        isCpu: false,
        peerId: undefined,
        characterId: uniqueCharId,
      };
    }
    return {
      ...m,
      slotIndex: idx,
      isCpu: true,
      peerId: undefined,
      characterId: uniqueCharId,
      name: m.isCpu ? sanitizePlayerName(m.name, `${charName}(CPU)`) : sanitizePlayerName(`${charName}(CPU)`, charName),
    };
  });
}

/**
 * ホストがロビーで設定やキャラを変更した際、
 * すでにオンライン参加済みのゲスト枠(peerIdあり & !isCpu)を絶対にCPUへ戻さず保持する。
 */
export function mergeHostSettingsMembers(
  currentMembers: LobbyPlayerSlot[],
  incomingMembers: LobbyPlayerSlot[],
): LobbyPlayerSlot[] {
  const merged = currentMembers.map((cur, idx) => {
    const isConnectedGuest = idx > 0 && !cur.isCpu && Boolean(cur.peerId);
    if (isConnectedGuest) {
      return { ...cur };
    }
    const inc = incomingMembers[idx];
    if (!inc) return { ...cur };
    if (idx === 0) {
      return {
        ...inc,
        name: sanitizePlayerName(inc.name, 'プレイヤー1'),
        slotIndex: 0,
        isCpu: false,
        peerId: cur.peerId,
      };
    }
    return {
      ...inc,
      name: sanitizePlayerName(inc.name, cur.name),
      slotIndex: idx,
      isCpu: true,
      peerId: undefined,
    };
  });

  // 接続済みゲストおよびホスト(slot 0)のキャラを優先しつつ重複を解消
  const lockedCharIds = new Set<string>();
  merged.forEach((m, idx) => {
    if (idx === 0 || (!m.isCpu && Boolean(m.peerId))) {
      lockedCharIds.add(m.characterId);
    }
  });

  return merged.map((m, idx) => {
    if (idx === 0 || (!m.isCpu && Boolean(m.peerId))) {
      return m;
    }
    if (!lockedCharIds.has(m.characterId)) {
      lockedCharIds.add(m.characterId);
      return m;
    }
    const altCharId = pickUniqueCharId(m.characterId, lockedCharIds);
    lockedCharIds.add(altCharId);
    const altName = CHARACTERS.find((c) => c.id === altCharId)?.name;
    const isDefaultCpuName = m.name.endsWith('(CPU)');
    return {
      ...m,
      characterId: altCharId,
      name: isDefaultCpuName && altName ? `${altName}(CPU)` : m.name,
    };
  });
}

/**
 * ロビー待機中の JOIN_REQUEST を処理し、空きCPU枠(slot 1..3)へ割り当てる。
 */
export function assignGuestToLobbyMembers(
  members: LobbyPlayerSlot[],
  peerId: string,
  req: JoinRequestPayload,
): { nextMembers: LobbyPlayerSlot[]; assignedPlayerId: string | null } {
  const existingSlot = members.find(
    (m) =>
      m.slotIndex > 0 &&
      (m.reconnectToken === req.reconnectToken || m.peerId === peerId),
  );
  const targetSlot =
    existingSlot ?? members.find((m) => m.slotIndex > 0 && m.isCpu && !m.peerId);

  if (!targetSlot) {
    return { nextMembers: members, assignedPlayerId: null };
  }

  const assignedPlayerId = `p${targetSlot.slotIndex + 1}`;
  const usedCharIds = new Set(
    members
      .filter((m) => m.slotIndex !== targetSlot.slotIndex)
      .map((m) => m.characterId),
  );
  const uniqueCharId = pickUniqueCharId(req.characterId, usedCharIds);
  const cleanName = sanitizePlayerName(req.name, `プレイヤー${targetSlot.slotIndex + 1}`);

  const nextMembers = members.map((m) =>
    m.slotIndex === targetSlot.slotIndex
      ? {
          ...m,
          name: cleanName,
          characterId: uniqueCharId,
          jobId: req.jobId,
          isCpu: false,
          peerId,
          reconnectToken: req.reconnectToken,
        }
      : m,
  );

  return { nextMembers, assignedPlayerId };
}

export function getSlotIndexFromPlayerId(playerId: string): number {
  const num = Number(playerId.replace(/^p/, ''));
  return Number.isFinite(num) && num >= 1 ? num - 1 : -1;
}

/**
 * 試合開始後(this.stateが存在する状態)の JOIN_REQUEST を処理する。
 * 1) reconnectToken または切断中同名の復帰
 * 2) 開始直後レース/途中合流救済として空きCPU枠の引き継ぎ
 */
export function assignGuestToRunningGame(
  state: GameState,
  members: LobbyPlayerSlot[],
  peerId: string,
  req: JoinRequestPayload,
): {
  nextState: GameState;
  nextMembers: LobbyPlayerSlot[];
  assignedPlayerId: string | null;
} {
  const cleanName = sanitizePlayerName(req.name);
  const reconnectIdx = state.players.findIndex(
    (p) =>
      p.id !== 'p1' &&
      (p.reconnectToken === req.reconnectToken ||
        (p.isDisconnected && cleanName.length > 0 && p.name === cleanName)),
  );

  if (reconnectIdx >= 0) {
    const matchedPlayer = state.players[reconnectIdx];
    const slotIdx = getSlotIndexFromPlayerId(matchedPlayer.id);
    const nextState: GameState = {
      ...state,
      players: state.players.map((p) =>
        p.id === matchedPlayer.id
          ? {
              ...p,
              isCpu: false,
              isDisconnected: false,
              reconnectToken: req.reconnectToken,
            }
          : p,
      ),
      logs: [...state.logs, `${matchedPlayer.name}がオンラインに復帰した！`],
    };
    const nextMembers = members.map((m) =>
      m.slotIndex === slotIdx
        ? {
            ...m,
            isCpu: false,
            peerId,
            reconnectToken: req.reconnectToken,
          }
        : m,
    );
    return { nextState, nextMembers, assignedPlayerId: matchedPlayer.id };
  }

  // 試合開始とJOIN_REQUESTが前後した場合や途中合流: 空きCPU枠を人間プレイヤーへ引き継ぐ
  const openCpuIdx = state.players.findIndex(
    (p) => p.id !== 'p1' && p.isCpu && !p.isEliminated,
  );
  if (openCpuIdx >= 0) {
    const cpuPlayer = state.players[openCpuIdx];
    const slotIdx = getSlotIndexFromPlayerId(cpuPlayer.id);
    const joinedName = cleanName || `プレイヤー${slotIdx + 1}`;
    const nextState: GameState = {
      ...state,
      players: state.players.map((p) =>
        p.id === cpuPlayer.id
          ? {
              ...p,
              name: joinedName,
              isCpu: false,
              isDisconnected: false,
              reconnectToken: req.reconnectToken,
            }
          : p,
      ),
      logs: [...state.logs, `【オンライン参戦】${joinedName}がルームに合流した！`],
    };
    const nextMembers = members.map((m) =>
      m.slotIndex === slotIdx
        ? {
            ...m,
            name: joinedName,
            isCpu: false,
            peerId,
            reconnectToken: req.reconnectToken,
          }
        : m,
    );
    return { nextState, nextMembers, assignedPlayerId: cpuPlayer.id };
  }

  return { nextState: state, nextMembers: members, assignedPlayerId: null };
}

/**
 * 待機ロビー中のゲストが自分の名前・キャラクター・初期職業を更新する。
 * 他プレイヤーとキャラクターが重複する場合は元のキャラまたは空きキャラへフォールバックする。
 */
export function updateGuestInLobbyMembers(
  members: LobbyPlayerSlot[],
  peerId: string,
  patch: { name: string; characterId: string; jobId: JobId },
): LobbyPlayerSlot[] {
  const target = members.find((m) => m.slotIndex > 0 && m.peerId === peerId);
  if (!target) return members;

  const usedCharIds = new Set(
    members.filter((m) => m.slotIndex !== target.slotIndex).map((m) => m.characterId),
  );
  const preferredCharId = usedCharIds.has(patch.characterId)
    ? target.characterId
    : patch.characterId;
  const uniqueCharId = pickUniqueCharId(preferredCharId, usedCharIds);
  const cleanName = sanitizePlayerName(patch.name, `プレイヤー${target.slotIndex + 1}`);

  return members.map((m) =>
    m.slotIndex === target.slotIndex
      ? {
          ...m,
          name: cleanName,
          characterId: uniqueCharId,
          jobId: patch.jobId,
        }
      : m,
  );
}

/**
 * 試合終了後に同じ部屋のまま待機ロビーへ戻る際、接続中のゲストは維持し、
 * 切断していたゲスト枠は空きCPU枠へリセットする。
 */
export function resetRoomMembersForLobbyReturn(
  members: LobbyPlayerSlot[],
  activePeerIds: Set<string>,
): LobbyPlayerSlot[] {
  return members.map((m) => {
    if (m.slotIndex === 0) {
      return { ...m, isCpu: false, peerId: undefined };
    }
    const isConnectedGuest = !m.isCpu && Boolean(m.peerId) && activePeerIds.has(m.peerId!);
    if (isConnectedGuest) {
      return { ...m };
    }
    const charName = CHARACTERS.find((c) => c.id === m.characterId)?.name ?? 'CPU';
    const nextName = m.isCpu && m.name ? m.name : `${charName}(CPU)`;
    return {
      ...m,
      isCpu: true,
      peerId: undefined,
      reconnectToken: `cpu_${m.slotIndex + 1}`,
      name: nextName,
    };
  });
}
