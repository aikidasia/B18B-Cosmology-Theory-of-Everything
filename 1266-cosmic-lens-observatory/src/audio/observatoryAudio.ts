import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

/**
 * Observatory audio engine combining the generated ambient space soundtrack
 * with a live Web Audio harmonic starlight synthesizer that resolves into a
 * clear, resonant D-major-9 chord as the player finds gravitational focus.
 */
export class ObservatoryAudio {
  private audio: AudioManager;
  private initialized = false;
  private harmonicStarted = false;
  private droneGain: GainNode | null = null;
  private chordGains: GainNode[] = [];
  private currentFocus = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.65,
      muteStorageKey: 'cosmic_lens_muted',
    });
  }

  public async unlockAndStart(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    await this.audio.unlock();
    try {
      await this.audio.load({
        ambient: 'assets/audio/observatory_ambient.mp3',
      });
      this.audio.playBgm('ambient', { loop: true, volume: 0.42, fadeMs: 1200 });
    } catch {
      // Fallback gracefully if ambient track fails to load
    }
    this.startStarlightHarmonicSynth();
  }

  private startStarlightHarmonicSynth(): void {
    if (this.harmonicStarted) return;
    const ctx = this.audio.context;
    const bgmBus = this.audio.bgmGain;
    if (!ctx || !bgmBus) return;
    this.harmonicStarted = true;

    const now = ctx.currentTime;

    // Warm low ambient starlight hum (D2 = 73.42 Hz)
    const droneOsc = ctx.createOscillator();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(73.42, now);
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(220, now);
    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.06, now);

    droneOsc.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(bgmBus);
    droneOsc.start(now);
    this.droneGain = droneGain;

    // Harmonic chord voices that bloom smoothly as focus approaches 100%:
    // A2 (110), D3 (146.83), F#3 (185.0), A3 (220.0), E4 (329.63)
    const freqs = [110.0, 146.83, 185.0, 220.0, 329.63];
    this.chordGains = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900 + idx * 250, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);

      osc.connect(lp);
      lp.connect(g);
      g.connect(bgmBus);
      osc.start(now);
      this.chordGains.push(g);
    });
  }

  public updateFocusHarmony(focus: number): void {
    this.currentFocus = Math.max(0, Math.min(1, focus));
    const ctx = this.audio.context;
    if (!ctx || !this.harmonicStarted) return;

    const now = ctx.currentTime;
    if (this.droneGain) {
      const humVol = 0.055 + this.currentFocus * 0.035;
      this.droneGain.gain.setTargetAtTime(humVol, now, 0.12);
    }

    // Smoothly bring in higher harmonic voices as alignment sharpens
    const thresholds = [0.22, 0.38, 0.56, 0.72, 0.85];
    const maxGains = [0.045, 0.042, 0.038, 0.032, 0.028];
    for (let i = 0; i < this.chordGains.length; i++) {
      const t = Math.max(
        0,
        Math.min(1, (this.currentFocus - thresholds[i]) / (1 - thresholds[i]))
      );
      const targetGain = t * t * maxGains[i];
      this.chordGains[i].gain.setTargetAtTime(targetGain, now, 0.14);
    }
  }

  public playUiClick(): void {
    const ctx = this.audio.context;
    const sfxBus = this.audio.sfxGain;
    if (!ctx || !sfxBus || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.055);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playRefractionChime(): void {
    const ctx = this.audio.context;
    const sfxBus = this.audio.sfxGain;
    if (!ctx || !sfxBus || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    // Sparkling D-major-9 ascending crystalline refraction arpeggio
    const notes = [587.33, 739.99, 880.0, 1174.66, 1318.51];
    notes.forEach((freq, i) => {
      const start = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.11, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.95);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(start);
      osc.stop(start + 1.0);
    });
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
