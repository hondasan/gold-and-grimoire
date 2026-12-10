import { MapDefinition, TileState } from '../../types/game';
import { SIMPLE_RING_MAP } from './simpleRing';
import { DUNGEON_ARENA_MAP } from './dungeonArena';
import { SUNLIGHT_RING_MAP } from './sunlightRing';
import { ROYAL_TWIN_RING_MAP } from './royalTwinRing';
import { PIRATE_WIND_FORT_MAP } from './pirateWindFort';
import { THEATER_ARIA_MAP } from './theaterAria';
import { ORACLE_CASINO_PALACE_MAP } from './oracleCasinoPalace';
import { ALEFGARD_MAP } from './alefgard';
import { DHARMA_SHRINE_MAP } from './dharmaShrine';
import { SLIME_ISLAND_MAP } from './slimeIsland';
import { RIBBON_CIRCUIT_MAP } from './ribbonCircuit';
import { CLOVER_LAND_MAP } from './cloverLand';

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
  normalizeMap(DUNGEON_ARENA_MAP),
  normalizeMap(SUNLIGHT_RING_MAP),
  normalizeMap(ROYAL_TWIN_RING_MAP),
  normalizeMap(PIRATE_WIND_FORT_MAP),
  normalizeMap(THEATER_ARIA_MAP),
  normalizeMap(ORACLE_CASINO_PALACE_MAP),
  normalizeMap(ALEFGARD_MAP),
  normalizeMap(DHARMA_SHRINE_MAP),
  normalizeMap(SLIME_ISLAND_MAP),
  normalizeMap(RIBBON_CIRCUIT_MAP),
  normalizeMap(CLOVER_LAND_MAP),
];

export const MAP_BY_ID: Record<string, MapDefinition> = Object.fromEntries(
  MAPS.map((m) => [m.id, m]),
);
