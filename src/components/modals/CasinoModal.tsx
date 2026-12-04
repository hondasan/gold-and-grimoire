import React, { useEffect, useState } from 'react';
import { Eye, Flame, Sparkles, Trophy } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { GameAction, GameState } from '../../types/game';
import { CharPortrait } from '../CharPortrait';
import { MonsterPixelSprite } from '../PixelSprites';

interface CasinoModalProps {
  state: GameState;
  controlledPlayerIds: string[];
  onDispatch: (action: GameAction) => void;
}

const SLOT_SYMBOL_UI: Record<
  string,
  { icon: string; label: string; colorClass: string }
> = {
  SLIME: { icon: '🔵', label: 'スライム', colorClass: 'text-sky-300 border-sky-400/70' },
  SWORD: { icon: '⚔️', label: 'つるぎ', colorClass: 'text-slate-100 border-slate-300/70' },
  GEM: { icon: '💎', label: 'ほうせき', colorClass: 'text-emerald-300 border-emerald-400/70' },
  CROWN: { icon: '👑', label: 'おうかん', colorClass: 'text-amber-300 border-amber-400' },
  SEVEN: { icon: '7️⃣', label: '７７７', colorClass: 'text-rose-400 border-rose-400' },
};

const CARD_SUITS = ['♠', '♥', '♦', '♣'];
function formatPlayingCard(num: number | undefined): { label: string; suit: string; isRed: boolean } {
  if (!num) return { label: '?', suit: '★', isRed: false };
  const label = num === 1 ? 'A' : num === 11 ? 'J' : num === 12 ? 'Q' : num === 13 ? 'K' : String(num);
  const suit = CARD_SUITS[num % 4];
  return { label, suit, isRed: suit === '♥' || suit === '♦' };
}

const COIN_DROPS = [
  { left: '8%', delay: '0ms', sym: '🪙' },
  { left: '16%', delay: '180ms', sym: '✨' },
  { left: '25%', delay: '90ms', sym: '🪙' },
  { left: '34%', delay: '320ms', sym: '★' },
  { left: '44%', delay: '60ms', sym: '🪙' },
  { left: '53%', delay: '240ms', sym: '💎' },
  { left: '62%', delay: '140ms', sym: '🪙' },
  { left: '72%', delay: '360ms', sym: '✨' },
  { left: '81%', delay: '110ms', sym: '🪙' },
  { left: '90%', delay: '280ms', sym: '★' },
];

export const CasinoModal: React.FC<CasinoModalProps> = ({
  state,
  controlledPlayerIds,
  onDispatch,
}) => {
  const [selectedWager, setSelectedWager] = useState<number>(100);
  const [rouletteDeg, setRouletteDeg] = useState<number>(0);
  const [raceRunning, setRaceRunning] = useState<boolean>(false);
  const [slotStoppedCount, setSlotStoppedCount] = useState<number>(3);
  const [animFinished, setAnimFinished] = useState<boolean>(true);

  const casino = state.phase === 'CASINO' ? state.casino : null;
  const current = state.players[state.currentPlayerIndex];
  const isMyTurn = Boolean(current && controlledPlayerIds.includes(current.id));
  const roundKey = `${casino?.gameType ?? ''}_${casino?.step ?? ''}_${casino?.roundNonce ?? 0}`;

  useEffect(() => {
    if (!casino) return;

    if (casino.step === 'PLAYING' && (casino.roundNonce ?? 0) <= 1) {
      setRouletteDeg(0);
      setRaceRunning(false);
      setSlotStoppedCount(3);
      setAnimFinished(true);
      return;
    }

    if (casino.gameType === 'HIGH_LOW') {
      soundEngine.playCursor();
      setAnimFinished(true);
      return;
    }

    if (casino.gameType === 'ROULETTE' && casino.step === 'RESULT') {
      setAnimFinished(false);
      soundEngine.playCasinoSpin();
      const targetAngle =
        casino.winningOption === 'RED'
          ? 15
          : casino.winningOption === 'BLUE'
            ? 45
            : 165;
      const baseTurns = 1440 + (casino.roundNonce ?? 1) * 360;
      const t1 = window.setTimeout(() => setRouletteDeg(baseTurns + targetAngle), 40);
      const t2 = window.setTimeout(() => {
        setAnimFinished(true);
        if (casino.prizeWon > 0) soundEngine.playCasinoWin(casino.prizeWon >= casino.wager * 4);
      }, 1150);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    if (casino.gameType === 'MONSTER_RACE' && casino.step === 'RESULT') {
      setAnimFinished(false);
      setRaceRunning(false);
      soundEngine.playCasinoSpin();
      const t1 = window.setTimeout(() => setRaceRunning(true), 60);
      const t2 = window.setTimeout(() => {
        setAnimFinished(true);
        if (casino.prizeWon > 0) soundEngine.playCasinoWin(casino.prizeWon >= casino.wager * 4);
      }, 1100);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    if (casino.gameType === 'SLIME_SLOT' && casino.step === 'RESULT') {
      setAnimFinished(false);
      setSlotStoppedCount(0);
      soundEngine.playCasinoSpin();
      const t1 = window.setTimeout(() => {
        setSlotStoppedCount(1);
        soundEngine.playSlotStop(0);
      }, 360);
      const t2 = window.setTimeout(() => {
        setSlotStoppedCount(2);
        soundEngine.playSlotStop(1);
      }, 720);
      const t3 = window.setTimeout(() => {
        setSlotStoppedCount(3);
        soundEngine.playSlotStop(2);
        setAnimFinished(true);
        if (casino.prizeWon > 0) soundEngine.playCasinoWin(casino.prizeWon >= casino.wager * 5);
      }, 1080);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
      };
    }
  }, [roundKey]);

  if (!casino || !current) return null;

  const actualWager = Math.max(50, Math.min(selectedWager, current.cash));
  const showWinShower = animFinished && casino.step === 'RESULT' && casino.prizeWon > 0;

  // 12分割ルーレット円盤（0..11: 偶数=RED, 奇数(1,3,7,9)=BLUE, 5,11=GOLD）
  const rouletteSegments = Array.from({ length: 12 }).map((_, i) => {
    const startAngle = (i * 30 - 90) * (Math.PI / 180);
    const endAngle = ((i + 1) * 30 - 90) * (Math.PI / 180);
    const x1 = 70 + 64 * Math.cos(startAngle);
    const y1 = 70 + 64 * Math.sin(startAngle);
    const x2 = 70 + 64 * Math.cos(endAngle);
    const y2 = 70 + 64 * Math.sin(endAngle);
    const kind = i === 5 || i === 11 ? 'GOLD' : i % 2 === 0 ? 'RED' : 'BLUE';
    const fill = kind === 'GOLD' ? '#facc15' : kind === 'RED' ? '#e11d48' : '#0284c7';
    return (
      <path
        key={i}
        d={`M 70 70 L ${x1} ${y1} A 64 64 0 0 1 ${x2} ${y2} Z`}
        fill={fill}
        stroke="#0f172a"
        strokeWidth={1.8}
      />
    );
  });

  const raceRunners = [
    { id: 'SLIME', name: 'ゼリー号', mult: '2倍', sprite: 'm_slime_knight', fallbackPct: 72 },
    { id: 'WOLF', name: 'フェンリル号', mult: '3倍', sprite: 'm_wild_wolf', fallbackPct: 64 },
    { id: 'WYVERN', name: 'ワイバーン号', mult: '4倍', sprite: 'm_thunder_wyvern', fallbackPct: 56 },
    { id: 'DRAGON', name: 'ドラゴン号', mult: '8倍', sprite: 'm_ancient_dragon', fallbackPct: 48 },
  ];

  const cardInfo = formatPlayingCard(casino.nextCard ?? casino.currentCard);
  const prevCardInfo = formatPlayingCard(casino.currentCard);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="dq-window-gold relative rounded-2xl max-w-lg w-full p-4 sm:p-5 space-y-3.5 max-h-[94vh] overflow-y-auto overflow-x-hidden">
        {/* 大当たりコインシャワー */}
        {showWinShower && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
            {COIN_DROPS.map((d, i) => (
              <span
                key={i}
                style={{ left: d.left, animationDelay: d.delay }}
                className="absolute -top-4 text-xl animate-dq-coin-rain drop-shadow"
              >
                {d.sym}
              </span>
            ))}
          </div>
        )}

        {/* ヘッダー（挑戦者＆他プレイヤー観戦ステータス） */}
        <div className="relative z-10 flex items-center justify-between gap-2 border-b border-white/25 pb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <CharPortrait
              characterId={current.characterId}
              jobId={current.jobId}
              playerColor={current.color}
              size="sm"
              animated
              className="rounded-lg border border-amber-300 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-dq text-[11px] font-black text-amber-300 flex items-center gap-1.5">
                <span>🎰 ラッキーカジノ</span>
                {current.jobId === 'GADABOUT' && (
                  <span className="px-1.5 py-0.2 rounded bg-pink-600/80 text-white text-[9px]">
                    遊び人 払戻1.3倍!
                  </span>
                )}
              </div>
              <div className="font-dq text-sm sm:text-base font-black text-white truncate">
                {current.name}（所持 {current.cash.toLocaleString()}G）
              </div>
            </div>
          </div>

          {!isMyTurn && (
            <span className="font-dq shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/90 border border-rose-400 text-rose-200 text-[11px] font-black animate-pulse">
              <Eye className="w-3.5 h-3.5" />
              観戦中
            </span>
          )}
        </div>

        {/* 1. ゲーム選択（SELECT_GAME） */}
        {casino.step === 'SELECT_GAME' ? (
          <div className="relative z-10 space-y-3">
            <p className="font-dq text-xs text-sky-200 text-center">
              {isMyTurn ? casino.message : `👁 ${current.name} が ゲームを えらんでいます…`}
            </p>

            {isMyTurn && (
              <>
                <div className="bg-slate-900 border border-amber-400/50 rounded-xl p-2.5 space-y-1.5">
                  <div className="font-dq text-[11px] text-amber-200 font-bold text-center">
                    🪙 かけ金（チップ）を えらぶ：
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[50, 100, 200, 300].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        disabled={current.cash < amt}
                        onClick={() => setSelectedWager(amt)}
                        className={`font-dq py-1.5 rounded-lg border text-xs font-black transition ${
                          selectedWager === amt
                            ? 'bg-amber-400 text-slate-950 border-white shadow'
                            : 'bg-slate-950 text-amber-200 border-amber-500/40 disabled:opacity-35'
                        }`}
                      >
                        {amt}G
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      ['HIGH_LOW', '🃏 ハイ＆ロー', '3連勝で最大5.8倍！'],
                      ['ROULETTE', '🎡 魔導ルーレット', '紅/蒼2倍・黄金5倍！'],
                      ['MONSTER_RACE', '🐉 モンスターレース', 'ドラゴン1着で8倍！'],
                      ['SLIME_SLOT', '🎰 スライムスロット', '777揃いで夢の10倍！'],
                    ] as const
                  ).map(([gt, title, desc]) => (
                    <button
                      key={gt}
                      type="button"
                      disabled={current.cash < 50}
                      onClick={() =>
                        onDispatch({
                          type: 'CASINO_SELECT_GAME',
                          playerId: current.id,
                          gameType: gt,
                          wager: actualWager,
                        })
                      }
                      className="dq-cmd font-dq p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border-2 border-amber-400/70 text-left space-y-0.5 transition"
                    >
                      <div className="font-black text-sm text-amber-300 flex items-center justify-between">
                        <span>
                          <span className="dq-cursor">▶</span> {title}
                        </span>
                        <span className="text-[11px] text-white">{actualWager}G</span>
                      </div>
                      <div className="text-[11px] text-slate-300 pl-4">{desc}</div>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onDispatch({ type: 'CASINO_SKIP', playerId: current.id })}
                  className="dq-cmd font-dq w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/40 text-xs font-bold"
                >
                  ▶ あそばずに でる
                </button>
              </>
            )}
          </div>
        ) : (
          /* 2. ライブ演出ステージ（PLAYING & RESULT 共通・観戦者にも完全表示！） */
          <div className="relative z-10 space-y-3">
            {/* ライブ実況メッセージ */}
            <div className="bg-slate-900 border border-white/30 rounded-xl px-3 py-2 text-center space-y-1">
              <div className="font-dq text-xs sm:text-sm font-black text-amber-200">
                {animFinished
                  ? casino.message
                  : casino.gameType === 'ROULETTE'
                    ? '🎡 ルーレットが 高速回転している…！'
                    : casino.gameType === 'MONSTER_RACE'
                      ? '🐉 モンスターたちが いっせいに スタート！！'
                      : casino.gameType === 'SLIME_SLOT'
                        ? '🎰 スロットリール 回転中…！'
                        : casino.message}
              </div>
              {animFinished && casino.bonusLootName && (
                <div className="font-dq text-[11px] text-yellow-300 font-black animate-pulse">
                  🎁 {casino.bonusLootName}
                </div>
              )}
            </div>

            {/* A) ハイ＆ロー：3Dめくりカード＆連勝炎オーラ */}
            {casino.gameType === 'HIGH_LOW' && (
              <div
                className={`rounded-xl border-2 p-4 flex flex-col items-center gap-3 relative overflow-hidden ${
                  (casino.streak ?? 0) >= 2
                    ? 'bg-gradient-to-b from-rose-950/90 to-slate-950 border-amber-400'
                    : 'bg-slate-900 border-white/35'
                }`}
              >
                <div className="flex items-center gap-2 font-dq text-xs">
                  <span className="px-2.5 py-0.5 rounded bg-slate-950 border border-amber-400/60 text-amber-300 font-black">
                    賭け {casino.wager}G
                  </span>
                  {(casino.streak ?? 0) > 0 && (
                    <span className="px-2.5 py-0.5 rounded bg-rose-600 text-white font-black inline-flex items-center gap-1 animate-pulse">
                      <Flame className="w-3.5 h-3.5" />
                      {casino.streak}連勝中！（配当 {casino.accumulatedPrize}G）
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center gap-4">
                  {/* めくられたカード */}
                  <div
                    key={`card_${casino.roundNonce ?? 0}_${cardInfo.label}`}
                    className="animate-dq-card-flip w-24 h-32 rounded-xl bg-gradient-to-br from-white to-slate-100 border-4 border-amber-300 shadow-2xl flex flex-col items-center justify-center relative"
                  >
                    <span
                      className={`absolute top-1.5 left-2 font-black text-sm ${
                        cardInfo.isRed ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {cardInfo.suit}
                    </span>
                    <span
                      className={`font-dq font-black text-4xl ${
                        cardInfo.isRed ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {cardInfo.label}
                    </span>
                    <span
                      className={`absolute bottom-1.5 right-2 font-black text-sm ${
                        cardInfo.isRed ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {cardInfo.suit}
                    </span>
                  </div>

                  {casino.step === 'PLAYING' && (
                    <div className="w-24 h-32 rounded-xl bg-gradient-to-br from-indigo-900 to-purple-950 border-4 border-amber-400/70 shadow-xl flex flex-col items-center justify-center">
                      <Sparkles className="w-7 h-7 text-amber-300 animate-pulse" />
                      <span className="font-dq text-xs text-amber-200 font-black mt-1">
                        NEXT?
                      </span>
                    </div>
                  )}
                </div>

                {casino.step === 'RESULT' && prevCardInfo.label !== cardInfo.label && (
                  <div className="font-dq text-[11px] text-slate-300">
                    前のカード: {prevCardInfo.label} → 今回: {cardInfo.label}
                  </div>
                )}
              </div>
            )}

            {/* B) 魔導ルーレット：12分割SVG回転盤 */}
            {casino.gameType === 'ROULETTE' && (
              <div className="rounded-xl border-2 border-white/35 bg-slate-900 p-4 flex flex-col items-center gap-3">
                <div className="relative flex items-center justify-center">
                  {/* 上部ピン指針 */}
                  <div className="absolute -top-3 z-20 w-0 h-0 border-l-[9px] border-r-[9px] border-t-[16px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
                  <svg
                    width={140}
                    height={140}
                    viewBox="0 0 140 140"
                    style={{
                      transform: `rotate(${rouletteDeg}deg)`,
                      transition: 'transform 1.1s cubic-bezier(0.12, 0.85, 0.2, 1)',
                    }}
                    className="drop-shadow-[0_0_18px_rgba(251,191,36,0.35)]"
                  >
                    {rouletteSegments}
                    <circle cx={70} cy={70} r={16} fill="#070b14" stroke="#facc15" strokeWidth={3} />
                    <circle cx={70} cy={70} r={6} fill="#facc15" />
                  </svg>
                </div>

                {casino.chosenOption && (
                  <div className="font-dq text-xs flex items-center gap-3">
                    <span className="text-slate-300">
                      予想: <strong className="text-white">{casino.chosenOption}</strong>
                    </span>
                    {animFinished && casino.winningOption && (
                      <span
                        className={`px-2 py-0.5 rounded font-black ${
                          casino.chosenOption === casino.winningOption
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-rose-700 text-white'
                        }`}
                      >
                        結果: {casino.winningOption}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* C) モンスターレース：4レーン疾走トラック */}
            {casino.gameType === 'MONSTER_RACE' && (
              <div className="rounded-xl border-2 border-white/35 bg-gradient-to-r from-emerald-950/90 to-slate-900 p-3 space-y-2 relative">
                {raceRunners.map((r, idx) => {
                  const isWinner = casino.winningOption === r.id;
                  const isPicked = casino.chosenOption === r.id;
                  const posPct =
                    casino.step === 'PLAYING'
                      ? 6
                      : !raceRunning
                        ? 6
                        : isWinner
                          ? 86
                          : r.fallbackPct - ((idx * 7 + (casino.roundNonce ?? 0) * 5) % 14);
                  return (
                    <div
                      key={r.id}
                      className={`relative h-11 rounded-lg border px-2 flex items-center overflow-hidden ${
                        isPicked
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-white/20 bg-slate-950/70'
                      }`}
                    >
                      <div className="font-dq text-[10px] font-black text-slate-200 z-10 w-24 shrink-0">
                        {r.name}
                        <span className="ml-1 text-amber-300">{r.mult}</span>
                      </div>
                      <div className="relative flex-1 h-full flex items-center">
                        {/* ゴールライン */}
                        <div className="absolute right-3 inset-y-0 w-1 bg-amber-300/60" />
                        <div
                          style={{
                            left: `${posPct}%`,
                            transition: 'left 1s cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                          className="absolute -translate-x-1/2 flex items-center gap-0.5"
                        >
                          <MonsterPixelSprite monsterId={r.sprite} size={32} />
                          {animFinished && casino.step === 'RESULT' && isWinner && (
                            <Trophy className="w-4 h-4 text-yellow-300 animate-bounce" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* D) スライムスロット：3リール時間差停止筐体 */}
            {casino.gameType === 'SLIME_SLOT' && (
              <div className="rounded-xl border-2 border-amber-400/80 bg-gradient-to-b from-indigo-950 to-slate-950 p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2.5">
                  {(casino.slotReels ?? ['SLIME', 'SWORD', 'GEM']).map((symId, idx) => {
                    const isStopped = casino.step === 'PLAYING' || idx < slotStoppedCount;
                    const sym = SLOT_SYMBOL_UI[symId] ?? SLOT_SYMBOL_UI.SLIME;
                    return (
                      <div
                        key={idx}
                        className={`h-24 rounded-xl bg-slate-900 border-2 flex flex-col items-center justify-center overflow-hidden shadow-inner ${
                          isStopped ? sym.colorClass : 'border-amber-300/60'
                        }`}
                      >
                        {isStopped ? (
                          <div className="animate-pop-bounce flex flex-col items-center">
                            <span className="text-3xl sm:text-4xl">{sym.icon}</span>
                            <span className="font-dq text-[11px] font-black mt-1">
                              {sym.label}
                            </span>
                          </div>
                        ) : (
                          <div className="animate-dq-slot-spin flex flex-col items-center opacity-85">
                            <span className="text-3xl">🎰</span>
                            <span className="font-dq text-[10px] text-amber-300 font-black">
                              SPIN
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {animFinished && casino.slotMatchLabel && (
                  <div className="font-dq text-center text-sm font-black text-amber-300">
                    {casino.slotMatchLabel}
                  </div>
                )}
              </div>
            )}

            {/* 操作ボタン（観戦中は観戦表示のみ、当人のみ操作可能） */}
            {!isMyTurn ? (
              <div className="font-dq text-center py-2 text-xs text-sky-200 font-bold">
                👁 {current.name} の カジノけっかを かんせんしています…
              </div>
            ) : casino.step === 'PLAYING' ? (
              <div className="space-y-2">
                {casino.gameType === 'HIGH_LOW' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onDispatch({
                            type: 'CASINO_PLAY_STEP',
                            playerId: current.id,
                            choice: 'HIGH',
                          })
                        }
                        className="dq-cmd font-dq py-3 rounded-xl bg-rose-700 hover:bg-rose-600 border-2 border-rose-300 font-black text-sm"
                      >
                        ▶ ⬆️ HIGH (大)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onDispatch({
                            type: 'CASINO_PLAY_STEP',
                            playerId: current.id,
                            choice: 'LOW',
                          })
                        }
                        className="dq-cmd font-dq py-3 rounded-xl bg-sky-700 hover:bg-sky-600 border-2 border-sky-300 font-black text-sm"
                      >
                        ▶ ⬇️ LOW (小)
                      </button>
                    </div>
                    {(casino.streak ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onDispatch({ type: 'CASINO_CASH_OUT', playerId: current.id })
                        }
                        className="dq-cmd font-dq w-full py-2.5 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 border-2 border-white font-black text-xs"
                      >
                        ▶ ここで かくていして うけとる ({casino.accumulatedPrize}G)
                      </button>
                    )}
                  </>
                )}

                {casino.gameType === 'ROULETTE' && (
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      ['RED', '紅 (2倍)', 'bg-rose-700 border-rose-300'],
                      ['BLUE', '蒼 (2倍)', 'bg-sky-700 border-sky-300'],
                      ['GOLD', '黄金 (5倍)', 'bg-amber-400 border-white text-slate-950'],
                    ].map(([ch, label, cls]) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() =>
                          onDispatch({
                            type: 'CASINO_PLAY_STEP',
                            playerId: current.id,
                            choice: ch,
                          })
                        }
                        className={`dq-cmd font-dq py-3 rounded-xl border-2 ${cls} font-black text-xs`}
                      >
                        ▶ {label}
                      </button>
                    ))}
                  </div>
                )}

                {casino.gameType === 'MONSTER_RACE' && (
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['SLIME', 'ゼリー号 (2倍)'],
                      ['WOLF', 'フェンリル号 (3倍)'],
                      ['WYVERN', 'ワイバーン号 (4倍)'],
                      ['DRAGON', 'ドラゴン号 (8倍)'],
                    ].map(([ch, label]) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() =>
                          onDispatch({
                            type: 'CASINO_PLAY_STEP',
                            playerId: current.id,
                            choice: ch,
                          })
                        }
                        className="dq-cmd font-dq py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 border-2 border-indigo-300 font-bold text-xs"
                      >
                        ▶ {label}
                      </button>
                    ))}
                  </div>
                )}

                {casino.gameType === 'SLIME_SLOT' && (
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({
                        type: 'CASINO_PLAY_STEP',
                        playerId: current.id,
                        choice: 'SPIN',
                      })
                    }
                    className="dq-cmd font-dq w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-slate-950 border-2 border-white font-black text-base shadow-lg"
                  >
                    ▶ 🎰 レバーを引く！（スタート）
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={!animFinished}
                onClick={() => onDispatch({ type: 'CASINO_CASH_OUT', playerId: current.id })}
                className="dq-cmd font-dq w-full py-3 rounded-xl bg-amber-400 hover:brightness-110 disabled:opacity-50 text-slate-950 border-2 border-white font-black text-sm"
              >
                ▶ {animFinished ? 'カジノを でる' : 'けっか ひょうじちゅう…'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
