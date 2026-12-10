import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  ChevronRight,
  Compass,
  Gauge,
  HelpCircle,
  Lightbulb,
  LogOut,
  Map as MapIcon,
  Music,
  Settings,
  Sparkles,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { ActionDock } from './components/ActionDock';
import { Board3DTiltPreset } from './components/Board3DView';
import { BoardView, FloatingPopup } from './components/BoardView';
import { BossArtwork } from './components/BossArtwork';
import { CharPortrait } from './components/CharPortrait';
import { DiceOverlay } from './components/DiceOverlay';
import { EventFeed, FeedEntry } from './components/EventFeed';
import { HelpGuideModal } from './components/HelpGuideModal';
import { LevelUpBanner } from './components/LevelUpBanner';
import { LobbyScreen } from './components/LobbyScreen';
import { UiNotificationItem, useNotificationQueue } from './components/notificationQueue';
import { PlayerHud, PlayerImpactBadge } from './components/PlayerHud';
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
  const [diceTrigger, setDiceTrigger] = useState<{
    key: string;
    rolls: number[];
    playerName: string;
    playerColor: string;
    isDarkLord: boolean;
  } | null>(null);
  const [floatingPopups, setFloatingPopups] = useState<FloatingPopup[]>([]);
  const [playerImpacts, setPlayerImpacts] = useState<PlayerImpactBadge[]>([]);
  const [recentStamps, setRecentStamps] = useState<StampMessage[]>([]);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [bgmEnabled, setBgmEnabled] = useState(() => soundEngine.isBgmEnabled());
  const [speedMult, setSpeedMult] = useState<0.7 | 1 | 2>(1);

  // モーダル／UIローカル状態
  const [showStockBoard, setShowStockBoard] = useState(false);
  const [showStockTicker, setShowStockTicker] = useState(false);
  const [showTopMenu, setShowTopMenu] = useState(false);
  const [showStockSellModal, setShowStockSellModal] = useState(false);
  const [showMagicItemModal, setShowMagicItemModal] = useState(false);
  const [showNegotiationBuilder, setShowNegotiationBuilder] = useState(false);
  const [showHelpGuide, setShowHelpGuide] = useState(false);
  const [inspectedPlayerId, setInspectedPlayerId] = useState<string | null>(null);
  const [hoveredAreaId, setHoveredAreaId] = useState<string | null>(null);
  const [pinnedAreaId, setPinnedAreaId] = useState<string | null>(null);
  const [showHints, setShowHints] = useState(true);
  const [viewMode, setViewMode] = useState<'3D' | '2D'>('3D');
  const [tiltPreset, setTiltPreset] = useState<Board3DTiltPreset>('TILT');
  const [externalZoomRequest, setExternalZoomRequest] = useState<{
    seq: number;
    kind: 'ZOOM_IN' | 'ZOOM_OUT';
  } | null>(null);
  const [feedEntries, setFeedEntries] = useState<FeedEntry[]>([]);
  const [focusTileRequest, setFocusTileRequest] = useState<{ seq: number; tileId: string } | null>(
    null,
  );
  const prevTurnKeyRef = useRef<string>('');
  const [tileSelectPrompt, setTileSelectPrompt] = useState<{
    prompt: string;
    callback: (tileId: string) => void;
  } | null>(null);

  const {
    activeNotification,
    enqueueNotifications,
    dismissNotification,
    clearNotifications,
  } = useNotificationQueue(speedMult);

  const transportRef = useRef<GameTransport | null>(null);
  const lastLocalConfigRef = useRef<{
    settings: LobbySettings;
    slots: LobbyPlayerSlot[];
  } | null>(null);
  const miscTimersRef = useRef<Set<number>>(new Set());

  // Transport コールバックから最新状態を参照するための Ref（古いクロージャ防止）
  const isViewingModalRef = useRef(false);
  isViewingModalRef.current = showStockBoard || Boolean(inspectedPlayerId) || showHelpGuide;
  const speedMultRef = useRef(speedMult);
  speedMultRef.current = speedMult;
  const activeNotificationRef = useRef(activeNotification);
  activeNotificationRef.current = activeNotification;

  const scheduleMiscTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      miscTimersRef.current.delete(id);
      fn();
    }, ms);
    miscTimersRef.current.add(id);
  };

  const clearMiscTimers = () => {
    for (const id of miscTimersRef.current) {
      window.clearTimeout(id);
    }
    miscTimersRef.current.clear();
  };

  const resetInGameOverlays = () => {
    clearMiscTimers();
    clearNotifications();
    prevTurnKeyRef.current = '';
    setShowStockBoard(false);
    setShowStockTicker(false);
    setShowTopMenu(false);
    setShowStockSellModal(false);
    setShowMagicItemModal(false);
    setShowNegotiationBuilder(false);
    setShowHelpGuide(false);
    setInspectedPlayerId(null);
    setTileSelectPrompt(null);
    setDiceTrigger(null);
    setFloatingPopups([]);
    setPlayerImpacts([]);
    setRecentStamps([]);
    setFeedEntries([]);
    setFocusTileRequest(null);
    setHoveredAreaId(null);
    setPinnedAreaId(null);
  };

  const cleanupTransport = () => {
    transportRef.current?.destroy();
    transportRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupTransport();
      clearMiscTimers();
    };
  }, []);

  const handleEvents = (nextState: GameState, events: GameEvent[]) => {
    for (const ev of events) {
      soundEngine.playForEvent(ev.type);
    }

    const isViewingModal = isViewingModalRef.current;
    const speedFactor = speedMultRef.current === 2 ? 0.55 : speedMultRef.current === 0.7 ? 1.25 : 1.0;

    const diceEv = events.find((e) => e.type === 'DICE_ROLLED');
    if (diceEv && nextState.rolledDice) {
      const actor = nextState.players.find((p) => p.id === diceEv.actorId);
      if (!(actor?.isCpu && isViewingModal)) {
        setDiceTrigger({
          key: `${nextState.seq}_${diceEv.id}`,
          rolls: nextState.rolledDice,
          playerName: actor?.name ?? '',
          playerColor: actor?.color ?? '#3b82f6',
          isDarkLord: (actor?.darkLordTurns ?? 0) > 0,
        });
      }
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
      scheduleMiscTimer(() => {
        setFloatingPopups((prev) => prev.filter((p) => !ids.has(p.id)));
      }, Math.max(850, Math.round(1550 * speedFactor)));
    }

    const pImpacts: PlayerImpactBadge[] = [];
    for (const ev of events) {
      if (ev.affectedPlayerImpacts) {
        ev.affectedPlayerImpacts.forEach((imp, idx) => {
          pImpacts.push({
            id: `${nextState.seq}_${ev.id}_pi_${idx}`,
            playerId: imp.playerId,
            text: imp.text,
            color: imp.color,
          });
        });
      }
    }
    if (pImpacts.length > 0) {
      setPlayerImpacts((prev) => [...prev, ...pImpacts]);
      const impIds = new Set(pImpacts.map((x) => x.id));
      scheduleMiscTimer(() => {
        setPlayerImpacts((prev) => prev.filter((x) => !impIds.has(x.id)));
      }, Math.max(1800, Math.round(3400 * speedFactor)));
    }

    // 実況タイムライン用
    const feedable = events.filter(
      (e) => e.type !== 'DICE_ROLLED' && e.type !== 'PLAYER_MOVED' && e.type !== 'BATTLE_CLASH',
    );
    if (feedable.length > 0) {
      const added: FeedEntry[] = [...feedable].reverse().map((ev, idx) => {
        const actor = ev.actorId ? nextState.players.find((p) => p.id === ev.actorId) : undefined;
        return {
          key: `${nextState.seq}_${ev.id}_${idx}`,
          turn: nextState.turn,
          event: ev,
          actorName: actor ? (actor.isCpu ? actor.name.replace('(CPU)', '') : actor.name) : undefined,
          actorColor: actor?.color,
          actorCharId: actor?.characterId,
          actorJobId: actor?.jobId,
        };
      });
      setFeedEntries((prev) => [...added, ...prev].slice(0, 25));
    }

    const queued: UiNotificationItem[] = [];

    const lvEv = [...events].reverse().find((e) => e.levelUpInfo);
    if (lvEv?.levelUpInfo) {
      const actor = nextState.players.find((p) => p.id === lvEv.levelUpInfo!.playerId);
      const isHuman = Boolean(actor && !actor.isCpu);
      queued.push({
        id: `lv_${nextState.seq}_${lvEv.id}`,
        kind: 'LEVEL_UP',
        priority: 100,
        durationMs: isHuman ? 4200 : 1900,
        info: lvEv.levelUpInfo,
        jobId: actor?.jobId,
        isHumanPlayer: isHuman,
      });
    }

    const bossLeaveEv = events.find((e) => e.type === 'FIELD_BOSS_LEAVE');
    const big =
      bossLeaveEv ?? [...events].reverse().find((e) => e.isCutin && !e.levelUpInfo);

    if (big && nextState.phase !== 'BATTLE' && nextState.phase !== 'PVP_REWARD' && !isViewingModal) {
      const isCelebration =
        big.type === 'AREA_MONOPOLY' ||
        big.type === 'SHOP_ROYAL_EVOLVE' ||
        big.type === 'RARE_LOOT' ||
        big.type === 'JOB_CHANGED' ||
        big.type === 'JOB_MASTERED' ||
        big.type === 'DARK_LORD_REVERT' ||
        big.type === 'FIELD_BOSS_DEFEATED' ||
        big.type === 'FIELD_BOSS_SPAWN';
      const isImpactNotice =
        big.type === 'FIELD_BOSS_ACTION' ||
        big.type === 'FIELD_BOSS_LEAVE' ||
        big.type === 'SPELL_CAST' ||
        big.type === 'DARK_LORD_RISE' ||
        Boolean(big.impactLines && big.impactLines.length > 0);
      queued.push({
        id: `cutin_${nextState.seq}_${big.id}`,
        kind: 'CUTIN',
        priority: 80,
        durationMs:
          big.type === 'FIELD_BOSS_LEAVE'
            ? 3800
            : isImpactNotice
              ? 3400
              : isCelebration
                ? 2800
                : 2100,
        event: big,
      });
    } else if (
      nextState.phase !== 'BATTLE' &&
      nextState.phase !== 'PVP_REWARD' &&
      !isViewingModal &&
      !lvEv
    ) {
      const toastTypes = new Set([
        'SHOP_BOUGHT',
        'SHOP_INVESTED',
        'SHOP_PAID',
        'DIVIDEND_PAID',
        'STOCK_MOVED',
        'CHANCE_DRAWN',
        'RARE_LOOT',
        'CASINO_RESULT',
        'VACANT_BUILT',
        'JOB_CHANGED',
        'JOB_MASTERED',
        'BATTLE_END',
        'ITEM_USED',
        'MARK_GAINED',
        'SALARY_PAID',
      ]);
      const toastEv = [...events].reverse().find((e) => toastTypes.has(e.type) && !e.isCutin);
      if (toastEv) {
        queued.push({
          id: `toast_${nextState.seq}_${toastEv.id}`,
          kind: 'TOAST',
          priority: 40,
          durationMs: 2200,
          event: toastEv,
        });
      }
    }

    if (queued.length > 0) {
      enqueueNotifications(queued);
    }
  };

  const handleStamp = (stamp: StampMessage) => {
    soundEngine.playStamp();
    setRecentStamps((prev) => [...prev.slice(-2), stamp]);
    scheduleMiscTimer(() => {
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
    onReturnToRoomLobby: () => {
      setGameState(null);
      resetInGameOverlays();
      setSavedSnapshot(loadSavedHostSnapshot());
    },
  };

  const startLocal = (settings: LobbySettings, slots: LobbyPlayerSlot[]) => {
    cleanupTransport();
    setRoomStatus(null);
    lastLocalConfigRef.current = { settings, slots };
    resetInGameOverlays();
    const tr = new LocalTransport(settings, slots, callbacks);
    tr.setSpeed(speedMult);
    transportRef.current = tr;
  };

  const startQuickLocal = (settings: LobbySettings, slots: LobbyPlayerSlot[]) => {
    cleanupTransport();
    setRoomStatus(null);
    lastLocalConfigRef.current = { settings, slots };
    resetInGameOverlays();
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
      resetInGameOverlays();
      transportRef.current.startGame();
    }
  };

  const updateClientProfile = (name: string, characterId: string, jobId: JobId) => {
    if (transportRef.current instanceof PeerClientTransport) {
      transportRef.current.updateMemberProfile(name, characterId, jobId);
    }
  };

  const rematchSameSettings = () => {
    if (transportRef.current instanceof PeerHostTransport) {
      resetInGameOverlays();
      transportRef.current.startGame();
      return;
    }
    if (lastLocalConfigRef.current) {
      startLocal(lastLocalConfigRef.current.settings, lastLocalConfigRef.current.slots);
    }
  };

  const returnToOnlineRoomLobby = () => {
    if (transportRef.current instanceof PeerHostTransport) {
      transportRef.current.returnToRoomLobby();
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
    resetInGameOverlays();
  };

  const dispatchAction = (action: GameAction) => {
    transportRef.current?.sendAction(action);
  };

  const toggleSpeed = () => {
    const next: 0.7 | 1 | 2 = speedMult === 1 ? 2 : speedMult === 2 ? 0.7 : 1;
    setSpeedMult(next);
    transportRef.current?.setSpeed?.(next);
  };

  const toggleBgm = () => {
    const next = !bgmEnabled;
    setBgmEnabled(next);
    soundEngine.setBgmEnabled(next);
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

  // BGMモード自動切替
  useEffect(() => {
    if (!gameState) {
      soundEngine.setBgmMode('NONE');
    } else if (gameState.phase === 'BATTLE') {
      soundEngine.setBgmMode('BATTLE');
    } else {
      soundEngine.setBgmMode('FIELD');
    }
  }, [gameState?.phase, Boolean(gameState)]);

  // 「あなたの番！」を優先度付き通知キューへ投入
  const currentTurnNumber = gameState?.turn ?? 0;
  const currentPhase = gameState?.phase ?? 'PRE_ROLL';
  useEffect(() => {
    if (!gameState || !currentPlayer) return;
    const key = `${currentTurnNumber}_${currentPlayer.id}_${currentPhase}`;
    if (isMyPreRoll && prevTurnKeyRef.current !== key) {
      prevTurnKeyRef.current = key;
      soundEngine.playYourTurn();
      enqueueNotifications([
        {
          id: `your_turn_${key}`,
          kind: 'YOUR_TURN',
          priority: 60,
          durationMs: 1300,
          playerName: currentPlayer.name,
          characterId: currentPlayer.characterId,
          jobId: currentPlayer.jobId,
          playerColor: currentPlayer.color,
          level: currentPlayer.level,
        },
      ]);
    } else if (!isMyPreRoll) {
      prevTurnKeyRef.current = key;
    }
  }, [currentTurnNumber, currentPlayer?.id, currentPhase, isMyPreRoll, enqueueNotifications]);

  // Spaceキー：通知表示中ならスキップ優先、それ以外はPRE_ROLLサイコロ振り
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (activeNotificationRef.current) {
        e.preventDefault();
        dismissNotification();
        return;
      }

      if (isMyPreRoll && !anySubModalOpen && currentPlayer) {
        e.preventDefault();
        dispatchAction({ type: 'ROLL_DICE', playerId: currentPlayer.id });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMyPreRoll, anySubModalOpen, currentPlayer?.id, dismissNotification]);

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
        onUpdateClientProfile={updateClientProfile}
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
  const battleEra = getBattleEra(gameState);
  const viewerPlayerId = roomStatus?.myPlayerId ?? controlledPlayerIds[0] ?? null;
  const actionHint = showHints ? getActionHint(gameState, viewerPlayerId) : null;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0b1120] text-[#f8fafc]">
      {/* 上部ヘッダー（固定高さ 44px・1段スリムバー） */}
      <header className="h-[44px] shrink-0 bg-[#0b1120] text-[#f8fafc] border-b border-[#d4af37]/70 px-3 flex items-center justify-between gap-2 text-xs z-20">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 text-[#d4af37] shrink-0" />
          <span className="font-dq font-black text-sm sm:text-base truncate text-[#fde68a]">
            {gameState.mapName}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#131c31] border border-[#d4af37]/40 font-bold text-xs tabular-nums">
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
            {gameState.settings.victoryMode === 'TARGET_NET_WORTH'
              ? `目標 ${gameState.settings.targetNetWorth.toLocaleString()}G (T${gameState.turn})`
              : `${gameState.turn} / ${gameState.settings.turnLimit} ターン`}
          </span>
          <span
            className={`hidden md:inline-flex px-2 py-0.5 rounded-full font-bold text-xs border ${
              battleEra.era === 3
                ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                : battleEra.era === 2
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
            }`}
          >
            {battleEra.label}
          </span>
          {roomStatus?.roomId && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-300/50 font-mono font-bold text-xs">
              ROOM: {roomStatus.roomId}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowTopMenu(false);
              setShowStockTicker((v) => !v);
            }}
            className={`h-[34px] px-3 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer border ${
              showStockTicker || pinnedAreaId
                ? 'bg-amber-400/25 border-[#d4af37] text-[#fde68a]'
                : 'bg-[#131c31] hover:bg-slate-800 border-slate-700 text-slate-200'
            }`}
            title="エリア株価バーを開閉"
          >
            <TrendingUp className="w-4 h-4 text-amber-300" />
            <span>株価</span>
          </button>

          <button
            type="button"
            onClick={toggleSpeed}
            className={`h-[34px] px-3 rounded-lg font-bold text-xs flex items-center gap-1 transition cursor-pointer tabular-nums border ${
              speedMult === 2
                ? 'bg-amber-400 text-slate-950 border-white'
                : speedMult === 0.7
                  ? 'bg-sky-400/25 border-sky-300 text-sky-200'
                  : 'bg-[#131c31] border-slate-700 hover:border-slate-500 text-white'
            }`}
            title="進行速度切替（ゆっくり0.7x / 標準1x / 高速2x）"
          >
            <Gauge className="w-4 h-4" />
            <span>{speedMult === 0.7 ? '0.7x' : `${speedMult}x`}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowStockTicker(false);
              setShowTopMenu((v) => !v);
            }}
            className={`h-[34px] px-3 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer border ${
              showTopMenu
                ? 'bg-amber-400 text-slate-950 border-white'
                : 'bg-[#131c31] hover:bg-slate-800 border-[#d4af37]/50 text-[#fde68a]'
            }`}
            title="表示・音声・ヘルプメニューを開く"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">メニュー</span>
          </button>
        </div>
      </header>

      {/* 上部設定＆カメラ統合メニュー（z-30 オーバーレイ・盤面リサイズ無し） */}
      {showTopMenu && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setShowTopMenu(false)} />
          <div className="dq-window-gold fixed top-[48px] right-2 sm:right-3 z-30 w-72 rounded-2xl p-3 space-y-3 shadow-2xl">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-300">表示モード・カメラ</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMode('3D')}
                  className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    viewMode === '3D'
                      ? 'bg-amber-400 text-slate-950 border-white'
                      : 'bg-[#131c31] border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Box className="w-4 h-4" />
                  <span>3Dジオラマ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('2D')}
                  className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    viewMode === '2D'
                      ? 'bg-sky-400 text-slate-950 border-white'
                      : 'bg-[#131c31] border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <MapIcon className="w-4 h-4" />
                  <span>2D真上</span>
                </button>
              </div>
              {viewMode === '3D' && (
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['TILT', '斜め48°'],
                      ['LOW', '迫力34°'],
                      ['HIGH', '俯瞰68°'],
                    ] as const
                  ).map(([presetKey, label]) => (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => setTiltPreset(presetKey)}
                      className={`min-h-[36px] rounded-lg border text-xs font-bold cursor-pointer ${
                        tiltPreset === presetKey
                          ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                          : 'bg-[#131c31] border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setExternalZoomRequest((prev) => ({
                      seq: (prev?.seq ?? 0) + 1,
                      kind: 'ZOOM_IN',
                    }))
                  }
                  className="min-h-[38px] px-2.5 rounded-xl bg-[#131c31] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4 text-amber-300" />
                  <span>拡大</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExternalZoomRequest((prev) => ({
                      seq: (prev?.seq ?? 0) + 1,
                      kind: 'ZOOM_OUT',
                    }))
                  }
                  className="min-h-[38px] px-2.5 rounded-xl bg-[#131c31] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4 text-amber-300" />
                  <span>縮小</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-700/80">
              <div className="text-xs font-bold text-slate-300">サウンド・ガイド</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={toggleBgm}
                  className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    bgmEnabled
                      ? 'bg-amber-400/20 border-[#d4af37]/70 text-[#fde68a]'
                      : 'bg-[#131c31] border-slate-700 text-slate-400'
                  }`}
                >
                  <Music className="w-4 h-4" />
                  <span>{bgmEnabled ? 'BGM ON' : 'BGM OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !muted;
                    soundEngine.setMuted(next);
                    setMuted(next);
                  }}
                  className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    !muted
                      ? 'bg-amber-400/20 border-[#d4af37]/70 text-[#fde68a]'
                      : 'bg-[#131c31] border-slate-700 text-slate-400'
                  }`}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{muted ? '効果音OFF' : '効果音ON'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowHints((v) => !v)}
                className={`w-full min-h-[40px] px-3 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer ${
                  showHints
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-[#131c31] border-slate-700 text-slate-400'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4" />
                  <span>おすすめ一言ヒント</span>
                </span>
                <span>{showHints ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-700/80">
              <button
                type="button"
                onClick={() => {
                  setShowTopMenu(false);
                  setShowHelpGuide(true);
                }}
                className="min-h-[40px] px-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span>遊び方</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowTopMenu(false);
                  returnToLobby();
                }}
                className="min-h-[40px] px-2.5 rounded-xl bg-[#131c31] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>ロビーへ</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* メイン領域（スマホは固定52px HUD＋flex-1盤面 / PC・iPadはflex-1盤面全面） */}
      <main className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
        <PlayerHud
          state={gameState}
          myPlayerId={viewerPlayerId}
          playerImpacts={playerImpacts}
          onInspectPlayer={(pid) => setInspectedPlayerId(pid)}
        />

        <div className="relative flex-1 min-h-0 overflow-hidden">
          {showStockTicker && (
            <div className="absolute top-0 inset-x-0 z-30">
              <StockTicker
                state={gameState}
                highlightedAreaId={highlightedAreaId}
                pinnedAreaId={pinnedAreaId}
                onHoverArea={setHoveredAreaId}
                onTogglePinArea={(aid) =>
                  setPinnedAreaId((prev) => (prev === aid ? null : aid))
                }
                onOpenStockBoard={() => {
                  setShowStockTicker(false);
                  setShowStockBoard(true);
                }}
                onClose={() => setShowStockTicker(false)}
              />
            </div>
          )}

          <BoardView
            state={gameState}
            viewerPlayerId={viewerPlayerId}
            highlightedAreaId={highlightedAreaId}
            pinnedAreaId={pinnedAreaId}
            isMyPreRoll={isMyPreRoll}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            tiltPreset={tiltPreset}
            externalZoomRequest={externalZoomRequest}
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
            focusTileRequest={focusTileRequest}
          />

          {/* 右上：折りたたみ型1行ヘッドライン＋実況＆全履歴オーバーレイ (z-20) */}
          <div className="absolute top-2 right-2 sm:right-3 left-2 sm:left-auto z-20 pointer-events-none flex flex-col items-center sm:items-end gap-1.5">
            <EventFeed
              currentPlayer={currentPlayer}
              headlineText={gameState.lastBannerText}
              entries={feedEntries}
              logs={gameState.logs}
              onFocusTile={(tileId) =>
                setFocusTileRequest((prev) => ({ seq: (prev?.seq ?? 0) + 1, tileId }))
              }
            />
            {actionHint &&
              !anySubModalOpen &&
              (gameState.phase === 'PRE_ROLL' || gameState.phase === 'MOVING') && (
                <div className="dq-window px-3 py-1 rounded-lg text-[#fde68a] text-xs font-bold truncate max-w-[90vw] sm:max-w-[348px] z-30">
                  {actionHint}
                </div>
              )}
          </div>

          {/* マス選択プロンプト (z-30) */}
          {tileSelectPrompt && (
            <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 dq-window-gold text-white px-4 py-2 rounded-2xl shadow-xl flex items-center gap-3 text-xs font-bold">
              <span>{tileSelectPrompt.prompt}</span>
              <button
                type="button"
                onClick={() => setTileSelectPrompt(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                キャンセル
              </button>
            </div>
          )}
        </div>
      </main>

      {/* 下部コマンドドック（固定高さ 68px・iPad最適化） */}
      <ActionDock
        state={gameState}
        isMyTurn={isMyTurn}
        myPlayerId={roomStatus?.myPlayerId ?? controlledPlayerIds[0] ?? null}
        onRollDice={() =>
          dispatchAction({ type: 'ROLL_DICE', playerId: currentPlayer.id })
        }
        onOpenStockSell={() => setShowStockSellModal(true)}
        onOpenMagicItems={() => setShowMagicItemModal(true)}
        onOpenNegotiation={() => setShowNegotiationBuilder(true)}
        onOpenStatus={() =>
          setInspectedPlayerId(roomStatus?.myPlayerId ?? currentPlayer?.id ?? null)
        }
        onSendStamp={(stampId, text) => transportRef.current?.sendStamp(stampId, text)}
        recentStamps={recentStamps}
      />

      {/* 3Dサイコロオーバーレイ (z-60) */}
      {diceTrigger && (
        <DiceOverlay
          diceKey={diceTrigger.key}
          rolls={diceTrigger.rolls}
          playerName={diceTrigger.playerName}
          playerColor={diceTrigger.playerColor}
          isDarkLord={diceTrigger.isDarkLord}
          speedMult={speedMult}
        />
      )}

      {/* 遊び方図解モーダル (z-40) */}
      <HelpGuideModal open={showHelpGuide} onClose={() => setShowHelpGuide(false)} />

      {/* 業務モーダル群 (z-40) */}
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
        onSelectInspectPlayer={(pid) => setInspectedPlayerId(pid)}
        onRequestTileSelection={(callback, prompt) =>
          setTileSelectPrompt({ callback, prompt })
        }
        onDispatch={dispatchAction}
      />

      {/* 決戦・特殊モーダル群 (z-50) */}
      <BattleModal
        state={gameState}
        controlledPlayerIds={controlledPlayerIds}
        onDispatch={dispatchAction}
      />

      <SpecialModals
        state={gameState}
        controlledPlayerIds={controlledPlayerIds}
        roomMode={roomStatus?.mode ?? 'LOCAL'}
        roomId={roomStatus?.roomId ?? null}
        showNegotiationBuilder={showNegotiationBuilder}
        onCloseNegotiationBuilder={() => setShowNegotiationBuilder(false)}
        onDispatch={dispatchAction}
        onRematch={
          roomStatus?.mode === 'CLIENT'
            ? undefined
            : roomStatus?.mode === 'HOST' || Boolean(lastLocalConfigRef.current)
              ? rematchSameSettings
              : undefined
        }
        onReturnToRoomLobby={
          roomStatus?.mode === 'HOST' ? returnToOnlineRoomLobby : undefined
        }
        onReturnToLobby={returnToLobby}
      />

      {/* 優先度付き全画面演出＆通知キュー (z-60、クリック／Spaceでスキップ可能) */}
      {activeNotification?.kind === 'LEVEL_UP' && (
        <LevelUpBanner
          key={activeNotification.id}
          info={activeNotification.info}
          jobId={activeNotification.jobId}
          isHumanPlayer={activeNotification.isHumanPlayer}
          onDismiss={dismissNotification}
        />
      )}

      {activeNotification?.kind === 'CUTIN' && (() => {
        const cutinEvent = activeNotification.event;
        const isCelebration =
          cutinEvent.type === 'AREA_MONOPOLY' ||
          cutinEvent.type === 'SHOP_ROYAL_EVOLVE' ||
          cutinEvent.type === 'RARE_LOOT' ||
          cutinEvent.type === 'JOB_CHANGED' ||
          cutinEvent.type === 'JOB_MASTERED' ||
          cutinEvent.type === 'SHOP_5X_BUYOUT' ||
          cutinEvent.type === 'SALARY_PAID' ||
          cutinEvent.type === 'FIELD_BOSS_DEFEATED';
        const isDarkOrBossAlert =
          cutinEvent.type === 'DARK_LORD_RISE' ||
          cutinEvent.type === 'DARK_LORD_REVERT' ||
          cutinEvent.type === 'FIELD_BOSS_SPAWN' ||
          cutinEvent.type === 'FIELD_BOSS_ACTION' ||
          cutinEvent.type === 'FIELD_BOSS_LEAVE';
        const actor = cutinEvent.actorId
          ? gameState.players.find((p) => p.id === cutinEvent.actorId)
          : null;
        return (
          <div
            key={activeNotification.id}
            role="button"
            tabIndex={0}
            onClick={dismissNotification}
            className="fixed inset-x-0 top-1/4 sm:top-1/3 z-60 flex justify-center px-4 cursor-pointer"
          >
            <div
              className={`${
                isCelebration
                  ? 'dq-window-gold'
                  : isDarkOrBossAlert
                    ? 'dq-window ring-2 ring-fuchsia-400/70'
                    : 'dq-window'
              } animate-cutin relative rounded-2xl px-5 py-4 flex items-center gap-4 max-w-xl w-full overflow-hidden`}
              style={
                !isCelebration && cutinEvent.accentColor
                  ? { borderColor: cutinEvent.accentColor }
                  : undefined
              }
            >
              {isCelebration && (
                <div
                  className="absolute left-1/2 top-1/2 w-96 h-96 pointer-events-none animate-dq-sunburst opacity-45"
                  style={{
                    background:
                      'repeating-conic-gradient(from 0deg, rgba(212,175,55,0.22) 0deg 15deg, transparent 15deg 30deg)',
                  }}
                />
              )}
              {cutinEvent.bossId ? (
                <div className="relative shrink-0">
                  <BossArtwork
                    bossId={cutinEvent.bossId}
                    spriteDefId={cutinEvent.bossSpriteDefId}
                    name={cutinEvent.bossName ?? cutinEvent.title}
                    size="cutin"
                  />
                </div>
              ) : (
                actor && (
                  <div className="relative shrink-0">
                    <CharPortrait
                      characterId={actor.characterId}
                      jobId={actor.jobId}
                      playerColor={actor.color}
                      size="md"
                      animated={isCelebration}
                    />
                  </div>
                )
              )}
              <div className="relative min-w-0 flex-1">
                <div className="flex items-center gap-1.5 font-dq text-base sm:text-xl font-black tracking-wide text-[#fde68a] truncate">
                  {isCelebration && <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />}
                  <span className="truncate">{cutinEvent.title}</span>
                </div>
                <div className="text-xs sm:text-sm text-slate-100 mt-1 leading-snug">
                  {cutinEvent.detail}
                </div>
                {cutinEvent.impactLines && cutinEvent.impactLines.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {cutinEvent.impactLines.map((line, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#0b1120] border border-[#d4af37]/50 text-[#fde68a] text-xs font-bold tabular-nums"
                      >
                        <ChevronRight className="w-3 h-3" />
                        {line}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {activeNotification?.kind === 'YOUR_TURN' && (
        <div
          key={activeNotification.id}
          role="button"
          tabIndex={0}
          onClick={dismissNotification}
          className="fixed inset-x-0 bottom-24 sm:bottom-28 z-60 flex justify-center px-3 cursor-pointer"
        >
          <div className="dq-window-gold animate-pop-bounce relative max-w-xl w-full rounded-2xl py-3 px-6 flex items-center justify-center gap-4 shadow-2xl">
            <CharPortrait
              characterId={activeNotification.characterId}
              jobId={activeNotification.jobId}
              playerColor={activeNotification.playerColor}
              size="md"
              animated
              className="border-[#d4af37] shadow-lg"
            />
            <div className="text-left">
              <div className="flex items-center gap-1 text-xs font-bold tracking-widest text-[#fde68a]">
                <ChevronRight className="w-4 h-4" />
                <span>YOUR TURN</span>
              </div>
              <div className="font-dq font-black text-2xl sm:text-3xl text-[#fde68a] itadaki-num-shadow">
                {activeNotification.playerName}
                <span className="ml-2 text-base sm:text-lg text-white tabular-nums">
                  Lv.{activeNotification.level}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeNotification?.kind === 'TOAST' && (() => {
        const toastEv = activeNotification.event;
        const toastActor = toastEv.actorId
          ? gameState.players.find((p) => p.id === toastEv.actorId)
          : null;
        return (
          <div
            key={activeNotification.id}
            className="fixed inset-x-0 top-14 sm:top-16 z-60 pointer-events-none flex justify-center px-3"
          >
            <div
              role="button"
              tabIndex={0}
              onClick={dismissNotification}
              style={toastEv.accentColor ? { borderColor: toastEv.accentColor } : undefined}
              className="pointer-events-auto dq-window animate-pop-bounce rounded-2xl px-4 py-2 max-w-md w-full shadow-2xl flex items-center gap-3 cursor-pointer"
            >
              {toastActor && (
                <CharPortrait
                  characterId={toastActor.characterId}
                  jobId={toastActor.jobId}
                  playerColor={toastActor.color}
                  size="xs"
                  className="rounded-lg border border-[#d4af37] shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="font-dq text-sm font-black text-[#fde68a] truncate">
                  {toastEv.title}
                </div>
                <div className="text-xs text-slate-100 truncate">{toastEv.detail}</div>
                {toastEv.impactLines && toastEv.impactLines.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {toastEv.impactLines.map((line, i) => (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 rounded bg-[#131c31] border border-[#d4af37]/50 text-[#fde68a] text-[11px] font-bold tabular-nums"
                      >
                        {line}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default App;
