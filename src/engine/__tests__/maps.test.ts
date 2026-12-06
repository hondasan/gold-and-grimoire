import { describe, expect, it } from 'vitest';
import { MAPS } from '../../data/maps';

describe('Map Definitions Integrity', () => {
  it('all 11 maps have symmetric neighbors, zero consecutive branches, bank, 4 marks, valid warps, and full reachability', () => {
    expect(MAPS.length).toBe(11);

    const expectedCounts: Record<string, number> = {
      royal_twin_ring: 29,
      pirate_wind_fort: 40,
      theater_aria: 28,
      oracle_casino_palace: 44,
      alefgard: 69,
      dharma_shrine: 74,
      slime_island: 61,
      ribbon_circuit: 34,
      clover_land: 49,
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

      // 銀行から全マスへBFSで到達可能（ワープ接続を含む）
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
        if (t.type === 'WARP' && t.warpTargetId && !visited.has(t.warpTargetId)) {
          visited.add(t.warpTargetId);
          queue.push(t.warpTargetId);
        }
      }
      expect(visited.size).toBe(map.tiles.length);

      if (map.id === 'alefgard') {
        const warpTiles = map.tiles.filter((t) => t.type === 'WARP');
        expect(warpTiles.length).toBe(2);
        expect(warpTiles[0].warpTargetId).toBe(warpTiles[1].id);
        expect(warpTiles[1].warpTargetId).toBe(warpTiles[0].id);

        const islandTiles = map.tiles.filter((t) => t.id.startsWith('isl_'));
        expect(islandTiles.length).toBe(8);
        expect(islandTiles.filter((t) => t.type === 'TREASURE').length).toBe(2);
        expect(
          islandTiles.filter((t) => t.type === 'MONSTER' && t.monsterTier === 3).length,
        ).toBe(2);
        expect(islandTiles.filter((t) => t.type === 'SHOP').length).toBe(3);
        expect(islandTiles.filter((t) => t.type === 'WARP').length).toBe(1);
      }

      if (map.id === 'dharma_shrine' || map.id === 'slime_island') {
        expect(map.diceMax).toBe(7);
        const warpTiles = map.tiles.filter((t) => t.type === 'WARP');
        expect(warpTiles.length).toBe(map.id === 'dharma_shrine' ? 10 : 4);
        const byColor = new Map<string, typeof warpTiles>();
        for (const wt of warpTiles) {
          expect(wt.warpColor).toBeDefined();
          const partner = byId.get(wt.warpTargetId!);
          expect(partner).toBeDefined();
          expect(partner!.warpTargetId).toBe(wt.id);
          expect(partner!.warpColor).toBe(wt.warpColor);
          const list = byColor.get(wt.warpColor!) ?? [];
          list.push(wt);
          byColor.set(wt.warpColor!, list);
        }
        for (const [, pair] of byColor) {
          expect(pair.length).toBe(2);
        }
      }

      if (map.id === 'ribbon_circuit') {
        expect(map.diceMax).toBe(6);
        expect(map.tiles.filter((t) => t.type === 'WARP').length).toBe(0);
      }

      if (map.id === 'clover_land') {
        expect(map.diceMax).toBe(8);
        expect(map.areas.length).toBe(9);
        expect(map.tiles.filter((t) => t.type === 'SHOP').length).toBe(36);
        expect(map.tiles.filter((t) => t.type === 'VACANT').length).toBe(0);
        expect(map.tiles.filter((t) => t.type === 'WARP').length).toBe(0);
      }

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
