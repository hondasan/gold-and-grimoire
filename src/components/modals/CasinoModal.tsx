import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Coins,
  Crown,
  Dices,
  Disc3,
  Droplet,
  Eye,
  Flame,
  Gem,
  Gift,
  Sparkles,
  Sword,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { getHighLowMultipliers } from '../../engine/casino';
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
  { label: string; colorClass: string; badgeText?: string }
> = {
  SLIME: { label: 'スライム', colorClass: 'text-sky-300 border-sky-400/70' },
  SWORD: { label: 'つるぎ', colorClass: 'text-slate-100 border-slate-300/70' },
  GEM: { label: 'ほうせき', colorClass: 'text-emerald-300 border-emerald-400/70' },
  CROWN: { label: 'おうかん', colorClass: 'text-amber-300 border-amber-400' },
  SEVEN: { label: '７７７', colorClass: 'text-rose-400 border-rose-400', badgeText: '7' },
};

const renderSlotSymbolIcon = (symId: string) => {
  switch (symId) {
    case 'SLIME':
      return <Droplet className="w-8 h-8 text-sky-300" />;
    case 'SWORD':
      return <Sword className="w-8 h-8 text-slate-100" />;
    case 'GEM':
      return <Gem className="w-8 h-8 text-emerald-300" />;
    case 'CROWN':
      return <Crown className="w-8 h-8 text-amber-300" />;
    case 'SEVEN':
      return (
        <span className="font-dq font-black text-3xl leading-none text-rose-400">
          777
        </span>
      );
    default:
      return <Sparkles className="w-8 h-8 text-amber-300" />;
  }
};

const CARD_SUITS = ['♠', '♥', '♦', '♣'];
function formatPlayingCard(num: number | undefined): {
  label: string;
  suit: string;
  isRed: boolean;
} {
  if (!num) return { label: '?', suit: '★', isRed: false };
  const label =
    num === 1
      ? 'A'
      : num === 11
        ? 'J'
        : num === 12
          ? 'Q'
          : num === 13
            ? 'K'
            : String(num);
  const suit = CARD_SUITS[num % 4];
  return { label, suit, isRed: suit === '♥' || suit === '♦' };
}

const COIN_DROPS = [
  { left: '8%', delay: '0ms' },
  { left: '18%', delay: '160ms' },
  { left: '28%', delay: '80ms' },
  { left: '38%', delay: '280ms' },
  { left: '48%', delay: '50ms' },
  { left: '58%', delay: '220ms' },
  { left: '68%', delay: '130ms' },
  { left: '78%', delay: '320ms' },
  { left: '88%', delay: '100ms' },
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
      // 20分割: i=0がGOLD(中心9度->351度)、i=1がRED(中心27度->333度)、i=2がBLUE(中心45度->315度)
      const targetAngle =
        casino.winningOption === 'GOLD'
          ? 351
          : casino.winningOption === 'RED'
            ? 333
            : 315;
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

  // 20分割ルーレット円盤（RED 9マス=45% / BLUE 9マス=45% / GOLD 2マス=10%）
  const rouletteSegments = Array.from({ length: 20 }).map((_, i) => {
    const startAngle = (i * 18 - 90) * (Math.PI / 180);
    const endAngle = ((i + 1) * 18 - 90) * (Math.PI / 180);
    const x1 = 70 + 64 * Math.cos(startAngle);
    const y1 = 70 + 64 * Math.sin(startAngle);
    const x2 = 70 + 64 * Math.cos(endAngle);
    const y2 = 70 + 64 * Math.sin(endAngle);
    const kind =
      i === 0 || i === 10
        ? 'GOLD'
        : i < 10
          ? i % 2 === 1
            ? 'RED'
            : 'BLUE'
          : i % 2 === 1
            ? 'BLUE'
            : 'RED';
    const fill = kind === 'GOLD' ? '#facc15' : kind === 'RED' ? '#e11d48' : '#0284c7';
    return (
      <path
        key={i}
        d={`M 70 70 L ${x1} ${y1} A 64 64 0 0 1 ${x2} ${y2} Z`}
        fill={fill}
        stroke="#0b1120"
        strokeWidth={1.5}
      />
    );
  });

  const raceRunners = [
    { id: 'SLIME', name: 'ゼリー号', mult: '2倍', sprite: 'm_slime_knight', fallbackPct: 72 },
    { id: 'WOLF', name: 'フェンリル号', mult: '3倍', sprite: 'm_wild_wolf', fallbackPct: 64 },
    { id: 'WYVERN', name: 'ワイバーン号', mult: '5倍', sprite: 'm_thunder_wyvern', fallbackPct: 56 },
    { id: 'DRAGON', name: 'ドラゴン号', mult: '13倍', sprite: 'm_ancient_dragon', fallbackPct: 48 },
  ];

  const curCardValue =
    casino.step === 'RESULT'
      ? (casino.nextCard ?? casino.currentCard)
      : casino.currentCard;
  const cardInfo = formatPlayingCard(curCardValue);
  const prevCardInfo = formatPlayingCard(casino.prevCard);

  const hlMults = getHighLowMultipliers(casino.currentCard ?? 7);
  const basePrize = casino.accumulatedPrize ?? casino.wager;
  const highProjected =
    hlMults.highMult > 0 ? Math.floor(basePrize * hlMults.highMult) : 0;
  const lowProjected =
    hlMults.lowMult > 0 ? Math.floor(basePrize * hlMults.lowMult) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-2 sm:p-4">
      <div className="dq-window-gold relative rounded-2xl max-w-lg w-full p-4 sm:p-5 space-y-3.5 max-h-[94vh] overflow-y-auto overflow-x-hidden bg-[var(--bg-surface)]">
        {/* 当選コインシャワー */}
        {showWinShower && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
            {COIN_DROPS.map((d, i) => (
              <span
                key={i}
                style={{ left: d.left, animationDelay: d.delay }}
                className="absolute -top-4 animate-dq-coin-rain text-amber-300 drop-shadow"
              >
                {i % 2 === 0 ? <Coins className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
              </span>
            ))}
          </div>
        )}

        {/* ヘッダー */}
        <div className="relative z-10 flex items-center justify-between gap-2 border-b border-white/20 pb-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <CharPortrait
              characterId={current.characterId}
              jobId={current.jobId}
              playerColor={current.color}
              size="sm"
              animated
              className="rounded-lg border border-[var(--border-gold)] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--text-gold)] flex items-center gap-1.5 flex-wrap">
                <Dices className="w-4 h-4 text-[var(--text-gold)]" />
                <span>ラッキーカジノ</span>
                {current.jobId === 'GADABOUT' && (
                  <span className="px-2 py-0.5 rounded bg-pink-600/85 text-white text-[11px] font-bold">
                    遊び人 払戻1.15倍
                  </span>
                )}
              </div>
              <div className="font-dq text-sm sm:text-base font-black text-white truncate tabular-nums">
                {current.name}（所持 {current.cash.toLocaleString()}G）
              </div>
            </div>
          </div>

          {!isMyTurn && (
            <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/90 border border-rose-400 text-rose-200 text-[11px] font-bold">
              <Eye className="w-3.5 h-3.5" />
              観戦中
            </span>
          )}
        </div>

        {/* 1. ゲーム選択 */}
        {casino.step === 'SELECT_GAME' ? (
          <div className="relative z-10 space-y-3">
            <p className="text-xs text-sky-200 text-center font-bold">
              {isMyTurn
                ? casino.message
                : `${current.name} がゲームを選んでいます…`}
            </p>

            {isMyTurn && (
              <>
                <div className="bg-[var(--bg-elevated)] border border-[var(--border-gold)]/50 rounded-xl p-3 space-y-2">
                  <div className="text-xs text-amber-200 font-bold text-center flex items-center justify-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-300" />
                    賭け金（チップ）を選ぶ
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[50, 100, 200, 300].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        disabled={current.cash < amt}
                        onClick={() => setSelectedWager(amt)}
                        className={`font-dq py-2 rounded-lg border text-xs font-black transition tabular-nums min-h-[38px] ${
                          selectedWager === amt
                            ? 'bg-amber-400 text-slate-950 border-white shadow'
                            : 'bg-[var(--bg-surface)] text-amber-200 border-amber-500/40 disabled:opacity-35'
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
                      ['HIGH_LOW', 'ハイ＆ロー', 'カードに応じた変動倍率・3連勝まで挑める', Dices],
                      ['ROULETTE', '魔導ルーレット', '紅/蒼 2倍(各45%)・黄金 9倍(10%)', Disc3],
                      ['MONSTER_RACE', 'モンスターレース', '2倍〜ドラゴン13倍の一発逆転', Trophy],
                      ['SLIME_SLOT', 'スライムスロット', 'ペア1.1〜1.8倍 / 777で30倍', Sparkles],
                    ] as const
                  ).map(([gt, title, desc, Icon]) => (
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
                      className="dq-cmd p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-slate-800 border border-[var(--border-gold)]/70 text-left space-y-1 transition min-h-[68px]"
                    >
                      <div className="font-bold text-sm text-[var(--text-gold)] flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon className="w-4 h-4 shrink-0" />
                          {title}
                        </span>
                        <span className="font-dq text-xs text-white tabular-nums">
                          {actualWager}G
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 leading-snug">{desc}</div>
                    </button>
                  ))}
                </div>

                <div className="text-[11px] text-slate-400 text-center">
                  特賞抽選条件: 純利益 +1,000G 以上（1試合最大2回まで非売品レア武具・隠し職の抽選）
                </div>

                <button
                  type="button"
                  onClick={() => onDispatch({ type: 'CASINO_SKIP', playerId: current.id })}
                  className="dq-cmd w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold min-h-[44px]"
                >
                  遊ばずに出る
                </button>
              </>
            )}
          </div>
        ) : (
          /* 2. ライブ演出ステージ */
          <div className="relative z-10 space-y-3">
            <div className="bg-[var(--bg-elevated)] border border-slate-700 rounded-xl px-3 py-2.5 text-center space-y-1">
              <div className="text-xs sm:text-sm font-bold text-amber-200">
                {animFinished
                  ? casino.message
                  : casino.gameType === 'ROULETTE'
                    ? 'ルーレットが高速回転しています…'
                    : casino.gameType === 'MONSTER_RACE'
                      ? 'モンスターたちが一斉にスタート！'
                      : casino.gameType === 'SLIME_SLOT'
                        ? 'スロットリール回転中…'
                        : casino.message}
              </div>
              {animFinished && casino.bonusLootName && (
                <div className="inline-flex items-center gap-1 text-xs text-yellow-300 font-bold">
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>{casino.bonusLootName}</span>
                </div>
              )}
            </div>

            {/* A) ハイ＆ロー */}
            {casino.gameType === 'HIGH_LOW' && (
              <div
                className={`rounded-xl border p-4 flex flex-col items-center gap-3 relative overflow-hidden ${
                  (casino.streak ?? 0) >= 2
                    ? 'bg-gradient-to-b from-rose-950/90 to-[var(--bg-surface)] border-amber-400'
                    : 'bg-[var(--bg-elevated)] border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 text-xs flex-wrap justify-center">
                  <span className="font-dq px-2.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-gold)]/60 text-[var(--text-gold)] font-black tabular-nums">
                    賭け {casino.wager.toLocaleString()}G
                  </span>
                  {(casino.streak ?? 0) > 0 && (
                    <span className="px-2.5 py-0.5 rounded bg-rose-700 text-white font-bold inline-flex items-center gap-1 tabular-nums">
                      <Flame className="w-3.5 h-3.5" />
                      {casino.streak}連勝中（現在配当 {(casino.accumulatedPrize ?? 0).toLocaleString()}G）
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center gap-4">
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
                      <Sparkles className="w-7 h-7 text-amber-300" />
                      <span className="font-dq text-xs text-amber-200 font-black mt-1">
                        NEXT?
                      </span>
                    </div>
                  )}
                </div>

                {casino.prevCard && (
                  <div className="text-xs text-slate-300 font-bold tabular-nums">
                    前のカード: {prevCardInfo.label} → 今回: {cardInfo.label}
                  </div>
                )}
              </div>
            )}

            {/* B) 魔導ルーレット */}
            {casino.gameType === 'ROULETTE' && (
              <div className="rounded-xl border border-slate-700 bg-[var(--bg-elevated)] p-4 flex flex-col items-center gap-3">
                <div className="relative flex items-center justify-center">
                  <div className="absolute -top-3 z-20 w-0 h-0 border-l-[9px] border-r-[9px] border-t-[16px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
                  <svg
                    width={140}
                    height={140}
                    viewBox="0 0 140 140"
                    style={{
                      transform: `rotate(${rouletteDeg}deg)`,
                      transition: 'transform 1.1s cubic-bezier(0.12, 0.85, 0.2, 1)',
                    }}
                    className="drop-shadow-[0_0_18px_rgba(251,191,36,0.3)]"
                  >
                    {rouletteSegments}
                    <circle
                      cx={70}
                      cy={70}
                      r={16}
                      fill="#0b1120"
                      stroke="#d4af37"
                      strokeWidth={3}
                    />
                    <circle cx={70} cy={70} r={6} fill="#facc15" />
                  </svg>
                </div>

                {casino.chosenOption && (
                  <div className="text-xs flex items-center gap-3 font-bold">
                    <span className="text-slate-300">
                      予想: <strong className="text-white">{casino.chosenOption}</strong>
                    </span>
                    {animFinished && casino.winningOption && (
                      <span
                        className={`px-2.5 py-0.5 rounded font-black ${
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

            {/* C) モンスターレース */}
            {casino.gameType === 'MONSTER_RACE' && (
              <div className="rounded-xl border border-slate-700 bg-gradient-to-r from-emerald-950/85 to-[var(--bg-elevated)] p-3 space-y-2 relative">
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
                      className={`relative h-11 rounded-lg border px-2.5 flex items-center overflow-hidden ${
                        isPicked
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-slate-700 bg-[var(--bg-surface)]/85'
                      }`}
                    >
                      <div className="text-[11px] font-bold text-slate-200 z-10 w-28 shrink-0 tabular-nums">
                        {r.name}
                        <span className="ml-1 text-[var(--text-gold)] font-black">
                          {r.mult}
                        </span>
                      </div>
                      <div className="relative flex-1 h-full flex items-center">
                        <div className="absolute right-3 inset-y-0 w-1 bg-amber-300/60" />
                        <div
                          style={{
                            left: `${posPct}%`,
                            transition: 'left 1s cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                          className="absolute -translate-x-1/2 flex items-center gap-1"
                        >
                          <MonsterPixelSprite monsterId={r.sprite} size={32} />
                          {animFinished && casino.step === 'RESULT' && isWinner && (
                            <Trophy className="w-4 h-4 text-yellow-300" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* D) スライムスロット */}
            {casino.gameType === 'SLIME_SLOT' && (
              <div className="rounded-xl border border-[var(--border-gold)]/70 bg-gradient-to-b from-indigo-950 to-[var(--bg-surface)] p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2.5">
                  {(casino.slotReels ?? ['SLIME', 'SWORD', 'GEM']).map((symId, idx) => {
                    const isStopped = casino.step === 'PLAYING' || idx < slotStoppedCount;
                    const sym = SLOT_SYMBOL_UI[symId] ?? SLOT_SYMBOL_UI.SLIME;
                    return (
                      <div
                        key={idx}
                        className={`h-24 rounded-xl bg-[var(--bg-elevated)] border-2 flex flex-col items-center justify-center overflow-hidden shadow-inner ${
                          isStopped ? sym.colorClass : 'border-amber-300/60'
                        }`}
                      >
                        {isStopped ? (
                          <div className="animate-pop-bounce flex flex-col items-center">
                            {renderSlotSymbolIcon(symId)}
                            <span className="text-[11px] font-bold mt-1">{sym.label}</span>
                          </div>
                        ) : (
                          <div className="animate-dq-slot-spin flex flex-col items-center opacity-85">
                            <Disc3 className="w-7 h-7 text-amber-300" />
                            <span className="font-dq text-[11px] text-amber-300 font-black mt-0.5">
                              SPIN
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {animFinished && casino.slotMatchLabel && (
                  <div className="font-dq text-center text-sm font-black text-[var(--text-gold)]">
                    {casino.slotMatchLabel}
                  </div>
                )}
              </div>
            )}

            {/* 操作ボタン */}
            {!isMyTurn ? (
              <div className="text-center py-2 text-xs text-sky-200 font-bold inline-flex items-center justify-center gap-1.5 w-full">
                <Eye className="w-4 h-4" />
                <span>{current.name} のカジノ結果を観戦しています…</span>
              </div>
            ) : casino.step === 'PLAYING' ? (
              <div className="space-y-2.5">
                {casino.gameType === 'HIGH_LOW' && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={hlMults.highMult <= 0}
                        onClick={() =>
                          onDispatch({
                            type: 'CASINO_PLAY_STEP',
                            playerId: current.id,
                            choice: 'HIGH',
                          })
                        }
                        className="dq-cmd py-3 px-2 rounded-xl bg-rose-700 hover:bg-rose-600 disabled:opacity-40 border border-rose-300/80 font-bold text-xs flex flex-col items-center gap-0.5 tabular-nums min-h-[64px]"
                      >
                        <span className="inline-flex items-center gap-1 font-dq font-black text-sm">
                          <ArrowUp className="w-4 h-4" />
                          HIGH (大){' '}
                          {hlMults.highMult > 0
                            ? `x${hlMults.highMult.toFixed(2)}`
                            : '不可'}
                        </span>
                        <span className="text-[11px] text-rose-100">
                          {hlMults.highWinCards > 0
                            ? `勝 ${hlMults.highWinCards}/12枚 (予想 ${highProjected.toLocaleString()}G)`
                            : '勝ち目なし'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={hlMults.lowMult <= 0}
                        onClick={() =>
                          onDispatch({
                            type: 'CASINO_PLAY_STEP',
                            playerId: current.id,
                            choice: 'LOW',
                          })
                        }
                        className="dq-cmd py-3 px-2 rounded-xl bg-sky-700 hover:bg-sky-600 disabled:opacity-40 border border-sky-300/80 font-bold text-xs flex flex-col items-center gap-0.5 tabular-nums min-h-[64px]"
                      >
                        <span className="inline-flex items-center gap-1 font-dq font-black text-sm">
                          <ArrowDown className="w-4 h-4" />
                          LOW (小){' '}
                          {hlMults.lowMult > 0
                            ? `x${hlMults.lowMult.toFixed(2)}`
                            : '不可'}
                        </span>
                        <span className="text-[11px] text-sky-100">
                          {hlMults.lowWinCards > 0
                            ? `勝 ${hlMults.lowWinCards}/12枚 (予想 ${lowProjected.toLocaleString()}G)`
                            : '勝ち目なし'}
                        </span>
                      </button>
                    </div>

                    {(casino.streak ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onDispatch({ type: 'CASINO_CASH_OUT', playerId: current.id })
                        }
                        className="dq-cmd w-full py-2.5 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 border-2 border-white font-black text-xs tabular-nums min-h-[44px]"
                      >
                        ここで確定して受け取る ({(casino.accumulatedPrize ?? 0).toLocaleString()}G)
                      </button>
                    )}
                  </>
                )}

                {casino.gameType === 'ROULETTE' && (
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      ['RED', '紅 (2倍 / 45%)', 'bg-rose-700 hover:bg-rose-600 border-rose-300/80 text-white'],
                      ['BLUE', '蒼 (2倍 / 45%)', 'bg-sky-700 hover:bg-sky-600 border-sky-300/80 text-white'],
                      ['GOLD', '黄金 (9倍 / 10%)', 'bg-amber-400 hover:brightness-110 border-white text-slate-950'],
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
                        className={`dq-cmd py-3 px-2 rounded-xl border ${cls} font-black text-xs min-h-[48px]`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {casino.gameType === 'MONSTER_RACE' && (
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['SLIME', 'ゼリー号 (2倍 / 45%)'],
                      ['WOLF', 'フェンリル号 (3倍 / 30%)'],
                      ['WYVERN', 'ワイバーン号 (5倍 / 18%)'],
                      ['DRAGON', 'ドラゴン号 (13倍 / 7%)'],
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
                        className="dq-cmd py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 border border-indigo-300/70 font-bold text-xs min-h-[44px]"
                      >
                        {label}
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
                    className="dq-cmd w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-slate-950 border-2 border-white font-black text-sm shadow-lg min-h-[48px]"
                  >
                    レバーを引く（スタート）
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={!animFinished}
                onClick={() =>
                  onDispatch({ type: 'CASINO_CASH_OUT', playerId: current.id })
                }
                className="dq-cmd w-full py-3 rounded-xl bg-amber-400 hover:brightness-110 disabled:opacity-50 text-slate-950 border-2 border-white font-black text-sm min-h-[48px]"
              >
                {animFinished ? 'カジノを出る' : '結果表示中…'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
