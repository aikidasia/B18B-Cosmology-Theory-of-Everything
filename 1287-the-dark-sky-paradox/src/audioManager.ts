import { createAudio, type AudioManager as KitAudioManager } from '@pillowfort/web-kit/audio';

export class ObservatoryAudio {
  private readonly kit: KitAudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.kit = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.72,
      muteStorageKey: 'dark_sky_paradox_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.kit.load({
        bgm: 'assets/audio/cosmic_ambient.mp3',
        click: 'assets/audio/toggle_click.wav',
        ripple: 'assets/audio/expansion_ripple.wav',
        solved: 'assets/audio/paradox_solved.wav',
        discovery: 'assets/audio/discovery_chime.wav',
        tour: 'assets/audio/tour_step.wav',
        ping: 'assets/audio/sky_ping.wav',
      });
    } catch {
      // Non-fatal if browser blocks decode before unlock
    }
  }

  public unlockAndStartBgm(): void {
    this.kit.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.kit.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 1100 });
    }
  }

  public isMuted(): boolean {
    return this.kit.isMuted();
  }

  public toggleMute(): boolean {
    this.kit.unlock();
    return this.kit.toggleMute();
  }

  public playToggleClick(): void {
    this.kit.unlock();
    this.kit.playSfx('click', { volume: 0.72, jitter: 0.04 });
  }

  public playExpansionRipple(): void {
    this.kit.unlock();
    this.kit.playSfx('ripple', { volume: 0.85, minGapMs: 120 });
  }

  public playParadoxSolved(): void {
    this.kit.unlock();
    this.kit.playSfx('solved', { volume: 0.9, minGapMs: 250 });
  }

  public playDiscovery(): void {
    this.kit.unlock();
    this.kit.playSfx('discovery', { volume: 0.72, minGapMs: 150 });
  }

  public playTourStep(): void {
    this.kit.unlock();
    this.kit.playSfx('tour', { volume: 0.65 });
  }

  public playSkyPing(): void {
    this.kit.unlock();
    this.kit.playSfx('ping', { volume: 0.55, jitter: 0.08 });
  }

  public dispose(): void {
    this.kit.dispose();
  }
}
