import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEvent, JobId, LevelUpBannerInfo } from '../types/game';

export type UiNotificationKind = 'LEVEL_UP' | 'CUTIN' | 'YOUR_TURN' | 'TOAST';

export type UiNotificationItem =
  | {
      id: string;
      kind: 'LEVEL_UP';
      priority: 100;
      durationMs: number;
      info: LevelUpBannerInfo;
      jobId?: JobId;
      isHumanPlayer: boolean;
    }
  | {
      id: string;
      kind: 'CUTIN';
      priority: 80;
      durationMs: number;
      event: GameEvent;
    }
  | {
      id: string;
      kind: 'YOUR_TURN';
      priority: 60;
      durationMs: number;
      playerName: string;
      characterId: string;
      jobId: JobId;
      playerColor: string;
      level: number;
    }
  | {
      id: string;
      kind: 'TOAST';
      priority: 40;
      durationMs: number;
      event: GameEvent;
    };

function scaleDuration(baseMs: number, speedMult: 0.7 | 1 | 2): number {
  const factor = speedMult === 2 ? 0.55 : speedMult === 0.7 ? 1.25 : 1.0;
  return Math.max(650, Math.round(baseMs * factor));
}

export function useNotificationQueue(speedMult: 0.7 | 1 | 2) {
  const [queue, setQueue] = useState<UiNotificationItem[]>([]);
  const [active, setActive] = useState<UiNotificationItem | null>(null);
  const timerRef = useRef<number | null>(null);
  const speedRef = useRef(speedMult);
  speedRef.current = speedMult;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const promoteNext = useCallback(() => {
    setQueue((prev) => {
      if (prev.length === 0) {
        setActive(null);
        return prev;
      }
      const [head, ...rest] = prev;
      setActive(head);
      return rest;
    });
  }, []);

  const dismissCurrent = useCallback(() => {
    clearTimer();
    promoteNext();
  }, [clearTimer, promoteNext]);

  const enqueue = useCallback((items: UiNotificationItem[]) => {
    if (items.length === 0) return;
    setQueue((prev) => {
      const merged = [...prev, ...items];
      merged.sort((a, b) => b.priority - a.priority);
      return merged.slice(0, 10);
    });
  }, []);

  const clearAll = useCallback(() => {
    clearTimer();
    setQueue([]);
    setActive(null);
  }, [clearTimer]);

  // active が空で queue に要素があるとき即座に取り出す
  useEffect(() => {
    if (!active && queue.length > 0) {
      promoteNext();
    }
  }, [active, queue.length, promoteNext]);

  // 表示中アイテムのタイマー管理
  useEffect(() => {
    clearTimer();
    if (!active) return;
    const ms = scaleDuration(active.durationMs, speedRef.current);
    timerRef.current = window.setTimeout(() => {
      promoteNext();
    }, ms);
    return clearTimer;
  }, [active, clearTimer, promoteNext]);

  useEffect(() => clearTimer, [clearTimer]);

  return {
    activeNotification: active,
    enqueueNotifications: enqueue,
    dismissNotification: dismissCurrent,
    clearNotifications: clearAll,
  };
}
