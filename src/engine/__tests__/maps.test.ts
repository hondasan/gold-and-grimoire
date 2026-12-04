import { describe, expect, it } from 'vitest';
import { MAPS } from '../../data/maps';

describe('Map Definitions Integrity', () => {
  it('all 6 maps have symmetric neighbors, zero consecutive branches, bank, 4 marks, valid warps, and full reachability', () => {
    expect(MAPS.length).toBe(6);

    const expectedCounts: Record<string, number> = {
      royal_twin_ring: 29,
      pirate_wind_fort: 40,
      theater_aria: 28,
      oracle_casino_palace: 44,
    };

    for (const map of MAPS) {
      if (expectedCounts[map.id] !== undefined) {
        expect(map.tiles.length, `Exact tile count for ${map.id}`).toBe(expectedCounts[map.id]);
      }
      const byId = new Map(map.tiles.map((t) => [t.id, t]));
      expect(map.tiles.length).toBe(byId.size);

      // 銀行あり
      const banks = map.tiles.filter((t) => t.type === 'BANK');
      expect(banks.length).toBe(1);

      // 4マーク揃っている
      const marks = new Set(map.tiles.filter((t) => t.type === 'MARK').map((t) => t.mark));
      expect(marks.size).toBe(4);

      // 宝箱マスが2個以上ある
      const treasures = map.tiles.filter((t) => t.type === 'TREASURE');
      expect(treasures.length).toBeGreaterThanOrEqual(2);

      // 全タイルの中心間距離が 92px 以上（重なりゼロ保証）
      for (let i = 0; i < map.tiles.length; i++) {
        for (let j = i + 1; j < map.tiles.length; j++) {
          const a = map.tiles[i];
          const b = map.tiles[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          expect(
            dist,
            `Tiles ${a.id} and ${b.id} in ${map.id} too close (${dist.toFixed(1)}px)`,
          ).toBeGreaterThanOrEqual(92);
        }
      }

      // 双方向＆存在ノードチェック＆連続分岐ゼロチェック
      for (const tile of map.tiles) {
        expect(tile.neighbors.length).toBeGreaterThan(0);
        for (const nId of tile.neighbors) {
          const target = byId.get(nId);
          expect(target, `missing neighbor ${nId} in ${map.id}`).toBeDefined();
          expect(target!.neighbors).toContain(tile.id);
          if (tile.neighbors.length >= 3) {
            expect(
              target!.neighbors.length,
              `Consecutive branches ${tile.id} <-> ${target!.id} in ${map.id}`,
            ).toBeLessThan(3);
          }
        }
        if (tile.type === 'WARP') {
          expect(tile.warpTargetId).toBeDefined();
          const warpDest = byId.get(tile.warpTargetId!);
          expect(warpDest).toBeDefined();
          expect(warpDest!.type).toBe('WARP');
        }
      }

      // 銀行から全マスへBFSで到達可能
      const visited = new Set<string>([banks[0].id]);
      const queue = [banks[0].id];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        const t = byId.get(cur)!;
        for (const n of t.neighbors) {
          if (!visited.has(n)) {
            visited.add(n);
            queue.push(n);
          }
        }
      }
      expect(visited.size).toBe(map.tiles.length);

      // エリア内の全タイルが存在しSHOPであること
      for (const area of map.areas) {
        expect(area.tileIds.length).toBeGreaterThan(0);
        for (const tid of area.tileIds) {
          const t = byId.get(tid);
          expect(t).toBeDefined();
          expect(t!.type).toBe('SHOP');
          expect(t!.areaId).toBe(area.id);
        }
      }
    }
  });
});
