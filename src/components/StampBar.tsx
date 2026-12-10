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
      {/* 盤面左上寄りに表示されるスタンプ吹き出し（EventFeedと非干渉） */}
      <div className="fixed top-14 left-3 z-30 flex flex-col gap-1.5 pointer-events-none max-w-[240px]">
        {recentStamps.map((s) => (
          <div
            key={s.id}
            className="dq-window-gold animate-pop-bounce rounded-xl px-3 py-1.5 text-xs"
          >
            <div className="font-bold text-[#fde68a] text-xs">{s.playerName}</div>
            <div className="font-dq font-black text-white text-sm">{s.text}</div>
          </div>
        ))}
      </div>

      {/* スタンプ選択コマンドウィンドウ */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`min-h-[48px] px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 border transition cursor-pointer ${
            open
              ? 'bg-amber-400 text-slate-950 border-white'
              : 'bg-[#131c31] hover:bg-slate-800 text-[#fde68a] border-[#d4af37]/60'
          }`}
          title="スタンプを送る"
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span className="hidden md:inline">スタンプ</span>
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
            <div className="dq-window-gold fixed bottom-[76px] right-2.5 sm:right-4 w-64 rounded-2xl p-2 grid grid-cols-2 gap-1.5 z-30 shadow-2xl">
              {STAMPS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    onSendStamp(st.id, `${st.emoji} ${st.text}`);
                    setOpen(false);
                  }}
                  className="dq-cmd min-h-[42px] text-left px-2.5 py-2 rounded-lg bg-[#0b1120] hover:bg-slate-800 border border-[#d4af37]/35 text-xs font-bold text-white transition truncate cursor-pointer"
                >
                  {st.emoji} {st.text}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
};
