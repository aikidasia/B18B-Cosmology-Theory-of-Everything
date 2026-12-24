import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CONCEPT_CARDS, FREQUENCY_PRESETS, OBSERVATORIES, TARGETS } from './data';
import { ObservatoryRenderer } from './renderer';
import { EventHorizonSim } from './simulation';
import type { ConceptId, SaveData, TargetConfig, TargetId } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  completedTargets: [],
  seenConcepts: [],
  muted: false,
};

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required DOM element #${id}`);
  return el as T;
}

async function bootstrap(): Promise<void> {
  // Wait briefly for offline ChakraPetch fonts to settle
  if (document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
  }

  const canvas = getEl<HTMLCanvasElement>('game-canvas');
  const titleOverlay = getEl<HTMLDivElement>('title-overlay');
  const startBtn = getEl<HTMLButtonElement>('btn-start');
  const hudRoot = getEl<HTMLDivElement>('hud-root');

  // Top HUD elements
  const targetBadge = getEl<HTMLButtonElement>('btn-target-switch');
  const covVal = getEl<HTMLSpanElement>('hud-cov-val');
  const covFill = getEl<HTMLDivElement>('hud-cov-fill');
  const clarVal = getEl<HTMLSpanElement>('hud-clar-val');
  const clarFill = getEl<HTMLDivElement>('hud-clar-fill');
  const stitchVal = getEl<HTMLSpanElement>('hud-stitch-val');
  const scoreVal = getEl<HTMLSpanElement>('hud-score-val');
  const muteBtn = getEl<HTMLButtonElement>('btn-mute');
  const glossaryBtn = getEl<HTMLButtonElement>('btn-glossary');

  // Tutorial banner
  const tutorialBanner = getEl<HTMLDivElement>('tutorial-banner');
  const tutorialText = getEl<HTMLSpanElement>('tutorial-text');

  // Bottom Control Dock
  const spinToggleBtn = getEl<HTMLButtonElement>('btn-spin-toggle');
  const spinLeftBtn = getEl<HTMLButtonElement>('btn-spin-left');
  const spinRightBtn = getEl<HTMLButtonElement>('btn-spin-right');
  const freqSlider = getEl<HTMLInputElement>('freq-slider');
  const freqReadout = getEl<HTMLSpanElement>('freq-readout');
  const freqPresetsRow = getEl<HTMLDivElement>('freq-presets');
  const clearLinksBtn = getEl<HTMLButtonElement>('btn-clear-links');
  const uvToggleBtn = getEl<HTMLButtonElement>('btn-uv-toggle');

  // Observatory tooltip pill
  const obsInfoPill = getEl<HTMLDivElement>('obs-info-pill');

  // Concept Educational Pop-Up Modal
  const conceptModal = getEl<HTMLDivElement>('concept-modal');
  const conceptBadge = getEl<HTMLDivElement>('concept-badge');
  const conceptTitle = getEl<HTMLHeadingElement>('concept-title');
  const conceptSummary = getEl<HTMLParagraphElement>('concept-summary');
  const conceptAnalogy = getEl<HTMLParagraphElement>('concept-analogy');
  const conceptHint = getEl<HTMLDivElement>('concept-hint');
  const conceptCloseBtn = getEl<HTMLButtonElement>('btn-concept-close');

  // Focus Lock Celebration Modal
  const focusModal = getEl<HTMLDivElement>('focus-modal');
  const focusTitle = getEl<HTMLHeadingElement>('focus-title');
  const focusSubtitle = getEl<HTMLParagraphElement>('focus-subtitle');
  const focusScoreLine = getEl<HTMLDivElement>('focus-score-line');
  const focusFactsList = getEl<HTMLDivElement>('focus-facts-list');
  const focusNextBtn = getEl<HTMLButtonElement>('btn-focus-next');
  const focusStayBtn = getEl<HTMLButtonElement>('btn-focus-stay');

  // Glossary Modal
  const glossaryModal = getEl<HTMLDivElement>('glossary-modal');
  const glossaryList = getEl<HTMLDivElement>('glossary-list');
  const glossaryCloseBtn = getEl<HTMLButtonElement>('btn-glossary-close');

  // Audio setup via @pillowfort/web-kit/audio
  const audio = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.65,
    muteStorageKey: 'eht_array_muted',
    defaultSfxMinGapMs: 45,
  });

  let audioUnlocked = false;
  let audioLoaded = false;

  const ensureAudio = (): void => {
    if (!audioUnlocked) {
      audioUnlocked = true;
      audio.unlock();
    }
    if (audioLoaded && !audio.isMuted()) {
      audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  };

  void audio
    .load({
      bgm: 'assets/audio/ambient_observatory.mp3',
      click: 'assets/audio/sfx_click.wav',
      link: 'assets/audio/sfx_link.wav',
      stitch: 'assets/audio/sfx_stitch.wav',
      filter: 'assets/audio/sfx_filter.wav',
      noise: 'assets/audio/sfx_noise.wav',
      focus: 'assets/audio/sfx_focus.wav',
    })
    .then(() => {
      audioLoaded = true;
      if (audioUnlocked && !audio.isMuted()) {
        audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    });

  // Concept queue so modals never collide
  const conceptQueue: ConceptId[] = [];
  let activeConcept: ConceptId | null = null;

  const setModalOpenState = (open: boolean): void => {
    if (sim.screen === 'playing') {
      hudRoot.classList.toggle('hidden', open);
    }
    sim.paused = open;
  };

  const showNextConcept = (): void => {
    if (activeConcept || conceptQueue.length === 0) return;
    if (!focusModal.classList.contains('hidden')) return;
    const nextId = conceptQueue.shift()!;
    const card = CONCEPT_CARDS[nextId];
    if (!card) return;
    activeConcept = nextId;
    conceptBadge.textContent = card.badge;
    conceptTitle.textContent = card.title;
    conceptSummary.textContent = card.summary;
    conceptAnalogy.textContent = `Analogy: ${card.analogy}`;
    conceptHint.textContent = `Next Step: ${card.actionHint}`;
    conceptModal.classList.remove('hidden');
    setModalOpenState(true);
  };

  const closeConceptModal = (): void => {
    activeConcept = null;
    conceptModal.classList.add('hidden');
    if (conceptQueue.length > 0) {
      showNextConcept();
    } else if (focusModal.classList.contains('hidden') && glossaryModal.classList.contains('hidden')) {
      setModalOpenState(false);
    }
  };

  const openFocusModal = (cfg: TargetConfig, award: number): void => {
    conceptModal.classList.add('hidden');
    activeConcept = null;

    focusTitle.textContent = `${cfg.name} — FOCUS LOCKED!`;
    focusSubtitle.textContent = `${cfg.subtitle} • ${cfg.distanceLabel} • ${cfg.massLabel}`;
    focusScoreLine.textContent = `+${award} Director Points  |  Total Score: ${sim.score}`;

    focusFactsList.innerHTML = '';
    for (const fact of cfg.facts) {
      const item = document.createElement('div');
      item.className = 'fact-card';
      item.innerHTML = `<div class="fact-label">${fact.label}</div><div class="fact-text">${fact.text}</div>`;
      focusFactsList.appendChild(item);
    }

    if (cfg.id === 'm87') {
      focusNextBtn.textContent = 'NEXT TARGET: SAGITTARIUS A*';
      focusNextBtn.dataset.next = 'sgra';
    } else {
      focusNextBtn.textContent = 'REPLAY M87* MISSION';
      focusNextBtn.dataset.next = 'm87';
    }
    focusModal.classList.remove('hidden');
    setModalOpenState(true);
  };

  // Initialize Simulation & Renderer
  const sim = new EventHorizonSim({
    onConceptTrigger: (id) => {
      conceptQueue.push(id);
      showNextConcept();
    },
    onFocusLocked: (cfg, award) => {
      void persistProgress();
      openFocusModal(cfg, award);
    },
    onSfx: (name) => {
      if (audioUnlocked && audioLoaded) {
        audio.playSfx(name);
      }
    },
    onStateChange: () => {
      syncHud();
    },
  });

  const renderer = new ObservatoryRenderer(canvas);

  // Hydrate persistent save data safely
  let highScore = 0;
  const saved = await loadState<SaveData>('eht_save_v1', DEFAULT_SAVE);
  if (saved && typeof saved === 'object') {
    highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
    if (Array.isArray(saved.completedTargets)) {
      for (const t of saved.completedTargets) {
        if (t === 'm87' || t === 'sgra') sim.completedTargets.add(t);
      }
    }
    if (saved.muted) {
      audio.setMuted(true);
    }
  }

  const buildSavePayload = (): SaveData => ({
    schemaVersion: 1,
    highScore: Math.max(highScore, sim.score),
    completedTargets: Array.from(sim.completedTargets),
    seenConcepts: Array.from(sim.seenConcepts),
    muted: audio.isMuted(),
  });

  const persistProgress = async (): Promise<void> => {
    highScore = Math.max(highScore, sim.score);
    await saveState('eht_save_v1', buildSavePayload());
  };

  registerAutoSave(() => buildSavePayload(), { intervalMs: 12000, key: 'eht_save_v1' });

  // Build frequency preset buttons
  for (const preset of FREQUENCY_PRESETS) {
    const btn = document.createElement('button');
    btn.className = 'freq-preset-btn';
    btn.type = 'button';
    btn.textContent = preset.label;
    btn.dataset.freq = String(preset.value);
    btn.addEventListener('click', () => {
      ensureAudio();
      sim.setTunedFreq(preset.value);
      freqSlider.value = String(preset.value);
      syncHud();
    });
    freqPresetsRow.appendChild(btn);
  }

  // Populate Glossary modal
  const populateGlossary = (): void => {
    glossaryList.innerHTML = '';
    for (const card of Object.values(CONCEPT_CARDS)) {
      const el = document.createElement('div');
      el.className = 'glossary-item';
      el.innerHTML = `<div class="glossary-item-title">${card.title}</div><div class="glossary-item-body">${card.summary}</div><div class="glossary-item-analogy">${card.analogy}</div>`;
      glossaryList.appendChild(el);
    }
  };
  populateGlossary();

  // HUD Sync
  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  const syncHud = (): void => {
    const cfg = sim.getTarget();
    targetBadge.textContent =
      sim.targetId === 'm87'
        ? 'TARGET 1: M87*  ▾'
        : 'TARGET 2: SAGITTARIUS A*  ▾';

    covVal.textContent = `${sim.uvCoverage}% / ${cfg.targetCoverage}%`;
    covFill.style.width = `${Math.min(100, (sim.uvCoverage / cfg.targetCoverage) * 100)}%`;
    covFill.classList.toggle('ready', sim.uvCoverage >= cfg.targetCoverage);

    clarVal.textContent = `${sim.signalClarity}% / ${cfg.targetClarity}%`;
    clarFill.style.width = `${Math.min(100, (sim.signalClarity / cfg.targetClarity) * 100)}%`;
    clarFill.classList.toggle('ready', sim.signalClarity >= cfg.targetClarity);

    stitchVal.textContent = `${sim.stitchedCount} / ${cfg.requiredStitches}`;
    stitchVal.classList.toggle('ready', sim.stitchedCount >= cfg.requiredStitches);

    scoreVal.textContent = String(sim.score);
    muteBtn.textContent = audio.isMuted() ? 'AUDIO: OFF' : 'AUDIO: ON';

    spinToggleBtn.textContent =
      sim.spinSpeed === 0 ? 'SPIN: PAUSED' : sim.spinSpeed === 1 ? 'SPIN: 1×' : 'SPIN: 2×';

    freqSlider.value = String(sim.tunedFreq);
    const freqDiff = Math.abs(sim.tunedFreq - sim.optimalFreq);
    const lockTag = freqDiff <= 12 ? 'LOCKED' : sim.tunedFreq < sim.optimalFreq ? 'TUNE UP ▲' : 'TUNE DOWN ▼';
    freqReadout.textContent = `${sim.tunedFreq} GHz (${lockTag})`;
    freqReadout.classList.toggle('locked', freqDiff <= 12);

    uvToggleBtn.textContent = sim.showUvOverlay ? 'UV LENS: ON' : 'UV LENS: OFF';

    // Interactive Tutorial Guide Banner
    if (sim.screen === 'playing' && !sim.focusLocked) {
      tutorialBanner.classList.remove('hidden');
      const actionVerb = isCoarsePointer ? 'Tap' : 'Click or drag';
      if (sim.links.length === 0) {
        tutorialText.textContent = `STEP 1: ${actionVerb} between two glowing dishes (e.g. ALMA & LMT) to link your first VLBI baseline.`;
      } else if (sim.uvCoverage < 28) {
        tutorialText.textContent = `STEP 2: Link more dishes & let Earth spin (or press ◀ / ▶) to sweep your virtual lens and raise UV Coverage.`;
      } else if (sim.signalClarity < cfg.targetClarity) {
        tutorialText.textContent = `STEP 3: Atmospheric phase noise! Slide the Spectral Filter into the green Clean Window to sharpen Signal Clarity.`;
      } else if (sim.stitchedCount < cfg.requiredStitches) {
        tutorialText.textContent = `STEP 4: Stitch a baseline! Close a 3-dish triangle (e.g. ALMA–LMT–SMT) or link neighbors (ALMA+APEX) to bridge gaps.`;
      } else {
        tutorialText.textContent = `FINAL LOCK: Keep UV Coverage ≥ ${cfg.targetCoverage}% and Signal Clarity ≥ ${cfg.targetClarity}% to snap ${cfg.name} into focus!`;
      }
    } else {
      tutorialBanner.classList.add('hidden');
    }

    // Observatory info pill when hovering or selecting a dish
    const activeObsId = sim.selectedObsId ?? sim.hoveredObsId;
    if (activeObsId && sim.screen === 'playing') {
      const obs = OBSERVATORIES.find((o) => o.id === activeObsId);
      if (obs) {
        obsInfoPill.textContent = `${obs.code} — ${obs.name} (${obs.location}, ${obs.elevationM.toLocaleString()}m): ${obs.description}`;
        obsInfoPill.classList.remove('hidden');
      }
    } else {
      obsInfoPill.classList.add('hidden');
    }
  };

  // Start Game handler
  const startGame = (): void => {
    ensureAudio();
    titleOverlay.classList.add('hidden');
    hudRoot.classList.remove('hidden');
    sim.startGame();
    syncHud();
  };

  startBtn.addEventListener('click', startGame);
  titleOverlay.addEventListener('click', (e) => {
    if (e.target === titleOverlay) startGame();
  });

  // Top HUD Controls
  targetBadge.addEventListener('click', () => {
    ensureAudio();
    const nextId: TargetId = sim.targetId === 'm87' ? 'sgra' : 'm87';
    sim.selectTarget(nextId, true);
    syncHud();
  });

  muteBtn.addEventListener('click', () => {
    ensureAudio();
    audio.toggleMute();
    if (!audio.isMuted() && audioLoaded) {
      audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    void persistProgress();
    syncHud();
  });

  glossaryBtn.addEventListener('click', () => {
    ensureAudio();
    glossaryModal.classList.remove('hidden');
    setModalOpenState(true);
  });

  glossaryCloseBtn.addEventListener('click', () => {
    glossaryModal.classList.add('hidden');
    if (!activeConcept && focusModal.classList.contains('hidden')) {
      setModalOpenState(false);
    }
  });

  // Bottom Control Dock listeners
  spinToggleBtn.addEventListener('click', () => {
    ensureAudio();
    const next = sim.spinSpeed === 0 ? 1 : sim.spinSpeed === 1 ? 2 : 0;
    sim.setSpinSpeed(next);
  });

  spinLeftBtn.addEventListener('click', () => {
    ensureAudio();
    sim.nudgeEarth(-0.32);
  });

  spinRightBtn.addEventListener('click', () => {
    ensureAudio();
    sim.nudgeEarth(0.32);
  });

  freqSlider.addEventListener('input', () => {
    ensureAudio();
    sim.setTunedFreq(Number(freqSlider.value));
  });

  clearLinksBtn.addEventListener('click', () => {
    ensureAudio();
    sim.clearLinks();
  });

  uvToggleBtn.addEventListener('click', () => {
    ensureAudio();
    sim.showUvOverlay = !sim.showUvOverlay;
    syncHud();
  });

  // Modal close buttons
  conceptCloseBtn.addEventListener('click', () => {
    ensureAudio();
    closeConceptModal();
  });

  focusNextBtn.addEventListener('click', () => {
    ensureAudio();
    focusModal.classList.add('hidden');
    const nextTarget = (focusNextBtn.dataset.next as TargetId) || 'sgra';
    setModalOpenState(false);
    sim.selectTarget(nextTarget, true);
    syncHud();
  });

  focusStayBtn.addEventListener('click', () => {
    ensureAudio();
    focusModal.classList.add('hidden');
    setModalOpenState(false);
  });

  // Canvas Pointer / Touch Controls (Tap-to-link, Drag-to-link, Drag globe to rotate!)
  let draggingGlobe = false;
  let lastDragX = 0;

  const getCanvasPoint = (e: PointerEvent): { x: number; y: number } => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  canvas.addEventListener('pointerdown', (e) => {
    ensureAudio();
    if (sim.screen !== 'playing' || sim.paused) return;
    const pt = getCanvasPoint(e);
    const hit = renderer.hitTestObservatory(pt.x, pt.y);

    if (hit) {
      if (sim.selectedObsId && sim.selectedObsId !== hit.obs.id) {
        sim.toggleBaseline(sim.selectedObsId, hit.obs.id);
        sim.selectedObsId = null;
        renderer.dragFromObsId = null;
      } else {
        sim.selectedObsId = hit.obs.id;
        renderer.dragFromObsId = hit.obs.id;
        renderer.dragPointerX = pt.x;
        renderer.dragPointerY = pt.y;
      }
      canvas.setPointerCapture(e.pointerId);
      syncHud();
      return;
    }

    if (renderer.isInsideGlobe(pt.x, pt.y)) {
      sim.selectedObsId = null;
      draggingGlobe = true;
      lastDragX = pt.x;
      canvas.setPointerCapture(e.pointerId);
      syncHud();
    } else {
      sim.selectedObsId = null;
      syncHud();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (sim.screen !== 'playing') return;
    const pt = getCanvasPoint(e);

    if (renderer.dragFromObsId) {
      renderer.dragPointerX = pt.x;
      renderer.dragPointerY = pt.y;
      const hoverHit = renderer.hitTestObservatory(pt.x, pt.y);
      sim.hoveredObsId = hoverHit ? hoverHit.obs.id : null;
      return;
    }

    if (draggingGlobe) {
      const dx = pt.x - lastDragX;
      lastDragX = pt.x;
      sim.nudgeEarth(dx * 0.011);
      return;
    }

    const hoverHit = renderer.hitTestObservatory(pt.x, pt.y);
    const nextHover = hoverHit ? hoverHit.obs.id : null;
    if (nextHover !== sim.hoveredObsId) {
      sim.hoveredObsId = nextHover;
      canvas.style.cursor = nextHover ? 'pointer' : renderer.isInsideGlobe(pt.x, pt.y) ? 'grab' : 'default';
      syncHud();
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    const pt = getCanvasPoint(e);
    if (renderer.dragFromObsId) {
      const dropHit = renderer.hitTestObservatory(pt.x, pt.y);
      if (dropHit && dropHit.obs.id !== renderer.dragFromObsId) {
        sim.toggleBaseline(renderer.dragFromObsId, dropHit.obs.id);
        sim.selectedObsId = null;
      }
      renderer.dragFromObsId = null;
    }
    draggingGlobe = false;
    syncHud();
  });

  canvas.addEventListener('pointercancel', () => {
    renderer.dragFromObsId = null;
    draggingGlobe = false;
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (sim.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      startGame();
      return;
    }
    if (sim.screen !== 'playing') return;
    if (e.key === 'Escape') {
      if (activeConcept) closeConceptModal();
      else if (!glossaryModal.classList.contains('hidden')) glossaryCloseBtn.click();
      return;
    }
    if (sim.paused) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      sim.nudgeEarth(-0.22);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      sim.nudgeEarth(0.22);
    } else if (e.key === 'ArrowUp' || e.key === 'e' || e.key === 'E') {
      sim.setTunedFreq(sim.tunedFreq + 5);
    } else if (e.key === 'ArrowDown' || e.key === 'q' || e.key === 'Q') {
      sim.setTunedFreq(sim.tunedFreq - 5);
    } else if (e.key === ' ') {
      e.preventDefault();
      sim.setSpinSpeed(sim.spinSpeed === 0 ? 1 : 0);
    } else if (e.key === 'm' || e.key === 'M') {
      muteBtn.click();
    }
  });

  window.addEventListener('resize', () => {
    renderer.resize();
  });

  // Main Animation Loop
  let lastTime = performance.now();
  let hudTimer = 0;

  const frame = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    sim.step(dt);
    renderer.render(sim);

    hudTimer += dt;
    if (hudTimer >= 0.15) {
      hudTimer = 0;
      if (sim.screen === 'playing') syncHud();
    }

    requestAnimationFrame(frame);
  };

  // Expose deterministic window.game handle for pf-inspect & pf-playtest
  window.game = {
    get state() {
      return {
        screen: sim.screen,
        score: sim.score,
        lives: sim.lives,
        targetId: sim.targetId,
        uvCoverage: sim.uvCoverage,
        signalClarity: sim.signalClarity,
        phaseNoise: Math.round(sim.phaseNoise),
        linkCount: sim.links.length,
        stitchedCount: sim.stitchedCount,
        tunedFreq: sim.tunedFreq,
        optimalFreq: Math.round(sim.optimalFreq),
        earthAngleDeg: Math.round((sim.earthAngle * 180) / Math.PI),
        focusLocked: sim.focusLocked,
        tutorialStep: sim.tutorial.step,
        player: {
          selectedObs: sim.selectedObsId,
          tunedFreq: sim.tunedFreq,
          spinSpeed: sim.spinSpeed,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      renderer.render(sim);
      syncHud();
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    selectTarget(id: TargetId) {
      sim.selectTarget(id, false);
      syncHud();
    },
    startGame,
  };

  syncHud();
  requestAnimationFrame(frame);
}

void bootstrap();
