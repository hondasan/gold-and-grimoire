import { useEffect, useMemo, useRef, useState } from 'react';
import { Gauge, HelpCircle, LogOut, Trophy } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { ActionDock } from './components/ActionDock';
import { BoardView, FloatingPopup } from './components/BoardView';
import { CharPortrait } from './components/CharPortrait';
import { DiceOverlay } from './components/DiceOverlay';
import { HelpGuideModal } from './components/HelpGuideModal';
import { LobbyScreen } from './components/LobbyScreen';
import { PlayerHud } from './components/PlayerHud';
import { StockTicker } from './components/StockTicker';
import { BattleModal } from './components/modals/BattleModal';
import { EconomyModals } from './components/modals/EconomyModals';
import { SpecialModals } from './components/modals/SpecialModals';
import { LocalTransport } from './network/localTransport';
import {
  clearSavedHostSnapshot,
  loadSavedHostSnapshot,
  PeerClientTransport,
  PeerHostTransport,
} from './network/peerTransport';
import { GameTransport, RoomStatus } from './network/transport';
import {
  GameAction,
  GameEvent,
  GameState,
  JobId,
  LobbyPlayerSlot,
  LobbySettings,
  StampMessage,
} from './types/game';

export function App() {
  const initialRoomCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room');
  }, []);

  const [savedSnapshot, setSavedSnapshot] = useState<GameState | null>(() =>
    loadSavedHostSnapshot(),
  );
  const [roomStatus, setRoomStatus] = useState<RoomStatus | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [cutinEvent, setCutinEvent] = useState<GameEvent | null>(null);
  const [diceTrigger, setDiceTrigger] = useState<{
    key: string;
    rolls: number[];
    playerName: string;
    playerColor: string;
    isDarkLord: boolean;
  } | null>(null);
  const [floatingPopups, setFloatingPopups] = useState<FloatingPopup[]>([]);
  const [recentStamps, setRecentStamps] = useState<StampMessage[]>([]);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [speedMult, setSpeedMult] = useState<1 | 2>(1);

  // モーダル／UIローカル状態
  const [showStockBoard, setShowStockBoard] = useState(false);
  const [showStockSellModal, setShowStockSellModal] = useState(false);
  const [showMagicItemModal, setShowMagicItemModal] = useState(false);
  const [showNegotiationBuilder, setShowNegotiationBuilder] = useState(false);
  const [showHelpGuide, setShowHelpGuide] = useState(false);
  const [inspectedPlayerId, setInspectedPlayerId] = useState<string | null>(null);
  const [showLogs, setShowLogs] = useState(false);
  const [tileSelectPrompt, setTileSelectPrompt] = useState<{
    prompt: string;
    callback: (tileId: string) => void;
  } | null>(null);

  const transportRef = useRef<GameTransport | null>(null);
  const cutinTimerRef = useRef<number | null>(null);

  const cleanupTransport = () => {
    transportRef.current?.destroy();
    transportRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupTransport();
      if (cutinTimerRef.current !== null) window.clearTimeout(cutinTimerRef.current);
    };
  }, []);

  const handleEvents = (nextState: GameState, events: GameEvent[]) => {
    for (const ev of events) {
      soundEngine.playForEvent(ev.type);
    }

    const diceEv = events.find((e) => e.type === 'DICE_ROLLED');
    if (diceEv && nextState.rolledDice) {
      const actor = nextState.players.find((p) => p.id === diceEv.actorId);
      setDiceTrigger({
        key: `${nextState.seq}_${diceEv.id}`,
        rolls: nextState.rolledDice,
        playerName: actor?.name ?? '',
        playerColor: actor?.color ?? '#3b82f6',
        isDarkLord: (actor?.darkLordTurns ?? 0) > 0,
      });
    }

    const pops: FloatingPopup[] = events
      .filter((e) => e.floatingText && e.tileId)
      .map((e, idx) => ({
        id: `${nextState.seq}_${e.id}_${idx}`,
        tileId: e.tileId!,
        text: e.floatingText!,
        color: e.accentColor ?? '#1e293b',
      }));
    if (pops.length > 0) {
      setFloatingPopups((prev) => [...prev, ...pops]);
      const ids = new Set(pops.map((p) => p.id));
      window.setTimeout(() => {
        setFloatingPopups((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1550);
    }

    const big = [...events].reverse().find((e) => e.isCutin);
    if (big) {
      setCutinEvent(big);
      if (cutinTimerRef.current !== null) window.clearTimeout(cutinTimerRef.current);
      cutinTimerRef.current = window.setTimeout(() => setCutinEvent(null), 2200);
    }
  };

  const handleStamp = (stamp: StampMessage) => {
    soundEngine.playStamp();
    setRecentStamps((prev) => [...prev.slice(-2), stamp]);
    window.setTimeout(() => {
      setRecentStamps((prev) => prev.filter((s) => s.id !== stamp.id));
    }, 3200);
  };

  const callbacks = {
    onRoomStatus: (status: RoomStatus) => setRoomStatus(status),
    onGameState: (nextState: GameState, events: GameEvent[]) => {
      setGameState(nextState);
      handleEvents(nextState, events);
    },
    onStamp: handleStamp,
  };

  const startLocal = (settings: LobbySettings, slots: LobbyPlayerSlot[]) => {
    cleanupTransport();
    setRoomStatus(null);
    const tr = new LocalTransport(settings, slots, callbacks);
    tr.setSpeed(speedMult);
    transportRef.current = tr;
  };

  const createOnlineRoom = (settings: LobbySettings, slots: LobbyPlayerSlot[]) => {
    cleanupTransport();
    const tr = new PeerHostTransport(settings, slots, callbacks);
    tr.setSpeed(speedMult);
    transportRef.current = tr;
  };

  const updateOnlineRoom = (settings: LobbySettings, slots: LobbyPlayerSlot[]) => {
    if (transportRef.current instanceof PeerHostTransport) {
      transportRef.current.updateSettings(settings, slots);
    }
  };

  const startOnlineGame = () => {
    if (transportRef.current instanceof PeerHostTransport) {
      transportRef.current.startGame();
    }
  };

  const joinOnlineRoom = (
    roomId: string,
    name: string,
    characterId: string,
    jobId: JobId,
    settings: LobbySettings,
  ) => {
    cleanupTransport();
    const tokenKey = `itadaki_token_${roomId}`;
    let token = '';
    try {
      token = localStorage.getItem(tokenKey) ?? '';
      if (!token) {
        token = `tok_${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem(tokenKey, token);
      }
    } catch {
      token = `tok_${Math.random().toString(36).slice(2, 12)}`;
    }
    transportRef.current = new PeerClientTransport(
      roomId,
      name,
      characterId,
      jobId,
      token,
      settings,
      callbacks,
    );
  };

  const resumeSnapshot = (snapshot: GameState, asOnline: boolean) => {
    cleanupTransport();
    if (asOnline) {
      const dummySlots: LobbyPlayerSlot[] = snapshot.players.map((p, i) => ({
        slotIndex: i,
        name: p.name,
        isCpu: p.isCpu,
        cpuDifficulty: p.cpuDifficulty,
        cpuPersonality: p.cpuPersonality,
        characterId: p.characterId,
        jobId: p.jobId,
        reconnectToken: p.reconnectToken,
      }));
      const tr = new PeerHostTransport(
        snapshot.settings,
        dummySlots,
        callbacks,
        snapshot,
      );
      tr.setSpeed(speedMult);
      transportRef.current = tr;
    } else {
      setRoomStatus(null);
      const tr = new LocalTransport(
        snapshot.settings,
        [],
        callbacks,
        snapshot,
      );
      tr.setSpeed(speedMult);
      transportRef.current = tr;
    }
  };

  const returnToLobby = () => {
    cleanupTransport();
    setGameState(null);
    setRoomStatus(null);
    setSavedSnapshot(loadSavedHostSnapshot());
    setShowStockBoard(false);
    setShowStockSellModal(false);
    setShowMagicItemModal(false);
    setShowNegotiationBuilder(false);
    setShowHelpGuide(false);
    setInspectedPlayerId(null);
    setTileSelectPrompt(null);
    setDiceTrigger(null);
    setFloatingPopups([]);
  };

  const dispatchAction = (action: GameAction) => {
    transportRef.current?.sendAction(action);
  };

  const toggleSpeed = () => {
    const next: 1 | 2 = speedMult === 1 ? 2 : 1;
    setSpeedMult(next);
    transportRef.current?.setSpeed?.(next);
  };

  if (!gameState) {
    return (
      <LobbyScreen
        initialRoomCodeFromUrl={initialRoomCode}
        savedSnapshot={savedSnapshot}
        roomStatus={roomStatus}
        onStartLocal={startLocal}
        onCreateOnlineRoom={createOnlineRoom}
        onUpdateOnlineRoom={updateOnlineRoom}
        onStartOnlineGame={startOnlineGame}
        onJoinOnlineRoom={joinOnlineRoom}
        onResumeSnapshot={resumeSnapshot}
        onDiscardSnapshot={() => {
          clearSavedHostSnapshot();
          setSavedSnapshot(null);
        }}
        onCancelOnline={() => {
          cleanupTransport();
          setRoomStatus(null);
        }}
      />
    );
  }

  const controlledPlayerIds =
    roomStatus?.mode === 'CLIENT'
      ? roomStatus.myPlayerId
        ? [roomStatus.myPlayerId]
        : []
      : roomStatus?.mode === 'HOST'
        ? ['p1']
        : gameState.players.filter((p) => !p.isCpu).map((p) => p.id);

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const isMyTurn = controlledPlayerIds.includes(currentPlayer?.id);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-sky-100">
      {/* スリム上部ヘッダー */}
      <header className="bg-gradient-to-r from-indigo-800 via-sky-700 to-indigo-900 text-white px-2.5 py-1 flex items-center justify-between gap-2 text-xs shrink-0 shadow">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-black text-xs sm:text-sm truncate">🎲 {gameState.mapName}</span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 font-bold text-[11px]">
            <Trophy className="w-3 h-3 text-amber-300" />
            {gameState.settings.victoryMode === 'TARGET_NET_WORTH'
              ? `目標 ${gameState.settings.targetNetWorth.toLocaleString()}G`
              : `${gameState.turn} / ${gameState.settings.turnLimit} ターン`}
          </span>
          {roomStatus?.roomId && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-300/50 font-mono font-bold text-[11px]">
              ROOM: {roomStatus.roomId}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleSpeed}
            className={`px-2 py-1 rounded-lg font-black text-[11px] flex items-center gap-1 transition ${
              speedMult === 2
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
            title="進行速度切替"
          >
            <Gauge className="w-3.5 h-3.5" />
            {speedMult}x
          </button>

          <button
            type="button"
            onClick={() => setShowHelpGuide(true)}
            className="px-2 py-1 rounded-lg bg-sky-500/40 hover:bg-sky-500/60 font-black text-[11px] flex items-center gap-1 transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">遊び方</span>
          </button>

          <button
            type="button"
            onClick={returnToLobby}
            className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold text-[11px] flex items-center gap-1 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ロビー</span>
          </button>
        </div>
      </header>

      {/* 折りたたみ可能な株価ティッカー */}
      <StockTicker
        state={gameState}
        onOpenStockBoard={() => setShowStockBoard(true)}
      />

      {/* 極スリム 4人ステータスHUD */}
      <PlayerHud
        state={gameState}
        myPlayerId={roomStatus?.myPlayerId ?? controlledPlayerIds[0] ?? null}
        onInspectPlayer={(pid) => setInspectedPlayerId(pid)}
      />

      {/* フルスクリーン盤面エリア */}
      <main className="relative flex-1 min-h-0">
        <BoardView
          state={gameState}
          canChooseBranch={
            isMyTurn &&
            gameState.phase === 'MOVING' &&
            Boolean(gameState.stepMove?.awaitingBranchChoice)
          }
          onSelectBranchDirection={(nextTileId) =>
            dispatchAction({
              type: 'STEP_FORWARD',
              playerId: currentPlayer.id,
              nextTileId,
            })
          }
          selectingTargetTile={Boolean(tileSelectPrompt)}
          onSelectTargetTile={(tileId) => {
            if (tileSelectPrompt) {
              tileSelectPrompt.callback(tileId);
              setTileSelectPrompt(null);
            }
          }}
          floatingPopups={floatingPopups}
        />

        {/* 上部中央の大型状況テロップバナー */}
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[92vw]">
          <div className="bg-slate-900/85 backdrop-blur-md text-white px-4 py-1.5 rounded-full shadow-lg border border-white/25 text-xs sm:text-sm font-black tracking-wide truncate flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: currentPlayer?.color }}
            />
            <span className="truncate">{gameState.lastBannerText}</span>
          </div>
        </div>

        {/* マス選択プロンプト */}
        {tileSelectPrompt && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 bg-purple-900 text-white px-4 py-2 rounded-2xl shadow-xl border-2 border-purple-300 flex items-center gap-3 text-xs font-black">
            <span>{tileSelectPrompt.prompt}</span>
            <button
              type="button"
              onClick={() => setTileSelectPrompt(null)}
              className="px-2 py-0.5 rounded bg-white/20 hover:bg-white/30"
            >
              キャンセル
            </button>
          </div>
        )}

        {/* ログドロワー */}
        {showLogs && (
          <div className="absolute bottom-3 left-3 z-30 w-80 max-w-[90vw] max-h-64 bg-white/95 backdrop-blur rounded-2xl shadow-2xl border-2 border-sky-300 p-3 flex flex-col">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-black text-xs text-slate-900">📜 ゲーム履歴</span>
              <button
                type="button"
                onClick={() => setShowLogs(false)}
                className="text-xs font-bold text-slate-500"
              >
                ✕
              </button>
            </div>
            <div className="overflow-y-auto text-[11px] space-y-1 text-slate-700 pr-1">
              {[...gameState.logs].reverse().map((line, i) => (
                <div key={i} className="border-b border-slate-100 pb-0.5">
                  {line}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 下部アクションドック */}
      <ActionDock
        state={gameState}
        isMyTurn={isMyTurn}
        myPlayerId={roomStatus?.myPlayerId ?? controlledPlayerIds[0] ?? null}
        muted={muted}
        onToggleMute={() => {
          const next = !muted;
          soundEngine.setMuted(next);
          setMuted(next);
        }}
        onRollDice={() =>
          dispatchAction({ type: 'ROLL_DICE', playerId: currentPlayer.id })
        }
        onSelectBranchDirection={(nextTileId) =>
          dispatchAction({
            type: 'STEP_FORWARD',
            playerId: currentPlayer.id,
            nextTileId,
          })
        }
        onOpenStockSell={() => setShowStockSellModal(true)}
        onOpenMagicItems={() => setShowMagicItemModal(true)}
        onOpenNegotiation={() => setShowNegotiationBuilder(true)}
        onOpenStatus={() =>
          setInspectedPlayerId(roomStatus?.myPlayerId ?? currentPlayer?.id ?? null)
        }
        onToggleLogs={() => setShowLogs((v) => !v)}
        onSendStamp={(stampId, text) => transportRef.current?.sendStamp(stampId, text)}
        recentStamps={recentStamps}
      />

      {/* 3Dサイコロオーバーレイ */}
      {diceTrigger && (
        <DiceOverlay
          diceKey={diceTrigger.key}
          rolls={diceTrigger.rolls}
          playerName={diceTrigger.playerName}
          playerColor={diceTrigger.playerColor}
          isDarkLord={diceTrigger.isDarkLord}
        />
      )}

      {/* 遊び方図解モーダル */}
      <HelpGuideModal open={showHelpGuide} onClose={() => setShowHelpGuide(false)} />

      {/* モーダル群 */}
      <BattleModal
        state={gameState}
        controlledPlayerIds={controlledPlayerIds}
        onDispatch={dispatchAction}
      />

      <EconomyModals
        state={gameState}
        controlledPlayerIds={controlledPlayerIds}
        showStockBoard={showStockBoard}
        showStockSellModal={showStockSellModal}
        showMagicItemModal={showMagicItemModal}
        inspectedPlayerId={inspectedPlayerId}
        onCloseStockBoard={() => setShowStockBoard(false)}
        onCloseStockSellModal={() => setShowStockSellModal(false)}
        onCloseMagicItemModal={() => setShowMagicItemModal(false)}
        onCloseInspectPlayer={() => setInspectedPlayerId(null)}
        onRequestTileSelection={(callback, prompt) =>
          setTileSelectPrompt({ callback, prompt })
        }
        onDispatch={dispatchAction}
      />

      <SpecialModals
        state={gameState}
        controlledPlayerIds={controlledPlayerIds}
        showNegotiationBuilder={showNegotiationBuilder}
        onCloseNegotiationBuilder={() => setShowNegotiationBuilder(false)}
        onDispatch={dispatchAction}
        onReturnToLobby={returnToLobby}
      />

      {/* カットイン演出オーバーレイ */}
      {cutinEvent && (
        <div className="fixed inset-x-0 top-1/3 z-[60] pointer-events-none flex justify-center px-4">
          <div
            className="animate-cutin bg-gradient-to-r from-slate-950/95 via-indigo-950/95 to-slate-950/95 text-white border-y-4 px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 max-w-xl w-full"
            style={{ borderColor: cutinEvent.accentColor ?? '#f59e0b' }}
          >
            {cutinEvent.actorId && (
              <CharPortrait
                characterId={
                  gameState.players.find((p) => p.id === cutinEvent.actorId)?.characterId ??
                  'crow'
                }
                size="md"
              />
            )}
            <div className="min-w-0">
              <div className="text-lg sm:text-xl font-black tracking-wide text-amber-300 truncate">
                {cutinEvent.title}
              </div>
              <div className="text-xs sm:text-sm text-sky-100 mt-0.5">{cutinEvent.detail}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
