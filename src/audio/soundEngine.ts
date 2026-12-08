import { GameEventType } from '../types/game';

const MUTE_KEY = 'itadaki_sound_muted_v1';
const BGM_KEY = 'itadaki_bgm_enabled_v1';

export type BgmMode = 'FIELD' | 'BATTLE' | 'NONE';

const FIELD_MELODY: [number, number][] = [
  [523.25, 196.0],
  [659.25, 261.63],
  [783.99, 196.0],
  [659.25, 261.63],
  [880.0, 220.0],
  [783.99, 196.0],
  [659.25, 261.63],
  [587.33, 196.0],
  [523.25, 196.0],
  [587.33, 246.94],
  [659.25, 261.63],
  [783.99, 196.0],
  [880.0, 220.0],
  [987.77, 246.94],
  [1046.5, 261.63],
  [783.99, 196.0],
];

const BATTLE_MELODY: [number, number][] = [
  [659.25, 164.81],
  [659.25, 196.0],
  [783.99, 164.81],
  [880.0, 220.0],
  [987.77, 196.0],
  [880.0, 164.81],
  [783.99, 196.0],
  [698.46, 174.61],
  [659.25, 164.81],
  [587.33, 146.83],
  [659.25, 164.81],
  [783.99, 196.0],
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private bgmEnabled: boolean;
  private bgmMode: BgmMode = 'NONE';
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
      this.bgmEnabled = localStorage.getItem(BGM_KEY) === 'true';
    } catch {
      this.muted = false;
      this.bgmEnabled = false;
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
    if (mute) {
      this.stopBgmTimer();
    } else if (this.bgmEnabled && this.bgmMode !== 'NONE') {
      this.startBgmTimer();
    }
  }

  isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  setBgmEnabled(on: boolean) {
    this.bgmEnabled = on;
    try {
      localStorage.setItem(BGM_KEY, on ? 'true' : 'false');
    } catch {
      // ignore
    }
    if (on && !this.muted && this.bgmMode !== 'NONE') {
      this.startBgmTimer();
    } else {
      this.stopBgmTimer();
    }
  }

  setBgmMode(mode: BgmMode) {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this.bgmStep = 0;
    this.stopBgmTimer();
    if (this.bgmEnabled && !this.muted && mode !== 'NONE') {
      this.startBgmTimer();
    }
  }

  private stopBgmTimer() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmTimer() {
    this.stopBgmTimer();
    if (typeof window === 'undefined') return;
    const tempoMs = this.bgmMode === 'BATTLE' ? 165 : 260;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled || this.bgmMode === 'NONE') return;
      const pattern = this.bgmMode === 'BATTLE' ? BATTLE_MELODY : FIELD_MELODY;
      const [lead, bass] = pattern[this.bgmStep % pattern.length];
      this.bgmStep += 1;
      this.playTone(lead, tempoMs / 1000 * 0.72, 'square', 0.028, 0);
      this.playTone(bass, tempoMs / 1000 * 0.85, 'triangle', 0.036, 0);
    }, tempoMs);
  }

  playYourTurn() {
    const notes: [number, number, number][] = [
      [587.33, 0.07, 0],
      [783.99, 0.07, 0.07],
      [987.77, 0.08, 0.14],
      [1174.66, 0.22, 0.22],
    ];
    notes.forEach(([f, dur, d]) => {
      this.playTone(f, dur, 'square', 0.08, d);
      this.playTone(f / 2, dur, 'triangle', 0.09, d);
    });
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
    // レトロ王道レベルアップファンファーレ（豪華3和音＋上昇アルペジオ）
    const melody: [number, number, number][] = [
      [523.25, 0.085, 0],
      [523.25, 0.085, 0.095],
      [523.25, 0.085, 0.19],
      [659.25, 0.13, 0.31],
      [587.33, 0.11, 0.46],
      [659.25, 0.11, 0.59],
      [783.99, 0.14, 0.72],
      [1046.5, 0.48, 0.86],
    ];
    melody.forEach(([freq, dur, delay]) => {
      this.playTone(freq, dur, 'square', 0.085, delay);
      this.playTone(freq * 0.5, dur, 'triangle', 0.1, delay);
    });
  }

  playBigCelebration() {
    // 転職・独占・王宮進化・激レア武具獲得時の豪華祝祭ファンファーレ
    const melody: [number, number, number][] = [
      [523.25, 0.08, 0],
      [659.25, 0.08, 0.085],
      [783.99, 0.08, 0.17],
      [1046.5, 0.18, 0.26],
      [987.77, 0.1, 0.46],
      [1046.5, 0.1, 0.57],
      [1318.51, 0.46, 0.69],
    ];
    melody.forEach(([freq, dur, delay]) => {
      this.playTone(freq, dur, 'square', 0.08, delay);
      this.playTone(freq * 0.75, dur, 'triangle', 0.08, delay);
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

  playCasinoSpin() {
    for (let i = 0; i < 6; i++) {
      this.playTone(440 + i * 75, 0.045, 'square', 0.055, i * 0.065);
    }
  }

  playSlotStop(index = 0) {
    const pitches = [587.33, 659.25, 783.99];
    this.playTone(pitches[index % 3] ?? 659.25, 0.08, 'square', 0.09, 0, 440);
  }

  playCasinoWin(isJackpot = false) {
    if (isJackpot) {
      this.playBigCelebration();
      return;
    }
    const notes: [number, number, number][] = [
      [783.99, 0.07, 0],
      [987.77, 0.07, 0.075],
      [1174.66, 0.1, 0.15],
      [1567.98, 0.28, 0.25],
    ];
    notes.forEach(([f, dur, d]) => {
      this.playTone(f, dur, 'square', 0.075, d);
    });
  }

  playCounterSpark() {
    this.playTone(880, 0.06, 'sawtooth', 0.1, 0, 1480);
    this.playTone(440, 0.16, 'square', 0.1, 0.06, 180);
  }

  playCritImpact() {
    this.playTone(920, 0.08, 'square', 0.11, 0, 1560);
    this.playTone(210, 0.22, 'sawtooth', 0.12, 0.04, 75);
  }

  playKoCoffin() {
    const notes: [number, number, number][] = [
      [392.0, 0.14, 0],
      [349.23, 0.14, 0.16],
      [311.13, 0.18, 0.32],
      [261.63, 0.36, 0.52],
    ];
    notes.forEach(([f, dur, d]) => {
      this.playTone(f, dur, 'triangle', 0.11, d);
    });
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
      case 'GAME_WON':
        this.playLevelUp();
        break;
      case 'JOB_CHANGED':
      case 'JOB_MASTERED':
      case 'AREA_MONOPOLY':
      case 'SHOP_ROYAL_EVOLVE':
      case 'RARE_LOOT':
      case 'FIELD_BOSS_DEFEATED':
        this.playBigCelebration();
        break;
      case 'BATTLE_START':
      case 'BATTLE_CLASH':
        this.playSlash();
        break;
      case 'SPELL_CAST':
        this.playMagic();
        break;
      case 'DARK_LORD_RISE':
      case 'DARK_LORD_REVERT':
      case 'FIELD_BOSS_SPAWN':
      case 'FIELD_BOSS_ACTION':
      case 'FIELD_BOSS_LEAVE':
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
