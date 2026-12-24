import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class ObservatoryAudio {
  private manager: AudioManager;
  private initialized = false;
  private bgmLoaded = false;
  private bgmStarted = false;

  // Continuous sub-bass periastron pulse nodes
  private subOsc: OscillatorNode | null = null;
  private subHarmonicOsc: OscillatorNode | null = null;
  private subLfo: OscillatorNode | null = null;
  private subLfoGain: GainNode | null = null;
  private subGain: GainNode | null = null;

  // Continuous shock compression hum nodes
  private chargeOsc: OscillatorNode | null = null;
  private chargeGain: GainNode | null = null;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.78,
      muteStorageKey: 'cosmic_dust_pinwheel_muted',
    });
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted) {
      this.unlock();
    }
    return muted;
  }

  public unlock(): void {
    void this.manager.unlock().then(() => {
      if (!this.initialized) {
        this.setupSynths();
        this.initialized = true;
      }
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        void this.manager
          .load({ cosmic_ambience: 'assets/audio/cosmic_ambience.mp3' })
          .then((res) => {
            if (res.loaded.includes('cosmic_ambience') && !this.bgmStarted) {
              this.bgmStarted = true;
              this.manager.playBgm('cosmic_ambience', { loop: true, volume: 0.48, fadeMs: 1200 });
            }
          });
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('cosmic_ambience', { loop: true, volume: 0.48, fadeMs: 900 });
      }
    });
  }

  private setupSynths(): void {
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    // Deep sub-bass periastron drone + pulse LFO
    const subGain = ctx.createGain();
    subGain.gain.value = 0.0001;

    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 140;

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 42;

    const subHarmonic = ctx.createOscillator();
    subHarmonic.type = 'triangle';
    subHarmonic.frequency.value = 84;

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.22;

    // LFO modulates sub-bass pulse throb
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 1.6;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.0;

    subOsc.connect(subFilter);
    subHarmonic.connect(harmGain);
    harmGain.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(sfxOut);

    lfo.connect(lfoGain);
    lfoGain.connect(subGain.gain);

    subOsc.start();
    subHarmonic.start();
    lfo.start();

    this.subOsc = subOsc;
    this.subHarmonicOsc = subHarmonic;
    this.subLfo = lfo;
    this.subLfoGain = lfoGain;
    this.subGain = subGain;

    // Shock compression charge hum
    const chargeOsc = ctx.createOscillator();
    chargeOsc.type = 'sawtooth';
    chargeOsc.frequency.value = 146.83; // D3
    const chargeFilter = ctx.createBiquadFilter();
    chargeFilter.type = 'bandpass';
    chargeFilter.frequency.value = 420;
    chargeFilter.Q.value = 3.2;
    const chargeGain = ctx.createGain();
    chargeGain.gain.value = 0.0001;

    chargeOsc.connect(chargeFilter);
    chargeFilter.connect(chargeGain);
    chargeGain.connect(sfxOut);
    chargeOsc.start();

    this.chargeOsc = chargeOsc;
    this.chargeGain = chargeGain;
  }

  /**
   * Updates continuous sub-bass periastron pulse and shock compression hum.
   */
  public updateContinuous(
    periastronProximity: number,
    shockCharge: number,
    isHolding: boolean,
    isPlaying: boolean,
  ): void {
    const ctx = this.manager.context;
    if (!ctx || !this.subGain || !this.subOsc || !this.subHarmonicOsc || !this.subLfo || !this.subLfoGain) {
      return;
    }

    const now = ctx.currentTime;
    const p = isPlaying ? Math.max(0, Math.min(1, periastronProximity)) : 0;
    // Deep sub-bass swells dramatically as stars approach periastron
    const targetSub = isPlaying ? 0.02 + Math.pow(p, 2.2) * 0.28 : 0.0001;
    const baseFreq = 36 + p * 22;
    const pulseRate = 1.1 + p * 3.8;

    this.subGain.gain.setTargetAtTime(targetSub, now, 0.08);
    this.subOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
    this.subHarmonicOsc.frequency.setTargetAtTime(baseFreq * 2, now, 0.08);
    this.subLfo.frequency.setTargetAtTime(pulseRate, now, 0.1);
    this.subLfoGain.gain.setTargetAtTime(isPlaying ? Math.pow(p, 2) * 0.08 : 0, now, 0.1);

    if (this.chargeOsc && this.chargeGain) {
      const activeCharge = isPlaying && isHolding && shockCharge > 0.01;
      const targetChargeGain = activeCharge ? 0.04 + shockCharge * 0.1 : 0.0001;
      const targetChargeFreq = 146.83 * (1 + shockCharge * 0.75);
      this.chargeGain.gain.setTargetAtTime(targetChargeGain, now, 0.04);
      this.chargeOsc.frequency.setTargetAtTime(targetChargeFreq, now, 0.04);
    }
  }

  /**
   * Shimmering cosmic chime + deep resonant boom when a carbon dust shell is forged.
   */
  public playShellForged(shellNumber: number, quality: number): void {
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;

    // 1. Deep resonant sub-bass impact
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(92, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.65);
    boomGain.gain.setValueAtTime(0.32, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
    boom.connect(boomGain);
    boomGain.connect(sfxOut);
    boom.start(now);
    boom.stop(now + 0.78);

    // 2. Shimmering harmonic D-minor9 chime ascending gently with shell count
    const pentatonicHz = [293.66, 349.23, 440.0, 523.25, 659.25, 783.99, 880.0];
    const baseIdx = Math.min(pentatonicHz.length - 3, Math.floor((shellNumber - 1) / 3));
    const chord = [
      pentatonicHz[baseIdx],
      pentatonicHz[baseIdx + 1],
      pentatonicHz[baseIdx + 2],
      pentatonicHz[baseIdx] * 2,
    ];
    if (quality >= 0.85) {
      chord.push(pentatonicHz[baseIdx + 2] * 2);
    }

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.055;
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11 / (1 + i * 0.2), start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);
      osc.connect(gain);
      gain.connect(sfxOut);
      osc.start(start);
      osc.stop(start + 1.4);
    });
  }

  public playToolUnlock(): void {
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.07;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain);
      gain.connect(sfxOut);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public playMilestoneFanfare(): void {
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.09;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      osc.connect(gain);
      gain.connect(sfxOut);
      osc.start(t);
      osc.stop(t + 2.3);
    });
  }

  public playUiClick(): void {
    const ctx = this.manager.context;
    const sfxOut = this.manager.sfxGain;
    if (!ctx || !sfxOut) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(sfxOut);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
