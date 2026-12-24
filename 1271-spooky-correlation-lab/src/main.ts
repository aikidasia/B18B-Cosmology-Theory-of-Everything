import Phaser from 'phaser';
import { LabAudio } from './audio';
import { LabScene } from './scenes/LabScene';
import { LabUI } from './ui';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const audio = new LabAudio();
  const labScene = new LabScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070b14',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: [labScene]
  });

  const ui = new LabUI({
    onStartLab: () => {
      audio.unlockAndStartBgm();
      audio.playSfx('click');
    },
    onAnglesChanged: (thetaA, thetaB) => {
      if (labScene.scene.isActive()) {
        labScene.setAngles(thetaA, thetaB);
      }
    },
    onFireSingle: (result) => {
      audio.playSfx('emit');
      if (labScene.scene.isActive()) {
        labScene.fireVisualPair(result, () => {
          audio.playSfx(result.matched ? 'pass' : 'block');
        });
      }
    },
    onFireBatch: (results) => {
      audio.playSfx('batch');
      if (labScene.scene.isActive()) {
        labScene.fireVisualBatch(results, () => {
          audio.playSfx('pass', { volume: 0.45 });
        });
      }
    },
    onBellViolationVisual: (active) => {
      if (labScene.scene.isActive()) {
        labScene.setBellGlow(active);
      }
    },
    onPlayClick: () => audio.playSfx('click'),
    onPlayDial: () => audio.playSfx('dial'),
    onPlayBell: () => audio.playSfx('bell', { volume: 0.75 }),
    onToggleMute: () => audio.toggleMute()
  });

  labScene.setOnReady(() => {
    const st = ui.getState();
    labScene.setAngles(st.player.thetaA, st.player.thetaB);
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting and inspection
  window.game = {
    get state() {
      return ui.getState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        if (labScene.scene.isActive()) {
          labScene.stepSimulation(dt);
        }
      }
    },
    pause() {
      game.scene.pause('LabScene');
    },
    resume() {
      game.scene.resume('LabScene');
    },
    setAngles(thetaA: number, thetaB: number) {
      ui.setAngles(thetaA, thetaB, false);
    },
    fireSingle() {
      ui.fireSingle();
    },
    fireBatch(count = 100) {
      ui.fireBatch(count);
    },
    openCausality() {
      ui.openCausalityModal();
    }
  };
}

void bootstrap();
