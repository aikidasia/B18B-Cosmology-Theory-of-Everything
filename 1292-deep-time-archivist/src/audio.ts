import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { EraId } from './types';

const ERA_DRONE_CONFIG: Record<EraId, { freq: number; harmonic: number; cutoff: number }> = {
  stelliferous: { freq: 130.81, harmonic: 196.0, cutoff: 620 }, // Warm C3 + G3
  degenerate: { freq: 110.0, harmonic: 164.81, cutoff: 440 }, // Amber A2 + E3
  blackhole: { freq: 82.41, harmonic: 123.47, cutoff: 300 }, // Deep E2 + B2
  dark: { freq: 65.41, harmonic: 98.0, cutoff: 210 }, // Hushed C2 + G2
};

export class CosmicAudio {
  private audio: AudioManager;
  private loaded = false;
  private started = false;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private currentEra: EraId = 'stelliferous';

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.72,
      muteStorageKey: 'deep_time_archivist_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async unlockAndStart(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        cosmic_theme: 'assets/audio/cosmic_theme.mp3',
      });
    }
    if (!this.started) {
      this.started = true;
      this.audio.playBgm('cosmic_theme', { loop: true, volume: 0.65, fadeMs: 900 });
      this.startEraPad();
    }
  }

  private startEraPad(): void {
    const ctx = this.audio.context;
    const bgmGain = this.audio.bgmGain;
    if (!ctx || !bgmGain || this.droneOsc1) return;

    const cfg = ERA_DRONE_CONFIG[this.currentEra];
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(cfg.freq, ctx.currentTime);
    osc2.frequency.setValueAtTime(cfg.harmonic, ctx.currentTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cfg.cutoff, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.085, ctx.currentTime + 1.5);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(bgmGain);

    osc1.start();
    osc2.start();

    this.droneOsc1 = osc1;
    this.droneOsc2 = osc2;
    this.droneFilter = filter;
    this.droneGain = gain;
  }

  setEraMood(era: EraId): void {
    if (era === this.currentEra) return;
    this.currentEra = era;
    const ctx = this.audio.context;
    if (!ctx || !this.droneOsc1 || !this.droneOsc2 || !this.droneFilter) return;
    const cfg = ERA_DRONE_CONFIG[era];
    const now = ctx.currentTime;
    this.droneOsc1.frequency.exponentialRampToValueAtTime(cfg.freq, now + 1.2);
    this.droneOsc2.frequency.exponentialRampToValueAtTime(cfg.harmonic, now + 1.2);
    this.droneFilter.frequency.exponentialRampToValueAtTime(cfg.cutoff, now + 1.2);
  }

  toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  playClick(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playWhoosh(rising = true): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const duration = 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.5, now);
    filter.frequency.setValueAtTime(rising ? 260 : 920, now);
    filter.frequency.exponentialRampToValueAtTime(rising ? 960 : 240, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playChime(eraIndex = 0): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const baseNotes = [523.25, 587.33, 659.25, 783.99]; // C5, D5, E5, G5
    const root = baseNotes[eraIndex % baseNotes.length];
    const chord = [root, root * 1.25, root * 1.5];

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.85);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.9);
    });
  }

  playNudge(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.18);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playFanfare(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.14, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.2);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 1.25);
    });
  }
}
