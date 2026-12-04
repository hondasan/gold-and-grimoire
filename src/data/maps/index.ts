import { MapDefinition, TileState } from '../../types/game';
import { SIMPLE_RING_MAP } from './simpleRing';
import { SUNLIGHT_RING_MAP } from './sunlightRing';
import { GRAND_METRO_CROSS_MAP } from './grandMetroCross';
import { ASTRAL_ISLANDS_MAP } from './astralIslands';
import { DRAGON_CASTLE_MAP } from './dragonCastle';
import { ROYAL_TWIN_RING_MAP } from './royalTwinRing';
import { PIRATE_WIND_FORT_MAP } from './pirateWindFort';
import { THEATER_ARIA_MAP } from './theaterAria';
import { ORACLE_CASINO_PALACE_MAP } from './oracleCasinoPalace';

// 隣接グラフが必ず双方向になるように正規化する
function normalizeMap(def: MapDefinition): MapDefinition {
  const byId = new Map<string, TileState>();
  const cloned = def.tiles.map((tile) => ({
    ...tile,
    neighbors: [...tile.neighbors],
    cursedTurns: 0,
    ownerId: null,
    facilityType: null,
  }));
  cloned.forEach((t) => byId.set(t.id, t));

  for (const tile of cloned) {
    for (const nId of tile.neighbors) {
      const target = byId.get(nId);
      if (target && !target.neighbors.includes(tile.id)) {
        target.neighbors.push(tile.id);
      }
    }
  }
  return { ...def, tiles: cloned };
}

export const MAPS: MapDefinition[] = [
  normalizeMap(SIMPLE_RING_MAP),
  normalizeMap(SUNLIGHT_RING_MAP),
  normalizeMap(GRAND_METRO_CROSS_MAP),
  normalizeMap(ASTRAL_ISLANDS_MAP),
  normalizeMap(DRAGON_CASTLE_MAP),
  normalizeMap(ROYAL_TWIN_RING_MAP),
  normalizeMap(PIRATE_WIND_FORT_MAP),
  normalizeMap(THEATER_ARIA_MAP),
  normalizeMap(ORACLE_CASINO_PALACE_MAP),
];

export const MAP_BY_ID: Record<string, MapDefinition> = Object.fromEntries(
  MAPS.map((m) => [m.id, m]),
);
