import {
  CasinoGameType,
  CasinoState,
  GameEvent,
  GameState,
} from '../types/game';
import { pickOne, randInt } from './rng';

export function startCasinoSession(playerId: string): CasinoState {
  return {
    playerId,
    gameType: null,
    wager: 0,
    step: 'SELECT_GAME',
    prizeWon: 0,
    message: '挑戦するゲームと賭け金を選んでください！',
  };
}

export function selectCasinoGame(
  state: GameState,
  playerId: string,
  gameType: CasinoGameType,
  wager: number,
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || !state.casino) return state;

  const actualWager = Math.max(50, Math.min(wager, player.cash));
  if (player.cash < 50) {
    return {
      ...state,
      casino: null,
      phase: 'TURN_END',
      logs: [...state.logs, `${player.name}は資金不足のためカジノを見送った。`],
    };
  }

  let rng = state.rngState;
  const nextPlayers = state.players.map((p) =>
    p.id === playerId ? { ...p, cash: p.cash - actualWager } : p,
  );

  if (gameType === 'HIGH_LOW') {
    const cardRoll = randInt(rng, 2, 12);
    rng = cardRoll.nextState;
    return {
      ...state,
      rngState: rng,
      players: nextPlayers,
      casino: {
        playerId,
        gameType,
        wager: actualWager,
        step: 'PLAYING',
        currentCard: cardRoll.value,
        streak: 0,
        accumulatedPrize: actualWager,
        prizeWon: 0,
        message: `現在の数字は「${cardRoll.value}」。次の数字は HIGH(大) か LOW(小) か？`,
      },
    };
  }

  if (gameType === 'ROULETTE') {
    return {
      ...state,
      players: nextPlayers,
      casino: {
        playerId,
        gameType,
        wager: actualWager,
        step: 'PLAYING',
        prizeWon: 0,
        message: 'どの色・枠に賭ける？（紅 2倍 / 蒼 2倍 / 黄金 5倍）',
      },
    };
  }

  // MONSTER_RACE
  return {
    ...state,
    players: nextPlayers,
    casino: {
      playerId,
      gameType,
      wager: actualWager,
      step: 'PLAYING',
      prizeWon: 0,
      message: '1着になるモンスターを予想しよう！',
    },
  };
}

export function playCasinoStep(
  state: GameState,
  playerId: string,
  choice: string,
  events: GameEvent[],
): GameState {
  const casino = state.casino;
  const player = state.players.find((p) => p.id === playerId);
  if (!casino || !player || casino.step !== 'PLAYING') return state;

  let rng = state.rngState;

  if (casino.gameType === 'HIGH_LOW') {
    const cur = casino.currentCard ?? 7;
    const nextRoll = randInt(rng, 1, 13);
    rng = nextRoll.nextState;
    const nextCard = nextRoll.value;

    const isDraw = nextCard === cur;
    const isWin =
      (choice === 'HIGH' && nextCard > cur) || (choice === 'LOW' && nextCard < cur);

    if (isDraw) {
      return {
        ...state,
        rngState: rng,
        casino: {
          ...casino,
          currentCard: nextCard,
          nextCard,
          message: `引き分け！(${nextCard}) もう一度 HIGH か LOW を選ぼう！`,
        },
      };
    }

    if (isWin) {
      const nextStreak = (casino.streak ?? 0) + 1;
      const nextPrize = Math.floor((casino.accumulatedPrize ?? casino.wager) * 1.8);
      if (nextStreak >= 3) {
        const nextPlayers = state.players.map((p) =>
          p.id === playerId ? { ...p, cash: p.cash + nextPrize } : p,
        );
        events.push({
          id: `evt_${state.seq}_casino`,
          type: 'CASINO_RESULT',
          title: `カジノ3連勝達成！`,
          detail: `${player.name}がハイ＆ローで ${nextPrize}G を獲得！`,
          actorId: playerId,
          accentColor: '#f59e0b',
        });
        return {
          ...state,
          rngState: rng,
          players: nextPlayers,
          casino: {
            ...casino,
            step: 'RESULT',
            currentCard: nextCard,
            nextCard,
            streak: nextStreak,
            accumulatedPrize: nextPrize,
            prizeWon: nextPrize,
            message: `数字は「${nextCard}」！ 3連勝達成で ${nextPrize}G 獲得！！`,
          },
          logs: [...state.logs, `${player.name}はハイ＆ロー3連勝で ${nextPrize}G 獲得した！`],
        };
      }

      return {
        ...state,
        rngState: rng,
        casino: {
          ...casino,
          currentCard: nextCard,
          nextCard,
          streak: nextStreak,
          accumulatedPrize: nextPrize,
          message: `的中！ 数字は「${nextCard}」！ 現在配当 ${nextPrize}G。続行する？それとも確定？`,
        },
      };
    }

    // 敗北
    events.push({
      id: `evt_${state.seq}_casino_lose`,
      type: 'CASINO_RESULT',
      title: `カジノ敗北…`,
      detail: `${player.name}はハイ＆ローで外れてしまった`,
      actorId: playerId,
      accentColor: '#64748b',
    });
    return {
      ...state,
      rngState: rng,
      casino: {
        ...casino,
        step: 'RESULT',
        nextCard,
        prizeWon: 0,
        message: `残念！ 数字は「${nextCard}」だった…。配当は没収！`,
      },
      logs: [...state.logs, `${player.name}はカジノで賭け金を失った。`],
    };
  }

  if (casino.gameType === 'ROULETTE') {
    const roll = randInt(rng, 1, 100);
    rng = roll.nextState;
    const winning = roll.value <= 42 ? 'RED' : roll.value <= 84 ? 'BLUE' : 'GOLD';
    const mult = winning === 'GOLD' ? 5 : 2;
    const won = choice === winning ? casino.wager * mult : 0;

    const nextPlayers =
      won > 0
        ? state.players.map((p) => (p.id === playerId ? { ...p, cash: p.cash + won } : p))
        : state.players;

    events.push({
      id: `evt_${state.seq}_roulette`,
      type: 'CASINO_RESULT',
      title: won > 0 ? `ルーレット的中！ +${won}G` : `ルーレット外れ…`,
      detail: `出目: ${winning}`,
      actorId: playerId,
      accentColor: won > 0 ? '#f59e0b' : '#64748b',
    });

    return {
      ...state,
      rngState: rng,
      players: nextPlayers,
      casino: {
        ...casino,
        step: 'RESULT',
        chosenOption: choice,
        winningOption: winning,
        prizeWon: won,
        message:
          won > 0
            ? `大当たり！出目は「${winning}」！ ${won}G を獲得！`
            : `残念！出目は「${winning}」だった…。`,
      },
      logs: [
        ...state.logs,
        won > 0
          ? `${player.name}はルーレットで ${won}G 勝ち取った！`
          : `${player.name}はルーレットで外れた。`,
      ],
    };
  }

  // MONSTER_RACE
  const runners = [
    { id: 'SLIME', label: 'ゼリー号 (2倍)', weight: 45, mult: 2 },
    { id: 'WOLF', label: 'フェンリル号 (3倍)', weight: 30, mult: 3 },
    { id: 'WYVERN', label: 'ワイバーン号 (4倍)', weight: 17, mult: 4 },
    { id: 'DRAGON', label: 'ドラゴン号 (8倍)', weight: 8, mult: 8 },
  ];
  const rRoll = randInt(rng, 1, 100);
  rng = rRoll.nextState;
  let acc = 0;
  let winner = runners[0];
  for (const r of runners) {
    acc += r.weight;
    if (rRoll.value <= acc) {
      winner = r;
      break;
    }
  }
  const won = choice === winner.id ? casino.wager * winner.mult : 0;
  const nextPlayers =
    won > 0
      ? state.players.map((p) => (p.id === playerId ? { ...p, cash: p.cash + won } : p))
      : state.players;

  events.push({
    id: `evt_${state.seq}_race`,
    type: 'CASINO_RESULT',
    title: won > 0 ? `レース的中！ +${won}G` : `レース予想外れ…`,
    detail: `1着: ${winner.label}`,
    actorId: playerId,
    accentColor: won > 0 ? '#10b981' : '#64748b',
  });

  return {
    ...state,
    rngState: rng,
    players: nextPlayers,
    casino: {
      ...casino,
      step: 'RESULT',
      chosenOption: choice,
      winningOption: winner.id,
      prizeWon: won,
      message:
        won > 0
          ? `1着は「${winner.label}」！ 見事的中して ${won}G 獲得！`
          : `1着は「${winner.label}」だった…。`,
    },
    logs: [
      ...state.logs,
      won > 0
        ? `${player.name}はモンスターレース的中で ${won}G 獲得！`
        : `${player.name}はモンスターレース予想を外した。`,
    ],
  };
}

export function cashOutCasino(
  state: GameState,
  playerId: string,
  events: GameEvent[],
): GameState {
  const casino = state.casino;
  const player = state.players.find((p) => p.id === playerId);
  if (!casino || !player) {
    return { ...state, casino: null, phase: 'TURN_END' };
  }

  if (casino.step === 'PLAYING' && casino.gameType === 'HIGH_LOW' && (casino.streak ?? 0) > 0) {
    const prize = casino.accumulatedPrize ?? casino.wager;
    const nextPlayers = state.players.map((p) =>
      p.id === playerId ? { ...p, cash: p.cash + prize } : p,
    );
    events.push({
      id: `evt_${state.seq}_casino_cashout`,
      type: 'CASINO_RESULT',
      title: `カジノ配当確定！ +${prize}G`,
      detail: `${player.name}が堅実に ${prize}G を手に入れた！`,
      actorId: playerId,
      accentColor: '#10b981',
    });
    return {
      ...state,
      players: nextPlayers,
      casino: null,
      phase: 'TURN_END',
      logs: [...state.logs, `${player.name}はハイ＆ローで ${prize}G を確定して引き上げた！`],
    };
  }

  return {
    ...state,
    casino: null,
    phase: 'TURN_END',
  };
}

// 未使用の pickOne 警告回避用ヘルパー
export function randomCasinoTip(rngState: number): { tip: string; nextState: number } {
  const res = pickOne(rngState, [
    'ハイ＆ローは欲張りすぎないのがコツ！',
    'ドラゴン号は低確率だが一発8倍！',
    'ルーレットの黄金は5倍配当！',
  ]);
  return { tip: res.value, nextState: res.nextState };
}
