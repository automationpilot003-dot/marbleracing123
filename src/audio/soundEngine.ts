/**
 * Procedural Web Audio API Sound Engine
 * Provides rich arcade SFX and dynamic multi-theme procedural background music.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private bgmInterval: number | null = null;
  private currentMood: string = 'arcade';
  private stepCounter: number = 0;
  private lastCollisionTime: number = 0;

  constructor() {
    // AudioContext will be initialized on first user interaction or auto-started
  }

  public init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.85, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.9, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      if (this.ctx.state === 'suspended') {
        const resume = () => {
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
          }
          window.removeEventListener('pointerdown', resume);
          window.removeEventListener('keydown', resume);
        };
        window.addEventListener('pointerdown', resume);
        window.addEventListener('keydown', resume);
      }
    } catch {
      console.warn('Web Audio API not supported or blocked');
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // --- SOUND EFFECTS ---

  public playCountdownBeep(isGo: boolean = false) {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;

    if (!isGo) {
      // Standard 3, 2, 1 beep (440Hz warm sine with smooth envelope)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.5, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      // GO! Fanfare chord (880Hz + 1100Hz + 1320Hz bright saw/square chord)
      const freqs = [659.25, 880, 1174.66, 1318.51];
      freqs.forEach((freq) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.4);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

        osc.connect(gain);
        gain.connect(this.sfxGain);

        osc.start(now);
        osc.stop(now + 0.7);
      });
    }
  }

  public playCollision(intensity: number = 0.5) {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    if (now - this.lastCollisionTime < 0.04) return; // Throttle dense collisions
    this.lastCollisionTime = now;

    const clampedIntensity = Math.min(Math.max(intensity, 0.1), 1.0);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const startFreq = 200 + clampedIntensity * 280;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);

    gain.gain.setValueAtTime(clampedIntensity * 0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playBounce() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playRampWhoosh() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.2);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playElimination() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.45);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playWinnerFanfare() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const notes = [
      { f: 523.25, t: 0.0, d: 0.15 }, // C5
      { f: 659.25, t: 0.15, d: 0.15 }, // E5
      { f: 783.99, t: 0.30, d: 0.18 }, // G5
      { f: 1046.50, t: 0.48, d: 0.65 }, // C6
      { f: 1318.51, t: 0.52, d: 0.60 }, // E6 harmony
    ];

    notes.forEach((note) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, now + note.t);

      gain.gain.setValueAtTime(0, now + note.t);
      gain.gain.linearRampToValueAtTime(0.4, now + note.t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.t + note.d);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now + note.t);
      osc.stop(now + note.t + note.d + 0.05);
    });
  }

  public playRescueChime() {
    this.init();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const chimeNotes = [
      { f: 659.25, t: 0.0 }, // E5
      { f: 880.00, t: 0.08 }, // A5
      { f: 1174.66, t: 0.16 }, // D6
      { f: 1760.00, t: 0.24 }, // A6
    ];

    chimeNotes.forEach((cn) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(cn.f, now + cn.t);

      gain.gain.setValueAtTime(0, now + cn.t);
      gain.gain.linearRampToValueAtTime(0.22, now + cn.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + cn.t + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now + cn.t);
      osc.stop(now + cn.t + 0.38);
    });
  }

  // --- PROCEDURAL BACKGROUND MUSIC SYNTHESIZER ---

  public startMusic(mood: string = 'arcade') {
    this.currentMood = mood;
    if (this.bgmInterval) return;

    this.bgmInterval = window.setInterval(() => {
      this.tickMusic();
    }, 145); // ~103 BPM 16th notes
  }

  public stopMusic() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  public setMood(mood: string) {
    this.currentMood = mood;
  }

  private tickMusic() {
    if (this.isMuted || !this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const step = this.stepCounter % 32;
    this.stepCounter++;

    // Scales based on mood
    let root = 220; // A3
    let melodyScale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; // Major pentatonic C

    if (this.currentMood === 'desert') {
      root = 196; // G
      melodyScale = [293.66, 311.13, 369.99, 392.00, 440.00, 466.16]; // Phrygian dominant vibe
    } else if (this.currentMood === 'ice') {
      root = 261.63; // C
      melodyScale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; // Bright high bells
    } else if (this.currentMood === 'volcano') {
      root = 110; // Low A
      melodyScale = [220.00, 233.08, 277.18, 293.66, 329.63, 349.23]; // Heavy minor
    } else if (this.currentMood === 'space') {
      root = 174.61; // F
      melodyScale = [349.23, 392.00, 440.00, 523.25, 659.25, 698.46]; // Lydian space
    }

    // Bassline (Quarter notes & syncopated 8ths)
    if (step % 4 === 0 || step % 8 === 6) {
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      const bassFreq = (root / 2) * (step % 16 >= 8 ? (step % 16 >= 12 ? 1.33 : 1.125) : 1.0);

      bassOsc.type = this.currentMood === 'volcano' || this.currentMood === 'electro' ? 'sawtooth' : 'triangle';
      bassOsc.frequency.setValueAtTime(bassFreq, now);

      bassGain.gain.setValueAtTime(0.22, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      bassOsc.connect(bassGain);
      bassGain.connect(this.musicGain);

      bassOsc.start(now);
      bassOsc.stop(now + 0.24);
    }

    // Arpeggiated Melody
    if (step % 2 === 0 && Math.random() > 0.15) {
      const noteIdx = (step * 3 + Math.floor(step / 4)) % melodyScale.length;
      const noteFreq = melodyScale[noteIdx];

      const melOsc = this.ctx.createOscillator();
      const melGain = this.ctx.createGain();

      melOsc.type = this.currentMood === 'ice' ? 'sine' : 'square';
      melOsc.frequency.setValueAtTime(noteFreq, now);

      melGain.gain.setValueAtTime(0.06, now);
      melGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      melOsc.connect(melGain);
      melGain.connect(this.musicGain);

      melOsc.start(now);
      melOsc.stop(now + 0.2);
    }

    // Hi-hat / Shaker click
    if (step % 2 === 1) {
      const hhOsc = this.ctx.createOscillator();
      const hhGain = this.ctx.createGain();

      hhOsc.type = 'triangle';
      hhOsc.frequency.setValueAtTime(2400 + (step % 4) * 800, now);

      hhGain.gain.setValueAtTime(0.04, now);
      hhGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      hhOsc.connect(hhGain);
      hhGain.connect(this.musicGain);

      hhOsc.start(now);
      hhOsc.stop(now + 0.05);
    }
  }
}

export const sound = new SoundEngine();
