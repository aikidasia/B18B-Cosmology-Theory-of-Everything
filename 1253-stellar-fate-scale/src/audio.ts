import { createAudio } from '@pillowfort/web-kit/audio';

export const audio = createAudio({
  bgmVolume: 0.36,
  sfxVolume: 0.72,
  muteStorageKey: 'stellar_fate_scale_muted',
  defaultSfxMinGapMs: 45,
});

const TRACKS: Record<string, string> = {
  bgm_space: 'assets/audio/bgm_space.mp3',
  sfx_tick: 'assets/audio/sfx_tick.wav',
  sfx_ui_click: 'assets/audio/sfx_ui_click.wav',
  sfx_ignite: 'assets/audio/sfx_ignite.wav',
  sfx_white_dwarf: 'assets/audio/sfx_white_dwarf.wav',
  sfx_neutron_star: 'assets/audio/sfx_neutron_star.wav',
  sfx_black_hole: 'assets/audio/sfx_black_hole.wav',
  sfx_pair_instability: 'assets/audio/sfx_pair_instability.wav',
  sfx_direct_collapse: 'assets/audio/sfx_direct_collapse.wav',
  sfx_discovery: 'assets/audio/sfx_discovery.wav',
  sfx_mission_complete: 'assets/audio/sfx_mission_complete.wav',
};

let unlocked = false;
let bgmStarted = false;

export async function preloadAudio(): Promise<void> {
  await audio.load(TRACKS);
}

export function unlockAndStartBgm(): void {
  if (!unlocked) {
    audio.unlock();
    unlocked = true;
  }
  if (!bgmStarted) {
    audio.playBgm('bgm_space', { loop: true, volume: 0.36, fadeMs: 900 });
    bgmStarted = true;
  }
}

export function playSfx(key: string, opts?: { volume?: number; rate?: number; jitter?: number }): void {
  if (!unlocked) return;
  audio.playSfx(key, opts);
}

export function toggleAudioMute(): boolean {
  if (!unlocked) {
    audio.unlock();
    unlocked = true;
  }
  const muted = audio.toggleMute();
  if (!muted && !bgmStarted) {
    audio.playBgm('bgm_space', { loop: true, volume: 0.36, fadeMs: 600 });
    bgmStarted = true;
  }
  return muted;
}

export function isAudioMuted(): boolean {
  return audio.isMuted();
}
