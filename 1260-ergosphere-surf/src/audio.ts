import { createAudio } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private readonly mgr = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.62,
    muteStorageKey: 'ergosphere_surf_muted',
    defaultSfxMinGapMs: 55,
  });

  private loaded = false;
  private bgmStarted = false;

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load({
        bgm: 'assets/audio/bgm_ergosphere.mp3',
        thrust: 'assets/audio/sfx_thrust.wav',
        ergosphere: 'assets/audio/sfx_ergosphere_enter.wav',
        penrose: 'assets/audio/sfx_penrose_split.wav',
        beacon: 'assets/audio/sfx_beacon.wav',
        popup: 'assets/audio/sfx_popup.wav',
        horizon: 'assets/audio/sfx_horizon_warn.wav',
        mission: 'assets/audio/sfx_mission_complete.wav',
      });
    } catch {
      // Non-fatal in headless environments without audio device
    }
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  playThrust(): void {
    this.mgr.playSfx('thrust', { volume: 0.28, jitter: 0.08, minGapMs: 140 });
  }

  playErgosphereEnter(): void {
    this.mgr.playSfx('ergosphere', { volume: 0.58, minGapMs: 700 });
  }

  playPenroseSplit(): void {
    this.mgr.playSfx('penrose', { volume: 0.78, minGapMs: 300 });
  }

  playBeacon(): void {
    this.mgr.playSfx('beacon', { volume: 0.65, jitter: 0.05, minGapMs: 120 });
  }

  playPopup(): void {
    this.mgr.playSfx('popup', { volume: 0.45, minGapMs: 150 });
  }

  playHorizonWarn(): void {
    this.mgr.playSfx('horizon', { volume: 0.72, minGapMs: 400 });
  }

  playMissionComplete(): void {
    this.mgr.playSfx('mission', { volume: 0.72, minGapMs: 400 });
  }
}
