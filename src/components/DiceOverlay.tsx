import React, { useEffect, useState } from 'react';

interface DiceOverlayProps {
  diceKey: string | null;
  rolls: number[] | null;
  playerName: string;
  playerColor: string;
  isDarkLord: boolean;
  speedMult?: 0.7 | 1 | 2;
}

const TARGET_ROTATION: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

const PipGrid: React.FC<{ value: number }> = ({ value }) => {
  if (value > 6) {
    return (
      <div className="w-full h-full flex items-center justify-center font-dq font-black text-2xl text-amber-600 tabular-nums">
        {value}
      </div>
    );
  }
  const spots: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const active = spots[value] ?? [4];
  return (
    <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-2.5 gap-1">
      {Array.from({ length: 9 }).map((_, idx) => {
        const has = active.includes(idx);
        return (
          <div key={idx} className="flex items-center justify-center">
            {has && (
              <span
                className={`rounded-full block ${
                  value === 1
                    ? 'w-3.5 h-3.5 bg-rose-600 shadow-inner'
                    : 'w-2.5 h-2.5 bg-slate-800'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export const DiceOverlay: React.FC<DiceOverlayProps> = ({
  diceKey,
  rolls,
  playerName,
  playerColor,
  isDarkLord,
  speedMult = 1,
}) => {
  const [visible, setVisible] = useState(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!diceKey || !rolls || rolls.length === 0) return;
    setVisible(true);
    setSettled(false);
    const factor = speedMult === 2 ? 0.55 : speedMult === 0.7 ? 1.25 : 1.0;
    const hideDelay = Math.max(550, Math.round(1150 * factor));
    const t1 = window.setTimeout(() => setSettled(true), 50);
    const t2 = window.setTimeout(() => setVisible(false), hideDelay);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [diceKey, rolls, speedMult]);

  if (!visible || !rolls || rolls.length === 0) return null;
  const total = rolls.reduce((a, b) => a + b, 0);

  return (
    <div className="fixed inset-0 z-60 pointer-events-none flex items-center justify-center">
      <div className="dq-window-gold animate-dice-drop px-8 py-6 rounded-2xl flex flex-col items-center gap-4">
        <div className="font-dq flex items-center gap-2 text-sm font-black text-[#fde68a]">
          <span
            className="w-3 h-3 rounded-full border border-white"
            style={{ backgroundColor: playerColor }}
          />
          <span>{playerName} のサイコロ</span>
        </div>

        <div className="flex items-center gap-5">
          {rolls.map((val, idx) => {
            if (val > 6) {
              return (
                <div
                  key={idx}
                  className={`w-16 h-16 rounded-2xl border-4 flex items-center justify-center font-dq font-black text-3xl shadow-xl transition-transform duration-500 tabular-nums ${
                    isDarkLord
                      ? 'bg-gradient-to-br from-purple-700 to-rose-700 border-purple-300 text-white'
                      : 'bg-gradient-to-br from-amber-300 to-yellow-500 border-amber-100 text-amber-950'
                  }`}
                  style={{
                    transform: settled
                      ? 'rotate(360deg) scale(1)'
                      : `rotate(${idx * 60}deg) scale(0.7)`,
                  }}
                >
                  {val}
                </div>
              );
            }

            const target = TARGET_ROTATION[val] ?? { x: 0, y: 0 };
            const rotX = settled ? target.x + 720 : 120 + idx * 90;
            const rotY = settled ? target.y + 720 : 210 + idx * 110;
            const faceStyle =
              'absolute inset-0 rounded-xl border-2 border-slate-300 bg-gradient-to-br from-white to-slate-100 shadow-inner backface-hidden';

            return (
              <div key={idx} className="dice-scene w-16 h-16">
                <div
                  className="dice-cube relative w-16 h-16"
                  style={{
                    transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
                  }}
                >
                  <div className={faceStyle} style={{ transform: 'translateZ(32px)' }}>
                    <PipGrid value={1} />
                  </div>
                  <div className={faceStyle} style={{ transform: 'rotateY(180deg) translateZ(32px)' }}>
                    <PipGrid value={6} />
                  </div>
                  <div className={faceStyle} style={{ transform: 'rotateY(90deg) translateZ(32px)' }}>
                    <PipGrid value={2} />
                  </div>
                  <div className={faceStyle} style={{ transform: 'rotateY(-90deg) translateZ(32px)' }}>
                    <PipGrid value={5} />
                  </div>
                  <div className={faceStyle} style={{ transform: 'rotateX(90deg) translateZ(32px)' }}>
                    <PipGrid value={3} />
                  </div>
                  <div className={faceStyle} style={{ transform: 'rotateX(-90deg) translateZ(32px)' }}>
                    <PipGrid value={4} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="animate-pop-bounce px-5 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-dq font-black text-xl shadow-lg tabular-nums">
          {rolls.length > 1 ? `${rolls.join(' + ')} = ` : ''}
          {total} 歩
        </div>
      </div>
    </div>
  );
};
