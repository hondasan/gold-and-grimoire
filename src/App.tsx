import { useEffect, useMemo, useRef, useState } from 'react';
import { Dices, Gauge, HelpCircle, Lightbulb, LogOut, Music, Trophy } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { ActionDock } from './components/ActionDock';
import { BoardView, FloatingPopup } from './components/BoardView';
import { BossArtwork } from './components/BossArtwork';
import { CharPortrait } from './components/CharPortrait';
import { DiceOverlay } from './components/DiceOverlay';
import { EventFeed, FeedEntry } from './components/EventFeed';
import { HelpGuideModal } from './components/HelpGuideModal';
import { LevelUpBanner } from './components/LevelUpBanner';
import { LobbyScreen } from './components/LobbyScreen';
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
  const [playerImpacts, setPlayerImpacts] = useState<PlayerImpactBadge[]>([]);
  const [recentStamps, setRecentStamps] = useState<StampMessage[]>([]);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [bgmEnabled, setBgmEnabled] = useState(() => soundEngine.isBgmEnabled());
  const [speedMult, setSpeedMult] = useState<0.7 | 1 | 2>(1);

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
  const [feedEntries, setFeedEntries] = useState<FeedEntry[]>([]);
  const [eventToast, setEventToast] = useState<GameEvent | null>(null);
  const [focusTileRequest, setFocusTileRequest] = useState<{ seq: number; tileId: string } | null>(
    null,
  );
  const prevTurnKeyRef = useRef<string>('');
  const [tileSelectPrompt, setTileSelectPrompt] = useState<{
    prompt: string;
    callback: (tileId: string) => void;
  } | null>(null);

  const transportRef = useRef<GameTransport | null>(null);
  const lastLocalConfigRef = useRef<{
    settings: LobbySettings;
    slots: LobbyPlayerSlot[];
  } | null>(null);
  const cutinTimerRef = useRef<number | null>(null);
  const levelUpTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const resetInGameOverlays = () => {
    setShowStockBoard(false);
    setShowStockSellModal(false);
    setShowMagicItemModal(false);
    setShowNegotiationBuilder(false);
    setShowHelpGuide(false);
    setInspectedPlayerId(null);
    setTileSelectPrompt(null);
    setDiceTrigger(null);
    setFloatingPopups([]);
    setPlayerImpacts([]);
    setLevelUpBannerInfo(null);
    setCutinEvent(null);
    setEventToast(null);
    setFeedEntries([]);
    setFocusTileRequest(null);
    setHoveredAreaId(null);
    setPinnedAreaId(null);
    setShowLogs(false);
  };

  const cleanupTransport = () => {
    transportRef.current?.destroy();
    transportRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupTransport();
      if (cutinTimerRef.current !== null) window.clearTimeout(cutinTimerRef.current);
      if (levelUpTimerRef.current !== null) window.clearTimeout(levelUpTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleEvents = (nextState: GameState, events: GameEvent[]) => {
    for (const ev of events) {
      soundEngine.playForEvent(ev.type);
    }

    const diceEv = events.find((e) => e.type === 'DICE_ROLLED');
    if (diceEv && nextState.rolledDice) {
      const actor = nextState.players.find((p) => p.id === diceEv.actorId);
      const isViewingModal =
        showStockBoard || Boolean(inspectedPlayerId) || showHelpGuide;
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
      window.setTimeout(() => {
        setFloatingPopups((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 1550);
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
      window.setTimeout(() => {
        setPlayerImpacts((prev) => prev.filter((x) => !impIds.has(x.id)));
      }, 4200);
    }

    const lvEv = [...events].reverse().find((e) => e.levelUpInfo);
    if (lvEv?.levelUpInfo) {
      const actor = nextState.players.find((p) => p.id === lvEv.levelUpInfo!.playerId);
      const isHuman = Boolean(actor && !actor.isCpu);
      setLevelUpBannerInfo(lvEv.levelUpInfo);
      if (levelUpTimerRef.current !== null) window.clearTimeout(levelUpTimerRef.current);
      levelUpTimerRef.current = window.setTimeout(
        () => setLevelUpBannerInfo(null),
        isHuman ? 4600 : 2100,
      );
    }

    const bossLeaveEv = events.find((e) => e.type === 'FIELD_BOSS_LEAVE');
    const big =
      bossLeaveEv ?? [...events].reverse().find((e) => e.isCutin && !e.levelUpInfo);
    const isViewingModal =
      showStockBoard || Boolean(inspectedPlayerId) || showHelpGuide;

    // 実況タイムライン用（移動・ダイスのみのノイズ以外の全イベントを記録）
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

    if (big && nextState.phase !== 'BATTLE' && nextState.phase !== 'PVP_REWARD' && !isViewingModal) {
      setEventToast(null);
      setCutinEvent(big);
      if (cutinTimerRef.current !== null) window.clearTimeout(cutinTimerRef.current);
      const isCelebration =
        big.type === 'AREA_MONOPOLY' ||
        big.type === 'SHOP_ROYAL_EVOLVE' ||
        big.type === 'RARE_LOOT' ||
        big.type === 'JOB_CHANGED' ||
        big.type === 'DARK_LORD_REVERT' ||
        big.type === 'FIELD_BOSS_DEFEATED' ||
        big.type === 'FIELD_BOSS_SPAWN';
      const isImpactNotice =
        big.type === 'FIELD_BOSS_ACTION' ||
        big.type === 'FIELD_BOSS_LEAVE' ||
        big.type === 'SPELL_CAST' ||
        big.type === 'DARK_LORD_RISE' ||
        Boolean(big.impactLines && big.impactLines.length > 0);
      cutinTimerRef.current = window.setTimeout(
        () => setCutinEvent(null),
        big.type === 'FIELD_BOSS_LEAVE' ? 4500 : isImpactNotice ? 4200 : isCelebration ? 3200 : 2300,
      );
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
        'BATTLE_END',
        'ITEM_USED',
        'MARK_GAINED',
        'SALARY_PAID',
      ]);
      const toastEv = [...events].reverse().find((e) => toastTypes.has(e.type) && !e.isCutin);
      if (toastEv) {
        setEventToast(toastEv);
        if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setEventToast(null), 2600);
      }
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
    setSpeedMult(1);
    const tr = new LocalTransport(settings, slots, callbacks);
    tr.setSpeed(1);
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

  // BGMモード自動切替（ロビー: NONE / 戦闘: BATTLE / 盤面: FIELD）
  useEffect(() => {
    if (!gameState) {
      soundEngine.setBgmMode('NONE');
    } else if (gameState.phase === 'BATTLE') {
      soundEngine.setBgmMode('BATTLE');
    } else {
      soundEngine.setBgmMode('FIELD');
    }
  }, [gameState?.phase, Boolean(gameState)]);

  // 「あなたの番！」開始演出＆専用ジングルトリガー
  useEffect(() => {
    if (!gameState) return;
    const key = `${gameState.turn}_${currentPlayer?.id}_${gameState.phase}`;
    if (isMyPreRoll && prevTurnKeyRef.current !== key) {
      prevTurnKeyRef.current = key;
      soundEngine.playYourTurn();
      setShowYourTurnBanner(true);
      const t = window.setTimeout(() => setShowYourTurnBanner(false), 1350);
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
  const battleEra = getBattleEra(gameState.turn);
  const viewerPlayerId = roomStatus?.myPlayerId ?? controlledPlayerIds[0] ?? null;
  const actionHint = showHints ? getActionHint(gameState, viewerPlayerId) : null;

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden bg-slate-950 ${
        isMyTurn ? 'ring-inset ring-4 ring-amber-400/70' : ''
      }`}
    >
      {/* 漆黒×白二重枠のRPGヘッダー */}
      <header className="bg-[#070b14] text-white border-b-2 border-white/80 px-2.5 py-1 flex items-center justify-between gap-2 text-xs shrink-0 shadow">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-dq font-black text-xs sm:text-sm truncate text-amber-300">
            🎲 {gameState.mapName}
          </span>
          <span className="font-dq hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 border border-white/40 font-bold text-[11px]">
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
            onClick={toggleBgm}
            className={`px-2 py-1 rounded-lg font-black text-[11px] flex items-center gap-1 transition ${
              bgmEnabled
                ? 'bg-amber-400/25 border border-amber-400/70 text-amber-200'
                : 'bg-white/10 text-slate-400 hover:bg-white/20'
            }`}
            title="8bit BGM ON/OFF"
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{bgmEnabled ? 'BGM ON' : 'BGM OFF'}</span>
          </button>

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
                : speedMult === 0.7
                  ? 'bg-sky-400/30 border border-sky-300 text-sky-200'
                  : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
            title="進行速度切替（ゆっくり0.7x / 標準1x / 高速2x）"
          >
            <Gauge className="w-3.5 h-3.5" />
            {speedMult === 0.7 ? '0.7x' : `${speedMult}x`}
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

      {/* フルスクリーン盤面エリア（スマホは上部HUD＋盤面 / PCは盤面全面＋右下リボンHUD＋右上実況窓） */}
      <main className="relative flex-1 min-h-0 flex flex-col">
        <PlayerHud
          state={gameState}
          myPlayerId={viewerPlayerId}
          playerImpacts={playerImpacts}
          onInspectPlayer={(pid) => setInspectedPlayerId(pid)}
        />

        <div className="relative flex-1 min-h-0">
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
            focusTileRequest={focusTileRequest}
          />

          {/* 右上（スマホは上部中央）：折りたたみ可能・カード型ライブ実況タイムライン */}
          <div className="absolute top-2 right-2 sm:right-3 left-2 sm:left-auto z-25 pointer-events-none flex flex-col items-center sm:items-end gap-1">
            <EventFeed
              currentPlayer={currentPlayer}
              headlineText={gameState.lastBannerText}
              entries={feedEntries}
              onFocusTile={(tileId) =>
                setFocusTileRequest((prev) => ({ seq: (prev?.seq ?? 0) + 1, tileId }))
              }
            />
            {actionHint &&
              !anySubModalOpen &&
              (gameState.phase === 'PRE_ROLL' || gameState.phase === 'MOVING') && (
                <div className="dq-window px-3 py-0.5 rounded-lg text-amber-200 text-[11px] font-bold truncate max-w-[90vw] sm:max-w-[356px]">
                  {actionHint}
                </div>
              )}
          </div>

          {/* 画面中央上部：中規模重要イベント用の非ブロッキング実況テロップ */}
          {eventToast && !cutinEvent && !levelUpBannerInfo && (
            <div className="fixed inset-x-0 top-14 sm:top-16 z-45 pointer-events-none flex justify-center px-3">
              <div
                onClick={() => setEventToast(null)}
                style={eventToast.accentColor ? { borderColor: eventToast.accentColor } : undefined}
                className="pointer-events-auto dq-window animate-pop-bounce rounded-2xl px-4 py-2 max-w-md w-full shadow-2xl flex items-center gap-3 cursor-pointer"
              >
                {(() => {
                  const toastActor = eventToast.actorId
                    ? gameState.players.find((p) => p.id === eventToast.actorId)
                    : null;
                  return toastActor ? (
                    <CharPortrait
                      characterId={toastActor.characterId}
                      jobId={toastActor.jobId}
                      playerColor={toastActor.color}
                      size="xs"
                      className="rounded-lg border border-amber-300 shrink-0"
                    />
                  ) : null;
                })()}
                <div className="min-w-0 flex-1">
                  <div className="font-dq text-xs sm:text-sm font-black text-amber-300 truncate">
                    {eventToast.title}
                  </div>
                  <div className="text-[11px] text-slate-100 truncate">{eventToast.detail}</div>
                  {eventToast.impactLines && eventToast.impactLines.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {eventToast.impactLines.map((line, i) => (
                        <span
                          key={i}
                          className="font-dq px-1.5 py-0.2 rounded bg-slate-900 border border-amber-400/60 text-amber-200 text-[10px] font-black tabular-nums"
                        >
                          {line}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 盤面中央下の大型フローティングサイコロボタン（1行維持・Spaceキー対応・HUD非干渉） */}
          {isMyPreRoll && !anySubModalOpen && (
            <div className="absolute bottom-4 left-1/2 sm:left-[calc(50%-120px)] lg:left-[calc(50%-80px)] xl:left-1/2 -translate-x-1/2 z-30">
              <button
                type="button"
                onClick={() =>
                  dispatchAction({ type: 'ROLL_DICE', playerId: currentPlayer.id })
                }
                className="font-dq whitespace-nowrap px-5 sm:px-7 py-3 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-slate-950 font-black text-sm sm:text-lg shadow-[0_8px_28px_rgba(251,191,36,0.75)] border-2 border-white flex items-center gap-2 transition transform hover:scale-105 active:scale-95 animate-pop-bounce"
              >
                <Dices className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                <span>サイコロを振る！</span>
                <span className="hidden sm:inline text-xs font-black px-2 py-0.5 rounded-full bg-slate-950/15">
                  Space
                </span>
              </button>
            </div>
          )}

          {/* 2枚目参考画像風：王道ブルー×金縁の大型「あなたの番！」名前帯カットイン */}
          {showYourTurnBanner && (
            <div className="fixed inset-x-0 bottom-24 sm:bottom-28 z-50 pointer-events-none flex justify-center px-3">
              <div className="animate-pop-bounce relative max-w-2xl w-full bg-gradient-to-r from-transparent via-blue-800/95 to-transparent border-y-2 border-amber-300 py-3 px-6 flex items-center justify-center gap-4 shadow-[0_0_35px_rgba(37,99,235,0.8)]">
                <CharPortrait
                  characterId={currentPlayer.characterId}
                  jobId={currentPlayer.jobId}
                  playerColor={currentPlayer.color}
                  size="md"
                  animated
                  className="border-amber-300 shadow-lg"
                />
                <div className="text-left">
                  <div className="font-dq text-xs font-black tracking-widest text-amber-300">
                    ▶ YOUR TURN! あなたのばん！
                  </div>
                  <div className="font-dq font-black text-2xl sm:text-3xl text-amber-200 itadaki-num-shadow">
                    {currentPlayer?.name}
                    <span className="ml-2 text-base sm:text-lg text-white">
                      Lv.{currentPlayer?.level}
                    </span>
                  </div>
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
            <div className="dq-window absolute bottom-3 left-3 z-30 w-80 max-w-[90vw] max-h-64 rounded-2xl p-3 flex flex-col">
              <div className="flex items-center justify-between mb-1.5 border-b border-white/25 pb-1">
                <span className="font-dq font-black text-xs text-amber-300">📜 ゲーム履歴</span>
                <button
                  type="button"
                  onClick={() => setShowLogs(false)}
                  className="text-xs font-bold text-slate-300"
                >
                  ✕
                </button>
              </div>
              <div className="overflow-y-auto text-[11px] space-y-1 text-slate-200 pr-1">
                {[...gameState.logs].reverse().map((line, i) => (
                  <div key={i} className="border-b border-white/10 pb-0.5">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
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
        onSelectInspectPlayer={(pid) => setInspectedPlayerId(pid)}
        onRequestTileSelection={(callback, prompt) =>
          setTileSelectPrompt({ callback, prompt })
        }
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

      {/* レベルアップ演出（人間は中央フル祝賀・CPUは上部コンパクト） */}
      {levelUpBannerInfo && (() => {
        const lvActor = gameState.players.find((p) => p.id === levelUpBannerInfo.playerId);
        return (
          <LevelUpBanner
            info={levelUpBannerInfo}
            jobId={lvActor?.jobId}
            isHumanPlayer={Boolean(lvActor && !lvActor.isCpu)}
            onDismiss={() => setLevelUpBannerInfo(null)}
          />
        );
      })()}

      {/* ドラクエ風ビッグイベント・カットイン演出オーバーレイ */}
      {cutinEvent && (() => {
        const isCelebration =
          cutinEvent.type === 'AREA_MONOPOLY' ||
          cutinEvent.type === 'SHOP_ROYAL_EVOLVE' ||
          cutinEvent.type === 'RARE_LOOT' ||
          cutinEvent.type === 'JOB_CHANGED' ||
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
            onClick={() => setCutinEvent(null)}
            className="fixed inset-x-0 top-1/4 sm:top-1/3 z-[68] flex justify-center px-4 cursor-pointer"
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
                  className="absolute left-1/2 top-1/2 w-96 h-96 pointer-events-none animate-dq-sunburst opacity-50"
                  style={{
                    background:
                      'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 15deg, transparent 15deg 30deg)',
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
                <div className="font-dq text-base sm:text-xl font-black tracking-wide text-amber-300 drop-shadow truncate">
                  {isCelebration ? `✨ ${cutinEvent.title}` : cutinEvent.title}
                </div>
                <div className="font-dq text-xs sm:text-sm text-sky-100 mt-1 leading-snug">
                  {cutinEvent.detail}
                </div>
                {cutinEvent.impactLines && cutinEvent.impactLines.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {cutinEvent.impactLines.map((line, i) => (
                      <span
                        key={i}
                        className="font-dq px-2 py-0.5 rounded-lg bg-slate-950/90 border border-amber-300/60 text-amber-200 text-xs font-bold tabular-nums shadow"
                      >
                        ▶ {line}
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
