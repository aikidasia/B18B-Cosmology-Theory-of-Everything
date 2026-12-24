import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { HazardType } from './types';

export class LabAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private rumbleOsc: OscillatorNode | null = null;
  private rumbleGain: GainNode | null = null;

  constructor(initialMuted = false) {
    this.mgr = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.68,
      muted: initialMuted,
      muteStorageKey: 'quasar_jet_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public toggleMute(): boolean {
    const next = this.mgr.toggleMute();
    if (next && this.rumbleGain && this.mgr.context) {
      this.rumbleGain.gain.setTargetAtTime(0, this.mgr.context.currentTime, 0.05);
    }
    return next;
  }

  public setMuted(muted: boolean): void {
    this.mgr.setMuted(muted);
  }

  public async unlockAndStart(): Promise<void> {
    this.mgr.unlock();
    if (!this.loaded) {
      this.loaded = true;
      const res = await this.mgr.load({
        bgm: 'assets/audio/cosmic_bgm.mp3',
      });
      if (res.loaded.includes('bgm') && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 900 });
      }
    } else if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 600 });
    }
    this.ensureRumbleNode();
  }

  private ensureRumbleNode(): void {
    const ctx = this.mgr.context;
    const sfxGain = this.mgr.sfxGain;
    if (!ctx || !sfxGain || this.rumbleOsc) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.value = 46;
    filter.type = 'lowpass';
    filter.frequency.value = 110;
    gain.gain.value = 0;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    osc.start();

    this.rumbleOsc = osc;
    this.rumbleGain = gain;
  }

  public updateAmbientRumble(intensity: number, active: boolean): void {
    const ctx = this.mgr.context;
    if (!ctx || !this.rumbleGain || !this.rumbleOsc) return;
    const now = ctx.currentTime;
    const targetGain = active && !this.mgr.isMuted() ? Math.min(0.24, Math.max(0, intensity * 0.22)) : 0;
    const targetFreq = 42 + Math.min(1, Math.max(0, intensity)) * 28;
    this.rumbleGain.gain.setTargetAtTime(targetGain, now, 0.12);
    this.rumbleOsc.frequency.setTargetAtTime(targetFreq, now, 0.12);
  }

  public playClick(pitch = 1): void {
    const ctx = this.mgr.context;
    const out = this.mgr.sfxGain;
    if (!ctx || !out || this.mgr.isMuted()) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(940 * pitch, now + 0.045);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playAngleSwitch(angleDeg: number): void {
    const ctx = this.mgr.context;
    const out = this.mgr.sfxGain;
    if (!ctx || !out || this.mgr.isMuted()) return;
    const now = ctx.currentTime;

    const startFreq = 260 + (90 - angleDeg) * 3.2;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq, now + 0.18);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playJetLaunch(): void {
    const ctx = this.mgr.context;
    const out = this.mgr.sfxGain;
    if (!ctx || !out || this.mgr.isMuted()) return;
    const now = ctx.currentTime;

    // 1. Punchy sub-bass cosmic rumble drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.75);
    subGain.gain.setValueAtTime(0.45, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.88);

    // 2. Crisp blazing plasma burst (filtered noise)
    const bufferSize = Math.floor(ctx.sampleRate * 0.65);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.38));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(420, now);
    bandpass.frequency.exponentialRampToValueAtTime(2400, now + 0.14);
    bandpass.frequency.exponentialRampToValueAtTime(680, now + 0.62);
    bandpass.Q.value = 1.6;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.32, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(out);
    noise.start(now);

    // 3. Relativistic harmonic shimmer sweep
    const notes = [440, 659.25, 880, 1318.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.03;
      osc.frequency.setValueAtTime(freq * 0.85, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.35);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  public playWarning(type: HazardType): void {
    const ctx = this.mgr.context;
    const out = this.mgr.sfxGain;
    if (!ctx || !out || this.mgr.isMuted()) return;
    const now = ctx.currentTime;

    const baseFreq = type === 'radiation_spike' ? 520 : 370;
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.16;
      osc.type = type === 'radiation_spike' ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.linearRampToValueAtTime(baseFreq * 0.78, t + 0.12);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;

      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  public playFeedbackChime(): void {
    const ctx = this.mgr.context;
    const out = this.mgr.sfxGain;
    if (!ctx || !out || this.mgr.isMuted()) return;
    const now = ctx.currentTime;

    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.065;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public dispose(): void {
    try {
      this.rumbleOsc?.stop();
    } catch {
      // ignore
    }
    this.rumbleOsc = null;
    this.rumbleGain = null;
    this.mgr.dispose();
  }
}
