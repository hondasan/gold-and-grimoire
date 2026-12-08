import { PathOption, SuitMark, TileState } from '../types/game';

interface SearchFrame {
  tileId: string;
  prevTileId: string | null;
  remaining: number;
  path: string[];
  passedBank: boolean;
  passedMarks: { tileId: string; mark: SuitMark }[];
  passedCheckpoints: { tileId: string; ownerId: string; fee: number }[];
  usedWarp: boolean;
}

export function getCheckpointToll(tile: TileState): number {
  const base = tile.shopValue ?? tile.basePrice ?? 260;
  return Math.min(120, Math.max(30, Math.floor(base * 0.25)));
}

export function getValidNextTiles(
  tiles: Record<string, TileState>,
  currentTileId: string,
  prevTileId: string | null,
): string[] {
  const current = tiles[currentTileId];
  if (!current) return [];
  const valid = current.neighbors.filter((n) => n !== prevTileId);
  return valid.length > 0 ? valid : [...current.neighbors];
}

export function getBranchPreviewOptions(
  tiles: Record<string, TileState>,
  currentTileId: string,
  nextTileId: string,
  remainingSteps: number,
  playerId: string,
  playersHolidayMap: Record<string, boolean>,
): PathOption[] {
  const nextTile = tiles[nextTileId];
  if (!nextTile) return [];

  const firstPassedBank = nextTile.type === 'BANK';
  const firstPassedMarks =
    nextTile.type === 'MARK' && nextTile.mark
      ? [{ tileId: nextTile.id, mark: nextTile.mark }]
      : [];
  const firstPassedCheckpoints =
    nextTile.type === 'VACANT' &&
    nextTile.facilityType === 'CHECKPOINT' &&
    nextTile.ownerId &&
    nextTile.ownerId !== playerId &&
    !playersHolidayMap[nextTile.ownerId] &&
    (nextTile.cursedTurns ?? 0) === 0
      ? [
          {
            tileId: nextTile.id,
            ownerId: nextTile.ownerId,
            fee: getCheckpointToll(nextTile),
          },
        ]
      : [];

  if (remainingSteps <= 1) {
    if (nextTile.type === 'WARP' && nextTile.warpTargetId && tiles[nextTile.warpTargetId]) {
      const warpTarget = tiles[nextTile.warpTargetId];
      return [
        {
          targetTileId: warpTarget.id,
          path: [currentTileId, nextTileId, warpTarget.id],
          passedBank: firstPassedBank || warpTarget.type === 'BANK',
          passedMarks: firstPassedMarks,
          passedCheckpoints: firstPassedCheckpoints,
          usedWarp: true,
        },
      ];
    }
    return [
      {
        targetTileId: nextTileId,
        path: [currentTileId, nextTileId],
        passedBank: firstPassedBank,
        passedMarks: firstPassedMarks,
        passedCheckpoints: firstPassedCheckpoints,
        usedWarp: false,
      },
    ];
  }

  // 通過時はワープせずそのまま先のマスへ進む
  const opts = getReachablePaths(
    tiles,
    nextTileId,
    currentTileId,
    remainingSteps - 1,
    playerId,
    playersHolidayMap,
  );
  return opts.map((opt) => {
    const mergedMarks = [...firstPassedMarks];
    for (const m of opt.passedMarks) {
      if (!mergedMarks.some((em) => em.tileId === m.tileId)) {
        mergedMarks.push(m);
      }
    }
    return {
      ...opt,
      path: [currentTileId, ...opt.path],
      passedBank: firstPassedBank || opt.passedBank,
      passedMarks: mergedMarks,
      passedCheckpoints: [...firstPassedCheckpoints, ...opt.passedCheckpoints],
    };
  });
}

export function getBranchPreviewTargets(
  tiles: Record<string, TileState>,
  currentTileId: string,
  nextTileId: string,
  remainingSteps: number,
  playerId: string,
  playersHolidayMap: Record<string, boolean>,
): string[] {
  return getBranchPreviewOptions(
    tiles,
    currentTileId,
    nextTileId,
    remainingSteps,
    playerId,
    playersHolidayMap,
  ).map((o) => o.targetTileId);
}

export function getReachablePaths(
  tiles: Record<string, TileState>,
  startTileId: string,
  prevTileId: string | null,
  steps: number,
  playerId: string,
  playersHolidayMap: Record<string, boolean>,
): PathOption[] {
  if (steps <= 0) {
    return [
      {
        targetTileId: startTileId,
        path: [startTileId],
        passedBank: false,
        passedMarks: [],
        passedCheckpoints: [],
        usedWarp: false,
      },
    ];
  }

  const results: PathOption[] = [];
  const stack: SearchFrame[] = [
    {
      tileId: startTileId,
      prevTileId,
      remaining: steps,
      path: [startTileId],
      passedBank: false,
      passedMarks: [],
      passedCheckpoints: [],
      usedWarp: false,
    },
  ];

  while (stack.length > 0) {
    const frame = stack.pop()!;
    if (frame.remaining === 0) {
      results.push({
        targetTileId: frame.tileId,
        path: frame.path,
        passedBank: frame.passedBank,
        passedMarks: frame.passedMarks,
        passedCheckpoints: frame.passedCheckpoints,
        usedWarp: frame.usedWarp,
      });
      continue;
    }

    const current = tiles[frame.tileId];
    if (!current) continue;

    const validNeighbors = current.neighbors.filter((n) => n !== frame.prevTileId);
    const candidates = validNeighbors.length > 0 ? validNeighbors : current.neighbors;

    for (const nextId of candidates) {
      const nextTile = tiles[nextId];
      if (!nextTile) continue;

      const nextPath = [...frame.path, nextId];
      let nextPassedBank = frame.passedBank || nextTile.type === 'BANK';
      const nextMarks = [...frame.passedMarks];
      if (nextTile.type === 'MARK' && nextTile.mark) {
        if (!nextMarks.some((m) => m.tileId === nextTile.id)) {
          nextMarks.push({ tileId: nextTile.id, mark: nextTile.mark });
        }
      }

      const nextCheckpoints = [...frame.passedCheckpoints];
      if (
        nextTile.type === 'VACANT' &&
        nextTile.facilityType === 'CHECKPOINT' &&
        nextTile.ownerId &&
        nextTile.ownerId !== playerId &&
        !playersHolidayMap[nextTile.ownerId] &&
        (nextTile.cursedTurns ?? 0) === 0
      ) {
        nextCheckpoints.push({
          tileId: nextTile.id,
          ownerId: nextTile.ownerId,
          fee: getCheckpointToll(nextTile),
        });
      }

      // ワープマスは「残り1歩＝ピッタリ停止」のときのみ発動し、通過時は素通りする
      const isExactWarpStop =
        frame.remaining === 1 &&
        nextTile.type === 'WARP' &&
        Boolean(nextTile.warpTargetId) &&
        Boolean(tiles[nextTile.warpTargetId!]);
      if (isExactWarpStop) {
        const warpTarget = tiles[nextTile.warpTargetId!];
        const warpPath = [...nextPath, warpTarget.id];
        if (warpTarget.type === 'BANK') {
          nextPassedBank = true;
        }
        stack.push({
          tileId: warpTarget.id,
          prevTileId: null, // ワープ後はどの方向にも進める
          remaining: 0,
          path: warpPath,
          passedBank: nextPassedBank,
          passedMarks: nextMarks,
          passedCheckpoints: nextCheckpoints,
          usedWarp: true,
        });
      } else {
        stack.push({
          tileId: nextId,
          prevTileId: frame.tileId,
          remaining: frame.remaining - 1,
          path: nextPath,
          passedBank: nextPassedBank,
          passedMarks: nextMarks,
          passedCheckpoints: nextCheckpoints,
          usedWarp: frame.usedWarp,
        });
      }
    }
  }

  // 同じ終点マスに対しては「マーク通過数＋銀行通過が多く、関所通過コストが少ない」代表ルートを残す
  const bestByTarget = new Map<string, PathOption>();
  const scoreOption = (opt: PathOption) => {
    const markScore = opt.passedMarks.length * 1000;
    const bankScore = opt.passedBank ? 500 : 0;
    const tollCost = opt.passedCheckpoints.reduce((acc, c) => acc + c.fee, 0);
    return markScore + bankScore - tollCost;
  };

  for (const opt of results) {
    const prev = bestByTarget.get(opt.targetTileId);
    if (!prev || scoreOption(opt) > scoreOption(prev)) {
      bestByTarget.set(opt.targetTileId, opt);
    }
  }

  return Array.from(bestByTarget.values());
}
