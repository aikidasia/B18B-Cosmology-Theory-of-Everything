import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/cosmic_countdown_bgm.mp3',
  ui_click: 'assets/audio/ui_click.wav',
  fusion_boost: 'assets/audio/fusion_boost.wav',
  vent_heat: 'assets/audio/vent_heat.wav',
  shell_transition: 'assets/audio/shell_transition.wav',
  warning_chime: 'assets/audio/warning_chime.wav',
  iron_alarm: 'assets/audio/iron_alarm.wav',
  neutron_bounce: 'assets/audio/neutron_bounce.wav',
  neutrino_shockwave: 'assets/audio/neutrino_shockwave.wav',
  gravity_reverse: 'assets/audio/gravity_reverse.wav',
  victory_fanfare: 'assets/audio/victory_fanfare.wav',
};

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'iron_core_countdown_mute',
      defaultSfxMinGapMs: 60,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Non-fatal if audio decode fails in headless environments
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      void this.preload().then(() => {
        this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      });
    }
  }

  public play(key: keyof typeof TRACKS, opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }): void {
    if (key === 'bgm') return;
    this.mgr.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
