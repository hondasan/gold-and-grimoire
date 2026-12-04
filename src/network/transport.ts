import {
  GameAction,
  GameEvent,
  GameState,
  LobbyPlayerSlot,
  LobbySettings,
  StampMessage,
} from '../types/game';

export interface RoomMemberInfo {
  slotIndex: number;
  name: string;
  isCpu: boolean;
  isConnected: boolean;
  characterId: string;
  jobId: LobbyPlayerSlot['jobId'];
  cpuDifficulty: LobbyPlayerSlot['cpuDifficulty'];
  cpuPersonality: LobbyPlayerSlot['cpuPersonality'];
  peerId?: string;
}

export interface RoomStatus {
  mode: 'LOCAL' | 'HOST' | 'CLIENT';
  roomId: string | null;
  connectionState: 'IDLE' | 'CONNECTING' | 'CONNECTED' | 'ERROR';
  errorMessage: string | null;
  myPlayerId: string | null;
  members: LobbyPlayerSlot[];
  settings: LobbySettings;
}

export interface TransportCallbacks {
  onRoomStatus: (status: RoomStatus) => void;
  onGameState: (state: GameState, events: GameEvent[]) => void;
  onStamp: (stamp: StampMessage) => void;
  onReturnToRoomLobby?: () => void;
}

export interface GameTransport {
  sendAction: (action: GameAction) => void;
  sendStamp: (stampId: string, text: string) => void;
  setSpeed?: (mult: 0.7 | 1 | 2) => void;
  destroy: () => void;
}
