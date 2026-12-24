import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class CosmosAudio {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastTickMs = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'primordial_star_forge_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    try {
      const res = await this.audio.load({
        cosmos_bgm: 'assets/audio/cosmos_ambient.mp3',
      });
      this.bgmLoaded = res.loaded.includes('cosmos_bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('cosmos_bgm', { loop: true, volume: 0.34, fadeMs: 1200 });
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  setVolume(bgm: number, sfx: number): void {
    this.audio.setBgmVolume(bgm);
    this.audio.setSfxVolume(sfx);
  }

  private getCtxAndBus(): { ctx: AudioContext; bus: GainNode } | null {
    if (this.audio.isMuted()) return null;
    this.audio.unlock();
    const ctx = this.audio.context;
    const bus = this.audio.sfxGain;
    if (!ctx || !bus) return null;
    return { ctx, bus };
  }

  playUiClick(): void {
    const out = this.getCtxAndBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playSliderTick(pitchNorm: number): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTickMs < 48) return;
    this.lastTickMs = nowMs;

    const out = this.getCtxAndBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const freq = 320 + Math.max(0, Math.min(1, pitchNorm)) * 520;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playIgnite(starMassSolar: number): void {
    const out = this.getCtxAndBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;

    // Deep gravitational collapse sweep + crystalline fusion bloom
    const baseFreq = starMassSolar > 40 ? 110 : 196;
    const freqs = [baseFreq, baseFreq * 1.5, baseFreq * 2, baseFreq * 3];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f * 0.65, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.35);
      osc.frequency.exponentialRampToValueAtTime(f * 1.04, now + 1.1);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, now);
      filter.frequency.exponentialRampToValueAtTime(2800, now + 0.45);
      filter.frequency.exponentialRampToValueAtTime(900, now + 1.25);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.09, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 1.35);
    });
  }

  playStabilize(): void {
    const out = this.getCtxAndBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;
    [440, 660, 880].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.9, now + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + i * 0.04 + 0.24);
      gain.gain.setValueAtTime(0.11, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.32);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.34);
    });
  }

  playShockwaveWarning(): void {
    const out = this.getCtxAndBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;
    // Electric-blue oscillating ripple warning
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, t);
      filter.Q.setValueAtTime(4, t);
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.18);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  }

  playSupernova(): void {
    const out = this.getCtxAndBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;

    // Filtered noise burst + sub-bass boom
    const bufferSize = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.36));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 1.15);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(bus);
    noise.start(now);

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.85);
    sGain.gain.setValueAtTime(0.28, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    sub.connect(sGain);
    sGain.connect(bus);
    sub.start(now);
    sub.stop(now + 0.95);
  }

  playScanChime(isHabitable: boolean): void {
    const out = this.getCtxAndBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;
    const notes = isHabitable ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  playEpochUnlock(): void {
    const out = this.getCtxAndBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((f, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  dispose(): void {
    this.audio.dispose();
  }
}
