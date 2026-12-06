import React, { useState } from 'react';
import { Copy, Play, RotateCcw, Users, Wifi, Zap } from 'lucide-react';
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
    <div className="min-h-screen bg-gradient-to-b from-sky-900 via-emerald-950 to-slate-950 text-slate-100 p-3 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* ヘッダー（王道RPG看板ウィンドウ） */}
        <div className="dq-window rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-dq inline-flex items-center gap-2 px-3 py-0.5 rounded bg-amber-400/20 border border-amber-400/60 text-amber-300 text-xs font-black mb-1">
              🎲 4人オンライン対戦 × 株式投資 × 王道RPGバトル
            </div>
            <h1 className="font-dq text-2xl sm:text-3xl font-black text-amber-300 tracking-wide">
              イタダキ・クロニクル
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              お店を買い、株を育て、レベルを上げてライバルたちと競い合おう！
            </p>
          </div>
          <div className="flex gap-1.5 bg-slate-900 p-1 rounded-xl border border-white/30 self-start">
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
                className={`font-dq px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-amber-400 text-slate-950 font-black shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab === t.id ? `▶ ${t.label}` : t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ⚡ 1タップ 10分サクッと遊ぶクイック開始バナー */}
        {!roomStatus && tab === 'LOCAL' && (
          <div className="dq-window-gold rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-dq inline-flex items-center gap-1.5 text-xs font-black text-amber-300">
                <Zap className="w-4 h-4 fill-amber-300" />
                迷ったらこれ！ 気軽に1プレイ
              </div>
              <div className="font-dq text-sm sm:text-base font-black text-white">
                入門「シンプル・リング」× 目標8,000G × 2倍速テンポで即対戦！
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const quickSettings: LobbySettings = {
                  ...settings,
                  mapId: 'simple_ring',
                  victoryMode: 'TARGET_NET_WORTH',
                  targetNetWorth: 8000,
                  bankruptcyMode: 'REVIVE',
                };
                if (onQuickStart) onQuickStart(quickSettings, slots);
                else onStartLocal(quickSettings, slots);
              }}
              className="dq-cmd font-dq shrink-0 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-slate-950 font-black text-sm shadow-lg border-2 border-white flex items-center justify-center gap-1.5 transition active:scale-95"
            >
              <Zap className="w-4 h-4 fill-slate-950" />
              サクッと10分で今すぐ遊ぶ！
            </button>
          </div>
        )}

        {/* 前回ホストスナップショット復旧バナー */}
        {savedSnapshot && !roomStatus && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="text-xs sm:text-sm">
              <span className="font-black text-amber-900">💾 前回の試合データが見つかりました</span>
              <span className="text-amber-800 ml-2">
                （{savedSnapshot.mapName} / Turn {savedSnapshot.turn}）
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onResumeSnapshot(savedSnapshot, false)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> ローカルで再開
              </button>
              <button
                type="button"
                onClick={() => onResumeSnapshot(savedSnapshot, true)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <Wifi className="w-3.5 h-3.5" /> 部屋を再発行して再開
              </button>
              <button
                type="button"
                onClick={onDiscardSnapshot}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-800 text-xs font-bold"
              >
                削除
              </button>
            </div>
          </div>
        )}

        {/* オンライン接続状態表示 */}
        {roomStatus && (
          <div className="bg-indigo-900 text-white rounded-2xl p-4 shadow-lg space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wifi className="w-5 h-5 text-sky-300" />
                <span className="font-black text-base">
                  {roomStatus.mode === 'HOST' ? 'ホスト部屋 待機中' : 'オンライン部屋 接続中'}
                </span>
                {roomStatus.roomId && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-white/15 font-mono font-bold text-sm">
                    ID: {roomStatus.roomId}
                  </span>
                )}
              </div>
              {roomStatus.mode === 'HOST' && inviteUrl && (
                <button
                  type="button"
                  onClick={copyInvite}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'コピーしました！' : '招待URLをコピー'}
                </button>
              )}
            </div>
            {roomStatus.errorMessage && (
              <div className="bg-rose-500/30 border border-rose-300 rounded-xl px-3 py-2 text-xs font-bold">
                ⚠️ {roomStatus.errorMessage}
              </div>
            )}
            {roomStatus.mode === 'HOST' && !roomStatus.errorMessage && (
              <div className="text-xs text-sky-100 font-bold flex flex-wrap items-center gap-2">
                <span>
                  参加中の人間プレイヤー:{' '}
                  {displayedMembers.filter((m, idx) => idx === 0 || (!m.isCpu && Boolean(m.peerId))).length} / 4人（残りCPU自動補完）
                </span>
                {roomStatus.connectionState === 'CONNECTING' && (
                  <span className="text-amber-300">・サーバー接続中…</span>
                )}
              </div>
            )}
            {roomStatus.mode === 'CLIENT' && !roomStatus.errorMessage && (
              <div className="text-xs text-sky-100 font-bold">
                {roomStatus.myPlayerId
                  ? `✅ 接続完了！あなたの枠: ${roomStatus.myPlayerId.toUpperCase()}（ホストの開始待ち）`
                  : '⏳ 部屋へ参加リクエスト送信中…'}
              </div>
            )}
          </div>
        )}

        {/* メイン設定エリア */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 左：キャラクター＆職業選択（スロット0＝自分） */}
          <div className="lg:col-span-7 dq-window rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-white/25 pb-2">
              <h2 className="font-dq font-black text-amber-300 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-300" />
                あなたのキャラクター & 初期職業
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block">
                <span className="text-xs font-bold text-slate-300">プレイヤー名</span>
                <input
                  type="text"
                  maxLength={MAX_PLAYER_NAME_LENGTH}
                  value={mySlot.name}
                  onChange={(e) =>
                    updateSlot(mySlotIdx, { name: e.target.value.slice(0, MAX_PLAYER_NAME_LENGTH) })
                  }
                  disabled={isProfileReadOnly}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-white/40 bg-slate-900 text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </label>
              <div>
                <span className="text-xs font-bold text-slate-300">初期職業・基本7職（見た目も変化！）</span>
                <div className="mt-1 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {BASIC_JOBS.map((jid) => {
                    const j = JOBS[jid];
                    const active = mySlot.jobId === jid;
                    return (
                      <button
                        key={jid}
                        type="button"
                        disabled={isProfileReadOnly}
                        onClick={() => updateSlot(mySlotIdx, { jobId: jid })}
                        className={`dq-cmd px-2 py-1.5 rounded-xl border text-left text-xs transition ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-white font-black'
                            : 'bg-slate-900 hover:bg-slate-800 border-white/30 font-bold text-slate-200'
                        }`}
                      >
                        <div className="font-dq truncate">
                          {active ? '▶ ' : ''}
                          {j.name}
                        </div>
                        <div className={`text-[9px] truncate ${active ? 'text-slate-800' : 'text-slate-400'}`}>
                          {j.passiveName}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 全キャラクター ドット絵グリッド（職業連動・重複不可） */}
            <div>
              <div className="text-xs font-bold text-slate-300 mb-1.5">
                キャラクター（{CHARACTERS.length}体から選択・職業でドット絵衣装が変化！）
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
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
                      className={`relative flex flex-col items-center p-1.5 rounded-xl border-2 transition ${
                        selected
                          ? 'border-amber-400 bg-amber-400/20 scale-105 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                          : taken
                            ? 'border-slate-700 bg-slate-900 opacity-40 cursor-not-allowed'
                            : 'border-white/30 bg-slate-900 hover:border-sky-300'
                      }`}
                    >
                      <CharPortrait
                        characterId={c.id}
                        jobId={mySlot.jobId}
                        playerColor={PLAYER_COLORS[mySlotIdx % PLAYER_COLORS.length]}
                        size="sm"
                      />
                      <span className="font-dq text-[10px] font-black mt-1 truncate w-full text-center text-white">
                        {c.name}
                      </span>
                      {taken && (
                        <span className="font-dq absolute top-0.5 right-0.5 px-1 rounded bg-slate-950 border border-white/60 text-amber-300 text-[8px] font-black">
                          P{usedByIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 bg-slate-900 rounded-xl p-2.5 text-xs border border-white/35 flex items-center gap-3">
                <CharPortrait
                  characterId={mySlot.characterId}
                  jobId={mySlot.jobId}
                  playerColor={PLAYER_COLORS[mySlotIdx % PLAYER_COLORS.length]}
                  animated
                  size="md"
                />
                <div>
                  <div className="font-dq font-black text-sm text-amber-300">
                    {CHARACTERS.find((c) => c.id === mySlot.characterId)?.name}
                    <span className="ml-2 text-xs font-bold text-sky-300">
                      [{JOBS[mySlot.jobId].name}] {CHARACTERS.find((c) => c.id === mySlot.characterId)?.subtitle}
                    </span>
                  </div>
                  <p className="text-slate-300 mt-0.5">
                    {CHARACTERS.find((c) => c.id === mySlot.characterId)?.description}
                  </p>
                </div>
              </div>
            </div>

            {/* 参加メンバー4枠（CPUキャラ自由選択＆重複不可） */}
            {(tab !== 'JOIN' || roomStatus?.mode === 'CLIENT') && (
              <div>
                <div className="text-xs font-bold text-slate-300 mb-1.5">
                  対戦メンバー（4人・CPUキャラも変更可能）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
                        className="p-2.5 rounded-xl border border-white/35 bg-slate-900 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2">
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
                              className="w-full font-black text-white bg-transparent border-b border-transparent focus:border-amber-400 focus:outline-none truncate"
                            />
                            <div className="text-[10px] font-bold text-sky-300">
                              {m.isCpu ? `🤖 CPU (${JOBS[m.jobId].name})` : '🌐 オンライン参加'}
                            </div>
                          </div>
                        </div>

                        {m.isCpu && (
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
                            className="w-full rounded-lg border border-white/30 bg-slate-950 px-2 py-1 text-[11px] font-black text-white"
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
                        )}

                        {m.isCpu && (
                          <div className="grid grid-cols-2 gap-1">
                            <select
                              disabled={Boolean(roomStatus?.mode === 'CLIENT')}
                              value={m.cpuDifficulty}
                              onChange={(e) =>
                                updateSlot(idx, {
                                  cpuDifficulty: e.target.value as CpuDifficulty,
                                })
                              }
                              className="rounded-lg border border-white/30 bg-slate-950 text-white px-1.5 py-1 text-[11px] font-bold"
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
                              className="rounded-lg border border-white/30 bg-slate-950 text-white px-1.5 py-1 text-[11px] font-bold"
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
                          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 cursor-pointer">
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

          {/* 右：マップ・ルール設定＆開始ボタン */}
          <div className="lg:col-span-5 dq-window rounded-2xl p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h2 className="font-dq font-black text-amber-300 border-b border-white/25 pb-2">
                🗺 マップ & ルール設定
              </h2>

              {tab === 'JOIN' && !roomStatus && (
                <div className="bg-slate-900 border border-sky-400/70 rounded-xl p-3 space-y-2">
                  <label className="block text-xs font-bold text-sky-200">
                    ホストから共有されたルームID
                  </label>
                  <input
                    type="text"
                    placeholder="例: ITK-7K2M"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-sky-400 bg-slate-950 text-white font-mono font-bold text-sm"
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
                    className="font-dq w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black text-sm shadow"
                  >
                    ▶ この部屋に参加する
                  </button>
                </div>
              )}

              {/* マップ選択（全9マップ） */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-300">収録マップ（{MAPS.length}種）</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-72 overflow-y-auto pr-1">
                  {MAPS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                      onClick={() => handleMapChange(m.id)}
                      className={`w-full text-left p-2.5 rounded-xl border-2 transition ${
                        displayedSettings.mapId === m.id
                          ? 'border-amber-400 bg-amber-400/15'
                          : 'border-white/25 bg-slate-900 hover:border-sky-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-dq font-black text-sm text-white">
                          {displayedSettings.mapId === m.id ? '▶ ' : ''}
                          {m.name}
                        </span>
                        <span
                          className={`font-dq text-[10px] font-black px-2 py-0.5 rounded-full border shrink-0 ${
                            m.difficulty === '入門'
                              ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400'
                              : 'bg-slate-800 text-slate-200 border-white/40'
                          }`}
                        >
                          {m.difficulty} / 1〜{m.diceMax}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        {m.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 勝利条件 */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                  onClick={() => updateSettings({ victoryMode: 'TARGET_NET_WORTH' })}
                  className={`font-dq p-2 rounded-xl border text-xs font-bold ${
                    displayedSettings.victoryMode === 'TARGET_NET_WORTH'
                      ? 'bg-amber-400 text-slate-950 border-white font-black'
                      : 'bg-slate-900 border-white/25 text-slate-300'
                  }`}
                >
                  目標資産→王城帰還
                </button>
                <button
                  type="button"
                  disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                  onClick={() => updateSettings({ victoryMode: 'TURN_LIMIT' })}
                  className={`font-dq p-2 rounded-xl border text-xs font-bold ${
                    displayedSettings.victoryMode === 'TURN_LIMIT'
                      ? 'bg-amber-400 text-slate-950 border-white font-black'
                      : 'bg-slate-900 border-white/25 text-slate-300'
                  }`}
                >
                  規定ターン総資産1位
                </button>
              </div>

              {displayedSettings.victoryMode === 'TARGET_NET_WORTH' ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      ['QUICK', '超短期', 8000],
                      ['SHORT', 'ショート', currentMap.recommendedTargetWorth.SHORT],
                      ['STANDARD', '標準', currentMap.recommendedTargetWorth.STANDARD],
                      ['LONG', 'ロング', currentMap.recommendedTargetWorth.LONG],
                    ] as const
                  ).map(([k, label, val]) => (
                    <button
                      key={k}
                      type="button"
                      disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                      onClick={() => updateSettings({ targetNetWorth: val })}
                      className={`font-dq p-1.5 rounded-xl border text-xs font-bold ${
                        displayedSettings.targetNetWorth === val
                          ? 'bg-sky-500 text-slate-950 border-white font-black'
                          : 'bg-slate-900 border-white/25 text-slate-300'
                      }`}
                    >
                      <div>{label}</div>
                      <div className="text-[10px]">{val.toLocaleString()}G</div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1.5">
                  {[15, 30, 50, 80].map((t) => (
                    <button
                      key={t}
                      type="button"
                      disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                      onClick={() => updateSettings({ turnLimit: t })}
                      className={`font-dq p-1.5 rounded-xl border text-xs font-bold ${
                        displayedSettings.turnLimit === t
                          ? 'bg-sky-500 text-slate-950 border-white font-black'
                          : 'bg-slate-900 border-white/25 text-slate-300'
                      }`}
                    >
                      {t} ターン
                    </button>
                  ))}
                </div>
              )}

              {/* 破産＆タイマー */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="block">
                  <span className="font-bold text-slate-300">破産時の扱い</span>
                  <select
                    disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                    value={displayedSettings.bankruptcyMode}
                    onChange={(e) =>
                      updateSettings({
                        bankruptcyMode: e.target.value as LobbySettings['bankruptcyMode'],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/30 bg-slate-900 text-white px-2 py-1.5 font-bold"
                  >
                    <option value="REVIVE">銀行から再起復帰</option>
                    <option value="ELIMINATE">破産で即脱落</option>
                  </select>
                </label>
                <label className="block">
                  <span className="font-bold text-slate-300">ターン制限時間</span>
                  <select
                    disabled={tab === 'JOIN' || roomStatus?.mode === 'CLIENT'}
                    value={displayedSettings.turnTimerSeconds}
                    onChange={(e) =>
                      updateSettings({
                        turnTimerSeconds: Number(e.target.value) as 0 | 30 | 60,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-white/30 bg-slate-900 text-white px-2 py-1.5 font-bold"
                  >
                    <option value={0}>制限なし</option>
                    <option value={30}>30秒</option>
                    <option value={60}>60秒</option>
                  </select>
                </label>
              </div>
            </div>

            {/* 開始アクション */}
            <div className="pt-2">
              {tab === 'LOCAL' && (
                <button
                  type="button"
                  onClick={() => onStartLocal(settings, slots)}
                  className="dq-cmd font-dq w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-slate-950 font-black text-base shadow-lg border-2 border-white flex items-center justify-center gap-2 transition active:scale-95"
                >
                  <Play className="w-5 h-5" />
                  ぼうけんに出発！
                </button>
              )}

              {tab === 'HOST' && !roomStatus && (
                <button
                  type="button"
                  onClick={() => onCreateOnlineRoom(settings, slots)}
                  className="dq-cmd font-dq w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-400 to-indigo-400 hover:brightness-110 text-slate-950 font-black text-base shadow-lg border-2 border-white flex items-center justify-center gap-2 transition"
                >
                  <Wifi className="w-5 h-5" />
                  オンライン部屋を作成する
                </button>
              )}

              {tab === 'HOST' && roomStatus?.mode === 'HOST' && (
                <button
                  type="button"
                  onClick={onStartOnlineGame}
                  className="dq-cmd font-dq w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 text-slate-950 font-black text-base shadow-lg border-2 border-white flex items-center justify-center gap-2 transition"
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
