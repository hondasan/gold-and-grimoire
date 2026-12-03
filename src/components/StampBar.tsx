import React, { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { STAMPS } from '../data/characters';
import { StampMessage } from '../types/game';

interface StampBarProps {
  onSendStamp: (stampId: string, text: string) => void;
  recentStamps: StampMessage[];
}

export const StampBar: React.FC<StampBarProps> = ({ onSendStamp, recentStamps }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* 画面右上付近に表示されるドラクエ風スタンプ吹き出し */}
      <div className="fixed top-28 right-3 z-30 flex flex-col gap-1.5 pointer-events-none max-w-[240px]">
        {recentStamps.map((s) => (
          <div
            key={s.id}
            className="dq-window-gold animate-pop-bounce rounded-xl px-3 py-1.5 text-xs"
          >
            <div className="font-dq font-bold text-amber-300 text-[10px]">{s.playerName}</div>
            <div className="font-dq font-black text-white text-sm">{s.text}</div>
          </div>
        ))}
      </div>

      {/* ドラクエ風スタンプ選択コマンドウィンドウ */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="font-dq px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-200 font-bold text-xs flex items-center gap-1 border border-amber-400/70 transition"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="hidden sm:inline">スタンプ</span>
        </button>
        {open && (
          <div className="dq-window-gold absolute bottom-12 right-0 w-64 rounded-xl p-2 grid grid-cols-2 gap-1.5 z-50">
            {STAMPS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  onSendStamp(st.id, `${st.emoji} ${st.text}`);
                  setOpen(false);
                }}
                className="dq-cmd font-dq text-left px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/30 text-xs font-bold text-white transition truncate"
              >
                {st.emoji} {st.text}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
