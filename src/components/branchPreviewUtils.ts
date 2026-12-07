import { getBranchPreviewOptions } from '../engine/board';
import { getShopFee, getShopPurchaseCost } from '../engine/economy';
import { calculateCombatPower, getScaledMonsterLevelDisplay } from '../engine/rpg';
import { GameState, PathOption, PlayerState, SuitMark, TileState } from '../types/game';

export interface BranchColorSpec {
  badge: string;
  hex: string;
  threeHex: number;
  bgCls: string;
  borderCls: string;
  textCls: string;
  ringCls: string;
}

export const BRANCH_PALETTE: BranchColorSpec[] = [
  {
    badge: '①',
    hex: '#f59e0b',
    threeHex: 0xf59e0b,
    bgCls: 'bg-amber-400 text-slate-950',
    borderCls: 'border-amber-300',
    textCls: 'text-amber-200',
    ringCls: 'ring-amber-400/70',
  },
  {
    badge: '②',
    hex: '#38bdf8',
    threeHex: 0x38bdf8,
    bgCls: 'bg-sky-400 text-slate-950',
    borderCls: 'border-sky-300',
    textCls: 'text-sky-200',
    ringCls: 'ring-sky-400/70',
  },
  {
    badge: '③',
    hex: '#10b981',
    threeHex: 0x10b981,
    bgCls: 'bg-emerald-400 text-slate-950',
    borderCls: 'border-emerald-300',
    textCls: 'text-emerald-200',
    ringCls: 'ring-emerald-400/70',
  },
  {
    badge: '④',
    hex: '#e879f9',
    threeHex: 0xe879f9,
    bgCls: 'bg-fuchsia-400 text-slate-950',
    borderCls: 'border-fuchsia-300',
    textCls: 'text-fuchsia-200',
    ringCls: 'ring-fuchsia-400/70',
  },
];

export type LandingTone = 'positive' | 'danger' | 'neutral' | 'boss';

export interface BranchLandingSummary {
  targetTileId: string;
  tileName: string;
  path: string[];
  actionLabel: string;
  shortLabel: string;
  tone: LandingTone;
  bonuses: string[];
  usedWarp: boolean;
}

export interface BranchDirectionSummary {
  nextTileId: string;
  nextTileName: string;
  compass: string;
  index: number;
  color: BranchColorSpec;
  options: PathOption[];
  landings: BranchLandingSummary[];
  targetTileIds: string[];
}

const MARK_SYM: Record<SuitMark, string> = {
  HEART: '♥',
  DIAMOND: '♦',
  SPADE: '♠',
  CLUB: '♣',
};

export function getCompassLabel(fromTile: TileState, toTile: TileState): string {
  const dx = toTile.x - fromTile.x;
  const dy = toTile.y - fromTile.y;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI; // 0:東, 90:南, -90:北, +-180:西
  if (angle >= -22.5 && angle < 22.5) return '→東';
  if (angle >= 22.5 && angle < 67.5) return '↘南東';
  if (angle >= 67.5 && angle < 112.5) return '↓南';
  if (angle >= 112.5 && angle < 157.5) return '↙南西';
  if (angle >= 157.5 || angle < -157.5) return '←西';
  if (angle >= -157.5 && angle < -112.5) return '↖北西';
  if (angle >= -112.5 && angle < -67.5) return '↑北';
  return '↗北東';
}

function describeLandingTile(
  state: GameState,
  tile: TileState,
  actor: PlayerState,
  viewer: PlayerState | null,
): { actionLabel: string; shortLabel: string; tone: LandingTone } {
  const refPlayer = viewer ?? actor;
  const refPower = calculateCombatPower(refPlayer);
  const bossOnTile =
    state.fieldBoss && state.fieldBoss.tileId === tile.id ? state.fieldBoss : null;
  if (bossOnTile) {
    return {
      actionLabel: `👑BOSS ${bossOnTile.name}`,
      shortLabel: `👑BOSS`,
      tone: 'boss',
    };
  }
  if (tile.raidedMonsterTier) {
    return {
      actionLabel: '👹占拠魔物とバトル!',
      shortLabel: '👹占拠魔物',
      tone: 'danger',
    };
  }

  const rivals =
    tile.type !== 'BANK'
      ? state.players.filter(
          (p) => !p.isEliminated && p.id !== actor.id && p.downTurns === 0 && p.positionTileId === tile.id,
        )
      : [];
  if (rivals.length > 0) {
    const rival = rivals[0];
    const rPower = calculateCombatPower(rival);
    const matchLabel =
      refPower > rPower * 1.1 ? '勝てる' : rPower > refPower * 1.1 ? '強敵!' : '互角';
    const rName = rival.name.replace('(CPU)', '').slice(0, 4);
    return {
      actionLabel: `⚔VS ${rName}(${matchLabel})`,
      shortLabel: `⚔VS(${matchLabel})`,
      tone: refPower > rPower * 1.1 ? 'positive' : 'danger',
    };
  }

  const owner = tile.ownerId ? state.players.find((p) => p.id === tile.ownerId) : null;
  if (owner && (tile.type === 'SHOP' || tile.type === 'VACANT')) {
    if (owner.id === actor.id) {
      return tile.type === 'SHOP'
        ? { actionLabel: '🏗増資できる(自店)', shortLabel: '🏗増資可', tone: 'positive' }
        : { actionLabel: '🏛自分の施設', shortLabel: '🏛自施設', tone: 'positive' };
    }
    const fee = getShopFee(state, tile, actor.cash, actor);
    if (fee > 0) {
      return {
        actionLabel: `💸払 ${fee}G`,
        shortLabel: `💸-${fee}G`,
        tone: 'danger',
      };
    }
    return { actionLabel: '💤休業中(0G)', shortLabel: '💤0G', tone: 'neutral' };
  }

  if (tile.type === 'SHOP' && !owner) {
    const price = getShopPurchaseCost(tile, actor);
    if (actor.cash >= price) {
      return {
        actionLabel: `🏪買 ${price}G`,
        shortLabel: `🏪買${price}G`,
        tone: 'positive',
      };
    }
    return {
      actionLabel: `🔒空店 ${price}G(資金不足)`,
      shortLabel: `🔒${price}G`,
      tone: 'neutral',
    };
  }

  switch (tile.type) {
    case 'BANK':
      return { actionLabel: '🏦銀行(給料/株)', shortLabel: '🏦銀行', tone: 'positive' };
    case 'TREASURE':
      return { actionLabel: '🎁宝箱!', shortLabel: '🎁宝箱', tone: 'positive' };
    case 'MARK': {
      const sym = tile.mark ? MARK_SYM[tile.mark] : '★';
      return { actionLabel: `${sym}マークマス`, shortLabel: `${sym}マーク`, tone: 'positive' };
    }
    case 'CHANCE':
      return { actionLabel: '❓チャンスカード', shortLabel: '❓チャンス', tone: 'neutral' };
    case 'CASINO':
      return { actionLabel: '🎰カジノ', shortLabel: '🎰カジノ', tone: 'neutral' };
    case 'STOCK':
      return { actionLabel: '📈株取引所', shortLabel: '📈株取引', tone: 'positive' };
    case 'ARMORY':
      return { actionLabel: '🗡武器・防具屋', shortLabel: '🗡武器屋', tone: 'neutral' };
    case 'ARCANE_SHOP':
      return { actionLabel: '🔮魔法・道具屋', shortLabel: '🔮魔法屋', tone: 'neutral' };
    case 'MONSTER': {
      const lv = getScaledMonsterLevelDisplay(tile.monsterTier ?? 1, state.turn);
      return { actionLabel: `⚔モンスター Lv${lv}`, shortLabel: `⚔敵Lv${lv}`, tone: 'danger' };
    }
    case 'HOLIDAY':
      return { actionLabel: '🌴リゾート休日', shortLabel: '🌴休日', tone: 'neutral' };
    case 'VACANT':
      return { actionLabel: '🏗空き地(建築可)', shortLabel: '🏗空き地', tone: 'positive' };
    case 'WARP': {
      const dest = tile.warpTargetId ? state.tiles[tile.warpTargetId] : null;
      return {
        actionLabel: dest ? `🌀ワープ→${dest.name}` : '🌀ワープ',
        shortLabel: '🌀ワープ',
        tone: 'neutral',
      };
    }
    default:
      return { actionLabel: tile.name, shortLabel: tile.name, tone: 'neutral' };
  }
}

export function buildBranchSummaries(
  state: GameState,
  currentPlayer: PlayerState | undefined,
  viewer: PlayerState | null,
): BranchDirectionSummary[] {
  if (
    !currentPlayer ||
    state.phase !== 'MOVING' ||
    !state.stepMove ||
    !state.stepMove.awaitingBranchChoice
  ) {
    return [];
  }

  const curTile = state.tiles[currentPlayer.positionTileId];
  if (!curTile) return [];

  const holidayMap: Record<string, boolean> = {};
  for (const p of state.players) holidayMap[p.id] = p.holidayTurns > 0;

  return state.stepMove.validNextTileIds
    .map((nextTileId, idx) => {
      const nextTile = state.tiles[nextTileId];
      if (!nextTile) return null;

      const color = BRANCH_PALETTE[idx % BRANCH_PALETTE.length];
      // 残り歩数そのままを渡す（内部で1歩目を処理するため二重減算しない）
      const options = getBranchPreviewOptions(
        state.tiles,
        currentPlayer.positionTileId,
        nextTileId,
        state.stepMove!.remainingSteps,
        currentPlayer.id,
        holidayMap,
      );

      const landings: BranchLandingSummary[] = options
        .map((opt) => {
          const targetTile = state.tiles[opt.targetTileId];
          if (!targetTile) return null;
          const desc = describeLandingTile(state, targetTile, currentPlayer, viewer);
          const bonuses: string[] = [];
          if (opt.passedBank) bonuses.push('🏦銀行通過!');
          if (opt.passedMarks.length > 0) {
            const syms = opt.passedMarks.map((m) => MARK_SYM[m.mark]).join('');
            bonuses.push(`${syms}マーク獲得!`);
          }
          if (opt.usedWarp) bonuses.push('🌀ワープ');
          if (opt.passedCheckpoints.length > 0) {
            const totalToll = opt.passedCheckpoints.reduce((s, c) => s + c.fee, 0);
            if (totalToll > 0) bonuses.push(`🚧関所 -${totalToll}G`);
          }
          return {
            targetTileId: opt.targetTileId,
            tileName: targetTile.name,
            path: opt.path,
            actionLabel: desc.actionLabel,
            shortLabel: desc.shortLabel,
            tone: desc.tone,
            bonuses,
            usedWarp: opt.usedWarp,
          };
        })
        .filter((x): x is BranchLandingSummary => Boolean(x));

      return {
        nextTileId,
        nextTileName: nextTile.name,
        compass: getCompassLabel(curTile, nextTile),
        index: idx,
        color,
        options,
        landings,
        targetTileIds: landings.map((l) => l.targetTileId),
      };
    })
    .filter((x): x is BranchDirectionSummary => Boolean(x));
}
