import { createAudio } from '@pillowfort/web-kit/audio';

export class CosmicAudio {
  private mgr = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.65,
    muteStorageKey: 'cosmic_center_illusion_muted',
    defaultSfxMinGapMs: 50,
  });
  private loaded = false;
  private bgmStarted = false;

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/cosmic_ambient.mp3',
      seatShift: 'assets/audio/sfx_seat_shift.wav',
      laserPing: 'assets/audio/sfx_laser_ping.wav',
      expandTick: 'assets/audio/sfx_expand_tick.wav',
      cardChime: 'assets/audio/sfx_card_chime.wav',
      badgeFanfare: 'assets/audio/sfx_badge_fanfare.wav',
      uiClick: 'assets/audio/sfx_ui_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  playSeatShift(): void {
    this.mgr.playSfx('seatShift', { volume: 0.7, jitter: 0.04 });
  }

  playLaserPing(): void {
    this.mgr.playSfx('laserPing', { volume: 0.75, jitter: 0.03 });
  }

  playExpandTick(): void {
    this.mgr.playSfx('expandTick', { volume: 0.35, minGapMs: 110, jitter: 0.06 });
  }

  playCardChime(): void {
    this.mgr.playSfx('cardChime', { volume: 0.6 });
  }

  playBadgeFanfare(): void {
    this.mgr.playSfx('badgeFanfare', { volume: 0.85 });
  }

  playUiClick(): void {
    this.mgr.playSfx('uiClick', { volume: 0.45, minGapMs: 40 });
  }

  toggleMute(): boolean {
    const next = !this.mgr.isMuted();
    this.mgr.setMuted(next);
    return next;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  setMuted(muted: boolean): void {
    this.mgr.setMuted(muted);
  }
}
