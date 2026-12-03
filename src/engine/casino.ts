import { ITEM_BY_ID, RARE_NONSHOP_ITEMS } from '../data/items';
import {
  CasinoGameType,
  CasinoState,
  GameEvent,
  GameState,
  PlayerState,
} from '../types/game';
import { pickOne, randInt } from './rng';

function applyCasinoWinBonus(
  player: PlayerState,
  basePrize: number,
  rngState: number,
  seq: number,
  events: GameEvent[],
  logs: string[],
): { player: PlayerState; finalPrize: number; rngState: number; bonusMsg: string } {
  const finalPrize = player.jobId === 'GADABOUT' ? Math.floor(basePrize * 1.3) : basePrize;
  let nextPlayer: PlayerState = { ...player, cash: player.cash + finalPrize };
  let rng = rngState;
  let bonusMsg = '';

  const roll = randInt(rng, 1, 100);
  rng = roll.nextState;
  const rareChance = finalPrize >= 700 ? (player.jobId === 'GADABOUT' ? 40 : 25) : 0;
  if (rareChance > 0 && roll.value <= rareChance && RARE_NONSHOP_ITEMS.length > 0) {
    const maxTier = nextPlayer.level >= 4 ? 3 : 2;
    const pool = RARE_NONSHOP_ITEMS.filter((it) => ('tier' in it ? it.tier <= maxTier : true));
    if (pool.length > 0) {
      const picked = pickOne(rng, pool);
      rng = picked.nextState;
      const prizeGear = picked.value;
      if (prizeGear.kind === 'WEAPON') {
        const cur = nextPlayer.weaponId ? ITEM_BY_ID[nextPlayer.weaponId] : null;
        if (!cur || prizeGear.price > cur.price) {
          const refund = cur ? Math.floor(cur.price * 0.5) : 0;
          nextPlayer = { ...nextPlayer, weaponId: prizeGear.id, cash: nextPlayer.cash + refund };
          bonusMsg = ` さらに特賞【非売品「${prizeGear.name}」】を装備！`;
        } else {
          const sellG = Math.floor(prizeGear.price * 0.5);
          nextPlayer = { ...nextPlayer, cash: nextPlayer.cash + sellG };
          bonusMsg = ` さらに特賞「${prizeGear.name}」換金+${sellG}G！`;
        }
      } else if (prizeGear.kind === 'ARMOR') {
        const cur = nextPlayer.armorId ? ITEM_BY_ID[nextPlayer.armorId] : null;
        if (!cur || prizeGear.price > cur.price) {
          const refund = cur ? Math.floor(cur.price * 0.5) : 0;
          nextPlayer = { ...nextPlayer, armorId: prizeGear.id, cash: nextPlayer.cash + refund };
          bonusMsg = ` さらに特賞【非売品「${prizeGear.name}」】を装備！`;
        } else {
          const sellG = Math.floor(prizeGear.price * 0.5);
          nextPlayer = { ...nextPlayer, cash: nextPlayer.cash + sellG };
          bonusMsg = ` さらに特賞「${prizeGear.name}」換金+${sellG}G！`;
        }
      } else if (prizeGear.kind === 'ATTACK_SPELL') {
        const cur = nextPlayer.attackSpellId ? ITEM_BY_ID[nextPlayer.attackSpellId] : null;
        if (!cur || prizeGear.price > cur.price) {
          const refund = cur ? Math.floor(cur.price * 0.5) : 0;
          nextPlayer = { ...nextPlayer, attackSpellId: prizeGear.id, cash: nextPlayer.cash + refund };
          bonusMsg = ` さらに特賞【非売品呪文「${prizeGear.name}」】を習得！`;
        }
      } else if (prizeGear.kind === 'DEFENSE_SPELL') {
        const cur = nextPlayer.defenseSpellId ? ITEM_BY_ID[nextPlayer.defenseSpellId] : null;
        if (!cur || prizeGear.price > cur.price) {
          const refund = cur ? Math.floor(cur.price * 0.5) : 0;
          nextPlayer = { ...nextPlayer, defenseSpellId: prizeGear.id, cash: nextPlayer.cash + refund };
          bonusMsg = ` さらに特賞【非売品バリア「${prizeGear.name}」】を習得！`;
        }
      }
      if (bonusMsg) {
        logs.push(`【カジノ特賞】${player.name}は${bonusMsg.trim()}`);
        events.push({
          id: `evt_${seq}_casino_rare`,
          type: 'RARE_LOOT',
          title: `カジノ特賞！レア武具獲得！`,
          detail: `${player.name}: ${bonusMsg.trim()}`,
          actorId: player.id,
          accentColor: '#f59e0b',
          isCutin: !player.isCpu,
        });
      }
    }
  }

  return { player: nextPlayer, finalPrize, rngState: rng, bonusMsg };
}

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
        const extraLogs = [...state.logs];
        const bonus = applyCasinoWinBonus(player, nextPrize, rng, state.seq, events, extraLogs);
        rng = bonus.rngState;
        const nextPlayers = state.players.map((p) => (p.id === playerId ? bonus.player : p));
        events.push({
          id: `evt_${state.seq}_casino`,
          type: 'CASINO_RESULT',
          title: `カジノ3連勝達成！`,
          detail: `${player.name}がハイ＆ローで ${bonus.finalPrize}G を獲得！`,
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
            accumulatedPrize: bonus.finalPrize,
            prizeWon: bonus.finalPrize,
            message: `数字は「${nextCard}」！ 3連勝達成で ${bonus.finalPrize}G 獲得！！${bonus.bonusMsg}`,
          },
          logs: [...extraLogs, `${player.name}はハイ＆ロー3連勝で ${bonus.finalPrize}G 獲得した！`],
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
    const baseWon = choice === winning ? casino.wager * mult : 0;

    const extraLogs = [...state.logs];
    let finalWon = baseWon;
    let bonusMsg = '';
    let nextPlayers = state.players;
    if (baseWon > 0) {
      const bonus = applyCasinoWinBonus(player, baseWon, rng, state.seq, events, extraLogs);
      rng = bonus.rngState;
      finalWon = bonus.finalPrize;
      bonusMsg = bonus.bonusMsg;
      nextPlayers = state.players.map((p) => (p.id === playerId ? bonus.player : p));
    }

    events.push({
      id: `evt_${state.seq}_roulette`,
      type: 'CASINO_RESULT',
      title: finalWon > 0 ? `ルーレット的中！ +${finalWon}G` : `ルーレット外れ…`,
      detail: `出目: ${winning}`,
      actorId: playerId,
      accentColor: finalWon > 0 ? '#f59e0b' : '#64748b',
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
        prizeWon: finalWon,
        message:
          finalWon > 0
            ? `大当たり！出目は「${winning}」！ ${finalWon}G を獲得！${bonusMsg}`
            : `残念！出目は「${winning}」だった…。`,
      },
      logs: [
        ...extraLogs,
        finalWon > 0
          ? `${player.name}はルーレットで ${finalWon}G 勝ち取った！`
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
  const baseWon = choice === winner.id ? casino.wager * winner.mult : 0;
  const extraLogs = [...state.logs];
  let finalWon = baseWon;
  let bonusMsg = '';
  let nextPlayers = state.players;
  if (baseWon > 0) {
    const bonus = applyCasinoWinBonus(player, baseWon, rng, state.seq, events, extraLogs);
    rng = bonus.rngState;
    finalWon = bonus.finalPrize;
    bonusMsg = bonus.bonusMsg;
    nextPlayers = state.players.map((p) => (p.id === playerId ? bonus.player : p));
  }

  events.push({
    id: `evt_${state.seq}_race`,
    type: 'CASINO_RESULT',
    title: finalWon > 0 ? `レース的中！ +${finalWon}G` : `レース予想外れ…`,
    detail: `1着: ${winner.label}`,
    actorId: playerId,
    accentColor: finalWon > 0 ? '#10b981' : '#64748b',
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
      prizeWon: finalWon,
      message:
        finalWon > 0
          ? `1着は「${winner.label}」！ 見事的中して ${finalWon}G 獲得！${bonusMsg}`
          : `1着は「${winner.label}」だった…。`,
    },
    logs: [
      ...extraLogs,
      finalWon > 0
        ? `${player.name}はモンスターレース的中で ${finalWon}G 獲得！`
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
    const basePrize = casino.accumulatedPrize ?? casino.wager;
    const prize = player.jobId === 'GADABOUT' ? Math.floor(basePrize * 1.3) : basePrize;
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
