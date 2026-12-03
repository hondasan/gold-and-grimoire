import React from 'react';
import { Crosshair, Maximize2 } from 'lucide-react';
import { GameState } from '../types/game';
import { MonsterPixelSprite } from './PixelSprites';

interface MiniMapProps {
  state: GameState;
  autoFollow: boolean;
  onToggleCameraMode: () => void;
}

/**
 * 画面左下コーナーに常駐する金装飾フレーム全体ミニマップ
 * 所有地・特殊マス・4人現在位置・竜王ボスアイコンを表示し、タップで追従⇔全体俯瞰を切替
 */
export const MiniMap: React.FC<MiniMapProps> = ({
  state,
  autoFollow,
  onToggleCameraMode,
}) => {
  const W = state.canvasWidth || 1200;
  const H = state.canvasHeight || 780;
  const mapW = 166;
  const mapH = 108;
  const sx = mapW / W;
  const sy = mapH / H;
  const currentPlayer = state.players[state.currentPlayerIndex];

  return (
    <button
      type="button"
      onClick={onToggleCameraMode}
      title={autoFollow ? 'タップで盤面全体を表示' : 'タップで手番キャラにズーム追従'}
      className="hidden sm:block group text-left rounded-xl p-1.5 bg-gradient-to-b from-[#2b1b10] to-[#120b06] border-2 border-amber-400 shadow-[0_0_0_2px_#1c1108,0_8px_22px_rgba(0,0,0,0.8)] hover:brightness-110 transition cursor-pointer relative"
    >
      {/* 竜王の城マップ時は上部に紫の竜王ミニボスアイコンを飾る */}
      {state.mapId === 'dragon_castle' && (
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          <MonsterPixelSprite monsterId="m_dragon_lord_purple" size={32} />
        </div>
      )}

      <div
        className="relative rounded-md overflow-hidden bg-slate-950/90 border border-amber-500/50"
        style={{ width: mapW, height: mapH }}
      >
        {/* 接続ライン */}
        <svg width={mapW} height={mapH} className="absolute inset-0 pointer-events-none">
          {state.tileOrder.map((tid) => {
            const t = state.tiles[tid];
            return t.neighbors.map((nid) => {
              if (tid >= nid || !state.tiles[nid]) return null;
              const nt = state.tiles[nid];
              return (
                <line
                  key={`${tid}_${nid}`}
                  x1={t.x * sx}
                  y1={t.y * sy}
                  x2={nt.x * sx}
                  y2={nt.y * sy}
                  stroke="#94a3b8"
                  strokeOpacity={0.45}
                  strokeWidth={2}
                />
              );
            });
          })}
        </svg>

        {/* マスドット */}
        {state.tileOrder.map((tid) => {
          const t = state.tiles[tid];
          const owner = t.ownerId ? state.players.find((p) => p.id === t.ownerId) : null;
          let bg = '#e2e8f0';
          if (owner) bg = owner.color;
          else if (t.type === 'BANK') bg = '#facc15';
          else if (t.type === 'STOCK') bg = '#22c55e';
          else if (t.type === 'MONSTER') bg = '#ef4444';
          else if (t.type === 'MARK') bg = '#38bdf8';
          else if (t.type === 'CHANCE') bg = '#f97316';
          else if (t.type === 'WARP') bg = '#a855f7';

          return (
            <div
              key={`mm_${tid}`}
              style={{
                left: t.x * sx - 4,
                top: t.y * sy - 4,
                backgroundColor: bg,
              }}
              className="absolute w-2 h-2 rounded-[2px] border border-slate-950/80"
            />
          );
        })}

        {/* プレイヤー現在地ドット */}
        {state.players.map((p) => {
          if (p.isEliminated) return null;
          const t = state.tiles[p.positionTileId];
          if (!t) return null;
          const isCur = p.id === currentPlayer?.id;
          return (
            <div
              key={`mmp_${p.id}`}
              style={{
                left: t.x * sx - (isCur ? 5 : 4),
                top: t.y * sy - (isCur ? 5 : 4),
                backgroundColor: p.color,
              }}
              className={`absolute rounded-full border border-white shadow ${
                isCur ? 'w-2.5 h-2.5 ring-2 ring-amber-300 z-20 animate-pulse' : 'w-2 h-2 z-10'
              }`}
            />
          );
        })}
      </div>

      <div className="mt-1 flex items-center justify-between text-[9px] font-dq font-black text-amber-200 px-0.5">
        <span className="truncate max-w-[92px]">{state.mapName}</span>
        <span className="inline-flex items-center gap-0.5 text-sky-300">
          {autoFollow ? (
            <>
              <Maximize2 className="w-2.5 h-2.5" />
              全体
            </>
          ) : (
            <>
              <Crosshair className="w-2.5 h-2.5" />
              追従
            </>
          )}
        </span>
      </div>
    </button>
  );
};
