import Phaser from 'phaser';
import { DeskScene } from './scenes/DeskScene';
import { InspectorAudio } from './audio';
import { bindInspectorAutoSave, clearActiveRun, loadInspectorSave, saveInspectorProgress } from './storage';
import { StampEffectsOverlay } from './ui/StampEffects';
import { InspectorUI } from './ui/InspectorUI';
import { VerdictType } from './types';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const audio = new InspectorAudio();
  void audio.preload();

  const initialSave = await loadInspectorSave();
  const deskScene = new DeskScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b1120',
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      antialias: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [deskScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
      });
    }
  });

  const fxCanvas = document.getElementById('fx-canvas') as HTMLCanvasElement;
  const uiRoot = document.getElementById('ui-root') as HTMLElement;
  const fx = new StampEffectsOverlay(fxCanvas);

  const ui = new InspectorUI(uiRoot, audio, fx, initialSave, {
    onStampImpact: (verdict: VerdictType) => {
      deskScene.triggerStampImpact(verdict);
    },
    onSaveRequested: (data) => {
      void saveInspectorProgress(data);
    },
    onResetRunRequested: (data) => {
      void clearActiveRun(data);
    },
  });

  bindInspectorAutoSave(() => ui.getSaveSnapshot());

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return ui.getPublicState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        deskScene.stepSimulation(dt);
        fx.step(dt);
      }
    },
    pause() {
      game.scene.pause('DeskScene');
    },
    resume() {
      game.scene.resume('DeskScene');
    },
    startGame() {
      ui.startNewOrContinue(false);
    },
    skipTutorial() {
      ui.skipTutorial();
    },
    submitStamp(verdict: VerdictType) {
      ui.submitStamp(verdict);
    },
    nextCase() {
      ui.nextCase();
    },
    openGlossary() {
      ui.openGlossary();
    },
    closeModal() {
      ui.closeModal();
    },
  };
}

void bootstrap();
