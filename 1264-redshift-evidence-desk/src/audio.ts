import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class ClinicAudio {
  private manager: AudioManager;
  private unlocked = false;
  private bgmLoaded = false;
  private lastTickTime = 0;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'redshift_clinic_muted',
    });
  }

  public unlockAndStartBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      this.manager.unlock();
      this.manager
        .load({ clinic_bgm: 'assets/audio/ambient_clinic.mp3' })
        .then((res) => {
          if (res.loaded.includes('clinic_bgm')) {
            this.bgmLoaded = true;
            this.manager.playBgm('clinic_bgm', { loop: true, volume: 0.34, fadeMs: 900 });
          }
        })
        .catch(() => {
          // Safe fallback if audio fails to decode
        });
    } else if (this.bgmLoaded && !this.manager.isMuted()) {
      this.manager.unlock();
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.unlockAndStartBgm();
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  private synthTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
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

  public playTick(zVal: number): void {
    const now = performance.now();
    if (now - this.lastTickTime < 45) return;
    this.lastTickTime = now;
    const pitch = 320 + zVal * 26;
    this.synthTone(pitch, pitch * 1.04, 0.04, 'triangle', 0.11);
  }

  public playToggle(on: boolean): void {
    if (on) {
      this.synthTone(440, 660, 0.09, 'sine', 0.16);
    } else {
      this.synthTone(520, 340, 0.08, 'sine', 0.13);
    }
  }

  public playLock(): void {
    this.synthTone(523.25, 523.25, 0.14, 'sine', 0.18, 0);
    this.synthTone(659.25, 659.25, 0.16, 'sine', 0.18, 0.07);
    this.synthTone(1046.5, 1046.5, 0.28, 'triangle', 0.16, 0.14);
  }

  public playFitGood(): void {
    this.synthTone(587.33, 587.33, 0.22, 'sine', 0.15, 0);
    this.synthTone(880.0, 880.0, 0.3, 'triangle', 0.15, 0.06);
  }

  public playStamp(): void {
    // Low authoritative rubber-stamp thump + bright scientific resolution chord
    this.synthTone(140, 48, 0.16, 'sawtooth', 0.22, 0);
    this.synthTone(523.25, 523.25, 0.25, 'sine', 0.15, 0.08);
    this.synthTone(659.25, 659.25, 0.28, 'sine', 0.15, 0.14);
    this.synthTone(783.99, 783.99, 0.36, 'triangle', 0.16, 0.2);
  }

  public playWrong(): void {
    this.synthTone(240, 175, 0.16, 'sawtooth', 0.14, 0);
    this.synthTone(195, 145, 0.2, 'sawtooth', 0.12, 0.11);
  }

  public playPopup(): void {
    this.synthTone(480, 720, 0.12, 'sine', 0.12, 0);
  }
}
