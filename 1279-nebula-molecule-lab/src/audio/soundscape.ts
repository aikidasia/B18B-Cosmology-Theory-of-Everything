import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabSoundscape {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor(initialMuted = false) {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.55,
      muted: initialMuted,
      muteStorageKey: 'nebula_molecule_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    try {
      const res = await this.audio.load({
        ambient: 'assets/audio/nebula_ambient.mp3',
      });
      this.bgmLoaded = res.loaded.includes('ambient');
    } catch {
      this.bgmLoaded = false;
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('ambient', { loop: true, volume: 0.34, fadeMs: 1200 });
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('ambient', { loop: true, volume: 0.34, fadeMs: 800 });
    }
    return muted;
  }

  setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.16,
    delay = 0,
    slideToFreq?: number,
  ): void {
    if (this.audio.isMuted()) return;
    this.audio.unlock();
    const ctx = this.audio.context;
    const bus = this.audio.sfxGain;
    if (!ctx || !bus) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.playTone(540, 0.075, 'triangle', 0.11, 0, 680);
  }

  playSelectCandidate(index: number): void {
    const scale = [392.0, 440.0, 523.25, 587.33];
    const base = scale[index % scale.length];
    this.playTone(base, 0.16, 'sine', 0.12, 0);
    this.playTone(base * 1.5, 0.2, 'triangle', 0.06, 0.03);
  }

  playHintChime(): void {
    this.playTone(659.25, 0.28, 'sine', 0.14, 0);
    this.playTone(880.0, 0.36, 'sine', 0.12, 0.1);
  }

  playGentleMismatch(): void {
    this.playTone(311.13, 0.18, 'sine', 0.11, 0, 277.18);
    this.playTone(261.63, 0.22, 'triangle', 0.08, 0.1);
  }

  playConstellationBloom(): void {
    // Dreamy Lydian/pentatonic ascending cosmic chime arpeggio
    const notes = [392.0, 493.88, 587.33, 739.99, 783.99, 987.77];
    notes.forEach((n, i) => {
      this.playTone(n, 0.62, 'sine', 0.13, i * 0.075);
      this.playTone(n * 2, 0.45, 'triangle', 0.04, i * 0.075 + 0.02);
    });
  }

  playTierUnlock(): void {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    chord.forEach((n, i) => {
      this.playTone(n, 0.85, 'sine', 0.11, i * 0.06);
    });
  }

  dispose(): void {
    this.audio.dispose();
  }
}
