import { useEffect, useMemo, useRef, useState } from 'react';
import { Dices, Gauge, HelpCircle, Lightbulb, LogOut, Trophy } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { ActionDock } from './components/ActionDock';
import { BoardView, FloatingPopup } from './components/BoardView';
import { CharPortrait } from './components/CharPortrait';
import { DiceOverlay } from './components/DiceOverlay';
import { HelpGuideModal } from './components/HelpGuideModal';
import { LevelUpBanner } from './components/LevelUpBanner';
import { LobbyScreen } from './components/LobbyScreen';
import { PlayerHud } from './components/PlayerHud';
import { StockTicker } from './components/StockTicker';
import { BattleModal } from './components/modals/BattleModal';
import { EconomyModals } from './components/modals/EconomyModals';
import { SpecialModals } from './components/modals/SpecialModals';
import { getActionHint } from './engine/hints';
import { getBattleEra } from './engine/rpg';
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
  LevelUpBannerInfo,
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
  const [showYourTurnBanner, setShowYourTurnBanner] = useState(false);
  const [levelUpBannerInfo, setLevelUpBannerInfo] = useState<LevelUpBannerInfo | null>(null);
  const [hoveredAreaId, setHoveredAreaId] = useState<string | null>(null);
  const [pinnedAreaId, setPinnedAreaId] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(true);
  const prevTurnKeyRef = useRef<string>('');
  const [tileSelectPrompt, setTileSelectPrompt] = useState<{
    prompt: string;
    callback: (tileId: string) => void;
  } | null>(null);

  const transportRef = useRef<GameTransport | null>(null);
  const cutinTimerRef = useRef<number | null>(null);
  const levelUpTimerRef = useRef<number | null>(null);

  const cleanupTransport = () => {
    transportRef.current?.destroy();
    transportRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupTransport();
      if (cutinTimerRef.current !== null) window.clearTimeout(cutinTimerRef.current);
      if (levelUpTimerRef.current !== null) window.clearTimeout(levelUpTimerRef.current);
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

    const lvEv = [...events].reverse().find((e) => e.levelUpInfo);
    if (lvEv?.levelUpInfo) {
      const actor = nextState.players.find((p) => p.id === lvEv.levelUpInfo!.playerId);
      if (actor && !actor.isCpu) {
        setLevelUpBannerInfo(lvEv.levelUpInfo);
        if (levelUpTimerRef.current !== null) window.clearTimeout(levelUpTimerRef.current);
        levelUpTimerRef.current = window.setTimeout(() => setLevelUpBannerInfo(null), 2850);
      }
    }

    const big = [...events].reverse().find((e) => e.isCutin && !e.levelUpInfo);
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

  const startQuickLocal = (settings: LobbySettings, slots: LobbyPlayerSlot[]) => {
    cleanupTransport();
    setRoomStatus(null);
    setSpeedMult(2);
    const tr = new LocalTransport(settings, slots, callbacks);
    tr.setSpeed(2);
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
      token = sessionStorage.getItem(tokenKey) ?? '';
      if (!token) {
        token = `tok_${Math.random().toString(36).slice(2, 12)}`;
        sessionStorage.setItem(tokenKey, token);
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
    setLevelUpBannerInfo(null);
    setHoveredAreaId(null);
    setPinnedAreaId(null);
  };

  const dispatchAction = (action: GameAction) => {
    transportRef.current?.sendAction(action);
  };

  const toggleSpeed = () => {
    const next: 1 | 2 = speedMult === 1 ? 2 : 1;
    setSpeedMult(next);
    transportRef.current?.setSpeed?.(next);
  };

  const controlledPlayerIds = !gameState
    ? []
    : roomStatus?.mode === 'CLIENT'
      ? roomStatus.myPlayerId
        ? [roomStatus.myPlayerId]
        : []
      : roomStatus?.mode === 'HOST'
        ? ['p1']
        : gameState.players.filter((p) => !p.isCpu).map((p) => p.id);

  const currentPlayer = gameState ? gameState.players[gameState.currentPlayerIndex] : undefined;
  const isMyTurn = Boolean(currentPlayer && controlledPlayerIds.includes(currentPlayer.id));
  const isMyPreRoll = Boolean(gameState && isMyTurn && gameState.phase === 'PRE_ROLL');
  const anySubModalOpen =
    showStockBoard ||
    showStockSellModal ||
    showMagicItemModal ||
    showNegotiationBuilder ||
    showHelpGuide ||
    Boolean(inspectedPlayerId);

  // 「YOUR TURN!」開始演出トリガー
  useEffect(() => {
    if (!gameState) return;
    const key = `${gameState.turn}_${currentPlayer?.id}_${gameState.phase}`;
    if (isMyPreRoll && prevTurnKeyRef.current !== key) {
      prevTurnKeyRef.current = key;
      setShowYourTurnBanner(true);
      const t = window.setTimeout(() => setShowYourTurnBanner(false), 950);
      return () => window.clearTimeout(t);
    }
    if (!isMyPreRoll) {
      prevTurnKeyRef.current = key;
    }
  }, [gameState, currentPlayer?.id, isMyPreRoll]);

  // Spaceキーで一発サイコロ振り
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && isMyPreRoll && !anySubModalOpen && currentPlayer) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        dispatchAction({ type: 'ROLL_DICE', playerId: currentPlayer.id });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMyPreRoll, anySubModalOpen, currentPlayer?.id]);

  if (!gameState || !currentPlayer) {
    return (
      <LobbyScreen
        initialRoomCodeFromUrl={initialRoomCode}
        savedSnapshot={savedSnapshot}
        roomStatus={roomStatus}
        onStartLocal={startLocal}
        onQuickStart={startQuickLocal}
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

  const highlightedAreaId = hoveredAreaId ?? pinnedAreaId;
  const battleEra = getBattleEra(gameState.turn);
  const viewerPlayerId = roomStatus?.myPlayerId ?? controlledPlayerIds[0] ?? null;
  const actionHint = showHints ? getActionHint(gameState, viewerPlayerId) : null;

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden bg-slate-950 ${
        isMyTurn ? 'ring-inset ring-4 ring-amber-400/70' : ''
      }`}
    >
      {/* 濃紺×ゴールドRPGヘッダー */}
      <header className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-950 text-white border-b border-amber-500/40 px-2.5 py-1 flex items-center justify-between gap-2 text-xs shrink-0 shadow">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-black text-xs sm:text-sm truncate">🎲 {gameState.mapName}</span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 font-bold text-[11px]">
            <Trophy className="w-3 h-3 text-amber-300" />
            {gameState.settings.victoryMode === 'TARGET_NET_WORTH'
              ? `目標 ${gameState.settings.targetNetWorth.toLocaleString()}G (T${gameState.turn})`
              : `${gameState.turn} / ${gameState.settings.turnLimit} ターン`}
          </span>
          <span
            className={`hidden md:inline-flex px-2 py-0.5 rounded-full font-black text-[10px] border ${
              battleEra.era === 3
                ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                : battleEra.era === 2
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
            }`}
          >
            {battleEra.label}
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
            onClick={() => setShowHints((v) => !v)}
            className={`px-2 py-1 rounded-lg font-black text-[11px] flex items-center gap-1 transition ${
              showHints
                ? 'bg-emerald-500/30 border border-emerald-400/50 text-emerald-200'
                : 'bg-white/10 text-slate-400 hover:bg-white/20'
            }`}
            title="おすすめ一言ヒント ON/OFF"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{showHints ? 'ヒントON' : 'ヒントOFF'}</span>
          </button>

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

      {/* 折りたたみ可能な株価ティッカー（盤面エリア連動） */}
      <StockTicker
        state={gameState}
        highlightedAreaId={highlightedAreaId}
        pinnedAreaId={pinnedAreaId}
        onHoverArea={setHoveredAreaId}
        onTogglePinArea={(aid) =>
          setPinnedAreaId((prev) => (prev === aid ? null : aid))
        }
        onOpenStockBoard={() => setShowStockBoard(true)}
      />

      {/* 極スリム 4人ステータスHUD */}
      <PlayerHud
        state={gameState}
        myPlayerId={viewerPlayerId}
        onInspectPlayer={(pid) => setInspectedPlayerId(pid)}
      />

      {/* フルスクリーン盤面エリア */}
      <main className="relative flex-1 min-h-0">
        <BoardView
          state={gameState}
          viewerPlayerId={viewerPlayerId}
          highlightedAreaId={highlightedAreaId}
          isMyPreRoll={isMyPreRoll}
          onRollDice={() =>
            dispatchAction({ type: 'ROLL_DICE', playerId: currentPlayer.id })
          }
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

        {/* 上部中央の大型状況テロップバナー ＋ 一言おすすめヒント */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[92vw] flex flex-col items-center gap-1">
          <div className="bg-slate-950/90 backdrop-blur-md text-white px-4 py-1.5 rounded-full shadow-xl border-2 border-amber-400/70 text-xs sm:text-sm font-black tracking-wide truncate flex items-center gap-2 max-w-full">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: currentPlayer?.color }}
            />
            <span className="truncate">{gameState.lastBannerText}</span>
          </div>
          {actionHint &&
            !anySubModalOpen &&
            (gameState.phase === 'PRE_ROLL' || gameState.phase === 'MOVING') && (
              <div className="bg-indigo-950/90 backdrop-blur border border-sky-400/60 text-sky-100 px-3 py-0.5 rounded-full text-[11px] font-bold shadow-lg truncate max-w-[88vw]">
                {actionHint}
              </div>
            )}
        </div>

        {/* 盤面中央下の大型フローティングサイコロボタン（カーソル移動不要＋Spaceキー対応） */}
        {isMyPreRoll && !anySubModalOpen && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30">
            <button
              type="button"
              onClick={() =>
                dispatchAction({ type: 'ROLL_DICE', playerId: currentPlayer.id })
              }
              className="px-7 py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 font-black text-base sm:text-lg shadow-[0_8px_28px_rgba(251,191,36,0.65)] border-2 border-white flex items-center gap-2.5 transition transform hover:scale-105 active:scale-95 animate-pop-bounce"
            >
              <Dices className="w-6 h-6" />
              <span>サイコロを振る！</span>
              <span className="hidden sm:inline text-xs font-black px-2 py-0.5 rounded-full bg-slate-950/15">
                Space
              </span>
            </button>
          </div>
        )}

        {/* YOUR TURN! 開始フラッシュ */}
        {showYourTurnBanner && (
          <div className="fixed inset-x-0 top-1/2 -translate-y-1/2 z-50 pointer-events-none flex justify-center">
            <div className="animate-pop-bounce bg-gradient-to-r from-slate-950/95 via-indigo-950/95 to-slate-950/95 border-y-4 border-amber-400 px-10 py-4 rounded-2xl shadow-2xl text-center">
              <div className="font-display font-black text-2xl sm:text-3xl tracking-widest text-amber-300">
                YOUR TURN!
              </div>
              <div className="text-xs sm:text-sm font-bold text-white mt-0.5">
                {currentPlayer?.name} のターンです
              </div>
            </div>
          </div>
        )}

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
        actionHint={actionHint}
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

      {/* 操作を止めない大型レベルアップ光のバナー */}
      {levelUpBannerInfo && <LevelUpBanner info={levelUpBannerInfo} />}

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
