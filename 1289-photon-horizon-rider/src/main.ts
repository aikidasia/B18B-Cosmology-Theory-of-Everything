import { PhotonHorizonGame, type UIBindings } from './game';

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required DOM element #${id}`);
  }
  return el as T;
}

function collectUI(): UIBindings {
  return {
    hud: getEl('hud'),
    titleOverlay: getEl('title-overlay'),
    tutorialOverlay: getEl('tutorial-overlay'),
    milestoneOverlay: getEl('milestone-overlay'),
    summaryOverlay: getEl('summary-overlay'),
    hudLightTime: getEl('hud-light-time'),
    hudLightDist: getEl('hud-light-dist'),
    hudComoving: getEl('hud-comoving'),
    hudStretch: getEl('hud-stretch'),
    hudEpoch: getEl('hud-epoch'),
    hudScore: getEl('hud-score'),
    hudStreak: getEl('hud-streak'),
    hudProgressPct: getEl('hud-progress-pct'),
    hudProgressFill: getEl('hud-progress-fill'),
    hudProgressMarkers: getEl('hud-progress-markers'),
    boostHintText: getEl('boost-hint-text'),
    btnBoost: getEl<HTMLButtonElement>('btn-boost'),
    muteIcon: getEl('mute-icon'),
    titleControlNote: getEl('title-control-note'),
    titleBestScore: getEl('title-best-score'),
    tutorialStepBadge: getEl('tutorial-step-badge'),
    tutorialTitle: getEl('tutorial-title'),
    tutorialBody: getEl('tutorial-body'),
    tutorialPrompt: getEl('tutorial-prompt'),
    btnTutorialNext: getEl<HTMLButtonElement>('btn-tutorial-next'),
    milestoneBadge: getEl('milestone-badge'),
    milestoneTimeTag: getEl('milestone-time-tag'),
    milestoneTitle: getEl('milestone-title'),
    milestoneBody: getEl('milestone-body'),
    msBarLight: getEl('ms-bar-light'),
    msValLight: getEl('ms-val-light'),
    msBarComoving: getEl('ms-bar-comoving'),
    msValComoving: getEl('ms-val-comoving'),
    milestoneRealworld: getEl('milestone-realworld'),
    sumScore: getEl('sum-score'),
    sumWaves: getEl('sum-waves'),
    sumStreak: getEl('sum-streak'),
    sumBest: getEl('sum-best'),
  };
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if needed
    }
  }

  const canvas = getEl<HTMLCanvasElement>('game-canvas');
  const ui = collectUI();
  const game = new PhotonHorizonGame(canvas, ui);

  // Button bindings
  getEl<HTMLButtonElement>('btn-start').addEventListener('click', (e) => {
    e.stopPropagation();
    game.startNewRun();
  });

  getEl<HTMLButtonElement>('btn-tutorial-next').addEventListener('click', (e) => {
    e.stopPropagation();
    game.advanceTutorial();
  });

  getEl<HTMLButtonElement>('btn-skip-tutorial').addEventListener('click', (e) => {
    e.stopPropagation();
    game.skipTutorial();
  });

  getEl<HTMLButtonElement>('btn-milestone-continue').addEventListener('click', (e) => {
    e.stopPropagation();
    game.dismissMilestone();
  });

  getEl<HTMLButtonElement>('btn-play-again').addEventListener('click', (e) => {
    e.stopPropagation();
    game.startNewRun();
  });

  getEl<HTMLButtonElement>('btn-mute').addEventListener('click', (e) => {
    e.stopPropagation();
    game.toggleMute();
  });

  ui.btnBoost.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    game.triggerBoost();
  });

  // Direct canvas click / touch anywhere to boost during gameplay/tutorial
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (game.screen === 'playing' || (game.screen === 'tutorial' && game.tutorialStep === 2)) {
      game.triggerBoost();
    }
  });

  // Keyboard bindings
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
      e.preventDefault();
      game.triggerBoost();
    } else if (e.code === 'KeyM') {
      e.preventDefault();
      game.toggleMute();
    }
  });

  // Responsive resize
  window.addEventListener('resize', () => {
    game.resize();
  });

  // Expose deterministic handle for automated verification
  window.game = {
    get state() {
      return game.getPublicState();
    },
    sim(seconds: number) {
      game.sim(seconds);
    },
    pause() {
      game.paused = true;
    },
    resume() {
      game.paused = false;
    },
    triggerBoost() {
      game.triggerBoost();
    },
    skipTutorial() {
      game.skipTutorial();
    },
    dismissMilestone() {
      game.dismissMilestone();
    },
    setProgressForTest(p: number) {
      game.setProgressForTest(p);
    },
  };

  // Main animation loop
  let lastTs = performance.now();
  const loop = (ts: number) => {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    game.step(dt);
    game.render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void boot());
} else {
  void boot();
}
