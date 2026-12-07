import React from 'react';
import { Crosshair, Maximize2 } from 'lucide-react';
import { GameState, SuitMark } from '../types/game';
import type { CameraMode } from './BoardView';

export interface MiniMapBranchMarker {
  tileId: string;
  badges: string;
  colorHex: string;
  highlighted: boolean;
}

interface MiniMapProps {
  state: GameState;
  viewerPlayerId?: string | null;
  cameraMode: CameraMode;
  onToggleCameraMode: () => void;
  onJumpToBoardPos?: (x: number, y: number) => void;
  viewportBoxRef?: React.RefObject<HTMLDivElement | null>;
  branchMarkers?: MiniMapBranchMarker[];
}

const MARK_BADGE: Record<SuitMark, { sym: string; colorCls: string }> = {
  HEART: { sym: '♥', colorCls: 'text-rose-600' },
  DIAMOND: { sym: '♦', colorCls: 'text-sky-600' },
  CLUB: { sym: '♣', colorCls: 'text-emerald-600' },
  SPADE: { sym: '♠', colorCls: 'text-slate-900' },
};

/**
 * 商用いたスト風 高視認性レーダーミニマップ
 * ・所有物件カラー明確表示・♥♦♣♠マーク強調（未獲得マークは金色リング）・ボス脈動マーカー
 * ・リアルタイムカメラ視野枠表示・任意位置クリックでカメラジャンプ
 */
export const MiniMap: React.FC<MiniMapProps> = ({
  state,
  viewerPlayerId,
  cameraMode,
  onToggleCameraMode,
  onJumpToBoardPos,
  viewportBoxRef,
  branchMarkers = [],
}) => {
  const W = state.canvasWidth || 1200;
  const H = state.canvasHeight || 780;
  const mapW = 224;
  const mapH = 146;
  const sx = mapW / W;
  const sy = mapH / H;
  const currentPlayer = state.players[state.currentPlayerIndex];
  const viewer =
    (viewerPlayerId ? state.players.find((p) => p.id === viewerPlayerId) : null) ??
    state.players.find((p) => !p.isCpu) ??
    currentPlayer;
  const mapBgUrl = `${import.meta.env.BASE_URL}assets/maps/${state.mapId}.jpg`;

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onJumpToBoardPos) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    onJumpToBoardPos(rx * W, ry * H);
  };

  return (
    <div className="hidden sm:flex flex-col rounded-xl p-1.5 bg-gradient-to-b from-[#2b1b10] to-[#120b06] border-2 border-amber-400 shadow-[0_0_0_2px_#1c1108,0_10px_28px_rgba(0,0,0,0.88)]">
      {/* クリックでカメラジャンプ可能な高コントラスト・レーダー盤面 */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleMapClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onToggleCameraMode();
        }}
        title="クリックした位置へカメラを移動"
        className="relative rounded-lg overflow-hidden bg-slate-950 border border-amber-500/60 cursor-crosshair select-none"
        style={{ width: mapW, height: mapH }}
      >
        <img
          src={mapBgUrl}
          alt={state.mapName}
          className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
          draggable={false}
        />
        <div className="absolute inset-0 bg-slate-950/45 pointer-events-none" />

        {/* 接続道路ライン */}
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
                  stroke="#e2e8f0"
                  strokeOpacity={0.55}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              );
            });
          })}
        </svg>

        {/* マス（未所有／所有物件の白縁カラー明確表示／BANK星／♥♦♣♠マーク強調） */}
        {state.tileOrder.map((tid) => {
          const t = state.tiles[tid];
          const owner = t.ownerId ? state.players.find((p) => p.id === t.ownerId) : null;
          const area = t.areaId ? state.areas[t.areaId] : null;
          const isBoss = Boolean(state.fieldBoss && state.fieldBoss.tileId === tid);

          if (t.type === 'MARK' && t.mark) {
            const mb = MARK_BADGE[t.mark];
            const needsMark = viewer ? !viewer.marks.includes(t.mark) : false;
            return (
              <div
                key={`mm_${tid}`}
                style={{ left: t.x * sx - 7, top: t.y * sy - 7 }}
                className={`absolute w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center shadow pointer-events-none z-15 ${
                  needsMark
                    ? 'ring-2 ring-amber-400 border border-amber-500 animate-pulse'
                    : 'border border-slate-700'
                }`}
              >
                <span className={`text-[10px] leading-none font-black ${mb.colorCls}`}>
                  {mb.sym}
                </span>
              </div>
            );
          }

          if (t.type === 'BANK') {
            return (
              <div
                key={`mm_${tid}`}
                style={{ left: t.x * sx - 6, top: t.y * sy - 6 }}
                className="absolute w-3 h-3 rounded-sm bg-amber-300 border border-slate-950 flex items-center justify-center text-[8px] font-black text-slate-950 shadow z-15 pointer-events-none"
              >
                $
              </div>
            );
          }

          if (owner) {
            return (
              <div
                key={`mm_${tid}`}
                style={{
                  left: t.x * sx - 5,
                  top: t.y * sy - 5,
                  backgroundColor: owner.color,
                }}
                className="absolute w-2.5 h-2.5 rounded-[3px] border border-white shadow-sm z-10 pointer-events-none"
              />
            );
          }

          let bg = area?.color ?? '#cbd5e1';
          if (t.type === 'STOCK') bg = '#22c55e';
          else if (t.type === 'MONSTER') bg = '#ef4444';
          else if (t.type === 'CHANCE') bg = '#f97316';
          else if (t.type === 'WARP') bg = t.warpColor ?? '#a855f7';
          else if (t.type === 'TREASURE') bg = '#eab308';
          else if (t.type === 'CASINO') bg = '#d946ef';

          return (
            <div
              key={`mm_${tid}`}
              style={{
                left: t.x * sx - 3.5,
                top: t.y * sy - 3.5,
                backgroundColor: bg,
              }}
              className={`absolute w-[7px] h-[7px] rounded-[2px] border border-slate-950/80 pointer-events-none ${
                isBoss ? 'ring-2 ring-rose-500 animate-ping' : ''
              }`}
            />
          );
        })}

        {/* フィールドボス王冠ビーコン */}
        {state.fieldBoss && state.tiles[state.fieldBoss.tileId] && (() => {
          const bt = state.tiles[state.fieldBoss!.tileId];
          return (
            <div
              style={{ left: bt.x * sx - 8, top: bt.y * sy - 8 }}
              className="absolute w-4 h-4 rounded-full bg-rose-600 border border-amber-300 flex items-center justify-center text-[9px] shadow-lg z-25 pointer-events-none animate-pulse"
            >
              👑
            </div>
          );
        })()}

        {/* 分岐停止予定マーカー（画面外の着地先も一目で把握可能） */}
        {branchMarkers.map((bm) => {
          const bt = state.tiles[bm.tileId];
          if (!bt) return null;
          return (
            <div
              key={`mm_bm_${bm.tileId}`}
              style={{
                left: bt.x * sx - 9,
                top: bt.y * sy - 9,
                backgroundColor: bm.colorHex,
              }}
              className={`absolute w-[18px] h-[18px] rounded-full border-2 border-white text-slate-950 flex items-center justify-center text-[9px] font-black shadow-lg z-25 pointer-events-none ${
                bm.highlighted ? 'scale-125 ring-2 ring-white animate-pulse' : 'animate-pulse'
              }`}
            >
              {bm.badges.slice(0, 2)}
            </div>
          );
        })}

        {/* 4プレイヤー現在地ドット（手番プレイヤーは白金波紋で最前面強調） */}
        {state.players.map((p) => {
          if (p.isEliminated) return null;
          const t = state.tiles[p.positionTileId];
          if (!t) return null;
          const isCur = p.id === currentPlayer?.id;
          return (
            <div
              key={`mmp_${p.id}`}
              style={{
                left: t.x * sx - (isCur ? 6 : 4.5),
                top: t.y * sy - (isCur ? 6 : 4.5),
                backgroundColor: p.color,
              }}
              className={`absolute rounded-full border-2 border-white shadow pointer-events-none ${
                isCur ? 'w-3 h-3 ring-2 ring-amber-300 z-30 animate-pulse' : 'w-2.5 h-2.5 z-20'
              }`}
            />
          );
        })}

        {/* リアルタイム カメラ視野枠（ref直接更新でReact再レンダーゼロ） */}
        <div
          ref={viewportBoxRef}
          className="absolute border-2 border-amber-300/90 bg-amber-300/10 rounded-[2px] pointer-events-none z-30 shadow-[0_0_8px_rgba(251,191,36,0.5)]"
          style={{ left: '0%', top: '0%', width: '100%', height: '100%' }}
        />
      </div>

      {/* 下部バー：マップ名 ＋ 追従／全体切替ボタン（クリック最優先） */}
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-dq font-black px-0.5">
        <span className="truncate max-w-[116px] text-amber-200">{state.mapName}</span>
        <button
          type="button"
          onClick={onToggleCameraMode}
          className={`px-2 py-0.5 rounded-md border flex items-center gap-1 transition cursor-pointer ${
            cameraMode === 'OVERVIEW'
              ? 'bg-sky-400 text-slate-950 border-white shadow'
              : cameraMode === 'FOLLOW'
                ? 'bg-amber-400 text-slate-950 border-white shadow'
                : 'bg-slate-800 text-amber-200 border-amber-400/60 hover:bg-slate-700'
          }`}
          title={cameraMode === 'OVERVIEW' ? 'クリックで手番キャラを追従' : 'クリックで盤面全体を表示'}
        >
          {cameraMode === 'OVERVIEW' ? (
            <>
              <Crosshair className="w-3 h-3" />
              手番を追従
            </>
          ) : (
            <>
              <Maximize2 className="w-3 h-3" />
              全体を見る
            </>
          )}
        </button>
      </div>
    </div>
  );
};
