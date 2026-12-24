import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { MESSIER_BY_ID, MESSIER_CATALOG, TYPE_METADATA } from './data/messierCatalog';
import { EyepieceRenderer } from './render/eyepieceRenderer';
import { SkyAtlasRenderer } from './render/skyAtlasRenderer';
import {
  DUSK_LST_HOURS,
  LST_SPAN_HOURS,
  altAzToRaDec,
  domeToAltAz,
  projectAltAzToDome,
  raDecToAltAz,
} from './systems/astronomy';
import {
  ConceptId,
  GameStateSnapshot,
  MessierObject,
  MessierType,
  ObjectStatus,
  SaveData,
  ScreenState,
} from './types';
import { HudController } from './ui/hudController';

const SAVE_KEY = 'deep_sky_marathon_v1';
const BASE_NIGHT_SECONDS = 600; // 10 minutes base dusk-to-dawn marathon (+8s per logged object!)
const TIME_BONUS_SECONDS = 8;

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestLogged: 0,
  grandAstronomerUnlocked: false,
  tutorialCompleted: false,
  seenConcepts: [],
  muted: false,
};

class DeepSkyMarathonGame {
  private skyCanvas: HTMLCanvasElement;
  private eyepieceCanvas: HTMLCanvasElement;
  private skyRenderer: SkyAtlasRenderer;
  private eyepieceRenderer: EyepieceRenderer;
  private hud: HudController;
  private audio: AudioManager;

  // Persistent save
  private save: SaveData = { ...DEFAULT_SAVE, seenConcepts: [] };
  private audioUnlocked = false;
  private audioLoaded = false;

  // Core run state
  private screen: ScreenState = 'title';
  private paused = false;
  private modalPaused = false;
  private score = 0;
  private loggedCount = 0;
  private missedCount = 0;
  private correctAttempts = 0;
  private totalAttempts = 0;
  private streak = 0;
  private remainingSeconds = BASE_NIGHT_SECONDS;
  private totalNightBudget = BASE_NIGHT_SECONDS;
  private nightProgress = 0; // 0 = dusk, 1 = dawn
  private lstHours = DUSK_LST_HOURS;
  private elapsedTime = 0;

  // Telescope reticle state (normalized dome coords [-1, 1])
  private reticleNx = 0;
  private reticleNy = 0;
  private slewTargetNx: number | null = null;
  private slewTargetNy: number | null = null;
  private slewTargetId: number | null = null;
  private lockedId: number | null = null;
  private hoveredId: number | null = null;
  private focusValue = 50; // 0..100, 50 = razor sharp
  private slewMode: 'fast' | 'fine' = 'fast';

  // Object tracking
  private statuses: Map<number, ObjectStatus> = new Map();
  private hasBeenVisible: Set<number> = new Set();
  private lastWarnAlertTime = -99;

  // Tutorial state (-1 inactive, 0..3 active steps)
  private tutorialStep = -1;
  private readonly tutorialTargetId = 42; // M42 Orion Nebula (iconic & high in evening sky!)

  // Input state
  private keysDown: Set<string> = new Set();
  private isDragging = false;
  private pointerDownPos: { x: number; y: number } | null = null;
  private dragMoved = false;

  // Loop timing
  private lastRafMs = 0;
  private lastHudSyncMs = 0;

  constructor() {
    this.skyCanvas = document.getElementById('sky-canvas') as HTMLCanvasElement;
    this.eyepieceCanvas = document.getElementById('eyepiece-canvas') as HTMLCanvasElement;

    this.skyRenderer = new SkyAtlasRenderer(this.skyCanvas);
    this.eyepieceRenderer = new EyepieceRenderer(this.eyepieceCanvas);

    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      defaultSfxMinGapMs: 70,
    });

    this.hud = new HudController({
      onStart: (withTutorial) => this.startMarathon(!withTutorial),
      onClassify: (type) => this.classifyLocked(type),
      onGoToQuery: (q) => this.handleGoToQuery(q),
      onNextSetting: () => this.slewToNextSettingTarget(),
      onSlewToId: (id) => this.slewToMessier(id),
      onFocusChange: (val) => this.setFocus(val),
      onAutoFocus: () => this.autoFocus(),
      onToggleSlewMode: () => this.toggleSlewMode(),
      onToggleMute: () => this.toggleMute(),
      onSkipTutorial: () => this.finishTutorial(),
      onTutorialAction: () => this.handleTutorialAction(),
      onTutorialFinish: () => this.finishTutorial(),
      onModalPauseChange: (isPaused) => {
        this.modalPaused = isPaused;
      },
      onOpenGuide: () => this.showNextGuideConcept(),
      onReplay: () => this.startMarathon(true),
    });

    this.hud.bindLogbookOpener(() => ({
      statuses: this.statuses,
      lstHours: this.lstHours,
    }));

    this.resetCatalogStatuses();
    this.setupInputs();
    this.setupWindowHandle();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    this.hydrateSave();
    this.preloadAudio();

    // Wait briefly for offline fonts, then start render loop
    document.fonts?.ready?.then(() => {
      this.handleResize();
    });

    this.lastRafMs = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      this.save = {
        ...DEFAULT_SAVE,
        ...raw,
        highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
        bestLogged: Number.isFinite(raw?.bestLogged) ? Number(raw.bestLogged) : 0,
        grandAstronomerUnlocked: Boolean(raw?.grandAstronomerUnlocked),
        tutorialCompleted: Boolean(raw?.tutorialCompleted),
        seenConcepts: Array.isArray(raw?.seenConcepts) ? raw.seenConcepts : [],
        muted: Boolean(raw?.muted),
      };
      this.audio.setMuted(this.save.muted);
      this.hud.setMutedLabel(this.save.muted);
      this.hud.updateTitleRecord(this.save);
    } catch {
      this.hud.updateTitleRecord(this.save);
    }

    registerAutoSave(() => ({ [SAVE_KEY]: this.buildSavePayload() }), {
      intervalMs: 12000,
    });
  }

  private buildSavePayload(): SaveData {
    return {
      ...this.save,
      highScore: Math.max(this.save.highScore, this.score),
      bestLogged: Math.max(this.save.bestLogged, this.loggedCount),
      grandAstronomerUnlocked: this.save.grandAstronomerUnlocked || this.loggedCount >= 110,
    };
  }

  private persistSave(): void {
    this.save = this.buildSavePayload();
    this.hud.updateTitleRecord(this.save);
    void saveState(SAVE_KEY, this.save);
  }

  private async preloadAudio(): Promise<void> {
    const res = await this.audio.load({
      bgm: 'assets/audio/night_sky_bgm.mp3',
      lock: 'assets/audio/sfx_lock.wav',
      success: 'assets/audio/sfx_success.wav',
      error: 'assets/audio/sfx_error.wav',
      warn: 'assets/audio/sfx_warn.wav',
      click: 'assets/audio/sfx_click.wav',
      slew: 'assets/audio/sfx_slew.wav',
      complete: 'assets/audio/sfx_complete.wav',
    });
    this.audioLoaded = res.loaded.length > 0;
    if (this.audioUnlocked && this.audioLoaded && !this.save.muted) {
      this.audio.playBgm('bgm', { loop: true, fadeMs: 900 });
    }
  }

  private unlockAudioOnGesture(): void {
    if (this.audioUnlocked) return;
    this.audioUnlocked = true;
    this.audio.unlock();
    if (this.audioLoaded && !this.save.muted) {
      this.audio.playBgm('bgm', { loop: true, fadeMs: 900 });
    }
  }

  private playSfx(key: string, vol = 0.65): void {
    if (!this.audioUnlocked || this.save.muted) return;
    this.audio.playSfx(key, { volume: vol });
  }

  private toggleMute(): void {
    this.unlockAudioOnGesture();
    const next = this.audio.toggleMute();
    this.save.muted = next;
    this.hud.setMutedLabel(next);
    if (!next && this.audioLoaded) {
      this.audio.playBgm('bgm', { loop: true, fadeMs: 400 });
    }
    this.persistSave();
  }

  private resetCatalogStatuses(): void {
    this.statuses.clear();
    this.hasBeenVisible.clear();
    for (const obj of MESSIER_CATALOG) {
      this.statuses.set(obj.id, 'unlogged');
    }
  }

  public startMarathon(skipTutorial = false): void {
    this.unlockAudioOnGesture();
    this.playSfx('click', 0.5);

    this.screen = 'playing';
    this.paused = false;
    this.modalPaused = false;
    this.score = 0;
    this.loggedCount = 0;
    this.missedCount = 0;
    this.correctAttempts = 0;
    this.totalAttempts = 0;
    this.streak = 0;
    this.remainingSeconds = BASE_NIGHT_SECONDS;
    this.totalNightBudget = BASE_NIGHT_SECONDS;
    this.nightProgress = 0;
    this.lstHours = DUSK_LST_HOURS;
    this.reticleNx = 0;
    this.reticleNy = 0;
    this.slewTargetNx = null;
    this.slewTargetNy = null;
    this.slewTargetId = null;
    this.lockedId = null;
    this.focusValue = 50;
    this.hud.setFocusValue(50);

    this.resetCatalogStatuses();
    // Mark objects already above horizon at Dusk
    for (const obj of MESSIER_CATALOG) {
      const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
      if (sky.alt >= 2) this.hasBeenVisible.add(obj.id);
    }

    this.hud.setTitleVisible(false);

    if (!skipTutorial) {
      this.tutorialStep = 0;
      this.hud.updateTutorialStep(0);
    } else {
      this.tutorialStep = -1;
      this.hud.updateTutorialStep(-1);
      this.hud.showToast('Clear skies! Hunt western targets before they set.', 'neutral');
    }

    this.syncHudImmediate();
  }

  private handleTutorialAction(): void {
    this.unlockAudioOnGesture();
    if (this.tutorialStep === 0) {
      this.slewToMessier(this.tutorialTargetId);
    } else if (this.tutorialStep === 1) {
      this.autoFocus();
    }
  }

  private finishTutorial(): void {
    this.tutorialStep = -1;
    this.hud.updateTutorialStep(-1);
    this.save.tutorialCompleted = true;
    this.persistSave();
    this.hud.showToast('Tutorial complete! Watch western targets and log all 110 gems.', 'good');
  }

  private maybeTriggerConcept(id: ConceptId): void {
    if (this.tutorialStep >= 0) return; // Don't stack modals on top of the interactive tutorial
    if (this.save.seenConcepts.includes(id)) return;
    this.save.seenConcepts.push(id);
    this.persistSave();
    this.hud.showConceptModal(id);
  }

  private showNextGuideConcept(): void {
    this.unlockAudioOnGesture();
    this.playSfx('click', 0.45);
    const order: ConceptId[] = ['coordinates', 'horizon', 'classification', 'goto', 'focus'];
    const unseen = order.find((c) => !this.save.seenConcepts.includes(c));
    const pick = unseen ?? order[Math.floor(this.elapsedTime) % order.length];
    this.hud.showConceptModal(pick);
  }

  public slewToMessier(id: number): void {
    const obj = MESSIER_BY_ID.get(id);
    if (!obj) return;
    const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
    if (sky.alt < 0.2) {
      this.hud.showToast(`${obj.code} is currently below the horizon!`, 'warn');
      return;
    }
    const p = projectAltAzToDome(sky.alt, sky.az);
    this.slewTargetNx = p.nx;
    this.slewTargetNy = p.ny;
    this.slewTargetId = obj.id;
    this.playSfx('slew', 0.45);
  }

  private handleGoToQuery(query: string): void {
    this.unlockAudioOnGesture();
    const cleaned = query.toUpperCase().replace(/^M\s*/, '').trim();
    const num = Number.parseInt(cleaned, 10);
    if (Number.isFinite(num) && num >= 1 && num <= 110) {
      this.slewToMessier(num);
      this.maybeTriggerConcept('goto');
      return;
    }
    // Also support searching by name (e.g. "Andromeda", "Orion", "Ring")
    const lower = query.toLowerCase();
    const found = MESSIER_CATALOG.find(
      (m) => m.name.toLowerCase().includes(lower) || m.constellation.toLowerCase().includes(lower)
    );
    if (found) {
      this.slewToMessier(found.id);
      this.maybeTriggerConcept('goto');
    } else {
      this.playSfx('error', 0.45);
      this.hud.showToast(`Target "${query}" not found. Try M1–M110 (e.g. M31, M42, M57).`, 'bad');
    }
  }

  private slewToNextSettingTarget(): void {
    this.unlockAudioOnGesture();
    // Pick the lowest-altitude unlogged visible target that is setting (west of meridian),
    // falling back to the lowest-order visible unlogged target.
    let bestSetting: { obj: MessierObject; alt: number } | null = null;
    let bestOrder: { obj: MessierObject; order: number } | null = null;

    for (const obj of MESSIER_CATALOG) {
      if (this.statuses.get(obj.id) !== 'unlogged') continue;
      const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
      if (sky.alt < 1.0) continue;

      if (sky.hourAngle > 0 && (!bestSetting || sky.alt < bestSetting.alt)) {
        bestSetting = { obj, alt: sky.alt };
      }
      if (!bestOrder || obj.marathonOrder < bestOrder.order) {
        bestOrder = { obj, order: obj.marathonOrder };
      }
    }

    const pick = bestSetting?.obj ?? bestOrder?.obj ?? null;
    if (pick) {
      this.slewToMessier(pick.id);
      this.hud.showToast(`GoTo slewing to ${pick.code} (${pick.constellation})`, 'neutral');
    } else {
      this.hud.showToast('All currently visible Messier targets are logged!', 'good');
    }
  }

  private setFocus(val: number): void {
    this.focusValue = Math.max(0, Math.min(100, val));
    this.hud.setFocusValue(this.focusValue);
    if (this.tutorialStep === 1 && Math.abs(this.focusValue - 50) <= 10) {
      this.tutorialStep = 2;
      this.hud.updateTutorialStep(2);
      this.playSfx('lock', 0.5);
    }
  }

  private autoFocus(): void {
    this.unlockAudioOnGesture();
    this.playSfx('click', 0.45);
    this.setFocus(50);
  }

  private toggleSlewMode(): void {
    this.unlockAudioOnGesture();
    this.playSfx('click', 0.4);
    this.slewMode = this.slewMode === 'fast' ? 'fine' : 'fast';
    this.hud.setSlewModeLabel(this.slewMode);
  }

  public classifyLocked(chosenType: MessierType): void {
    this.unlockAudioOnGesture();
    if (this.screen !== 'playing' || this.lockedId === null) return;
    const obj = MESSIER_BY_ID.get(this.lockedId);
    if (!obj) return;
    if (this.statuses.get(obj.id) !== 'unlogged') return;

    this.totalAttempts++;

    if (obj.type === chosenType) {
      this.statuses.set(obj.id, 'logged');
      this.loggedCount++;
      this.correctAttempts++;
      this.streak++;

      const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
      const lowBonus = sky.hourAngle > 0 && sky.alt < 16 ? 50 : 0;
      const streakBonus = Math.min(100, (this.streak - 1) * 15);
      const pts = 100 + lowBonus + streakBonus;
      this.score += pts;

      // Grant extra observing time!
      this.remainingSeconds = Math.min(this.totalNightBudget + 120, this.remainingSeconds + TIME_BONUS_SECONDS);
      this.totalNightBudget += TIME_BONUS_SECONDS;

      this.playSfx('success', 0.65);
      navigator.vibrate?.(18);
      this.hud.showToast(
        `Logged ${obj.code} ${obj.name}! +${pts} pts · +${TIME_BONUS_SECONDS}s time`,
        'good'
      );

      if ((this.tutorialStep === 1 || this.tutorialStep === 2) && obj.id === this.tutorialTargetId) {
        this.tutorialStep = 3;
        this.hud.updateTutorialStep(3);
      } else if (this.loggedCount === 2) {
        this.maybeTriggerConcept('coordinates');
      } else if (this.loggedCount === 5) {
        this.maybeTriggerConcept('classification');
      }

      this.persistSave();

      if (this.loggedCount >= 110) {
        this.finishMarathon();
      }
    } else {
      this.streak = 0;
      this.score = Math.max(0, this.score - 25);
      this.playSfx('error', 0.6);
      navigator.vibrate?.([20, 40, 20]);
      const chosenLabel = TYPE_METADATA[chosenType].label;
      this.hud.showToast(
        `Not a ${chosenLabel} (-25 pts). Clue: ${obj.eyepieceHint}`,
        'bad'
      );
    }

    this.syncHudImmediate();
  }

  private finishMarathon(): void {
    if (this.screen === 'gameover') return;
    this.screen = 'gameover';
    this.playSfx('complete', 0.7);
    this.persistSave();
    this.hud.showCertificate(
      this.loggedCount,
      this.missedCount,
      this.score,
      this.correctAttempts,
      this.totalAttempts
    );
  }

  private setupInputs(): void {
    // Keyboard
    window.addEventListener('keydown', (e) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      const key = e.key.toLowerCase();
      this.keysDown.add(key);

      if (this.screen !== 'playing' || this.modalPaused) return;
      this.unlockAudioOnGesture();

      if (key === '1') this.classifyLocked('galaxy');
      else if (key === '2') this.classifyLocked('nebula');
      else if (key === '3') this.classifyLocked('open_cluster');
      else if (key === '4') this.classifyLocked('globular_cluster');
      else if (key === '5') this.classifyLocked('remnant');
      else if (key === 'f') this.autoFocus();
      else if (key === ' ') {
        e.preventDefault();
        this.slewToNextSettingTarget();
      } else if (key === 'g') {
        e.preventDefault();
        const inp = document.getElementById('goto-input') as HTMLInputElement | null;
        inp?.focus();
      } else if (key === 'l') {
        e.preventDefault();
        document.getElementById('btn-logbook')?.click();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.key.toLowerCase());
    });

    // Pointer / Touch on Sky Atlas Canvas
    this.skyCanvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      this.unlockAudioOnGesture();
      const norm = this.skyRenderer.screenToNorm(e.clientX, e.clientY);
      if (!norm.inside) return;

      this.isDragging = true;
      this.dragMoved = false;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.skyCanvas.setPointerCapture(e.pointerId);
    });

    this.skyCanvas.addEventListener('pointermove', (e) => {
      const norm = this.skyRenderer.screenToNorm(e.clientX, e.clientY);

      if (this.isDragging && this.screen === 'playing') {
        if (this.pointerDownPos && Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 7) {
          this.dragMoved = true;
        }
        if (this.dragMoved) {
          const clamped = this.clampToDome(norm.nx, norm.ny);
          this.reticleNx = clamped.nx;
          this.reticleNy = clamped.ny;
          this.slewTargetNx = null;
          this.slewTargetNy = null;
          this.slewTargetId = null;
        }
        return;
      }

      // Hover detection on desktop
      if (norm.inside) {
        const near = this.skyRenderer.findNearestVisible(norm.nx, norm.ny, this.lstHours, 0.065);
        this.hoveredId = near?.id ?? null;
      } else {
        this.hoveredId = null;
      }
    });

    const endPointer = (e: PointerEvent) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.skyCanvas.hasPointerCapture(e.pointerId)) {
        this.skyCanvas.releasePointerCapture(e.pointerId);
      }

      if (!this.dragMoved && this.screen === 'playing') {
        // Click / tap to slew directly to clicked object or sky coordinate
        const norm = this.skyRenderer.screenToNorm(e.clientX, e.clientY);
        if (norm.inside) {
          const near = this.skyRenderer.findNearestVisible(norm.nx, norm.ny, this.lstHours, 0.08);
          if (near) {
            this.slewToMessier(near.id);
          } else {
            const clamped = this.clampToDome(norm.nx, norm.ny);
            this.slewTargetNx = clamped.nx;
            this.slewTargetNy = clamped.ny;
            this.slewTargetId = null;
            this.playSfx('slew', 0.35);
          }
        }
      }
    };

    this.skyCanvas.addEventListener('pointerup', endPointer);
    this.skyCanvas.addEventListener('pointercancel', endPointer);
  }

  private clampToDome(nx: number, ny: number): { nx: number; ny: number } {
    const r = Math.hypot(nx, ny);
    if (r > 0.985) {
      return { nx: (nx / r) * 0.985, ny: (ny / r) * 0.985 };
    }
    return { nx, ny };
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isPortraitPhone = w <= 680 && h > w;

    let dockRight = 0;
    let dockBottom = 0;
    let topSafe = 64;

    if (isPortraitPhone) {
      dockBottom = Math.round(h * 0.44);
      topSafe = 60;
    } else if (w <= 860) {
      dockRight = 294;
      topSafe = 62;
    } else {
      dockRight = 336;
      topSafe = 66;
    }

    this.skyRenderer.resize(w, h, dockRight, dockBottom, topSafe);

    const eyeFrame = this.eyepieceCanvas.parentElement;
    const eyeSize = eyeFrame ? Math.min(eyeFrame.clientWidth, eyeFrame.clientHeight) : 132;
    this.eyepieceRenderer.resize(Math.max(88, eyeSize));
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad) continue;
      const ax = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
      const ay = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
      if (ax !== 0 || ay !== 0) {
        const speed = this.slewMode === 'fine' ? 0.24 : 0.65;
        const c = this.clampToDome(this.reticleNx + ax * speed * dt, this.reticleNy + ay * speed * dt);
        this.reticleNx = c.nx;
        this.reticleNy = c.ny;
        this.slewTargetNx = null;
        this.slewTargetNy = null;
        this.slewTargetId = null;
      }
      break;
    }
  }

  public step(dt: number): void {
    this.elapsedTime += dt;

    if (this.screen === 'title') {
      // Gentle ambient star rotation behind title screen
      this.lstHours = DUSK_LST_HOURS + ((this.elapsedTime * 0.04) % LST_SPAN_HOURS);
      return;
    }

    if (this.screen !== 'playing' || this.paused || this.modalPaused) {
      return;
    }

    // 1. Advance Dusk-to-Dawn Night Clock (paused during interactive tutorial so learners aren't rushed!)
    if (this.tutorialStep < 0) {
      this.remainingSeconds = Math.max(0, this.remainingSeconds - dt);
      const elapsedNight = this.totalNightBudget - this.remainingSeconds;
      this.nightProgress = Math.max(0, Math.min(1, elapsedNight / this.totalNightBudget));
      this.lstHours = DUSK_LST_HOURS + this.nightProgress * LST_SPAN_HOURS;

      if (this.remainingSeconds <= 0) {
        this.finishMarathon();
        return;
      }
    }

    // 2. Keyboard & Gamepad Slewing
    let vx = 0;
    let vy = 0;
    if (this.keysDown.has('arrowleft') || this.keysDown.has('a')) vx -= 1;
    if (this.keysDown.has('arrowright') || this.keysDown.has('d')) vx += 1;
    if (this.keysDown.has('arrowup') || this.keysDown.has('w')) vy -= 1;
    if (this.keysDown.has('arrowdown') || this.keysDown.has('s')) vy += 1;

    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      const fine = this.slewMode === 'fine' || this.keysDown.has('shift');
      const speed = fine ? 0.22 : 0.62;
      const c = this.clampToDome(
        this.reticleNx + (vx / len) * speed * dt,
        this.reticleNy + (vy / len) * speed * dt
      );
      this.reticleNx = c.nx;
      this.reticleNy = c.ny;
      this.slewTargetNx = null;
      this.slewTargetNy = null;
      this.slewTargetId = null;
    } else {
      this.pollGamepad(dt);
    }

    // 3. Automated GoTo Slew Interpolation
    if (this.slewTargetId !== null) {
      const obj = MESSIER_BY_ID.get(this.slewTargetId);
      if (obj) {
        const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
        if (sky.alt >= 0.2) {
          const p = projectAltAzToDome(sky.alt, sky.az);
          this.slewTargetNx = p.nx;
          this.slewTargetNy = p.ny;
        }
      }
    }

    if (this.slewTargetNx !== null && this.slewTargetNy !== null) {
      const dx = this.slewTargetNx - this.reticleNx;
      const dy = this.slewTargetNy - this.reticleNy;
      const dist = Math.hypot(dx, dy);
      const stepDist = 1.35 * dt;
      if (dist <= stepDist) {
        this.reticleNx = this.slewTargetNx;
        this.reticleNy = this.slewTargetNy;
        this.slewTargetNx = null;
        this.slewTargetNy = null;
        this.slewTargetId = null;
      } else {
        this.reticleNx += (dx / dist) * stepDist;
        this.reticleNy += (dy / dist) * stepDist;
      }
    }

    // 4. Target Lock-On Detection
    const prevLocked = this.lockedId;
    const nearest = this.skyRenderer.findNearestVisible(this.reticleNx, this.reticleNy, this.lstHours, 0.055);
    this.lockedId = nearest?.id ?? null;

    if (this.lockedId !== null && this.lockedId !== prevLocked) {
      this.playSfx('lock', 0.55);
      // Slight realistic defocus on tutorial step 1 so player experiences focusing!
      if (this.tutorialStep === 0 && this.lockedId === this.tutorialTargetId) {
        this.focusValue = 22;
        this.hud.setFocusValue(22);
        this.tutorialStep = 1;
        this.hud.updateTutorialStep(1);
      } else if (this.tutorialStep < 0 && this.statuses.get(this.lockedId) === 'unlogged') {
        // Gentle focus drift occasionally for realism (easy to tweak or auto-focus)
        const drift = ((this.lockedId * 17) % 19) - 9; // -9..+9 (mostly sharp, subtle realism)
        this.focusValue = 50 + drift;
        this.hud.setFocusValue(this.focusValue);
      }
    }

    // 5. Check Horizon Setting & Missed Targets
    let urgentObj: MessierObject | null = null;
    let urgentAlt = 999;
    let urgentCount = 0;

    for (const obj of MESSIER_CATALOG) {
      const status = this.statuses.get(obj.id);
      if (status !== 'unlogged') continue;

      const sky = raDecToAltAz(obj.ra, obj.dec, this.lstHours);
      if (sky.alt >= 2.0) {
        this.hasBeenVisible.add(obj.id);
      }

      if (sky.alt >= 0.2 && sky.alt < 15.5 && sky.hourAngle > 0) {
        urgentCount++;
        if (sky.alt < urgentAlt) {
          urgentAlt = sky.alt;
          urgentObj = obj;
        }
      } else if (sky.alt < 0 && this.hasBeenVisible.has(obj.id) && sky.hourAngle > 0 && this.tutorialStep < 0) {
        // Target set below the western horizon!
        this.statuses.set(obj.id, 'missed');
        this.missedCount++;
        this.score = Math.max(0, this.score - 50);
        this.playSfx('warn', 0.5);
        this.hud.showToast(`${obj.code} set below the western horizon! (-50 pts)`, 'warn');
        if (this.lockedId === obj.id) this.lockedId = null;
      }
    }

    if (urgentObj && this.tutorialStep < 0) {
      if (this.elapsedTime - this.lastWarnAlertTime > 28) {
        this.lastWarnAlertTime = this.elapsedTime;
        this.playSfx('warn', 0.35);
      }
      if (this.loggedCount >= 3) {
        this.maybeTriggerConcept('horizon');
      }
    }
    this.hud.updateHorizonAlert(urgentObj, urgentAlt, urgentCount);
  }

  private renderScene(): void {
    this.skyRenderer.render({
      lstHours: this.lstHours,
      nightProgress: this.nightProgress,
      timeSec: this.elapsedTime,
      reticleNx: this.reticleNx,
      reticleNy: this.reticleNy,
      slewTargetNx: this.slewTargetNx,
      slewTargetNy: this.slewTargetNy,
      lockedId: this.lockedId,
      hoveredId: this.hoveredId,
      tutorialTargetId: this.tutorialStep >= 0 ? this.tutorialTargetId : null,
      statuses: this.statuses,
      showConstellations: true,
      showGrid: true,
    });

    const lockedObj = this.lockedId !== null ? MESSIER_BY_ID.get(this.lockedId) ?? null : null;
    const focusError = Math.abs(this.focusValue - 50) / 50;
    const skySeed = Math.floor((this.reticleNx + 2) * 18) * 100 + Math.floor((this.reticleNy + 2) * 18);
    this.eyepieceRenderer.render(lockedObj, focusError, skySeed, this.elapsedTime);
  }

  private syncHudImmediate(): void {
    this.hud.updateTopBar(
      this.nightProgress,
      this.loggedCount,
      this.score,
      this.remainingSeconds
    );

    const { alt, az } = domeToAltAz(this.reticleNx, this.reticleNy);
    const eq = altAzToRaDec(alt, az, this.lstHours);
    const lockedObj = this.lockedId !== null ? MESSIER_BY_ID.get(this.lockedId) ?? null : null;
    const st = lockedObj ? this.statuses.get(lockedObj.id) ?? 'unlogged' : null;
    const focusError = Math.abs(this.focusValue - 50) / 50;

    this.hud.updateEyepiecePanel(lockedObj, st, eq.ra, eq.dec, alt, az, focusError);
  }

  private frame(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastRafMs) / 1000));
    this.lastRafMs = now;

    this.step(dt);
    this.renderScene();

    if (now - this.lastHudSyncMs >= 100) {
      this.lastHudSyncMs = now;
      this.syncHudImmediate();
    }

    requestAnimationFrame((t) => this.frame(t));
  }

  private getSnapshot(): GameStateSnapshot {
    const { alt, az } = domeToAltAz(this.reticleNx, this.reticleNy);
    const eq = altAzToRaDec(alt, az, this.lstHours);
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, 110 - this.missedCount),
      loggedCount: this.loggedCount,
      missedCount: this.missedCount,
      totalObjects: MESSIER_CATALOG.length,
      remainingSeconds: Math.round(this.remainingSeconds),
      nightProgress: Number(this.nightProgress.toFixed(4)),
      lstHours: Number(this.lstHours.toFixed(3)),
      lockedId: this.lockedId,
      tutorialStep: this.tutorialStep,
      focusValue: this.focusValue,
      slewMode: this.slewMode,
      paused: this.paused || this.modalPaused,
      player: {
        x: Number(this.reticleNx.toFixed(3)),
        y: Number(this.reticleNy.toFixed(3)),
        az: Math.round(az),
        alt: Math.round(alt),
        ra: Number(eq.ra.toFixed(2)),
        dec: Number(eq.dec.toFixed(2)),
      },
    };
  }

  private setupWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.renderScene();
        self.syncHudImmediate();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      slewToMessier(id: number) {
        self.slewToMessier(id);
      },
      classifyLocked(type: MessierType) {
        self.classifyLocked(type);
      },
      startMarathon(skipTutorial?: boolean) {
        self.startMarathon(Boolean(skipTutorial));
      },
    };
  }
}

new DeepSkyMarathonGame();
