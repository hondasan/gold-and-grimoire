import { describe, expect, it } from 'vitest';
import { MAPS } from '../../data/maps';

describe('Map Definitions Integrity', () => {
  it('all 3 maps have symmetric neighbors, bank, 4 marks, valid warps, and full reachability', () => {
    expect(MAPS.length).toBe(3);

    for (const map of MAPS) {
      const byId = new Map(map.tiles.map((t) => [t.id, t]));
      expect(map.tiles.length).toBe(byId.size);

      // 銀行あり
      const banks = map.tiles.filter((t) => t.type === 'BANK');
      expect(banks.length).toBe(1);

      // 4マーク揃っている
      const marks = new Set(map.tiles.filter((t) => t.type === 'MARK').map((t) => t.mark));
      expect(marks.size).toBe(4);

      // 双方向＆存在ノードチェック
      for (const tile of map.tiles) {
        expect(tile.neighbors.length).toBeGreaterThan(0);
        for (const nId of tile.neighbors) {
          const target = byId.get(nId);
          expect(target, `missing neighbor ${nId} in ${map.id}`).toBeDefined();
          expect(target!.neighbors).toContain(tile.id);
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
