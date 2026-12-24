import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { CosmicAudio } from './audio';
import {
  FORCE_CHALLENGES,
  MAX_EXP,
  MILESTONES,
  MIN_EXP,
  SCIENCE_TOOLS,
  formatSciExponent,
  getNearestMilestone,
  getRegimeForExp,
} from './data';
import { CosmicRenderer } from './renderer';
import type {
  ForceChallenge,
  GameStateSnapshot,
  InstrumentMode,
  SaveData,
  ScreenState,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  lockedForceIds: [],
  unlockedToolIds: ['optical'],
  seenGuideIds: [],
  tutorialCompleted: false,
  lastExp: 0.2,
};

interface TutorialStep {
  title: string;
  body: string;
  vocab: string;
  demoExp: number;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Step 1: Glide Across 61 Powers of Ten',
    body: 'Drag the Cosmic Ruler slider at the bottom (or scroll / pinch / press Arrow keys) to zoom seamlessly from the microscopic Planck Length (10⁻³⁵ m) all the way out to the Observable Universe (10²⁶ m).',
    vocab:
      '<strong>Scientific Notation:</strong> Every +1 step in the exponent makes things <strong>10 times bigger</strong>! 10⁰ m is 1 meter (human scale), while 10⁷ m is 10 million meters (Earth).',
    demoExp: 0.2,
  },
  {
    title: 'Step 2: Match Dominant Forces to Their Scale',
    body: 'Select any Mystery Force card in the bottom deck to read its clue, glide to the scale where that force takes command, and either <strong>drag the card onto the glowing center ring</strong> or press <strong>LOCK FORCE HERE</strong>.',
    vocab:
      '<strong>Instant Feedback:</strong> A correct lock triggers expanding quantum rings and a science discovery. A misplacement gives a gentle amber hint so you can glide and retry right away!',
    demoExp: -15.0,
  },
  {
    title: 'Step 3: Unlock Real-World Science Tools',
    body: 'As you lock forces across nature, you unlock realistic scientific instruments — Particle Accelerators, Electron Microscopes, Radio Arrays, and Cosmic Surveys — inside the <strong>🔭 Tools</strong> panel.',
    vocab:
      '<strong>Ready to Pilot!</strong> Start by locking any force card — try gliding to the Proton (10⁻¹⁵ m), DNA (10⁻⁹ m), or Planet Earth (10⁷ m)!',
    demoExp: 7.1,
  },
];

class CosmicScaleGame {
  private canvas: HTMLCanvasElement;
  private renderer: CosmicRenderer;
  private audio: CosmicAudio;

  private screen: ScreenState = 'title';
  private paused = false;
  private currentExp = 0.2;
  private targetExp = 0.2;
  private score = 0;
  private streak = 0;
  private lives = 99; // Gentle educational mode — retries never kick you out

  private lockedForceIds: Set<string> = new Set();
  private unlockedToolIds: Set<InstrumentMode> = new Set(['optical']);
  private seenGuideIds: Set<string> = new Set();
  private activeTool: InstrumentMode = 'optical';
  private selectedForceId: string | null = null;
  private tutorialCompleted = false;
  private tutorialStep = -1;
  private bestScore = 0;

  // Drag state
  private draggingForce: ForceChallenge | null = null;
  private isDraggingSlider = false;
  private toastTimer = 0;
  private guideTimer = 0;
  private lastRegimeId = '';
  private lastFrameTime = 0;
  private rafId = 0;

  // Touch pinch zoom state
  private activePointers: Map<number, { x: number; y: number }> = new Map();
  private lastPinchDist = 0;

  // DOM refs
  private elTitleOverlay!: HTMLElement;
  private elUiLayer!: HTMLElement;
  private elBtnStart!: HTMLButtonElement;
  private elBtnContinue!: HTMLButtonElement;
  private elSciValue!: HTMLElement;
  private elRegimeBadge!: HTMLElement;
  private elNearestLabel!: HTMLElement;
  private elForcesProgress!: HTMLElement;
  private elScoreValue!: HTMLElement;
  private elBtnTools!: HTMLButtonElement;
  private elBtnTutorial!: HTMLButtonElement;
  private elBtnMute!: HTMLButtonElement;
  private elRulerWrap!: HTMLElement;
  private elRulerFill!: HTMLElement;
  private elRulerBands!: HTMLElement;
  private elRulerThumb!: HTMLElement;
  private elRulerTicks!: HTMLElement;
  private elBtnZoomIn!: HTMLButtonElement;
  private elBtnZoomOut!: HTMLButtonElement;
  private elForceDeck!: HTMLElement;
  private elClueBar!: HTMLElement;
  private elClueTitle!: HTMLElement;
  private elClueDesc!: HTMLElement;
  private elBtnLockForce!: HTMLButtonElement;
  private elFeedbackToast!: HTMLElement;
  private elDragGhost!: HTMLElement;
  private elGuidePopup!: HTMLElement;
  private elGuideTitle!: HTMLElement;
  private elGuideBody!: HTMLElement;
  private elGuideVocab!: HTMLElement;
  private elBtnCloseGuide!: HTMLButtonElement;
  private elTutorialModal!: HTMLElement;
  private elTutTitle!: HTMLElement;
  private elTutBody!: HTMLElement;
  private elTutVocab!: HTMLElement;
  private elTutDots!: HTMLElement;
  private elBtnTutBack!: HTMLButtonElement;
  private elBtnTutNext!: HTMLButtonElement;
  private elBtnTutSkip!: HTMLButtonElement;
  private elToolsModal!: HTMLElement;
  private elToolsList!: HTMLElement;
  private elBtnCloseTools!: HTMLButtonElement;
  private elVictoryModal!: HTMLElement;
  private elVictorySummary!: HTMLElement;
  private elBtnFreeExplore!: HTMLButtonElement;
  private elBtnPlayAgain!: HTMLButtonElement;

  constructor() {
    this.canvas = document.getElementById('cosmic-canvas') as HTMLCanvasElement;
    this.renderer = new CosmicRenderer(this.canvas);
    this.audio = new CosmicAudio();

    this.bindDom();
    this.buildRulerTicks();
    this.buildForceDeck();
    this.bindEvents();
    this.registerWindowHandle();
  }

  private bindDom(): void {
    const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
    this.elTitleOverlay = byId('title-overlay');
    this.elUiLayer = byId('ui-layer');
    this.elBtnStart = byId('btn-start');
    this.elBtnContinue = byId('btn-continue');
    this.elSciValue = byId('sci-value');
    this.elRegimeBadge = byId('regime-badge');
    this.elNearestLabel = byId('nearest-label');
    this.elForcesProgress = byId('forces-progress');
    this.elScoreValue = byId('score-value');
    this.elBtnTools = byId('btn-tools');
    this.elBtnTutorial = byId('btn-tutorial');
    this.elBtnMute = byId('btn-mute');
    this.elRulerWrap = byId('ruler-track-wrap');
    this.elRulerFill = byId('ruler-fill');
    this.elRulerBands = byId('ruler-bands');
    this.elRulerThumb = byId('ruler-thumb');
    this.elRulerTicks = byId('ruler-ticks');
    this.elBtnZoomIn = byId('btn-zoom-in');
    this.elBtnZoomOut = byId('btn-zoom-out');
    this.elForceDeck = byId('force-deck');
    this.elClueBar = byId('clue-bar');
    this.elClueTitle = byId('clue-title');
    this.elClueDesc = byId('clue-desc');
    this.elBtnLockForce = byId('btn-lock-force');
    this.elFeedbackToast = byId('feedback-toast');
    this.elDragGhost = byId('drag-ghost');
    this.elGuidePopup = byId('guide-popup');
    this.elGuideTitle = byId('guide-popup-title');
    this.elGuideBody = byId('guide-popup-body');
    this.elGuideVocab = byId('guide-popup-vocab');
    this.elBtnCloseGuide = byId('btn-close-guide');
    this.elTutorialModal = byId('tutorial-modal');
    this.elTutTitle = byId('tut-title');
    this.elTutBody = byId('tut-body');
    this.elTutVocab = byId('tut-vocab');
    this.elTutDots = byId('tut-dots');
    this.elBtnTutBack = byId('btn-tut-back');
    this.elBtnTutNext = byId('btn-tut-next');
    this.elBtnTutSkip = byId('btn-tut-skip');
    this.elToolsModal = byId('tools-modal');
    this.elToolsList = byId('tools-list');
    this.elBtnCloseTools = byId('btn-close-tools');
    this.elVictoryModal = byId('victory-modal');
    this.elVictorySummary = byId('victory-summary');
    this.elBtnFreeExplore = byId('btn-free-explore');
    this.elBtnPlayAgain = byId('btn-play-again');
  }

  async init(): Promise<void> {
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    // Wait for fonts & load sprites/audio/save in parallel
    await Promise.all([
      document.fonts?.ready ?? Promise.resolve(),
      this.renderer.loadAssets(),
      this.audio.preload(),
      this.hydrateSave(),
    ]);

    this.updateMuteButton();
    this.renderRulerBands();
    this.updateHud();

    registerAutoSave(() => ({ cosmic_scale_save: this.buildSaveSnapshot() }), {
      intervalMs: 12000,
    });

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.loop(now));
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<SaveData>('cosmic_scale_save', DEFAULT_SAVE);
    if (!raw || typeof raw !== 'object') return;
    this.bestScore = Number.isFinite(raw.bestScore) ? raw.bestScore : 0;
    this.tutorialCompleted = Boolean(raw.tutorialCompleted);

    if (Array.isArray(raw.lockedForceIds) && raw.lockedForceIds.length > 0) {
      for (const id of raw.lockedForceIds) {
        if (FORCE_CHALLENGES.some((f) => f.id === id)) {
          this.lockedForceIds.add(id);
        }
      }
      if (Array.isArray(raw.unlockedToolIds)) {
        for (const t of raw.unlockedToolIds) {
          if (SCIENCE_TOOLS.some((tool) => tool.id === t)) {
            this.unlockedToolIds.add(t);
          }
        }
      }
      if (Array.isArray(raw.seenGuideIds)) {
        for (const g of raw.seenGuideIds) this.seenGuideIds.add(g);
      }
      if (Number.isFinite(raw.lastExp)) {
        this.currentExp = this.clampExp(raw.lastExp);
        this.targetExp = this.currentExp;
      }
      // Show Resume button if player has partial progress
      if (this.lockedForceIds.size > 0 && this.lockedForceIds.size < FORCE_CHALLENGES.length) {
        this.elBtnContinue.classList.remove('hidden');
      }
    }
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      bestScore: Math.max(this.bestScore, this.score),
      lockedForceIds: Array.from(this.lockedForceIds),
      unlockedToolIds: Array.from(this.unlockedToolIds),
      seenGuideIds: Array.from(this.seenGuideIds),
      tutorialCompleted: this.tutorialCompleted,
      lastExp: Math.round(this.targetExp * 100) / 100,
    };
  }

  private persistSave(): void {
    void saveState('cosmic_scale_save', this.buildSaveSnapshot());
  }

  private handleResize(): void {
    this.renderer.resize(window.innerWidth, window.innerHeight);
  }

  private expToPercent(exp: number): number {
    return ((exp - MIN_EXP) / (MAX_EXP - MIN_EXP)) * 100;
  }

  private clampExp(exp: number): number {
    return Math.max(MIN_EXP, Math.min(MAX_EXP, exp));
  }

  private buildRulerTicks(): void {
    this.elRulerTicks.innerHTML = '';
    const keepAlways = new Set(['planck', 'proton', 'human', 'earth', 'milky_way', 'universe']);
    for (const m of MILESTONES) {
      if (!m.showOnRuler) continue;
      const tick = document.createElement('button');
      tick.type = 'button';
      tick.className = 'ruler-tick' + (keepAlways.has(m.id) ? '' : ' hide-narrow');
      tick.style.left = `${this.expToPercent(m.exp)}%`;
      if (m.exp <= MIN_EXP + 0.5) {
        tick.style.transform = 'translateX(0%)';
      } else if (m.exp >= MAX_EXP - 0.5) {
        tick.style.transform = 'translateX(-100%)';
      }
      tick.innerHTML = `10<sup>${Math.round(m.exp)}</sup>`;
      tick.title = `${m.name} (${m.displaySize})`;
      tick.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.setTargetExp(m.exp);
      });
      this.elRulerTicks.appendChild(tick);
    }
  }

  private renderRulerBands(): void {
    this.elRulerBands.innerHTML = '';
    for (const f of FORCE_CHALLENGES) {
      if (!this.lockedForceIds.has(f.id)) continue;
      const band = document.createElement('div');
      band.className = 'ruler-band';
      const left = this.expToPercent(f.minExp);
      const right = this.expToPercent(f.maxExp);
      band.style.left = `${left}%`;
      band.style.width = `${Math.max(1.5, right - left)}%`;
      band.style.background = f.color;
      this.elRulerBands.appendChild(band);
    }
  }

  private buildForceDeck(): void {
    this.elForceDeck.innerHTML = '';
    for (const f of FORCE_CHALLENGES) {
      const card = document.createElement('div');
      card.className = 'force-card';
      card.dataset.forceId = f.id;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');

      const icon = document.createElement('div');
      icon.className = 'force-icon';
      icon.style.color = f.color;
      icon.textContent = f.icon;

      const info = document.createElement('div');
      info.className = 'force-card-info';

      const name = document.createElement('div');
      name.className = 'force-card-name';
      name.textContent = f.shortName;

      const status = document.createElement('div');
      status.className = 'force-card-status';
      status.textContent = 'Drag or Tap';

      info.appendChild(name);
      info.appendChild(status);
      card.appendChild(icon);
      card.appendChild(info);

      this.wireForceCard(card, f);
      this.elForceDeck.appendChild(card);
    }
    this.refreshForceDeckStyles();
  }

  private wireForceCard(card: HTMLElement, force: ForceChallenge): void {
    let startX = 0;
    let startY = 0;
    let moved = false;

    card.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      this.audio.unlockAndStartBgm();
      startX = e.clientX;
      startY = e.clientY;
      moved = false;

      if (this.lockedForceIds.has(force.id)) {
        // Clicking a locked force glides to its regime and shows its fact!
        this.audio.playClick();
        this.setTargetExp(force.idealExp);
        this.showToast(`✓ ${force.name}: ${force.discoveryFact}`, 'success', 5.5);
        return;
      }

      card.setPointerCapture(e.pointerId);

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 10 && Math.abs(dy) > Math.abs(dx) * 0.6) {
          moved = true;
          this.draggingForce = force;
          this.selectForce(force.id);
          this.elDragGhost.innerHTML = `<span style="color:${force.color}">${force.icon}</span> ${force.name}`;
          this.elDragGhost.classList.remove('hidden');
        }
        if (this.draggingForce) {
          this.elDragGhost.style.left = `${ev.clientX}px`;
          this.elDragGhost.style.top = `${ev.clientY}px`;
        }
      };

      const onUp = (ev: PointerEvent) => {
        card.removeEventListener('pointermove', onMove);
        card.removeEventListener('pointerup', onUp);
        card.removeEventListener('pointercancel', onUp);

        if (this.draggingForce) {
          this.elDragGhost.classList.add('hidden');
          const dropForce = this.draggingForce;
          this.draggingForce = null;
          // If dropped above the bottom dock (in the cosmic viewport), attempt match!
          const dockRect = document.getElementById('bottom-dock')!.getBoundingClientRect();
          if (ev.clientY < dockRect.top - 10) {
            this.tryMatchForce(dropForce.id);
          }
        } else {
          // Simple tap/click selects the force card
          this.audio.playClick();
          this.selectForce(this.selectedForceId === force.id ? null : force.id);
        }
      };

      card.addEventListener('pointermove', onMove);
      card.addEventListener('pointerup', onUp);
      card.addEventListener('pointercancel', onUp);
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.selectForce(force.id);
      }
    });
  }

  private refreshForceDeckStyles(): void {
    const cards = this.elForceDeck.querySelectorAll<HTMLElement>('.force-card');
    cards.forEach((card) => {
      const id = card.dataset.forceId || '';
      const locked = this.lockedForceIds.has(id);
      const selected = this.selectedForceId === id;
      card.classList.toggle('locked', locked);
      card.classList.toggle('selected', selected && !locked);
      const status = card.querySelector('.force-card-status');
      if (status) {
        status.textContent = locked ? '✓ Locked' : selected ? 'Ready to Lock' : 'Drag or Tap';
      }
    });
  }

  private selectForce(forceId: string | null): void {
    this.selectedForceId = forceId;
    this.refreshForceDeckStyles();

    if (!forceId) {
      this.elClueBar.classList.add('hidden');
      return;
    }

    const force = FORCE_CHALLENGES.find((f) => f.id === forceId);
    if (!force || this.lockedForceIds.has(force.id)) {
      this.elClueBar.classList.add('hidden');
      return;
    }

    this.elClueTitle.innerHTML = `<span style="color:${force.color}">${force.icon} ${force.name}</span> — ${force.plainTerm}`;
    this.elClueDesc.textContent = `Mystery Clue: ${force.clue}`;
    this.elClueBar.style.borderColor = force.color;
    this.elClueBar.classList.remove('hidden');
  }

  private bindEvents(): void {
    // Title CTA
    this.elBtnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startMission(true);
    });

    this.elBtnContinue.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startMission(false);
    });

    // Lock Force button
    this.elBtnLockForce.addEventListener('click', () => {
      if (!this.selectedForceId) return;
      this.audio.unlockAndStartBgm();
      this.tryMatchForce(this.selectedForceId);
    });

    // Clicking the center reticle on canvas locks selected force!
    this.canvas.addEventListener('click', (e) => {
      if (this.screen !== 'playing' || !this.selectedForceId) return;
      const { cx, cy, heroRadius } = this.renderer.getCenter();
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      if (dist <= heroRadius * 1.35) {
        this.audio.unlockAndStartBgm();
        this.tryMatchForce(this.selectedForceId);
      }
    });

    // Slider pointer drag
    const updateSliderFromPointer = (clientX: number) => {
      const rect = this.elRulerWrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      const exp = MIN_EXP + ratio * (MAX_EXP - MIN_EXP);
      this.setTargetExp(exp);
    };

    this.elRulerWrap.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).classList.contains('ruler-tick')) return;
      this.audio.unlockAndStartBgm();
      this.isDraggingSlider = true;
      this.elRulerWrap.setPointerCapture(e.pointerId);
      updateSliderFromPointer(e.clientX);
    });

    this.elRulerWrap.addEventListener('pointermove', (e) => {
      if (!this.isDraggingSlider) return;
      updateSliderFromPointer(e.clientX);
    });

    const endSliderDrag = () => {
      this.isDraggingSlider = false;
    };
    this.elRulerWrap.addEventListener('pointerup', endSliderDrag);
    this.elRulerWrap.addEventListener('pointercancel', endSliderDrag);

    // Fine zoom nudge buttons
    this.elBtnZoomIn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.setTargetExp(this.targetExp - 1.5);
    });
    this.elBtnZoomOut.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.setTargetExp(this.targetExp + 1.5);
    });

    // Mouse wheel zoom on canvas
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.screen !== 'playing') return;
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        const delta = Math.sign(e.deltaY) * 0.85;
        this.setTargetExp(this.targetExp + delta);
      },
      { passive: false },
    );

    // Two-finger pinch zoom & vertical drag zoom on canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      this.audio.unlockAndStartBgm();
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.lastPinchDist > 0) {
          const delta = (this.lastPinchDist - dist) * 0.04;
          this.setTargetExp(this.targetExp + delta);
        }
        this.lastPinchDist = dist;
      }
    });

    const releaseCanvasPointer = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) this.lastPinchDist = 0;
    };
    this.canvas.addEventListener('pointerup', releaseCanvasPointer);
    this.canvas.addEventListener('pointercancel', releaseCanvasPointer);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.startMission(true);
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === '+' || e.key === '=') {
        e.preventDefault();
        this.setTargetExp(this.targetExp + 1.0);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === '-') {
        e.preventDefault();
        this.setTargetExp(this.targetExp - 1.0);
      } else if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        const f = FORCE_CHALLENGES[idx];
        if (f && !this.lockedForceIds.has(f.id)) {
          this.audio.playClick();
          this.selectForce(f.id);
        }
      } else if ((e.key === 'Enter' || e.key === ' ') && this.selectedForceId && this.tutorialStep < 0) {
        e.preventDefault();
        this.tryMatchForce(this.selectedForceId);
      } else if (e.key === 'Escape') {
        this.closeAllModals();
      }
    });

    // Top HUD buttons
    this.elBtnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    this.elBtnTutorial.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.openTutorial(0);
    });

    this.elBtnTools.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.elBtnTools.classList.remove('highlight');
      this.openToolsModal();
    });

    this.elBtnCloseGuide.addEventListener('click', () => {
      this.elGuidePopup.classList.add('hidden');
    });

    // Tutorial buttons
    this.elBtnTutSkip.addEventListener('click', () => {
      this.audio.playClick();
      this.finishTutorial();
    });
    this.elBtnTutBack.addEventListener('click', () => {
      this.audio.playClick();
      if (this.tutorialStep > 0) this.openTutorial(this.tutorialStep - 1);
    });
    this.elBtnTutNext.addEventListener('click', () => {
      this.audio.playClick();
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.openTutorial(this.tutorialStep + 1);
      } else {
        this.finishTutorial();
      }
    });

    // Tools modal close
    this.elBtnCloseTools.addEventListener('click', () => {
      this.audio.playClick();
      this.elToolsModal.classList.add('hidden');
    });
    this.elToolsModal.addEventListener('click', (e) => {
      if (e.target === this.elToolsModal) this.elToolsModal.classList.add('hidden');
    });

    // Victory modal buttons
    this.elBtnFreeExplore.addEventListener('click', () => {
      this.audio.playClick();
      this.screen = 'playing';
      this.elVictoryModal.classList.add('hidden');
    });

    this.elBtnPlayAgain.addEventListener('click', () => {
      this.audio.playClick();
      this.resetRun();
    });
  }

  private closeAllModals(): void {
    this.elToolsModal.classList.add('hidden');
    this.elGuidePopup.classList.add('hidden');
    if (this.tutorialStep >= 0) this.finishTutorial();
  }

  startMission(fresh = false): void {
    if (fresh) {
      this.lockedForceIds.clear();
      this.unlockedToolIds = new Set(['optical']);
      this.seenGuideIds.clear();
      this.activeTool = 'optical';
      this.score = 0;
      this.streak = 0;
      this.currentExp = 0.2;
      this.targetExp = 0.2;
      void deleteState('cosmic_scale_save');
    }

    this.screen = 'playing';
    this.elTitleOverlay.classList.add('hidden');
    this.elUiLayer.classList.remove('hidden');
    this.elVictoryModal.classList.add('hidden');

    this.renderRulerBands();
    this.refreshForceDeckStyles();
    this.updateHud();

    // Auto-select first unlocked force so player immediately sees an actionable objective
    const nextForce = FORCE_CHALLENGES.find((f) => !this.lockedForceIds.has(f.id));
    if (nextForce) this.selectForce(nextForce.id);

    if (!this.tutorialCompleted && fresh) {
      this.openTutorial(0);
    }
  }

  private resetRun(): void {
    this.tutorialCompleted = true;
    this.startMission(true);
  }

  private openTutorial(step: number): void {
    this.tutorialStep = step;
    const data = TUTORIAL_STEPS[step];
    this.elTutTitle.textContent = data.title;
    this.elTutBody.innerHTML = data.body;
    this.elTutVocab.innerHTML = data.vocab;
    this.setTargetExp(data.demoExp);

    this.elTutDots.innerHTML = '';
    for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
      const dot = document.createElement('div');
      dot.className = 'step-dot' + (i === step ? ' active' : '');
      this.elTutDots.appendChild(dot);
    }

    this.elBtnTutBack.classList.toggle('hidden', step === 0);
    this.elBtnTutNext.textContent =
      step === TUTORIAL_STEPS.length - 1 ? 'Start Exploring! →' : 'Next Step →';
    this.elClueBar.classList.add('hidden');
    this.elTutorialModal.classList.remove('hidden');
  }

  private finishTutorial(): void {
    this.tutorialStep = -1;
    this.tutorialCompleted = true;
    this.elTutorialModal.classList.add('hidden');
    if (this.selectedForceId) {
      this.selectForce(this.selectedForceId);
    }
    this.persistSave();
  }

  private openToolsModal(): void {
    this.elToolsList.innerHTML = '';
    for (const tool of SCIENCE_TOOLS) {
      const unlocked = this.unlockedToolIds.has(tool.id);
      const isActive = this.activeTool === tool.id;
      const row = document.createElement('div');
      row.className =
        'tool-row' + (unlocked ? '' : ' locked-tool') + (isActive ? ' active-tool' : '');

      const info = document.createElement('div');
      info.innerHTML = `
        <div class="tool-scale">${tool.scaleRange}</div>
        <h4>${tool.icon} ${tool.name}</h4>
        <p>${unlocked ? tool.description : `🔒 ${tool.unlockRequirement}`}</p>
        ${unlocked ? `<p style="color:#7dd3fc;margin-top:4px;font-size:12px;">${tool.workflowTip}</p>` : ''}
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = isActive ? 'primary-btn' : 'secondary-btn';
      btn.style.minHeight = '38px';
      btn.style.padding = '6px 12px';
      btn.style.fontSize = '13px';
      btn.disabled = !unlocked;
      btn.textContent = isActive ? 'Active' : unlocked ? 'Use Tool' : 'Locked';
      btn.addEventListener('click', () => {
        if (!unlocked) return;
        this.audio.playClick();
        this.activeTool = tool.id;
        this.openToolsModal();
        this.showToast(`${tool.icon} ${tool.name} HUD overlay activated!`, 'info', 3.2);
      });

      row.appendChild(info);
      row.appendChild(btn);
      this.elToolsList.appendChild(row);
    }
    this.elToolsModal.classList.remove('hidden');
  }

  setTargetExp(exp: number): void {
    this.targetExp = this.clampExp(exp);
  }

  tryMatchForce(forceId: string): boolean {
    const force = FORCE_CHALLENGES.find((f) => f.id === forceId);
    if (!force || this.lockedForceIds.has(force.id)) return false;

    const exp = this.currentExp;
    const isCorrect = exp >= force.minExp && exp <= force.maxExp;

    if (isCorrect) {
      this.lockedForceIds.add(force.id);
      this.streak += 1;
      this.score += 150 + this.streak * 25;
      this.bestScore = Math.max(this.bestScore, this.score);

      this.renderer.triggerMatchEffect(force.color);
      this.audio.playMatch();

      // Check real-world scientific tool unlock!
      let unlockMsg = '';
      if (force.unlocksToolId && !this.unlockedToolIds.has(force.unlocksToolId)) {
        this.unlockedToolIds.add(force.unlocksToolId);
        const tool = SCIENCE_TOOLS.find((t) => t.id === force.unlocksToolId);
        if (tool) {
          this.activeTool = tool.id;
          this.elBtnTools.classList.add('highlight');
          this.audio.playToolUnlock();
          unlockMsg = ` Unlocked Tool: ${tool.icon} ${tool.name}!`;
        }
      }

      this.showToast(
        `✦ ${force.name} Locked! ${force.discoveryFact}${unlockMsg}`,
        'success',
        6.5,
      );

      this.renderRulerBands();
      this.refreshForceDeckStyles();
      this.updateHud();
      this.persistSave();

      // Select next unlocked force automatically
      const nextForce = FORCE_CHALLENGES.find((f) => !this.lockedForceIds.has(f.id));
      if (nextForce) {
        this.selectForce(nextForce.id);
      } else {
        this.selectForce(null);
        this.triggerVictory();
      }
      return true;
    } else {
      // Gentle corrective amber flash + directional hint
      this.streak = 0;
      this.renderer.triggerRetryEffect();
      this.audio.playRetry();

      const direction =
        exp < force.minExp
          ? 'Zoom OUT (larger, slide right →)'
          : 'Zoom IN (smaller, slide left ←)';
      this.showToast(
        `Not quite! ${force.name} commands a different scale. Hint: ${direction}. ${force.clue}`,
        'amber',
        5.0,
      );
      return false;
    }
  }

  private triggerVictory(): void {
    this.screen = 'gameover';
    this.elVictorySummary.innerHTML = `You locked all <strong>${FORCE_CHALLENGES.length} fundamental forces</strong> across 61 orders of magnitude with a score of <strong>${this.score}</strong> and unlocked all <strong>${this.unlockedToolIds.size} real-world scientific tools</strong>!`;
    this.elVictoryModal.classList.remove('hidden');
  }

  private showToast(
    text: string,
    kind: 'info' | 'success' | 'amber',
    durationSec: number,
  ): void {
    this.elFeedbackToast.textContent = text;
    this.elFeedbackToast.className = kind === 'info' ? '' : kind;
    this.elFeedbackToast.classList.remove('hidden');
    this.toastTimer = durationSec;
  }

  private checkRegimeDiscovery(): void {
    if (this.screen !== 'playing' || this.tutorialStep >= 0) return;
    const regime = getRegimeForExp(this.currentExp);
    if (regime.id === this.lastRegimeId) return;
    this.lastRegimeId = regime.id;

    if (!this.seenGuideIds.has(regime.id)) {
      this.seenGuideIds.add(regime.id);
      this.elGuideTitle.textContent = regime.title;
      this.elGuideTitle.style.color = regime.accentColor;
      this.elGuidePopup.style.borderColor = regime.accentColor;
      this.elGuideBody.textContent = regime.summary;
      this.elGuideVocab.innerHTML = `<strong>${regime.vocabTerm}:</strong> ${regime.vocabDef}`;
      this.elGuidePopup.classList.remove('hidden');
      this.guideTimer = 8.5;
    }
  }

  private updateHud(): void {
    const expStr = formatSciExponent(this.currentExp);
    this.elSciValue.innerHTML = `10<sup>${expStr}</sup> m`;

    const regime = getRegimeForExp(this.currentExp);
    this.elRegimeBadge.textContent = regime.title.split('(')[0].trim();
    this.elRegimeBadge.style.color = regime.accentColor;

    const nearest = getNearestMilestone(this.currentExp);
    this.elNearestLabel.textContent = `Near: ${nearest.name} (${nearest.displaySize})`;

    this.elForcesProgress.textContent = `${this.lockedForceIds.size}/${FORCE_CHALLENGES.length}`;
    this.elScoreValue.textContent = String(this.score);

    const pct = this.expToPercent(this.currentExp);
    this.elRulerThumb.style.left = `${pct}%`;
    this.elRulerFill.style.width = `${pct}%`;
    this.elRulerWrap.setAttribute('aria-valuenow', String(Math.round(this.currentExp * 10) / 10));
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.elBtnMute.textContent = muted ? '🔇' : '🔊';
    this.elBtnMute.title = muted ? 'Unmute Audio' : 'Mute Audio';
  }

  private stepSimulation(dt: number): void {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));

    // Gentle autonomous cosmic drift on title screen so live world feels alive
    if (this.screen === 'title') {
      const t = performance.now() * 0.00022;
      this.targetExp = Math.sin(t) * 18 + 2;
      this.currentExp += (this.targetExp - this.currentExp) * Math.min(1, clampedDt * 2.5);
    } else {
      const diff = this.targetExp - this.currentExp;
      if (Math.abs(diff) > 0.002) {
        this.currentExp += diff * Math.min(1, clampedDt * 11.5);
        this.audio.playTick(this.currentExp);
      } else {
        this.currentExp = this.targetExp;
      }
      this.checkRegimeDiscovery();
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= clampedDt;
      if (this.toastTimer <= 0) {
        this.elFeedbackToast.classList.add('hidden');
      }
    }

    if (this.guideTimer > 0) {
      this.guideTimer -= clampedDt;
      if (this.guideTimer <= 0) {
        this.elGuidePopup.classList.add('hidden');
      }
    }

    this.renderer.update(clampedDt);
    if (this.screen !== 'title') {
      this.updateHud();
    }
  }

  private renderFrame(): void {
    this.renderer.render({
      currentExp: this.currentExp,
      activeTool: this.activeTool,
      isDraggingCard: this.draggingForce !== null,
      hasSelectedForce: this.selectedForceId !== null,
      lockedForceIds: Array.from(this.lockedForceIds),
      hideMilestoneLabel: this.toastTimer > 0,
    });
  }

  private loop(now: number): void {
    const dt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;

    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderFrame();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private getSnapshot(): GameStateSnapshot {
    const regime = getRegimeForExp(this.currentExp);
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      streak: this.streak,
      currentExp: Math.round(this.currentExp * 100) / 100,
      targetExp: Math.round(this.targetExp * 100) / 100,
      lockedCount: this.lockedForceIds.size,
      totalForces: FORCE_CHALLENGES.length,
      lockedForceIds: Array.from(this.lockedForceIds),
      unlockedToolIds: Array.from(this.unlockedToolIds),
      activeTool: this.activeTool,
      selectedForceId: this.selectedForceId,
      tutorialStep: this.tutorialStep,
      player: {
        exp: Math.round(this.currentExp * 100) / 100,
        regime: regime.id,
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(stepDt);
        }
        self.renderFrame();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
        self.lastFrameTime = performance.now();
      },
      setScale(exp: number) {
        const clamped = self.clampExp(exp);
        self.targetExp = clamped;
        self.currentExp = clamped;
        self.updateHud();
        self.renderFrame();
      },
      tryMatchForce(forceId: string) {
        return self.tryMatchForce(forceId);
      },
      startMission() {
        self.startMission(true);
      },
    };
  }
}

const game = new CosmicScaleGame();
void game.init();
