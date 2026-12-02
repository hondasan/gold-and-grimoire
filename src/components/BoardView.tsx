import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Flame, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { getShopFee } from '../engine/economy';
import { GameState, SuitMark, TileState } from '../types/game';
import { CharPortrait } from './CharPortrait';

interface BoardViewProps {
  state: GameState;
  canChoosePath: boolean;
  onSelectPathTile: (tileId: string) => void;
  selectingTargetTile?: boolean;
  onSelectTargetTile?: (tileId: string) => void;
}

const MARK_SYMBOL: Record<SuitMark, { sym: string; cls: string }> = {
  SPADE: { sym: '♠', cls: 'text-slate-800' },
  HEART: { sym: '♥', cls: 'text-rose-500' },
  DIAMOND: { sym: '♦', cls: 'text-sky-500' },
  CLUB: { sym: '♣', cls: 'text-emerald-600' },
};

const FACILITY_SHORT: Record<string, string> = {
  CHECKPOINT: '🚧関所',
  TAX_OFFICE: '🏛税務',
  ARCANE_TOWER: '🔮魔塔',
  GUILD_BRANCH: '🛡ギルド',
};

export const BoardView: React.FC<BoardViewProps> = ({
  state,
  canChoosePath,
  onSelectPathTile,
  selectingTargetTile = false,
  onSelectTargetTile,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [inspectedTile, setInspectedTile] = useState<TileState | null>(null);

  const currentPlayer = state.players[state.currentPlayerIndex];
  const reachableSet = useMemo(
    () => new Set(state.pathOptions.map((p) => p.targetTileId)),
    [state.pathOptions],
  );

  // 初期フィット＆リサイズ対応
  const fitBoard = () => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const fit = Math.min(w / 1040, h / 710);
    const clamped = Math.max(0.38, Math.min(1.15, fit));
    setScale(clamped);
    setPan({
      x: (w - 1000 * clamped) / 2,
      y: (h - 680 * clamped) / 2,
    });
  };

  useEffect(() => {
    fitBoard();
    window.addEventListener('resize', fitBoard);
    return () => window.removeEventListener('resize', fitBoard);
  }, []);

  const focusCurrentPlayer = () => {
    const el = containerRef.current;
    if (!el || !currentPlayer) return;
    const tile = state.tiles[currentPlayer.positionTileId];
    if (!tile) return;
    const targetScale = Math.max(scale, 0.9);
    setScale(targetScale);
    setPan({
      x: el.clientWidth / 2 - tile.x * targetScale,
      y: el.clientHeight / 2 - tile.y * targetScale,
    });
  };

  // エッジリスト生成（重複なし）
  const edges = useMemo(() => {
    const seen = new Set<string>();
    const list: { from: TileState; to: TileState }[] = [];
    for (const id of state.tileOrder) {
      const tile = state.tiles[id];
      for (const nId of tile.neighbors) {
        const key = id < nId ? `${id}__${nId}` : `${nId}__${id}`;
        if (!seen.has(key) && state.tiles[nId]) {
          seen.add(key);
          list.push({ from: tile, to: state.tiles[nId] });
        }
      }
    }
    return list;
  }, [state.tileOrder, state.tiles]);

  // ワープペア
  const warpLines = useMemo(() => {
    const seen = new Set<string>();
    const list: { from: TileState; to: TileState }[] = [];
    for (const id of state.tileOrder) {
      const tile = state.tiles[id];
      if (tile.type === 'WARP' && tile.warpTargetId && state.tiles[tile.warpTargetId]) {
        const key =
          id < tile.warpTargetId ? `${id}_${tile.warpTargetId}` : `${tile.warpTargetId}_${id}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ from: tile, to: state.tiles[tile.warpTargetId] });
        }
      }
    }
    return list;
  }, [state.tileOrder, state.tiles]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button[data-tile]')) return;
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setScale((prev) => Math.max(0.35, Math.min(1.6, prev * factor)));
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onWheel={handleWheel}
      className="relative w-full h-full overflow-hidden bg-gradient-to-br from-sky-100 via-cyan-50 to-emerald-50 select-none touch-none cursor-grab active:cursor-grabbing"
    >
      {/* 明るい盤面装飾（背景のやわらかい雲・方眼） */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(#38bdf8 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* 盤面キャンバス */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: '0 0',
          width: 1000,
          height: 680,
        }}
        className="relative"
      >
        {/* 接続線 SVG */}
        <svg
          width={1000}
          height={680}
          className="absolute inset-0 pointer-events-none"
        >
          {edges.map((e, i) => (
            <g key={i}>
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#cbd5e1"
                strokeWidth={10}
                strokeLinecap="round"
              />
              <line
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                stroke="#ffffff"
                strokeWidth={5}
                strokeLinecap="round"
              />
            </g>
          ))}
          {warpLines.map((w, i) => (
            <line
              key={`w_${i}`}
              x1={w.from.x}
              y1={w.from.y}
              x2={w.to.x}
              y2={w.to.y}
              stroke="#a855f7"
              strokeWidth={3}
              strokeDasharray="8 6"
              opacity={0.65}
            />
          ))}
        </svg>

        {/* マスカード */}
        {state.tileOrder.map((tid) => {
          const tile = state.tiles[tid];
          const area = tile.areaId ? state.areas[tile.areaId] : null;
          const owner = tile.ownerId
            ? state.players.find((p) => p.id === tile.ownerId)
            : null;
          const isReachable = canChoosePath && reachableSet.has(tile.id);
          const isTargetCandidate =
            selectingTargetTile &&
            (tile.type === 'SHOP' || tile.type === 'VACANT');

          let bgClass = 'bg-white border-slate-300 text-slate-800';
          let topBadge = '';
          if (tile.type === 'BANK') {
            bgClass = 'bg-gradient-to-br from-amber-300 to-yellow-400 border-amber-600 text-amber-950';
            topBadge = '🏦 銀行';
          } else if (tile.type === 'MARK' && tile.mark) {
            bgClass = 'bg-white border-sky-400';
          } else if (tile.type === 'CHANCE') {
            bgClass = 'bg-amber-50 border-amber-400 text-amber-900';
            topBadge = '🃏 チャンス';
          } else if (tile.type === 'CASINO') {
            bgClass = 'bg-fuchsia-50 border-fuchsia-400 text-fuchsia-900';
            topBadge = '🎰 カジノ';
          } else if (tile.type === 'STOCK') {
            bgClass = 'bg-indigo-50 border-indigo-400 text-indigo-900';
            topBadge = '📈 株';
          } else if (tile.type === 'MONSTER') {
            bgClass = 'bg-rose-50 border-rose-400 text-rose-900';
            topBadge = `⚔️ Lv${tile.monsterTier ?? 1}`;
          } else if (tile.type === 'ARMORY') {
            bgClass = 'bg-orange-50 border-orange-400 text-orange-900';
            topBadge = '🗡 武具屋';
          } else if (tile.type === 'ARCANE_SHOP') {
            bgClass = 'bg-violet-50 border-violet-400 text-violet-900';
            topBadge = '📖 魔導屋';
          } else if (tile.type === 'WARP') {
            bgClass = 'bg-purple-100 border-purple-500 text-purple-900';
            topBadge = '🌀 ワープ';
          } else if (tile.type === 'VACANT') {
            bgClass = 'bg-emerald-50 border-emerald-400 text-emerald-950';
            topBadge = tile.facilityType ? FACILITY_SHORT[tile.facilityType] : '🏗 空き地';
          } else if (tile.type === 'HOLIDAY') {
            bgClass = 'bg-teal-50 border-teal-400 text-teal-900';
            topBadge = '🌴 休日';
          }

          const playersHere = state.players.filter(
            (p) => !p.isEliminated && p.positionTileId === tile.id,
          );

          return (
            <button
              key={tile.id}
              type="button"
              data-tile={tile.id}
              onClick={() => {
                if (isReachable) {
                  onSelectPathTile(tile.id);
                } else if (isTargetCandidate && onSelectTargetTile) {
                  onSelectTargetTile(tile.id);
                } else {
                  setInspectedTile(tile);
                }
              }}
              style={{
                left: tile.x - 42,
                top: tile.y - 30,
                width: 84,
                height: 60,
                borderColor: owner ? owner.color : undefined,
              }}
              className={`absolute rounded-xl border-[3px] shadow-md flex flex-col items-center justify-between p-1 transition-transform hover:scale-105 ${bgClass} ${
                (tile.cursedTurns ?? 0) > 0 ? 'animate-curse' : ''
              } ${
                isReachable
                  ? 'ring-4 ring-amber-400 scale-110 z-20 cursor-pointer animate-pulse'
                  : isTargetCandidate
                    ? 'ring-4 ring-purple-500 scale-105 z-20 cursor-pointer'
                    : 'z-10'
              }`}
            >
              {/* エリアカラー帯 or 種別 */}
              {area ? (
                <div
                  className="w-full h-2.5 rounded-t-md flex items-center justify-center text-[8px] font-black text-white"
                  style={{ backgroundColor: area.color }}
                >
                  {owner ? owner.name.slice(0, 4) : '空き店'}
                </div>
              ) : (
                <div className="text-[9px] font-black leading-tight truncate w-full text-center">
                  {tile.type === 'MARK' && tile.mark ? (
                    <span className={`text-base ${MARK_SYMBOL[tile.mark].cls}`}>
                      {MARK_SYMBOL[tile.mark].sym}
                    </span>
                  ) : (
                    topBadge
                  )}
                </div>
              )}

              {/* マス名 */}
              <div className="text-[9px] font-bold leading-tight text-center line-clamp-2 w-full px-0.5">
                {tile.name}
              </div>

              {/* 店舗価格・呪い表示 */}
              {tile.type === 'SHOP' || (tile.type === 'VACANT' && tile.ownerId) ? (
                <div className="flex items-center gap-0.5 text-[9px] font-black">
                  {(tile.cursedTurns ?? 0) > 0 && (
                    <Flame className="w-2.5 h-2.5 text-purple-600" />
                  )}
                  <span className={owner ? 'text-indigo-700' : 'text-slate-500'}>
                    {tile.shopValue ?? tile.basePrice}G
                  </span>
                </div>
              ) : (
                <div className="h-1" />
              )}

              {/* プレイヤーコマ群 */}
              {playersHere.length > 0 && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex -space-x-2 pointer-events-none">
                  {playersHere.map((p) => (
                    <div
                      key={p.id}
                      className={`rounded-full p-0.5 shadow-lg ${
                        p.id === currentPlayer?.id ? 'ring-2 ring-amber-400 scale-110' : ''
                      }`}
                      style={{ backgroundColor: p.color }}
                    >
                      <CharPortrait
                        characterId={p.characterId}
                        size="xs"
                        isDarkLord={p.darkLordTurns > 0}
                        className="rounded-full border"
                      />
                    </div>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* 盤面右下のズーム＆フォーカスコントロール */}
      <div className="absolute bottom-3 right-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(1.6, s + 0.15))}
          className="p-2 rounded-xl bg-white/95 shadow-md border border-slate-200 hover:bg-sky-50"
          title="拡大"
        >
          <ZoomIn className="w-4 h-4 text-slate-700" />
        </button>
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.35, s - 0.15))}
          className="p-2 rounded-xl bg-white/95 shadow-md border border-slate-200 hover:bg-sky-50"
          title="縮小"
        >
          <ZoomOut className="w-4 h-4 text-slate-700" />
        </button>
        <button
          type="button"
          onClick={focusCurrentPlayer}
          className="p-2 rounded-xl bg-white/95 shadow-md border border-slate-200 hover:bg-sky-50"
          title="手番プレイヤーへ移動"
        >
          <Crosshair className="w-4 h-4 text-indigo-600" />
        </button>
        <button
          type="button"
          onClick={fitBoard}
          className="p-2 rounded-xl bg-white/95 shadow-md border border-slate-200 hover:bg-sky-50"
          title="全体表示"
        >
          <Maximize2 className="w-4 h-4 text-slate-700" />
        </button>
      </div>

      {/* マス詳細ポップアップ */}
      {inspectedTile && (
        <div className="absolute top-3 left-3 z-30 bg-white/95 backdrop-blur border-2 border-sky-300 rounded-2xl p-3 shadow-xl max-w-xs text-xs">
          <div className="flex items-center justify-between gap-4 mb-1">
            <span className="font-black text-sm text-slate-900">{inspectedTile.name}</span>
            <button
              type="button"
              onClick={() => setInspectedTile(null)}
              className="text-slate-400 hover:text-slate-700 font-bold"
            >
              ✕
            </button>
          </div>
          {inspectedTile.areaId && state.areas[inspectedTile.areaId] && (
            <div className="flex items-center gap-1.5 mb-1">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: state.areas[inspectedTile.areaId].color }}
              />
              <span className="font-bold text-slate-700">
                {state.areas[inspectedTile.areaId].name}
              </span>
            </div>
          )}
          {inspectedTile.type === 'SHOP' && (
            <div className="space-y-0.5 text-slate-600">
              <div>
                店舗価格:{' '}
                <span className="font-bold text-slate-900">
                  {inspectedTile.shopValue ?? inspectedTile.basePrice}G
                </span>
              </div>
              <div>
                所有者:{' '}
                <span className="font-bold">
                  {inspectedTile.ownerId
                    ? state.players.find((p) => p.id === inspectedTile.ownerId)?.name
                    : 'なし（購入可能）'}
                </span>
              </div>
              {inspectedTile.ownerId && (
                <div>
                  現在買い物料:{' '}
                  <span className="font-bold text-rose-600">
                    {getShopFee(state, inspectedTile, currentPlayer?.cash ?? 1000)}G
                  </span>
                </div>
              )}
              {(inspectedTile.cursedTurns ?? 0) > 0 && (
                <div className="text-purple-700 font-bold">
                  🔥 呪い状態（残り{inspectedTile.cursedTurns}ターン・通行料半減＆増資不可）
                </div>
              )}
            </div>
          )}
          {inspectedTile.type === 'VACANT' && (
            <div className="text-slate-600">
              {inspectedTile.facilityType
                ? `建設済み施設: ${FACILITY_SHORT[inspectedTile.facilityType]}`
                : '空き地：購入して関所・税務署・魔導塔・ギルド支部を建設できます。'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
