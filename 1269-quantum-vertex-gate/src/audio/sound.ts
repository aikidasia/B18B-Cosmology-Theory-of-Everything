import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'qvg_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_quantum.mp3',
      chime: 'assets/audio/sfx_chime.wav',
      place: 'assets/audio/sfx_place.wav',
      switch: 'assets/audio/sfx_switch.wav',
      pauseAlert: 'assets/audio/sfx_pause_alert.wav',
      stageClear: 'assets/audio/sfx_stage_clear.wav',
      click: 'assets/audio/sfx_click.wav',
      eject: 'assets/audio/sfx_eject.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.35, fadeMs: 900 });
    }
    this.ensureConveyorHum();
  }

  private ensureConveyorHum(): void {
    const ctx = this.audio.context;
    const sfxBus = this.audio.sfxGain;
    if (!ctx || !sfxBus || this.humOsc) return;
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 68;
      filter.type = 'lowpass';
      filter.frequency.value = 140;
      gain.gain.value = 0.0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxBus);
      osc.start();
      this.humOsc = osc;
      this.humGain = gain;
    } catch {
      // Ignore if AudioContext not ready yet
    }
  }

  setConveyorHum(active: boolean): void {
    if (!this.humGain || !this.audio.context) return;
    const target = active && !this.audio.isMuted() ? 0.022 : 0.0;
    this.humGain.gain.setTargetAtTime(target, this.audio.context.currentTime, 0.12);
  }

  playChime(): void {
    this.audio.playSfx('chime', { volume: 0.85, rate: 1.0, jitter: 0.03 });
  }

  playPlace(): void {
    this.audio.playSfx('place', { volume: 0.7, rate: 1.0, jitter: 0.06 });
  }

  playSwitch(): void {
    this.audio.playSfx('switch', { volume: 0.6, rate: 1.0, jitter: 0.04 });
  }

  playPauseAlert(): void {
    this.audio.playSfx('pauseAlert', { volume: 0.78, rate: 1.0 });
  }

  playStageClear(): void {
    this.audio.playSfx('stageClear', { volume: 0.85 });
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.5 });
  }

  playEject(): void {
    this.audio.playSfx('eject', { volume: 0.6 });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (muted) this.setConveyorHum(false);
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
