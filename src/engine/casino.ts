import { ITEM_BY_ID, RARE_NONSHOP_ITEMS } from '../data/items';
import {
  CasinoGameType,
  CasinoState,
  GameEvent,
  GameState,
  PlayerState,
} from '../types/game';
import { pickOne, randInt } from './rng';
import { hasInheritPassive } from './rpg';

export function getHighLowMultipliers(cur: number): {
  highMult: number;
  lowMult: number;
  highWinCards: number;
  lowWinCards: number;
} {
  const highWinCards = Math.max(0, 13 - cur);
  const lowWinCards = Math.max(0, cur - 1);
  const calc = (winCards: number) => {
    if (winCards <= 0) return 0;
    const p = winCards / 12;
    return Math.min(2.6, Math.max(1.15, Number((0.92 / p).toFixed(2))));
  };
  return {
    highMult: calc(highWinCards),
    lowMult: calc(lowWinCards),
    highWinCards,
    lowWinCards,
  };
}

function applyCasinoWinBonus(
  player: PlayerState,
  basePrize: number,
  wager: number,
  rngState: number,
  seq: number,
  events: GameEvent[],
  logs: string[],
): { player: PlayerState; finalPrize: number; rngState: number; bonusMsg: string } {
  const finalPrize =
    player.jobId === 'GADABOUT'
      ? Math.floor(basePrize * 1.15)
      : hasInheritPassive(player, 'GADABOUT')
        ? Math.floor(basePrize * 1.08)
        : basePrize;
  const netProfit = finalPrize - wager;
  let nextPlayer: PlayerState = { ...player, cash: player.cash + finalPrize };
  let rng = rngState;
  const bonusParts: string[] = [];
  let bonusCount = nextPlayer.casinoBonusCount ?? 0;

  // 純利益 1,000G 以上 かつ 1試合特賞上限2回未満のとき、隠し職解放抽選
  const secretChance =
    netProfit >= 1000 && bonusCount < 2 ? (player.jobId === 'GADABOUT' ? 12 : 8) : 0;
  if (secretChance > 0) {
    const secRoll = randInt(rng, 1, 100);
    rng = secRoll.nextState;
    if (secRoll.value <= secretChance) {
      const unlockedList = nextPlayer.unlockedSecretJobs ?? [];
      const candidates = (['DRAGON', 'LIQUID_METAL_SLIME', 'KILLER_MACHINE'] as const).filter(
        (jid) => !unlockedList.includes(jid) && !nextPlayer.masteredJobs.includes(jid) && nextPlayer.jobId !== jid,
      );
      if (candidates.length > 0) {
        const pickedJob = pickOne(rng, [...candidates]);
        rng = pickedJob.nextState;
        const jid = pickedJob.value;
        const satoriName =
          jid === 'DRAGON'
            ? 'ドラゴンのさとり'
            : jid === 'KILLER_MACHINE'
              ? 'キラーの設計図'
              : 'はぐれのさとり';
        const jobTitle =
          jid === 'DRAGON'
            ? 'ドラゴン'
            : jid === 'KILLER_MACHINE'
              ? 'キラーマシン'
              : 'はぐれメタル';
        bonusCount += 1;
        nextPlayer = {
          ...nextPlayer,
          unlockedSecretJobs: [...unlockedList, jid],
          casinoBonusCount: bonusCount,
        };
        const secretMsg = `超特賞【${satoriName}】を入手し「${jobTitle}」が解放された！`;
        bonusParts.push(secretMsg);
        logs.push(`【カジノ超特賞】${player.name}は${satoriName}を手に入れ、隠し職「${jobTitle}」が解放された！`);
        events.push({
          id: `evt_${seq}_casino_secret_${jid}`,
          type: 'RARE_LOOT',
          title: `超特賞！隠し職「${jobTitle}」解放！`,
          detail: `${player.name}はカジノ特賞で「${satoriName}」を引き当てた！（Lv5以上で銀行・ギルド支部から転職可能）`,
          actorId: player.id,
          accentColor: '#f59e0b',
          isCutin: true,
        });
      }
    }
  }

  const roll = randInt(rng, 1, 100);
  rng = roll.nextState;
  const rareChance =
    netProfit >= 1000 && bonusCount < 2 ? (player.jobId === 'GADABOUT' ? 40 : 25) : 0;
  if (rareChance > 0 && roll.value <= rareChance && RARE_NONSHOP_ITEMS.length > 0) {
    const maxTier = nextPlayer.level >= 4 ? 3 : 2;
    const pool = RARE_NONSHOP_ITEMS.filter((it) => ('tier' in it ? it.tier <= maxTier : true));
    if (pool.length > 0) {
      const picked = pickOne(rng, pool);
      rng = picked.nextState;
      const prizeGear = picked.value;
      let rareMsg = '';
      if (prizeGear.kind === 'WEAPON') {
        const cur = nextPlayer.weaponId ? ITEM_BY_ID[nextPlayer.weaponId] : null;
        if (!cur || prizeGear.price > cur.price) {
          const refund = cur ? Math.floor(cur.price * 0.5) : 0;
          nextPlayer = { ...nextPlayer, weaponId: prizeGear.id, cash: nextPlayer.cash + refund };
          rareMsg = `特賞【非売品「${prizeGear.name}」】を装備！`;
        } else {
          const sellG = Math.floor(prizeGear.price * 0.5);
          nextPlayer = { ...nextPlayer, cash: nextPlayer.cash + sellG };
          rareMsg = `特賞「${prizeGear.name}」換金+${sellG}G！`;
        }
      } else if (prizeGear.kind === 'ARMOR') {
        const cur = nextPlayer.armorId ? ITEM_BY_ID[nextPlayer.armorId] : null;
        if (!cur || prizeGear.price > cur.price) {
          const refund = cur ? Math.floor(cur.price * 0.5) : 0;
          nextPlayer = { ...nextPlayer, armorId: prizeGear.id, cash: nextPlayer.cash + refund };
          rareMsg = `特賞【非売品「${prizeGear.name}」】を装備！`;
        } else {
          const sellG = Math.floor(prizeGear.price * 0.5);
          nextPlayer = { ...nextPlayer, cash: nextPlayer.cash + sellG };
          rareMsg = `特賞「${prizeGear.name}」換金+${sellG}G！`;
        }
      } else if (prizeGear.kind === 'ATTACK_SPELL') {
        const cur = nextPlayer.attackSpellId ? ITEM_BY_ID[nextPlayer.attackSpellId] : null;
        if (!cur || prizeGear.price > cur.price) {
          const refund = cur ? Math.floor(cur.price * 0.5) : 0;
          nextPlayer = { ...nextPlayer, attackSpellId: prizeGear.id, cash: nextPlayer.cash + refund };
          rareMsg = `特賞【非売品呪文「${prizeGear.name}」】を習得！`;
        } else {
          const sellG = Math.floor(prizeGear.price * 0.5);
          nextPlayer = { ...nextPlayer, cash: nextPlayer.cash + sellG };
          rareMsg = `特賞「${prizeGear.name}」換金+${sellG}G！`;
        }
      } else if (prizeGear.kind === 'DEFENSE_SPELL') {
        const cur = nextPlayer.defenseSpellId ? ITEM_BY_ID[nextPlayer.defenseSpellId] : null;
        if (!cur || prizeGear.price > cur.price) {
          const refund = cur ? Math.floor(cur.price * 0.5) : 0;
          nextPlayer = { ...nextPlayer, defenseSpellId: prizeGear.id, cash: nextPlayer.cash + refund };
          rareMsg = `特賞【非売品バリア「${prizeGear.name}」】を習得！`;
        } else {
          const sellG = Math.floor(prizeGear.price * 0.5);
          nextPlayer = { ...nextPlayer, cash: nextPlayer.cash + sellG };
          rareMsg = `特賞「${prizeGear.name}」換金+${sellG}G！`;
        }
      }
      if (rareMsg) {
        bonusCount += 1;
        nextPlayer = { ...nextPlayer, casinoBonusCount: bonusCount };
        bonusParts.push(rareMsg);
        logs.push(`【カジノ特賞】${player.name}は${rareMsg}`);
        events.push({
          id: `evt_${seq}_casino_rare`,
          type: 'RARE_LOOT',
          title: `カジノ特賞！レア武具獲得！`,
          detail: `${player.name}: ${rareMsg}`,
          actorId: player.id,
          accentColor: '#f59e0b',
          isCutin: !player.isCpu,
        });
      }
    }
  }

  const bonusMsg = bonusParts.length > 0 ? ` ${bonusParts.join(' ')}` : '';
  return { player: nextPlayer, finalPrize, rngState: rng, bonusMsg };
}

export function startCasinoSession(playerId: string): CasinoState {
  return {
    playerId,
    gameType: null,
    wager: 0,
    step: 'SELECT_GAME',
    roundNonce: 0,
    bonusLootName: null,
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
        roundNonce: 1,
        bonusLootName: null,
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
        roundNonce: 1,
        bonusLootName: null,
        prizeWon: 0,
        message: 'どの色・枠に賭ける？（紅 2倍 / 蒼 2倍 / 黄金 9倍）',
      },
    };
  }

  if (gameType === 'SLIME_SLOT') {
    return {
      ...state,
      players: nextPlayers,
      casino: {
        playerId,
        gameType,
        wager: actualWager,
        step: 'PLAYING',
        slotReels: ['SLIME', 'SWORD', 'GEM'],
        roundNonce: 1,
        bonusLootName: null,
        prizeWon: 0,
        message: 'レバーを引いて3つのリールを揃えよう！（777で30倍！）',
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
      roundNonce: 1,
      bonusLootName: null,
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
  const nextNonce = (casino.roundNonce ?? 0) + 1;

  if (casino.gameType === 'HIGH_LOW') {
    const cur = casino.currentCard ?? 7;
    const mults = getHighLowMultipliers(cur);
    const stepMult = choice === 'HIGH' ? mults.highMult : mults.lowMult;
    if (stepMult <= 0) return state;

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
          roundNonce: nextNonce,
          prevCard: cur,
          currentCard: nextCard,
          nextCard,
          message: `引き分け！(${nextCard}) 倍率据え置きでもう一度挑戦！`,
        },
      };
    }

    if (isWin) {
      const nextStreak = (casino.streak ?? 0) + 1;
      const nextPrize = Math.floor((casino.accumulatedPrize ?? casino.wager) * stepMult);
      if (nextStreak >= 3) {
        const extraLogs = [...state.logs];
        const bonus = applyCasinoWinBonus(
          player,
          nextPrize,
          casino.wager,
          rng,
          state.seq,
          events,
          extraLogs,
        );
        rng = bonus.rngState;
        const nextPlayers = state.players.map((p) => (p.id === playerId ? bonus.player : p));
        events.push({
          id: `evt_${state.seq}_casino`,
          type: 'CASINO_RESULT',
          title: `カジノ3連勝達成！`,
          detail: `${player.name}がハイ＆ローで ${bonus.finalPrize}G を獲得！`,
          actorId: playerId,
          accentColor: '#f59e0b',
          impactLines: [`獲得 +${bonus.finalPrize}G`, '3連勝!'],
          affectedPlayerImpacts: [{ playerId, text: `+${bonus.finalPrize}G`, color: '#f59e0b' }],
        });
        return {
          ...state,
          rngState: rng,
          players: nextPlayers,
          casino: {
            ...casino,
            roundNonce: nextNonce,
            step: 'RESULT',
            prevCard: cur,
            currentCard: nextCard,
            nextCard,
            streak: nextStreak,
            accumulatedPrize: bonus.finalPrize,
            prizeWon: bonus.finalPrize,
            bonusLootName: bonus.bonusMsg ? bonus.bonusMsg.trim() : null,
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
          roundNonce: nextNonce,
          prevCard: cur,
          currentCard: nextCard,
          nextCard,
          streak: nextStreak,
          accumulatedPrize: nextPrize,
          message: `的中！(×${stepMult.toFixed(2)}) 数字は「${nextCard}」！ 現在配当 ${nextPrize}G。続行する？それとも確定？`,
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
      impactLines: ['ハズレ (0G)'],
    });
    return {
      ...state,
      rngState: rng,
      casino: {
        ...casino,
        roundNonce: nextNonce,
        step: 'RESULT',
        prevCard: cur,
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
    const winning = roll.value <= 45 ? 'RED' : roll.value <= 90 ? 'BLUE' : 'GOLD';
    const mult = winning === 'GOLD' ? 9 : 2;
    const baseWon = choice === winning ? casino.wager * mult : 0;

    const extraLogs = [...state.logs];
    let finalWon = baseWon;
    let bonusMsg = '';
    let nextPlayers = state.players;
    if (baseWon > 0) {
      const bonus = applyCasinoWinBonus(
        player,
        baseWon,
        casino.wager,
        rng,
        state.seq,
        events,
        extraLogs,
      );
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
      impactLines: [finalWon > 0 ? `獲得 +${finalWon}G` : 'ハズレ (0G)'],
      affectedPlayerImpacts:
        finalWon > 0 ? [{ playerId, text: `+${finalWon}G`, color: '#f59e0b' }] : undefined,
    });

    return {
      ...state,
      rngState: rng,
      players: nextPlayers,
      casino: {
        ...casino,
        roundNonce: nextNonce,
        step: 'RESULT',
        chosenOption: choice,
        winningOption: winning,
        prizeWon: finalWon,
        bonusLootName: bonusMsg ? bonusMsg.trim() : null,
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

  if (casino.gameType === 'SLIME_SLOT') {
    const symbols = [
      { id: 'SLIME', label: 'スライム', weight: 36, tripleMult: 3.5 },
      { id: 'SWORD', label: 'つるぎ', weight: 26, tripleMult: 4.5 },
      { id: 'GEM', label: '宝石', weight: 18, tripleMult: 6.0 },
      { id: 'CROWN', label: 'おうかん', weight: 12, tripleMult: 12.0 },
      { id: 'SEVEN', label: '777', weight: 8, tripleMult: 30.0 },
    ] as const;
    const drawReel = () => {
      const r = randInt(rng, 1, 100);
      rng = r.nextState;
      let acc = 0;
      for (const s of symbols) {
        acc += s.weight;
        if (r.value <= acc) return s;
      }
      return symbols[0];
    };
    const r1 = drawReel();
    const r2 = drawReel();
    const r3 = drawReel();
    const reels: [string, string, string] = [r1.id, r2.id, r3.id];

    let mult = 0;
    let slotMatchLabel = 'ハズレ…';
    if (r1.id === r2.id && r2.id === r3.id) {
      mult = r1.tripleMult;
      slotMatchLabel =
        r1.id === 'SEVEN' ? '777 ジャックポット (30倍)!!' : `${r1.label} 3つ揃い (${mult}倍)!`;
    } else if (r1.id === r2.id || r2.id === r3.id || r1.id === r3.id) {
      const pairSym = r1.id === r2.id ? r1.id : r2.id === r3.id ? r2.id : r1.id;
      mult = pairSym === 'SEVEN' ? 1.8 : 1.1;
      slotMatchLabel = pairSym === 'SEVEN' ? '7が2つ揃い (1.8倍)!' : `ペア成立 (${mult}倍)`;
    }

    const baseWon = Math.floor(casino.wager * mult);
    const extraLogs = [...state.logs];
    let finalWon = baseWon;
    let bonusMsg = '';
    let nextPlayers = state.players;
    if (baseWon > 0) {
      const bonus = applyCasinoWinBonus(
        player,
        baseWon,
        casino.wager,
        rng,
        state.seq,
        events,
        extraLogs,
      );
      rng = bonus.rngState;
      finalWon = bonus.finalPrize;
      bonusMsg = bonus.bonusMsg;
      nextPlayers = state.players.map((p) => (p.id === playerId ? bonus.player : p));
    }

    events.push({
      id: `evt_${state.seq}_slot`,
      type: 'CASINO_RESULT',
      title: finalWon > 0 ? `スロット的中！ +${finalWon}G` : `スロット外れ…`,
      detail: `${r1.label} / ${r2.label} / ${r3.label}`,
      actorId: playerId,
      accentColor: mult >= 6 ? '#facc15' : finalWon > 0 ? '#10b981' : '#64748b',
      impactLines: [finalWon > 0 ? `獲得 +${finalWon}G` : 'ハズレ (0G)'],
      affectedPlayerImpacts:
        finalWon > 0 ? [{ playerId, text: `+${finalWon}G`, color: '#10b981' }] : undefined,
    });

    return {
      ...state,
      rngState: rng,
      players: nextPlayers,
      casino: {
        ...casino,
        roundNonce: nextNonce,
        step: 'RESULT',
        slotReels: reels,
        slotMatchLabel,
        prizeWon: finalWon,
        bonusLootName: bonusMsg ? bonusMsg.trim() : null,
        message:
          finalWon > 0
            ? `${slotMatchLabel} ${finalWon}G を獲得！${bonusMsg}`
            : `残念！揃わなかった…。(${r1.label} / ${r2.label} / ${r3.label})`,
      },
      logs: [
        ...extraLogs,
        finalWon > 0
          ? `${player.name}はスライムスロットで「${slotMatchLabel}」により ${finalWon}G 獲得！`
          : `${player.name}はスライムスロットで外れた。`,
      ],
    };
  }

  // MONSTER_RACE
  const runners = [
    { id: 'SLIME', label: 'ゼリー号 (2倍)', weight: 45, mult: 2 },
    { id: 'WOLF', label: 'フェンリル号 (3倍)', weight: 30, mult: 3 },
    { id: 'WYVERN', label: 'ワイバーン号 (5倍)', weight: 18, mult: 5 },
    { id: 'DRAGON', label: 'ドラゴン号 (13倍)', weight: 7, mult: 13 },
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
    const bonus = applyCasinoWinBonus(
      player,
      baseWon,
      casino.wager,
      rng,
      state.seq,
      events,
      extraLogs,
    );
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
    impactLines: [finalWon > 0 ? `獲得 +${finalWon}G` : 'ハズレ (0G)'],
    affectedPlayerImpacts:
      finalWon > 0 ? [{ playerId, text: `+${finalWon}G`, color: '#10b981' }] : undefined,
  });

  return {
    ...state,
    rngState: rng,
    players: nextPlayers,
    casino: {
      ...casino,
      roundNonce: nextNonce,
      step: 'RESULT',
      chosenOption: choice,
      winningOption: winner.id,
      prizeWon: finalWon,
      bonusLootName: bonusMsg ? bonusMsg.trim() : null,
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
    const extraLogs = [...state.logs];
    const bonus = applyCasinoWinBonus(
      player,
      basePrize,
      casino.wager,
      state.rngState,
      state.seq,
      events,
      extraLogs,
    );
    const prize = bonus.finalPrize;
    const nextPlayers = state.players.map((p) => (p.id === playerId ? bonus.player : p));
    events.push({
      id: `evt_${state.seq}_casino_cashout`,
      type: 'CASINO_RESULT',
      title: `カジノ配当確定！ +${prize}G`,
      detail: `${player.name}が堅実に ${prize}G を手に入れた！${bonus.bonusMsg}`,
      actorId: playerId,
      accentColor: '#10b981',
      impactLines: [`獲得 +${prize}G`],
      affectedPlayerImpacts: [{ playerId, text: `+${prize}G`, color: '#10b981' }],
    });
    return {
      ...state,
      rngState: bonus.rngState,
      players: nextPlayers,
      casino: null,
      phase: 'TURN_END',
      logs: [...extraLogs, `${player.name}はハイ＆ローで ${prize}G を確定して引き上げた！`],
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
    'ドラゴン号は低確率だが一発13倍！',
    'ルーレットの黄金は9倍配当！',
  ]);
  return { tip: res.value, nextState: res.nextState };
}
