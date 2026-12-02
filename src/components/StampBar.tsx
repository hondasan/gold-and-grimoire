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
      {/* 画面右上付近に表示されるスタンプ吹き出し */}
      <div className="fixed top-28 right-3 z-30 flex flex-col gap-1.5 pointer-events-none max-w-[230px]">
        {recentStamps.map((s) => (
          <div
            key={s.id}
            className="animate-pop-bounce bg-white/95 border-2 border-amber-400 rounded-2xl px-3 py-1.5 shadow-lg text-xs"
          >
            <div className="font-bold text-indigo-700 text-[10px]">{s.playerName}</div>
            <div className="font-black text-slate-800 text-sm">{s.text}</div>
          </div>
        ))}
      </div>

      {/* スタンプ選択ポップオーバー */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs flex items-center gap-1 border border-amber-300 transition"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="hidden sm:inline">スタンプ</span>
        </button>
        {open && (
          <div className="absolute bottom-12 right-0 w-64 bg-white rounded-2xl shadow-2xl border-2 border-amber-300 p-2 grid grid-cols-2 gap-1.5 z-50">
            {STAMPS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  onSendStamp(st.id, `${st.emoji} ${st.text}`);
                  setOpen(false);
                }}
                className="text-left px-2 py-1.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 text-xs font-bold text-slate-800 transition truncate"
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
