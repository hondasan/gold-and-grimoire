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

  playDice() {
    for (let i = 0; i < 6; i++) {
      this.playTone(280 + (i % 3) * 110, 0.045, 'triangle', 0.11, i * 0.06);
    }
    this.playTone(740, 0.14, 'sine', 0.12, 0.42);
  }

  playStep() {
    this.playTone(480, 0.055, 'sine', 0.08, 0, 620);
  }

  playCoin() {
    this.playTone(987, 0.08, 'sine', 0.12, 0);
    this.playTone(1318, 0.2, 'sine', 0.12, 0.07);
  }

  playSlash() {
    this.playTone(540, 0.12, 'sawtooth', 0.14, 0, 120);
  }

  playMagic() {
    this.playTone(440, 0.15, 'triangle', 0.11, 0, 880);
    this.playTone(660, 0.25, 'sine', 0.11, 0.08, 1320);
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, i) =>
      this.playTone(n, i === notes.length - 1 ? 0.34 : 0.14, 'triangle', 0.14, i * 0.075),
    );
    this.playTone(1046.5, 0.38, 'sine', 0.09, 0.38);
  }

  playAlert() {
    this.playTone(220, 0.22, 'sawtooth', 0.12, 0, 160);
    this.playTone(180, 0.28, 'sawtooth', 0.12, 0.15, 110);
  }

  playStamp() {
    this.playTone(720, 0.08, 'sine', 0.09, 0);
    this.playTone(960, 0.1, 'sine', 0.09, 0.06);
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
