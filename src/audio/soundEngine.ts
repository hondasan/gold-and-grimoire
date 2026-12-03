import { GameEventType } from '../types/game';

const MUTE_KEY = 'itadaki_sound_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(mute: boolean) {
    this.muted = mute;
    try {
      localStorage.setItem(MUTE_KEY, mute ? 'true' : 'false');
    } catch {
      // ignore
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCursor() {
    this.playTone(980, 0.04, 'square', 0.06, 0, 1180);
  }

  playDice() {
    for (let i = 0; i < 6; i++) {
      this.playTone(260 + (i % 3) * 115, 0.04, 'square', 0.075, i * 0.055);
    }
    this.playTone(784, 0.14, 'triangle', 0.12, 0.36);
  }

  playStep() {
    this.playTone(392, 0.045, 'triangle', 0.09, 0, 523);
  }

  playCoin() {
    this.playTone(987.77, 0.07, 'square', 0.08, 0);
    this.playTone(1318.51, 0.22, 'square', 0.08, 0.065);
  }

  playSlash() {
    this.playTone(620, 0.09, 'sawtooth', 0.11, 0, 140);
    this.playTone(280, 0.1, 'square', 0.08, 0.04, 90);
  }

  playMagic() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.playTone(n, 0.09, 'square', 0.065, i * 0.045);
    });
  }

  playHeal() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.14, 'triangle', 0.1, i * 0.07);
    });
  }

  playLevelUp() {
    // レトロ王道レベルアップファンファーレ
    const melody: [number, number, number][] = [
      [523.25, 0.09, 0],
      [523.25, 0.09, 0.1],
      [523.25, 0.09, 0.2],
      [659.25, 0.14, 0.32],
      [587.33, 0.11, 0.48],
      [659.25, 0.11, 0.61],
      [783.99, 0.42, 0.74],
    ];
    melody.forEach(([freq, dur, delay]) => {
      this.playTone(freq, dur, 'square', 0.08, delay);
      this.playTone(freq / 2, dur, 'triangle', 0.09, delay);
    });
  }

  playAlert() {
    this.playTone(220, 0.18, 'square', 0.09, 0, 165);
    this.playTone(175, 0.26, 'square', 0.09, 0.14, 110);
  }

  playStamp() {
    this.playTone(784, 0.065, 'square', 0.065, 0);
    this.playTone(1046.5, 0.1, 'square', 0.065, 0.055);
  }

  playForEvent(type: GameEventType) {
    switch (type) {
      case 'DICE_ROLLED':
        this.playDice();
        break;
      case 'PLAYER_MOVED':
        this.playStep();
        break;
      case 'SALARY_PAID':
      case 'DIVIDEND_PAID':
      case 'SHOP_BOUGHT':
      case 'SHOP_INVESTED':
      case 'AUCTION_WON':
        this.playCoin();
        break;
      case 'LEVEL_UP':
      case 'BLOOD_AWAKENING':
      case 'JOB_CHANGED':
      case 'GAME_WON':
        this.playLevelUp();
        break;
      case 'BATTLE_START':
      case 'BATTLE_CLASH':
        this.playSlash();
        break;
      case 'SPELL_CAST':
        this.playMagic();
        break;
      case 'DARK_LORD_RISE':
      case 'SHOP_5X_BUYOUT':
      case 'PRANK_TITLE':
        this.playAlert();
        break;
      default:
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
