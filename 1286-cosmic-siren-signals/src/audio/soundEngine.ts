import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundEngine {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastDragToneAt = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'cosmic_siren_muted',
      defaultSfxMinGapMs: 50,
    });
  }

  async preload(): Promise<void> {
    try {
      const res = await this.audio.load({
        bgm: 'assets/audio/cosmic_observatory_bgm.mp3',
      });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 500 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  private getSfxBus(): { ctx: AudioContext; bus: GainNode } | null {
    if (this.audio.isMuted()) return null;
    const ctx = this.audio.context;
    const bus = this.audio.sfxGain;
    if (!ctx || !bus || ctx.state !== 'running') return null;
    return { ctx, bus };
  }

  playUiClick(): void {
    const out = this.getSfxBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * Subtle gravitational-wave chirp tone that rises in pitch as alignment
   * coherence increases while the player drags.
   */
  playDragResonance(coherence: number): void {
    const nowMs = performance.now();
    if (nowMs - this.lastDragToneAt < 110) return;
    this.lastDragToneAt = nowMs;

    const out = this.getSfxBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;

    const baseFreq = 180 + coherence * 520;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = coherence > 0.8 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.92, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.14, now + 0.09);

    const vol = 0.04 + coherence * 0.09;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /**
   * Authentic short rising LIGO chirp + harmonic chime on signal lock.
   */
  playLockChime(): void {
    const out = this.getSfxBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;

    // Rising chirp sweep
    const chirp = ctx.createOscillator();
    const chirpGain = ctx.createGain();
    chirp.type = 'sine';
    chirp.frequency.setValueAtTime(160, now);
    chirp.frequency.exponentialRampToValueAtTime(760, now + 0.24);
    chirpGain.gain.setValueAtTime(0.001, now);
    chirpGain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    chirpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    chirp.connect(chirpGain);
    chirpGain.connect(bus);
    chirp.start(now);
    chirp.stop(now + 0.3);

    // Bright confirmation triad
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + 0.12 + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  /**
   * Gentle cosmic rewind whoosh when misaligned.
   */
  playRewindWhoosh(): void {
    const out = this.getSfxBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.42);
    osc2.frequency.setValueAtTime(720, now);
    osc2.frequency.exponentialRampToValueAtTime(260, now + 0.42);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.48);
    osc2.stop(now + 0.48);
  }

  /**
   * Brilliant golden kilonova burst: shimmering harmonic swell + cosmic warmth.
   */
  playKilonovaBurst(): void {
    const out = this.getSfxBus();
    if (!out) return;
    const { ctx, bus } = out;
    const now = ctx.currentTime;

    // Warm sub-bass bloom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(55, now + 0.85);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.24, now + 0.05);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    sub.connect(subGain);
    subGain.connect(bus);
    sub.start(now);
    sub.stop(now + 1.0);

    // Radiant golden major-9th shimmer
    const chord = [261.63, 392.0, 493.88, 587.33, 783.99, 1174.66];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.045;
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.linearRampToValueAtTime(freq * 1.008, start + 1.1);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.25);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 1.3);
    });
  }

  dispose(): void {
    this.audio.dispose();
  }
}
