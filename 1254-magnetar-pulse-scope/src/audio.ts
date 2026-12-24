import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class ScopeAudio {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  // Continuous ambient nodes (created lazily on unlock)
  private continuousReady = false;
  private staticGain: GainNode | null = null;
  private lockOsc: OscillatorNode | null = null;
  private lockGain: GainNode | null = null;
  private alarmOsc: OscillatorNode | null = null;
  private alarmGain: GainNode | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.55,
      muteStorageKey: 'magnetar_pulse_scope_muted',
    });
  }

  async preload(): Promise<void> {
    try {
      const res = await this.audio.load({
        bgm: 'assets/audio/cosmic_pulse_bgm.mp3',
      });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    this.initContinuousNodes();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  private initContinuousNodes(): void {
    if (this.continuousReady || !this.audio.context || !this.audio.sfxGain) return;
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;

    // 1. Subtle filtered radio static loop
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1800;
    bandpass.Q.value = 1.6;

    this.staticGain = ctx.createGain();
    this.staticGain.gain.value = 0;

    noiseSrc.connect(bandpass);
    bandpass.connect(this.staticGain);
    this.staticGain.connect(dest);
    noiseSrc.start();

    // 2. Crystalline lock-on harmonic hum
    this.lockOsc = ctx.createOscillator();
    this.lockOsc.type = 'sine';
    this.lockOsc.frequency.value = 440;
    this.lockGain = ctx.createGain();
    this.lockGain.gain.value = 0;
    this.lockOsc.connect(this.lockGain);
    this.lockGain.connect(dest);
    this.lockOsc.start();

    // 3. Starquake overload warning hum
    this.alarmOsc = ctx.createOscillator();
    this.alarmOsc.type = 'sawtooth';
    this.alarmOsc.frequency.value = 110;
    const alarmFilter = ctx.createBiquadFilter();
    alarmFilter.type = 'lowpass';
    alarmFilter.frequency.value = 420;
    this.alarmGain = ctx.createGain();
    this.alarmGain.gain.value = 0;
    this.alarmOsc.connect(alarmFilter);
    alarmFilter.connect(this.alarmGain);
    this.alarmGain.connect(dest);
    this.alarmOsc.start();

    this.continuousReady = true;
  }

  updateContinuous(
    active: boolean,
    lockQuality: number,
    overloadLevel: number,
    time: number
  ): void {
    if (!this.continuousReady || !this.audio.context) return;
    const now = this.audio.context.currentTime;

    if (!active || this.audio.isMuted()) {
      this.staticGain?.gain.setTargetAtTime(0, now, 0.08);
      this.lockGain?.gain.setTargetAtTime(0, now, 0.08);
      this.alarmGain?.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    // More static when unlocked, clean quiet when locked
    const staticVol = (1 - lockQuality * 0.8) * 0.055;
    this.staticGain?.gain.setTargetAtTime(staticVol, now, 0.1);

    // Gentle resonant cyan hum when lockQuality > 0.65
    const lockVol = lockQuality > 0.65 ? (lockQuality - 0.65) * 0.16 : 0;
    this.lockGain?.gain.setTargetAtTime(lockVol, now, 0.08);
    this.lockOsc?.frequency.setTargetAtTime(320 + lockQuality * 220, now, 0.08);

    // Pulsing low warning tone during starquake overload
    if (overloadLevel > 2) {
      const pulse = 0.5 + 0.5 * Math.sin(time * (8 + overloadLevel * 0.12));
      const alarmVol = Math.min(0.16, (overloadLevel / 100) * 0.14 * (0.4 + 0.6 * pulse));
      this.alarmGain?.gain.setTargetAtTime(alarmVol, now, 0.04);
      this.alarmOsc?.frequency.setTargetAtTime(95 + (overloadLevel / 100) * 90, now, 0.04);
    } else {
      this.alarmGain?.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  playUiClick(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.055);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playLockChime(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const freqs = [587.33, 880]; // D5 -> A5 crisp harmonic fifth
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      gain.gain.setValueAtTime(0.001, now + idx * 0.06);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.28);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.3);
    });
  }

  playStarquakeAlarm(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;

    // Deep crust crack sub-bass rumble
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(88, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.52);

    // Dual-beep warning chirp
    [0, 0.16].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(660, now + offset);
      osc.frequency.linearRampToValueAtTime(920, now + offset + 0.11);
      gain.gain.setValueAtTime(0.1, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    });
  }

  playPowerDump(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;

    // Satisfying plasma capacitor discharge sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.38);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.44);

    // High shimmer confirm
    const ping = ctx.createOscillator();
    const pGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1046.5, now + 0.08);
    pGain.gain.setValueAtTime(0.12, now + 0.08);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    ping.connect(pGain);
    pGain.connect(dest);
    ping.start(now + 0.08);
    ping.stop(now + 0.36);
  }

  playOverloadFail(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.45);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playBreakthrough(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return;
    const now = ctx.currentTime;

    // Uplifting cosmic major-9th arpeggio
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }
}
