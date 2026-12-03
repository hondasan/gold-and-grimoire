import { SHOP_ARMORS, SHOP_WEAPONS } from '../data/items';
import { ALL_JOB_IDS, isJobUnlocked } from '../data/jobs';
import { GameState } from '../types/game';
import { getBranchPreviewTargets } from './board';
import { getAreaChainCount } from './economy';
import { previewEquipmentPurchase } from './rpg';

/**
 * 初心者が迷わず楽しく遊べるよう、現在状況に応じた「おすすめ一言ヒント」を返す
 */
export function getActionHint(state: GameState, playerId: string | null): string | null {
  if (!playerId) return null;
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;

  const current = state.players[state.currentPlayerIndex];
  if (!current || current.id !== playerId) return null;

  if (state.phase === 'PRE_ROLL') {
    if (player.marks.length >= 4) {
      return '🏦 全4マーク達成！ 銀行を通ってドカンと給料をもらおう！';
    }
    if (player.marks.length === 3) {
      return '🎲 あと1マークで銀行サラリー！ 残りのマーク方面を目指そう';
    }
    if (player.items.includes('it_triple_dice') || player.items.includes('it_twin_dice')) {
      return '✨ 加速ダイスを持っています！「道具」ボタンから使うと一気に周回できます';
    }
    const ownAreaWithCash = state.areaOrder.find(
      (aid) =>
        getAreaChainCount(state, aid, player.id) >= 2 &&
        player.cash >= state.areas[aid].stockPrice * 5 &&
        (player.stocks[aid] ?? 0) === 0,
    );
    if (ownAreaWithCash) {
      const idx = state.areaOrder.indexOf(ownAreaWithCash);
      return `📈 自店が揃っているエリア [${String.fromCharCode(65 + idx)}] の株を銀行で買うと大儲け！`;
    }
    return '🎲 サイコロを振って空き店やマークを集めよう！';
  }

  if (state.phase === 'MOVING' && state.stepMove?.awaitingBranchChoice) {
    const holidayMap: Record<string, boolean> = {};
    for (const p of state.players) holidayMap[p.id] = p.holidayTurns > 0;
    const remaining = state.stepMove.remainingSteps;

    for (const nextId of state.stepMove.validNextTileIds) {
      const targets = getBranchPreviewTargets(
        state.tiles,
        player.positionTileId,
        nextId,
        remaining,
        player.id,
        holidayMap,
      );
      const hasBank = player.marks.length >= 4 && targets.some((t) => state.tiles[t]?.type === 'BANK');
      if (hasBank) {
        return `💡 「${state.tiles[nextId]?.name}」方面で銀行サラリーに到達できます！`;
      }
      const hasBuyable = targets.some((t) => {
        const tile = state.tiles[t];
        return tile?.type === 'SHOP' && !tile.ownerId && player.cash >= (tile.basePrice ?? 250);
      });
      if (hasBuyable) {
        return `💡 「${state.tiles[nextId]?.name}」方面は買える空き店に止まれます！`;
      }
    }
    return '🧭 矢印にカーソルを合わせると到着予定マスを確認できます';
  }

  if (state.phase === 'SHOP_ACTION' && state.pendingShop) {
    const tile = state.tiles[state.pendingShop.tileId];
    if (state.pendingShop.mode === 'BUY_EMPTY' && tile?.areaId) {
      const area = state.areas[tile.areaId];
      const ownCount = getAreaChainCount(state, tile.areaId, player.id);
      if (ownCount + 1 === area.tileIds.length) {
        return '🔥 これを買うとエリア独占！買い物料も株価も大幅アップ！';
      }
      if (ownCount >= 1) {
        return '✨ 同エリア連鎖で買い物料アップ！買って育てる大チャンス！';
      }
      if (player.cash >= (tile.basePrice ?? 250)) {
        return '🏪 空き店は序盤の収入源！資金に余裕があれば買っておこう';
      }
    }
    if (state.pendingShop.mode === 'INVEST_OWN' && tile?.areaId) {
      const held = player.stocks[tile.areaId] ?? 0;
      if (held > 0) {
        return `📈 このエリアの株を ${held}株 保有中！増資で株価も資産も一気に増加！`;
      }
      return '🏗 増資するとライバルが止まった時の買い物料とレベルEXPが増えます！';
    }
  }

  if (state.phase === 'PASSING_BANK' && state.bankPass) {
    const canUnlockJob = ALL_JOB_IDS.some(
      (jid) => jid !== player.jobId && isJobUnlocked(player, jid),
    );
    if (canUnlockJob) {
      return '⚔️ 「転職」タブで新しい上位職へ転職できるようになっています！';
    }
    const ownShopAreaIdx = state.areaOrder.findIndex(
      (aid) => getAreaChainCount(state, aid, player.id) >= 1,
    );
    if (ownShopAreaIdx >= 0) {
      const tag = String.fromCharCode(65 + ownShopAreaIdx);
      return `💡 自分の店があるエリア [${tag}] の株を買ってから増資すると大儲け！`;
    }
  }

  if (state.phase === 'EQUIPMENT_SHOP') {
    const isArmory = state.pendingEquipShopType === 'ARMORY';
    if (isArmory) {
      const hasUpgrade = [...SHOP_WEAPONS, ...SHOP_ARMORS].some((item) => {
        const pv = previewEquipmentPurchase(player, item.id);
        return pv.verdict === 'UPGRADE' && player.cash >= pv.netCost;
      });
      if (hasUpgrade) {
        return '🗡 今の装備より戦闘力が上がる武具が購入できます！（旧装備は自動で50%下取り）';
      }
    }
    return '🏷 N → R → SR → SSR → UR の順で強くなります！';
  }

  return null;
}
