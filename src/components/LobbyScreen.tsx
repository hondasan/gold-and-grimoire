import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Globe,
  Map,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import { CHARACTERS, PLAYER_COLORS } from '../data/characters';
import { BASIC_JOBS, JOBS } from '../data/jobs';
import { MAPS, MAP_BY_ID } from '../data/maps';
import { MAX_PLAYER_NAME_LENGTH } from '../network/onlineRoomLogic';
import { RoomStatus } from '../network/transport';
import {
  CpuDifficulty,
  CpuPersonality,
  GameState,
  JobId,
  LobbyPlayerSlot,
  LobbySettings,
  MapCustomPreset,
} from '../types/game';
import { CharPortrait } from './CharPortrait';

interface LobbyScreenProps {
  initialRoomCodeFromUrl: string | null;
  savedSnapshot: GameState | null;
  roomStatus: RoomStatus | null;
  onStartLocal: (settings: LobbySettings, slots: LobbyPlayerSlot[]) => void;
  onQuickStart?: (settings: LobbySettings, slots: LobbyPlayerSlot[]) => void;
  onCreateOnlineRoom: (settings: LobbySettings, slots: LobbyPlayerSlot[]) => void;
  onUpdateOnlineRoom: (settings: LobbySettings, slots: LobbyPlayerSlot[]) => void;
  onStartOnlineGame: () => void;
  onUpdateClientProfile?: (name: string, characterId: string, jobId: JobId) => void;
  onJoinOnlineRoom: (
    roomId: string,
    name: string,
    characterId: string,
    jobId: JobId,
    settings: LobbySettings,
  ) => void;
  onResumeSnapshot: (snapshot: GameState, asOnline: boolean) => void;
  onDiscardSnapshot: () => void;
  onCancelOnline: () => void;
}

const PERSONALITY_LABELS: Record<CpuPersonality, string> = {
  BALANCED: 'バランス',
  INVESTOR: '相場師',
  FIGHTER: 'バトル重視',
  TRICKSTER: '妨害好き',
};

const DIFFICULTY_LABELS: Record<CpuDifficulty, string> = {
  EASY: 'よわい',
  NORMAL: 'ふつう',
  HARD: 'つよい',
};

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  initialRoomCodeFromUrl,
  savedSnapshot,
  roomStatus,
  onStartLocal,
  onQuickStart,
  onCreateOnlineRoom,
  onUpdateOnlineRoom,
  onStartOnlineGame,
  onUpdateClientProfile,
  onJoinOnlineRoom,
  onResumeSnapshot,
  onDiscardSnapshot,
  onCancelOnline,
}) => {
  const [tab, setTab] = useState<'LOCAL' | 'HOST' | 'JOIN'>(() =>
    roomStatus?.mode === 'HOST'
      ? 'HOST'
      : roomStatus?.mode === 'CLIENT'
        ? 'JOIN'
        : initialRoomCodeFromUrl
          ? 'JOIN'
          : 'LOCAL',
  );
  const [joinCode, setJoinCode] = useState(
    () => roomStatus?.roomId ?? initialRoomCodeFromUrl ?? '',
  );
  const [copied, setCopied] = useState(false);

  const [settings, setSettings] = useState<LobbySettings>(
    () =>
      roomStatus?.settings ?? {
        mapId: MAPS[0].id,
        mapCustomPreset: 'STANDARD',
        victoryMode: 'TARGET_NET_WORTH',
        targetNetWorth: MAPS[0].recommendedTargetWorth.STANDARD,
        turnLimit: 50,
        bankruptcyMode: 'REVIVE',
        turnTimerSeconds: 0,
      },
  );

  const [slots, setSlots] = useState<LobbyPlayerSlot[]>(() =>
    roomStatus && roomStatus.members.length > 0
      ? roomStatus.members
      : [
          {
            slotIndex: 0,
            name: 'プレイヤー1',
            isCpu: false,
            cpuDifficulty: 'NORMAL',
            cpuPersonality: 'BALANCED',
            characterId: CHARACTERS[0].id,
            jobId: 'WARRIOR',
            reconnectToken: `tok_${Math.random().toString(36).slice(2, 10)}`,
          },
          {
            slotIndex: 1,
            name: `${CHARACTERS[1].name}(CPU)`,
            isCpu: true,
            cpuDifficulty: 'NORMAL',
            cpuPersonality: 'INVESTOR',
            characterId: CHARACTERS[1].id,
            jobId: 'PRIEST',
            reconnectToken: 'cpu_2',
          },
          {
            slotIndex: 2,
            name: `${CHARACTERS[2].name}(CPU)`,
            isCpu: true,
            cpuDifficulty: 'NORMAL',
            cpuPersonality: 'FIGHTER',
            characterId: CHARACTERS[2].id,
            jobId: 'MAGE',
            reconnectToken: 'cpu_3',
          },
          {
            slotIndex: 3,
            name: `${CHARACTERS[5].name}(CPU)`,
            isCpu: true,
            cpuDifficulty: 'NORMAL',
            cpuPersonality: 'TRICKSTER',
            characterId: CHARACTERS[5].id,
            jobId: 'THIEF',
            reconnectToken: 'cpu_4',
          },
        ],
  );

  const displayedMembers =
    roomStatus && roomStatus.members.length > 0 ? roomStatus.members : slots;

  const displayedSettings =
    roomStatus?.mode === 'CLIENT' ? roomStatus.settings : settings;

  const isClientConnected = Boolean(
    roomStatus?.mode === 'CLIENT' && roomStatus.myPlayerId,
  );
  const mySlotIdx =
    isClientConnected && roomStatus?.myPlayerId
      ? Math.max(0, Number(roomStatus.myPlayerId.replace(/^p/, '')) - 1)
      : 0;
  const mySlot =
    (isClientConnected ? displayedMembers[mySlotIdx] : undefined) ?? slots[0];
  const isProfileReadOnly = Boolean(
    roomStatus?.mode === 'CLIENT' && !roomStatus.myPlayerId,
  );

  const currentMap = MAP_BY_ID[displayedSettings.mapId] ?? MAPS[0];

  const handleMapChange = (mapId: string) => {
    const m = MAP_BY_ID[mapId] ?? MAPS[0];
    const nextSettings = {
      ...settings,
      mapId,
      targetNetWorth: m.recommendedTargetWorth.STANDARD,
    };
    setSettings(nextSettings);
    if (roomStatus?.mode === 'HOST') {
      onUpdateOnlineRoom(nextSettings, displayedMembers);
    }
  };

  const updateSettings = (patch: Partial<LobbySettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    if (roomStatus?.mode === 'HOST') {
      onUpdateOnlineRoom(next, displayedMembers);
    }
  };

  const updateSlot = (idx: number, patch: Partial<LobbyPlayerSlot>) => {
    if (isClientConnected && idx === mySlotIdx) {
      const merged = { ...mySlot, ...patch };
      setSlots((prev) =>
        prev.map((s, i) => (i === 0 ? { ...s, ...patch } : s)),
      );
      onUpdateClientProfile?.(merged.name, merged.characterId, merged.jobId);
      return;
    }
    const base = roomStatus?.mode === 'HOST' ? displayedMembers : slots;
    if (
      roomStatus?.mode === 'HOST' &&
      idx > 0 &&
      !base[idx]?.isCpu &&
      Boolean(base[idx]?.peerId)
    ) {
      return;
    }
    const next = base.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setSlots(next);
    if (roomStatus?.mode === 'HOST') {
      onUpdateOnlineRoom(settings, next);
    }
  };

  const inviteUrl = roomStatus?.roomId
    ? `${window.location.origin}${window.location.pathname}?room=${roomStatus.roomId}`
    : '';

  const copyInvite = () => {
    if (!inviteUrl) return;
    navigator.clipboard.writeText(inviteUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-gradient-to-b from-[#0b1120] via-[#131c31] to-[#070b14] text-slate-100 p-2.5 lg:p-3 flex flex-col">
      <div className="max-w-7xl w-full mx-auto flex-1 min-h-0 flex flex-col gap-2">
        {/* 最上部：タイトル＋クイックスタート（即開始・2倍速）＋モード切替 */}
        <div className="dq-window-gold bg-[var(--bg-surface)] shrink-0 rounded-xl px-4 py-2.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-400/15 border border-[var(--border-gold)]/60 text-[var(--text-gold)] text-[11px] font-bold">
                4人オンライン対戦 × 株式投資 × RPGバトル
              </div>
              <div className="flex items-baseline gap-2.5 mt-0.5">
                <h1 className="font-dq text-xl sm:text-2xl font-black text-[var(--text-gold)] tracking-wide">
                  イタダキ・クロニクル
                </h1>
                <span className="hidden xl:inline text-xs text-slate-300">
                  お店を買い、株を育て、レベルを上げて競い合うボードRPG
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!roomStatus && tab === 'LOCAL' && (
              <button
                type="button"
                onClick={() => {
                  const quickSettings: LobbySettings = {
                    ...settings,
                    mapId: 'simple_ring',
                    mapCustomPreset: settings.mapCustomPreset ?? 'STANDARD',
                    victoryMode: 'TARGET_NET_WORTH',
                    targetNetWorth: 8000,
                    bankruptcyMode: 'REVIVE',
                  };
                  if (onQuickStart) onQuickStart(quickSettings, slots);
                  else onStartLocal(quickSettings, slots);
                }}
                className="dq-cmd px-4 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-slate-950 font-black text-xs shadow-md border-2 border-white flex items-center gap-1.5 transition active:scale-95 min-h-[40px]"
                title="入門「シンプル・リング」× 目標8,000G × 2倍速テンポで即対戦"
              >
                <Zap className="w-4 h-4 fill-slate-950" />
                クイックスタート（即開始・2倍速）
              </button>
            )}

            <div className="flex gap-1 bg-[var(--bg-elevated)] p-1 rounded-lg border border-slate-700">
              {(
                [
                  { id: 'LOCAL', label: 'ローカル / CPU' },
                  { id: 'HOST', label: '部屋を作る' },
                  { id: 'JOIN', label: '部屋に参加' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (roomStatus) onCancelOnline();
                    setTab(t.id);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition min-h-[34px] ${
                    tab === t.id
                      ? 'bg-amber-400 text-slate-950 font-black shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 前回ホストスナップショット復旧バナー */}
        {savedSnapshot && !roomStatus && (
          <div className="shrink-0 bg-amber-950/60 border border-[var(--border-gold)]/70 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="text-xs inline-flex items-center gap-1.5">
              <Save className="w-4 h-4 text-[var(--text-gold)]" />
              <span className="font-bold text-amber-200">前回の試合データあり</span>
              <span className="text-slate-300 tabular-nums">
                ({savedSnapshot.mapName} / Turn {savedSnapshot.turn})
              </span>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onResumeSnapshot(savedSnapshot, false)}
                className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> ローカル再開
              </button>
              <button
                type="button"
                onClick={() => onResumeSnapshot(savedSnapshot, true)}
                className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1"
              >
                <Wifi className="w-3.5 h-3.5" /> 部屋再発行
              </button>
              <button
                type="button"
                onClick={onDiscardSnapshot}
                className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-slate-600 text-slate-200 hover:bg-slate-800 text-xs font-bold"
              >
                削除
              </button>
            </div>
          </div>
        )}

        {/* オンライン接続状態表示 */}
        {roomStatus && (
          <div className="shrink-0 bg-indigo-950/90 border border-sky-400/50 text-white rounded-xl px-4 py-2 shadow-lg flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <Wifi className="w-4 h-4 text-sky-300" />
              <span>{roomStatus.mode === 'HOST' ? 'ホスト部屋 待機中' : 'オンライン部屋 接続中'}</span>
              {roomStatus.roomId && (
                <span className="px-2 py-0.5 rounded bg-white/15 font-mono font-bold text-xs">
                  ID: {roomStatus.roomId}
                </span>
              )}
              {roomStatus.errorMessage ? (
                <span className="text-rose-300 inline-flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" />
                  {roomStatus.errorMessage}
                </span>
              ) : roomStatus.mode === 'HOST' ? (
                <span className="text-sky-200 font-bold text-xs tabular-nums">
                  (参加人間 {displayedMembers.filter((m, idx) => idx === 0 || (!m.isCpu && Boolean(m.peerId))).length}/4人)
                </span>
              ) : (
                <span className="text-sky-200 font-bold text-xs inline-flex items-center gap-1">
                  {roomStatus.myPlayerId ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      {roomStatus.myPlayerId.toUpperCase()} 接続完了
                    </>
                  ) : (
                    <>
                      <Clock className="w-3.5 h-3.5" />
                      接続中…
                    </>
                  )}
                </span>
              )}
            </div>
            {roomStatus.mode === 'HOST' && inviteUrl && (
              <button
                type="button"
                onClick={copyInvite}
                className="px-3 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? 'コピー済み' : '招待URLコピー'}
              </button>
            )}
          </div>
        )}

        {/* メイン設定エリア（Step 1 マップ＆開始 ／ Step 2 プレイヤー設定） */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 flex-1 min-h-0">
          {/* STEP 2（右/広枠にプレイヤー詳細、またはStep1->Step2の順で配置） */}
          <div className="order-2 lg:order-2 lg:col-span-7 dq-window bg-[var(--bg-surface)] rounded-xl p-3 flex flex-col justify-between gap-2 min-h-0 lg:overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/15 pb-1.5 shrink-0">
              <h2 className="font-dq font-black text-sm text-[var(--text-gold)] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[var(--text-gold)]" />
                STEP 2: プレイヤー設定・対戦メンバー
              </h2>
              <span className="text-[11px] text-slate-300 hidden sm:inline tabular-nums">
                基本{BASIC_JOBS.length}職 × キャラ{CHARACTERS.length}体（最大{MAX_PLAYER_NAME_LENGTH}文字）
              </span>
            </div>

            {/* 上段：プレイヤー名＋選択中プレビュー（横並び） */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 shrink-0 items-center">
              <label className="sm:col-span-4 block">
                <span className="text-[11px] font-bold text-slate-300">プレイヤー名</span>
                <input
                  type="text"
                  maxLength={MAX_PLAYER_NAME_LENGTH}
                  value={mySlot.name}
                  onChange={(e) =>
                    updateSlot(mySlotIdx, { name: e.target.value.slice(0, MAX_PLAYER_NAME_LENGTH) })
                  }
                  disabled={isProfileReadOnly}
                  className="mt-0.5 w-full px-2.5 py-1.5 rounded-lg border border-white/40 bg-slate-900 text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </label>

              <div className="sm:col-span-8 bg-slate-900/95 rounded-lg px-2.5 py-1.5 text-xs border border-white/30 flex items-center gap-2.5">
                <CharPortrait
                  characterId={mySlot.characterId}
                  jobId={mySlot.jobId}
                  playerColor={PLAYER_COLORS[mySlotIdx % PLAYER_COLORS.length]}
                  animated
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-dq font-black text-xs sm:text-sm text-amber-300 truncate">
                    {CHARACTERS.find((c) => c.id === mySlot.characterId)?.name}
                    <span className="ml-1.5 text-[11px] font-bold text-sky-300">
                      [{JOBS[mySlot.jobId].name}] {CHARACTERS.find((c) => c.id === mySlot.characterId)?.subtitle}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 truncate">
                    {CHARACTERS.find((c) => c.id === mySlot.characterId)?.description}
                  </p>
                </div>
              </div>
            </div>

            {/* 初期職業（2行×4列コンパクト） */}
            <div className="shrink-0">
              <div className="text-[11px] font-bold text-slate-300 mb-1">
                初期職業（{BASIC_JOBS.length}職・見た目と固有能力が変化）
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                {BASIC_JOBS.map((jid) => {
                  const j = JOBS[jid];
                  const active = mySlot.jobId === jid;
                  return (
                    <button
                      key={jid}
                      type="button"
                      disabled={isProfileReadOnly}
                      onClick={() => updateSlot(mySlotIdx, { jobId: jid })}
                      className={`dq-cmd px-2 py-1 rounded-lg border text-left text-xs transition ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-white font-black'
                          : 'bg-slate-900 hover:bg-slate-800 border-white/30 font-bold text-slate-200'
                      }`}
                    >
                      <div className="font-bold truncate leading-tight">
                        {j.name}
                      </div>
                      <div className={`text-[11px] truncate leading-tight ${active ? 'text-slate-800' : 'text-slate-400'}`}>
                        {j.passiveName}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 全キャラクター ドット絵グリッド（8列×2行） */}
            <div className="shrink-0">
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
                {CHARACTERS.map((c) => {
                  const selected = mySlot.characterId === c.id;
                  const usedByIdx =
                    tab === 'JOIN' && !roomStatus
                      ? -1
                      : displayedMembers.findIndex(
                          (m, idx) => idx !== mySlotIdx && m.characterId === c.id,
                        );
                  const taken = usedByIdx >= 0;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={isProfileReadOnly || taken}
                      onClick={() => updateSlot(mySlotIdx, { characterId: c.id })}
                      className={`relative flex flex-col items-center p-1 rounded-lg border-2 transition ${
                        selected
                          ? 'border-amber-400 bg-amber-400/20 shadow-[0_0_10px_rgba(251,191,36,0.45)]'
                          : taken
                            ? 'border-slate-700 bg-slate-900 opacity-40 cursor-not-allowed'
                            : 'border-white/25 bg-slate-900 hover:border-sky-300'
                      }`}
                    >
                      <CharPortrait
                        characterId={c.id}
                        jobId={mySlot.jobId}
                        playerColor={PLAYER_COLORS[mySlotIdx % PLAYER_COLORS.length]}
                        size="xs"
                      />
                      <span className="text-[11px] font-bold mt-0.5 truncate w-full text-center text-white leading-tight">
                        {c.name}
                      </span>
                      {taken && (
                        <span className="font-dq absolute top-0.5 right-0.5 px-1 rounded bg-slate-950 border border-white/60 text-amber-300 text-[11px] font-black leading-none">
                          P{usedByIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 参加メンバー4枠（スリム3列カード） */}
            {(tab !== 'JOIN' || roomStatus?.mode === 'CLIENT') && (
              <div className="shrink-0">
                <div className="text-[11px] font-bold text-slate-300 mb-1">
                  対戦メンバー（4人・CPUやホットシート設定）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {displayedMembers
                    .map((m, idx) => ({ m, idx }))
                    .filter(({ idx }) => idx !== mySlotIdx)
                    .map(({ m, idx }) => {
                    const usedByOthers = new Set(
                      displayedMembers
                        .filter((_, oIdx) => oIdx !== idx)
                        .map((o) => o.characterId),
                    );
                    return (
                      <div
                        key={m.slotIndex}
                        className="p-2 rounded-lg border border-white/30 bg-slate-900 space-y-1 text-xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <CharPortrait
                            characterId={m.characterId}
                            jobId={m.jobId}
                            playerColor={PLAYER_COLORS[idx]}
                            size="xs"
                          />
                          <div className="min-w-0 flex-1">
                            <input
                              type="text"
                              maxLength={MAX_PLAYER_NAME_LENGTH}
                              value={m.name}
                              disabled={!m.isCpu || Boolean(roomStatus)}
                              onChange={(e) =>
                                updateSlot(idx, {
                                  name: e.target.value.slice(0, MAX_PLAYER_NAME_LENGTH),
                                })
                              }
                              className="w-full font-black text-xs text-white bg-transparent border-b border-transparent focus:border-amber-400 focus:outline-none truncate"
                            />
                            <div className="text-[11px] font-bold text-sky-300 leading-tight inline-flex items-center gap-1">
                              {m.isCpu ? (
                                <>
                                  <Bot className="w-3 h-3" />
                                  <span>CPU ({JOBS[m.jobId].name})</span>
                                </>
                              ) : (
                                <>
                                  <Globe className="w-3 h-3" />
                                  <span>人間参加</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {m.isCpu && (
                          <div className="grid grid-cols-3 gap-1">
                            <select
                              aria-label={`CPU${idx}のキャラクター`}
                              value={m.characterId}
                              disabled={Boolean(roomStatus?.mode === 'CLIENT')}
                              onChange={(e) => {
                                const nextCharId = e.target.value;
                                const nextChar = CHARACTERS.find((c) => c.id === nextCharId);
                                const isDefaultCpuName = m.name.endsWith('(CPU)');
                                updateSlot(idx, {
                                  characterId: nextCharId,
                                  name:
                                    isDefaultCpuName && nextChar
                                      ? `${nextChar.name}(CPU)`.slice(0, MAX_PLAYER_NAME_LENGTH)
                                      : m.name.slice(0, MAX_PLAYER_NAME_LENGTH),
                                });
                              }}
                              className="col-span-3 rounded border border-slate-600 bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-bold text-white"
                            >
                              {CHARACTERS.map((c) => {
                                const isUsed = usedByOthers.has(c.id);
                                return (
                                  <option key={c.id} value={c.id} disabled={isUsed}>
                                    {c.name}
                                    {isUsed ? '（使用中）' : ''}
                                  </option>
                                );
                              })}
                            </select>
                            <select
                              disabled={Boolean(roomStatus?.mode === 'CLIENT')}
                              value={m.cpuDifficulty}
                              onChange={(e) =>
                                updateSlot(idx, {
                                  cpuDifficulty: e.target.value as CpuDifficulty,
                                })
                              }
                              className="col-span-1 rounded border border-slate-600 bg-[var(--bg-surface)] text-white px-1 py-0.5 text-[11px] font-bold"
                            >
                              {Object.entries(DIFFICULTY_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                            </select>
                            <select
                              disabled={Boolean(roomStatus?.mode === 'CLIENT')}
                              value={m.cpuPersonality}
                              onChange={(e) =>
                                updateSlot(idx, {
                                  cpuPersonality: e.target.value as CpuPersonality,
                                })
                              }
                              className="col-span-2 rounded border border-slate-600 bg-[var(--bg-surface)] text-white px-1 py-0.5 text-[11px] font-bold"
                            >
                              {Object.entries(PERSONALITY_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        {tab === 'LOCAL' && (
                          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 cursor-pointer leading-tight">
                            <input
                              type="checkbox"
                              checked={!m.isCpu}
                              onChange={(e) =>
                                updateSlot(idx, {
                                  isCpu: !e.target.checked,
                                  name: !e.target.checked
                                    ? `${CHARACTERS.find((c) => c.id === m.characterId)?.name ?? 'CPU'}(CPU)`
                                    : `プレイヤー${idx + 1}`,
                                })
                              }
                            />
                            人間が操作（ホットシート）
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* STEP 1（マップ＆モード・折りたたみ詳細ルール・開始ボタン） */}
          <div className="order-1 lg:order-1 lg:col-span-5 dq-window-gold bg-[var(--bg-surface)] rounded-xl p-3 flex flex-col justify-between gap-2 min-h-0 lg:overflow-hidden">
            <h2 className="shrink-0 font-dq font-black text-sm text-[var(--text-gold)] border-b border-white/15 pb-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Map className="w-4 h-4 text-[var(--text-gold)]" />
                STEP 1: モード＆マップ選択
              </span>
              <span className="text-[11px] text-slate-300 tabular-nums">全{MAPS.length}マップ収録</span>
            </h2>

            {tab === 'JOIN' && !roomStatus && (
              <div className="shrink-0 bg-slate-900 border border-sky-400/70 rounded-lg p-2.5 space-y-1.5">
                <label className="block text-xs font-bold text-sky-200">
                  ホストから共有されたルームID
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="例: ITK-7K2M"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-sky-400 bg-slate-950 text-white font-mono font-bold text-sm"
                  />
                  <button
                    type="button"
                    disabled={!joinCode.trim()}
                    onClick={() =>
                      onJoinOnlineRoom(
                        joinCode.trim(),
                        slots[0].name,
                        slots[0].characterId,
                        slots[0].jobId,
                        settings,
                      )
                    }
                    className="font-dq px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black text-xs shadow"
                  >
                    ▶ 参加
                  </button>
                </div>
              </div>
            )}

            {/* 選択中マップの大型風景プレビュー */}
            <div className="shrink-0 relative h-24 sm:h-28 rounded-xl overflow-hidden border-2 border-amber-400/60 bg-slate-900 shadow-lg">
              <img
                src={`${import.meta.env.BASE_URL}assets/maps/${currentMap.id}.jpg`}
                alt={currentMap.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-2 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-dq font-black text-sm text-amber-300 truncate">
                    {currentMap.name}
                  </div>
                  <p className="text-[11px] text-slate-200 truncate">{currentMap.description}</p>
                </div>
                <span className="shrink-0 font-dq px-2 py-0.5 rounded-full bg-[var(--bg-surface)]/95 border border-[var(--border-gold)]/70 text-[11px] font-black text-amber-200 tabular-nums">
                  {currentMap.difficulty} / 1〜{currentMap.diceMax}
                </span>
              </div>
            </div>

            {/* マップ選択グリッド（内部スクロールのみでページスクロール無し） */}
            <div className="flex-1 min-h-[120px] overflow-y-auto pr-1 grid grid-cols-2 gap-1.5 content-start">
              {MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                  onClick={() => handleMapChange(m.id)}
                  className={`text-left px-2.5 py-1.5 rounded-lg border-2 transition ${
                    displayedSettings.mapId === m.id
                      ? 'border-amber-400 bg-amber-400/15'
                      : 'border-white/20 bg-slate-900 hover:border-sky-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-xs text-white truncate">
                      {m.name}
                    </span>
                    <span className="text-[11px] font-bold text-amber-200 shrink-0">
                      {m.difficulty}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* マップ出現傾向カスタマイズ */}
            {(() => {
              const currentPreset = displayedSettings.mapCustomPreset ?? 'STANDARD';
              const swappableTypes = new Set([
                'CHANCE',
                'MONSTER',
                'TREASURE',
                'CASINO',
                'HOLIDAY',
                'VACANT',
              ]);
              const countDelta = (targets: string[]) => {
                const candidates = currentMap.tiles.filter(
                  (t) => swappableTypes.has(t.type) && !targets.includes(t.type),
                ).length;
                if (candidates === 0) return 0;
                return Math.min(4, Math.max(candidates >= 2 ? 2 : 1, Math.floor(candidates * 0.45)));
              };
              const presetOptions: Array<{
                id: MapCustomPreset;
                label: string;
                hint: string;
              }> = [
                { id: 'STANDARD', label: '標準', hint: '初期バランス' },
                {
                  id: 'TREASURE_RICH',
                  label: '宝箱多め',
                  hint: `宝箱 +${countDelta(['TREASURE'])}目安`,
                },
                {
                  id: 'MONSTER_RICH',
                  label: '敵多め',
                  hint: `魔物 +${countDelta(['MONSTER'])}目安`,
                },
                {
                  id: 'CHAOS_RICH',
                  label: '好機・娯楽多め',
                  hint: `機会 +${countDelta(['CASINO', 'CHANCE'])}目安`,
                },
              ];
              return (
                <div className="shrink-0 rounded-xl bg-[var(--bg-elevated)] border border-slate-700 p-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-slate-200">マップ出現カスタム</span>
                    <span className="text-xs text-slate-400">拠点・店マスは固定維持</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                    {presetOptions.map((opt) => {
                      const active = currentPreset === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                          onClick={() => updateSettings({ mapCustomPreset: opt.id })}
                          className={`px-2 py-1.5 rounded-lg border text-left transition disabled:opacity-50 ${
                            active
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-black'
                              : 'bg-[var(--bg-surface)] border-slate-700 text-slate-300 hover:border-sky-400'
                          }`}
                        >
                          <div className="text-xs truncate">{opt.label}</div>
                          <div className="text-xs text-slate-400 tabular-nums truncate">
                            {opt.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* 折りたたみ式「詳細ルール設定」（デフォルト閉） */}
            <details className="group shrink-0 rounded-xl bg-[var(--bg-elevated)] border border-slate-700 p-2">
              <summary className="list-none flex items-center justify-between gap-2 cursor-pointer select-none text-xs font-bold text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--text-gold)]" />
                  詳細ルール設定
                </span>
                <span className="text-[11px] text-amber-300 inline-flex items-center gap-1 tabular-nums">
                  {displayedSettings.victoryMode === 'TARGET_NET_WORTH'
                    ? `目標 ${displayedSettings.targetNetWorth.toLocaleString()}G`
                    : `${displayedSettings.turnLimit}ターン制`}
                  <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
                </span>
              </summary>

              <div className="space-y-2 pt-2 mt-2 border-t border-slate-700/80">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                    onClick={() => updateSettings({ victoryMode: 'TARGET_NET_WORTH' })}
                    className={`py-1.5 px-2 rounded-lg border text-xs font-bold ${
                      displayedSettings.victoryMode === 'TARGET_NET_WORTH'
                        ? 'bg-amber-400 text-slate-950 border-white font-black'
                        : 'bg-[var(--bg-surface)] border-slate-700 text-slate-300'
                    }`}
                  >
                    目標資産→王城帰還
                  </button>
                  <button
                    type="button"
                    disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                    onClick={() => updateSettings({ victoryMode: 'TURN_LIMIT' })}
                    className={`py-1.5 px-2 rounded-lg border text-xs font-bold ${
                      displayedSettings.victoryMode === 'TURN_LIMIT'
                        ? 'bg-amber-400 text-slate-950 border-white font-black'
                        : 'bg-[var(--bg-surface)] border-slate-700 text-slate-300'
                    }`}
                  >
                    規定ターン総資産1位
                  </button>
                </div>

                {displayedSettings.victoryMode === 'TARGET_NET_WORTH' ? (
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['QUICK', '超短期', 8000],
                        ['SHORT', '短期', currentMap.recommendedTargetWorth.SHORT],
                        ['STANDARD', '標準', currentMap.recommendedTargetWorth.STANDARD],
                        ['LONG', '長期', currentMap.recommendedTargetWorth.LONG],
                      ] as const
                    ).map(([k, label, val]) => (
                      <button
                        key={k}
                        type="button"
                        disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                        onClick={() => updateSettings({ targetNetWorth: val })}
                        className={`py-1 px-1 rounded-lg border text-[11px] font-bold leading-tight tabular-nums ${
                          displayedSettings.targetNetWorth === val
                            ? 'bg-sky-500 text-slate-950 border-white font-black'
                            : 'bg-[var(--bg-surface)] border-slate-700 text-slate-300'
                        }`}
                      >
                        <div>{label}</div>
                        <div className="text-[11px]">{val.toLocaleString()}G</div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-1">
                    {[15, 30, 50, 80].map((t) => (
                      <button
                        key={t}
                        type="button"
                        disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                        onClick={() => updateSettings({ turnLimit: t })}
                        className={`py-1.5 rounded-lg border text-xs font-bold tabular-nums ${
                          displayedSettings.turnLimit === t
                            ? 'bg-sky-500 text-slate-950 border-white font-black'
                            : 'bg-[var(--bg-surface)] border-slate-700 text-slate-300'
                        }`}
                      >
                        {t}ターン
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <label className="flex items-center gap-1.5 bg-[var(--bg-surface)] border border-slate-700 rounded-lg px-2 py-1.5">
                    <span className="font-bold text-slate-300 shrink-0">破産</span>
                    <select
                      disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                      value={displayedSettings.bankruptcyMode}
                      onChange={(e) =>
                        updateSettings({
                          bankruptcyMode: e.target.value as LobbySettings['bankruptcyMode'],
                        })
                      }
                      className="w-full bg-transparent text-white font-bold focus:outline-none"
                    >
                      <option value="REVIVE" className="bg-slate-900">銀行から再起</option>
                      <option value="ELIMINATE" className="bg-slate-900">破産で即脱落</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-1.5 bg-[var(--bg-surface)] border border-slate-700 rounded-lg px-2 py-1.5">
                    <span className="font-bold text-slate-300 shrink-0">制限</span>
                    <select
                      disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                      value={displayedSettings.turnTimerSeconds}
                      onChange={(e) =>
                        updateSettings({
                          turnTimerSeconds: Number(e.target.value) as 0 | 30 | 60,
                        })
                      }
                      className="w-full bg-transparent text-white font-bold focus:outline-none"
                    >
                      <option value={0} className="bg-slate-900">制限なし</option>
                      <option value={30} className="bg-slate-900">30秒</option>
                      <option value={60} className="bg-slate-900">60秒</option>
                    </select>
                  </label>
                </div>
              </div>
            </details>

            {/* 開始アクション（常に下部固定表示） */}
            <div className="shrink-0">
              {tab === 'LOCAL' && (
                <button
                  type="button"
                  onClick={() => onStartLocal(settings, slots)}
                  className="dq-cmd font-dq w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-slate-950 font-black text-base shadow-lg border-2 border-white flex items-center justify-center gap-2 transition active:scale-95"
                >
                  <Play className="w-5 h-5" />
                  ぼうけんに出発！
                </button>
              )}

              {tab === 'HOST' && !roomStatus && (
                <button
                  type="button"
                  onClick={() => onCreateOnlineRoom(settings, slots)}
                  className="dq-cmd font-dq w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-indigo-400 hover:brightness-110 text-slate-950 font-black text-base shadow-lg border-2 border-white flex items-center justify-center gap-2 transition"
                >
                  <Wifi className="w-5 h-5" />
                  オンライン部屋を作成する
                </button>
              )}

              {tab === 'HOST' && roomStatus?.mode === 'HOST' && (
                <button
                  type="button"
                  onClick={onStartOnlineGame}
                  className="dq-cmd font-dq w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 font-black text-base shadow-lg border-2 border-white flex items-center justify-center gap-2 transition"
                >
                  <Play className="w-5 h-5" />
                  このメンバーで冒険開始！
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
