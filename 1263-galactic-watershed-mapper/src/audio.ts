import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class CosmographyAudio {
  private manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastDrawTick = 0;
  private lastProbeTick = 0;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.5,
      muteStorageKey: 'galactic_watershed_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    try {
      const res = await this.manager.load({
        cosmic_ambient: 'assets/audio/cosmic_ambient.mp3',
      });
      this.bgmLoaded = res.loaded.includes('cosmic_ambient');
    } catch {
      this.bgmLoaded = false;
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('cosmic_ambient', { loop: true, volume: 0.34, fadeMs: 1200 });
    }
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('cosmic_ambient', { loop: true, volume: 0.34, fadeMs: 600 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  private synthTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus || this.manager.isMuted()) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.unlockAndStartBgm();
    this.synthTone(520, 680, 0.065, 'sine', 0.14);
  }

  playDrawTick(yNorm: number): void {
    const now = performance.now();
    if (now - this.lastDrawTick < 75) return;
    this.lastDrawTick = now;
    const pitch = 380 + (1 - Math.max(-1, Math.min(1, yNorm))) * 140;
    this.synthTone(pitch, pitch * 1.06, 0.07, 'sine', 0.075);
  }

  playErase(): void {
    this.unlockAndStartBgm();
    this.synthTone(340, 170, 0.09, 'triangle', 0.13);
  }

  playHubbleToggle(subtracted: boolean): void {
    this.unlockAndStartBgm();
    if (subtracted) {
      // Crisp crystalline sweep revealing peculiar velocities
      this.synthTone(260, 520, 0.24, 'sine', 0.18, 0);
      this.synthTone(390, 780, 0.28, 'triangle', 0.12, 0.05);
    } else {
      // Outward radial expansion hum
      this.synthTone(520, 240, 0.24, 'sine', 0.16, 0);
    }
  }

  playProbe(speedKmS: number): void {
    const now = performance.now();
    if (now - this.lastProbeTick < 140) return;
    this.lastProbeTick = now;
    const freq = 320 + Math.min(800, speedKmS * 0.55);
    this.synthTone(freq, freq * 1.02, 0.08, 'sine', 0.08);
  }

  playPopup(): void {
    this.unlockAndStartBgm();
    this.synthTone(440, 554.37, 0.12, 'sine', 0.12, 0);
    this.synthTone(659.25, 659.25, 0.18, 'sine', 0.1, 0.07);
  }

  playValidateSuccess(): void {
    this.unlockAndStartBgm();
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.synthTone(n, n * 1.005, 0.34, 'sine', 0.16, idx * 0.08);
      this.synthTone(n * 0.5, n * 0.5, 0.38, 'triangle', 0.07, idx * 0.08);
    });
  }

  playValidateRetry(): void {
    this.unlockAndStartBgm();
    this.synthTone(330, 293.66, 0.16, 'triangle', 0.14, 0);
    this.synthTone(293.66, 246.94, 0.22, 'sine', 0.12, 0.11);
  }

  dispose(): void {
    this.manager.dispose();
  }
}
