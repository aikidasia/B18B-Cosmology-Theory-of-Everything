// src/main.ts
import * as THREE4 from "three";

// ../opt/pillowfort/web-kit/platform.ts
var HOST_STORAGE_TIMEOUT_MS = 2e3;
var timedOutStorages = /* @__PURE__ */ new WeakSet();
function getPillowfort() {
  return globalThis.pillowfort;
}
function callHostStorage(storage, fn) {
  if (timedOutStorages.has(storage)) {
    return Promise.reject(new Error("Host storage timed out"));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      timedOutStorages.add(storage);
      console.warn(
        "[web-kit] host storage timed out; falling back to localStorage for this session."
      );
      reject(new Error("Host storage timed out"));
    }, HOST_STORAGE_TIMEOUT_MS);
    Promise.resolve().then(fn).then(
      (value) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(value);
        }
      },
      (err) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          reject(err);
        }
      }
    );
  });
}
function readLocalStorage(key, defaultValue) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === void 0) return defaultValue;
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}
function writeLocalStorage(key, value) {
  try {
    if (value === void 0) {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    const serialized = JSON.stringify(value);
    if (serialized !== void 0) {
      globalThis.localStorage?.setItem(key, serialized);
    }
  } catch {
  }
}
async function loadState(key, defaultValue) {
  const storage = getPillowfort()?.storage;
  if (storage?.get) {
    try {
      const value = await callHostStorage(
        storage,
        () => storage.get(key, defaultValue)
      );
      return value === null || value === void 0 ? defaultValue : value;
    } catch {
    }
  }
  return readLocalStorage(key, defaultValue);
}
async function saveState(key, value) {
  const storage = getPillowfort()?.storage;
  if (storage?.set) {
    try {
      return await callHostStorage(storage, () => storage.set(key, value));
    } catch {
    }
  }
  writeLocalStorage(key, value);
  return value;
}
function mirrorAutoSaveToLocalStorage(data, options) {
  if (data === void 0 || data === null) return;
  if (options.key) {
    writeLocalStorage(options.key, data);
  } else if (typeof data === "object" && !Array.isArray(data)) {
    for (const [k, v] of Object.entries(data)) {
      if (v !== void 0) writeLocalStorage(k, v);
    }
  }
}
async function persistAutoSaveResult(data, options) {
  if (data === void 0 || data === null) return;
  if (options.key) {
    await saveState(options.key, data);
  } else if (typeof data === "object" && !Array.isArray(data)) {
    await Promise.all(
      Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
    );
  }
}
function registerAutoSave(callback, options = {}) {
  const storage = getPillowfort()?.storage;
  if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
    return storage.onAutoSave(async (reason) => {
      const data = await callback(reason);
      if (timedOutStorages.has(storage)) {
        await persistAutoSaveResult(data, options);
        return void 0;
      }
      mirrorAutoSaveToLocalStorage(data, options);
      return data;
    }, options);
  }
  let disposed = false;
  const run = async (reason) => {
    if (disposed) return;
    try {
      const data = await callback(reason);
      await persistAutoSaveResult(data, options);
    } catch (error) {
      console.error("[web-kit] auto-save:", error);
    }
  };
  const abort = new AbortController();
  const listenerOpts = { signal: abort.signal };
  const doc = globalThis.document;
  const win = globalThis.window;
  doc?.addEventListener(
    "visibilitychange",
    () => {
      if (doc?.visibilityState === "hidden") void run("visibilitychange");
    },
    listenerOpts
  );
  win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
  const rawInterval = options.intervalMs ?? 1e4;
  let timer = null;
  if (Number.isFinite(rawInterval) && rawInterval > 0) {
    const clampedMs = Math.max(1e3, rawInterval);
    timer = setInterval(() => void run("interval"), clampedMs);
  }
  return () => {
    disposed = true;
    abort.abort();
    if (timer !== null) clearInterval(timer);
  };
}

// ../opt/pillowfort/web-kit/audio.ts
function clamp01(v) {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
}
async function readSavedMute(key) {
  const val = await loadState(key, null);
  return typeof val === "boolean" ? val : null;
}
function writeSavedMute(key, muted) {
  void saveState(key, muted);
}
function createAudio(options = {}) {
  let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
  let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
  let muted = Boolean(options.muted ?? false);
  const muteStorageKey = options.muteStorageKey;
  const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
  const now = options.now ?? (() => performance.now());
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let disposed = false;
  let muteExplicitlySet = false;
  const rawBytes = /* @__PURE__ */ new Map();
  const decoded = /* @__PURE__ */ new Map();
  const pendingLoads = /* @__PURE__ */ new Map();
  const registeredKeys = /* @__PURE__ */ new Set();
  const pendingDecodes = /* @__PURE__ */ new Map();
  const lastSfxAt = /* @__PURE__ */ new Map();
  let currentBgm = null;
  let pendingBgm = null;
  let loadingBgmKey = null;
  let bgmGeneration = 0;
  if (muteStorageKey) {
    void readSavedMute(muteStorageKey).then((saved) => {
      if (!disposed && !muteExplicitlySet && saved !== null) {
        muted = saved;
        syncGains();
      }
    });
  }
  function syncGains() {
    if (masterGain) masterGain.gain.value = muted ? 0 : 1;
    if (bgmGain) bgmGain.gain.value = bgmVolume;
    if (sfxGain) sfxGain.gain.value = sfxVolume;
  }
  function ensureContext() {
    if (disposed) return null;
    if (ctx) return ctx;
    const ctor = options.createContext ?? (() => {
      const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioCtx) throw new Error("AudioContext unavailable");
      return new AudioCtx();
    });
    try {
      ctx = ctor();
      masterGain = ctx.createGain();
      bgmGain = ctx.createGain();
      sfxGain = ctx.createGain();
      bgmGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      syncGains();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }
  async function fetchBytes(url) {
    try {
      const res = await fetch(String(url));
      if (!res.ok) return null;
      return await res.arrayBuffer();
    } catch {
      return null;
    }
  }
  async function resolveBuffer(keyOrUrl) {
    if (disposed) return null;
    const cached = decoded.get(keyOrUrl);
    if (cached) return cached;
    const inflight = pendingDecodes.get(keyOrUrl);
    if (inflight) return inflight;
    const task = (async () => {
      try {
        const pendingLoad = pendingLoads.get(keyOrUrl);
        if (pendingLoad) {
          await pendingLoad;
          if (disposed) return null;
          const afterLoad = decoded.get(keyOrUrl);
          if (afterLoad) return afterLoad;
        }
        const audioCtx = ensureContext();
        if (!audioCtx) return null;
        let bytes = rawBytes.get(keyOrUrl);
        if (!bytes) {
          if (registeredKeys.has(keyOrUrl)) return null;
          const fetched = await fetchBytes(keyOrUrl);
          if (!fetched || disposed) return null;
          bytes = fetched;
        }
        const buf = await audioCtx.decodeAudioData(bytes.slice(0));
        if (disposed) return null;
        rawBytes.delete(keyOrUrl);
        decoded.set(keyOrUrl, buf);
        return buf;
      } catch {
        rawBytes.delete(keyOrUrl);
        return null;
      } finally {
        pendingDecodes.delete(keyOrUrl);
      }
    })();
    pendingDecodes.set(keyOrUrl, task);
    return task;
  }
  function stopBgm(fadeMs = 0) {
    bgmGeneration++;
    pendingBgm = null;
    loadingBgmKey = null;
    if (!currentBgm) return;
    const active = currentBgm;
    currentBgm = null;
    try {
      if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        active.gain.gain.cancelScheduledValues?.(t);
        active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
        active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
        active.source.stop(t + fadeMs / 1e3);
      } else {
        active.source.stop();
      }
    } catch {
    }
  }
  function startBgmNow(key, opts, gen) {
    loadingBgmKey = key;
    void resolveBuffer(key).then((buffer) => {
      if (gen === bgmGeneration && loadingBgmKey === key) {
        loadingBgmKey = null;
      }
      if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
        return;
      }
      if (ctx.state === "suspended") {
        pendingBgm = { key, opts };
        return;
      }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      const targetVol = clamp01(opts.volume ?? 1);
      source.buffer = buffer;
      source.loop = opts.loop ?? true;
      source.connect(gain);
      gain.connect(bgmGain);
      const fadeMs = Math.max(0, opts.fadeMs ?? 0);
      if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
        const t = ctx.currentTime;
        gain.gain.setValueAtTime?.(0, t);
        gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
      } else {
        gain.gain.value = targetVol;
      }
      source.onended = () => {
        if (currentBgm?.source === source) {
          currentBgm = null;
        }
      };
      source.start();
      currentBgm = { key, source, gain };
    });
  }
  function playBgm(keyOrUrl, opts = {}) {
    if (disposed) return;
    if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
    stopBgm(opts.fadeMs ?? 0);
    const gen = ++bgmGeneration;
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state === "suspended") {
      pendingBgm = { key: keyOrUrl, opts };
      return;
    }
    startBgmNow(keyOrUrl, opts, gen);
  }
  async function unlock() {
    if (disposed) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      try {
        await audioCtx.resume();
      } catch {
        return;
      }
    }
    if (audioCtx.state === "running") {
      abort.abort();
      if (pendingBgm && !disposed) {
        const { key, opts } = pendingBgm;
        pendingBgm = null;
        startBgmNow(key, opts, bgmGeneration);
      }
    }
  }
  const abort = new AbortController();
  const win = globalThis.window;
  if (win?.addEventListener) {
    const onGesture = () => {
      void unlock();
    };
    win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
    win.addEventListener("keydown", onGesture, { signal: abort.signal });
  }
  return {
    get context() {
      return ctx;
    },
    get bgmGain() {
      return bgmGain;
    },
    get sfxGain() {
      return sfxGain;
    },
    unlock,
    async load(tracks) {
      if (disposed) return { loaded: [], failed: Object.keys(tracks) };
      const loaded = [];
      const failed = [];
      await Promise.all(
        Object.entries(tracks).map(([key, url]) => {
          registeredKeys.add(key);
          const task = (async () => {
            const bytes = await fetchBytes(url);
            if (!bytes || disposed) {
              failed.push(key);
              return;
            }
            if (ctx) {
              try {
                const buf = await ctx.decodeAudioData(bytes.slice(0));
                if (disposed) {
                  failed.push(key);
                  return;
                }
                decoded.set(key, buf);
                loaded.push(key);
                return;
              } catch {
                failed.push(key);
                return;
              }
            }
            rawBytes.set(key, bytes);
            loaded.push(key);
          })();
          const tracked = task.finally(() => {
            if (pendingLoads.get(key) === tracked) {
              pendingLoads.delete(key);
            }
          });
          pendingLoads.set(key, tracked);
          return tracked;
        })
      );
      return { loaded, failed };
    },
    playBgm,
    stopBgm,
    playSfx(keyOrUrl, opts = {}) {
      if (disposed || muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
      const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
      const t = now();
      const prev = lastSfxAt.get(keyOrUrl);
      if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
      lastSfxAt.set(keyOrUrl, t);
      void resolveBuffer(keyOrUrl).then((buffer) => {
        if (disposed || muted || !buffer || !ctx || !sfxGain) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        const baseRate = opts.rate ?? 1;
        const jitter = opts.jitter ?? 0;
        if (source.playbackRate) {
          source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
        }
        gain.gain.value = clamp01(opts.volume ?? 1);
        source.connect(gain);
        gain.connect(sfxGain);
        source.start();
      });
    },
    setMuted(next) {
      muteExplicitlySet = true;
      muted = Boolean(next);
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
    },
    toggleMute() {
      muteExplicitlySet = true;
      muted = !muted;
      syncGains();
      if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      return muted;
    },
    isMuted: () => muted,
    setBgmVolume(volume) {
      bgmVolume = clamp01(volume);
      syncGains();
    },
    setSfxVolume(volume) {
      sfxVolume = clamp01(volume);
      syncGains();
    },
    dispose() {
      disposed = true;
      stopBgm();
      abort.abort();
      const toClose = ctx;
      ctx = null;
      masterGain = null;
      bgmGain = null;
      sfxGain = null;
      void toClose?.close?.().catch(() => {
      });
    }
  };
}

// src/audio.ts
var ObservatoryAudio = class {
  mgr;
  loaded = false;
  bgmStarted = false;
  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.72,
      muteStorageKey: "antarctic_neutrino_muted",
      defaultSfxMinGapMs: 45
    });
  }
  async init() {
    if (this.loaded) return;
    await this.mgr.load({
      bgm: "assets/audio/deep_ice_ambience.mp3",
      cherenkov_up: "assets/audio/sfx_cherenkov_up.wav",
      cherenkov_down: "assets/audio/sfx_cherenkov_down.wav",
      select: "assets/audio/sfx_select.wav",
      filter_ok: "assets/audio/sfx_filter_ok.wav",
      neutrino_lock: "assets/audio/sfx_neutrino_lock.wav",
      error: "assets/audio/sfx_error.wav",
      storm: "assets/audio/sfx_storm.wav",
      unlock: "assets/audio/sfx_unlock.wav",
      ui_click: "assets/audio/sfx_ui_click.wav"
    });
    this.loaded = true;
  }
  unlockAndStartBgm() {
    void this.mgr.unlock().then(() => {
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 1200 });
      }
    });
  }
  play(key, rate = 1) {
    if (!this.loaded) return;
    this.mgr.playSfx(key, {
      volume: key === "ui_click" ? 0.55 : 0.78,
      rate,
      jitter: 0.04
    });
  }
  toggleMute() {
    return this.mgr.toggleMute();
  }
  isMuted() {
    return this.mgr.isMuted();
  }
  suspend() {
    if (this.mgr.context && this.mgr.context.state === "running") {
      void this.mgr.context.suspend();
    }
  }
  resume() {
    if (this.mgr.context && this.mgr.context.state === "suspended" && !this.mgr.isMuted()) {
      void this.mgr.context.resume();
    }
  }
  dispose() {
    this.mgr.dispose();
  }
};

// src/scene/IceArrayScene.ts
import * as THREE2 from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// src/shaderWarmup.ts
import * as THREE from "three";
async function warmupShaders({
  renderer,
  scene,
  camera,
  composer,
  deferredObjects = [],
  textures = []
}) {
  const savedState = [];
  const liveVisibleLights = /* @__PURE__ */ new Set();
  scene.traverseVisible((obj) => {
    if (obj instanceof THREE.Light) liveVisibleLights.add(obj);
  });
  const stagingGroup = new THREE.Group();
  stagingGroup.name = "_ShaderWarmupStaging";
  for (const obj of deferredObjects) {
    if (!obj.parent) stagingGroup.add(obj);
  }
  if (stagingGroup.children.length > 0) scene.add(stagingGroup);
  const prevTarget = renderer.getRenderTarget();
  const usesOffscreenPass = composer !== void 0 && composer.passes.filter((pass) => pass.enabled).length > 1;
  try {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Light) {
        if (obj.visible && !liveVisibleLights.has(obj)) {
          savedState.push({
            obj,
            visible: obj.visible,
            frustumCulled: obj.frustumCulled
          });
          obj.visible = false;
        }
        return;
      }
      if (obj instanceof THREE.Camera) return;
      if (!obj.visible || obj.frustumCulled) {
        savedState.push({
          obj,
          visible: obj.visible,
          frustumCulled: obj.frustumCulled
        });
        obj.visible = true;
        obj.frustumCulled = false;
      }
    });
    for (const tex of textures) renderer.initTexture(tex);
    if (usesOffscreenPass && composer) {
      renderer.setRenderTarget(composer.readBuffer);
    }
    await renderer.compileAsync(scene, camera);
    if (usesOffscreenPass) renderer.setRenderTarget(prevTarget);
    if (composer) composer.render();
    else renderer.render(scene, camera);
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  } finally {
    if (usesOffscreenPass) renderer.setRenderTarget(prevTarget);
    for (const entry of savedState) {
      entry.obj.visible = entry.visible;
      entry.obj.frustumCulled = entry.frustumCulled;
    }
    if (stagingGroup.parent) {
      for (const child of [...stagingGroup.children]) stagingGroup.remove(child);
      scene.remove(stagingGroup);
    }
  }
}

// src/scene/IceArrayScene.ts
var GRID_N = 6;
var LEVELS_Y = 10;
var CUBE_HALF = 4.6;
var POOL_SIZE = 6;
var UP_VEC = new THREE2.Vector3(0, 1, 0);
var IceArrayScene = class {
  renderer;
  scene;
  camera;
  controls;
  composer;
  domNodes = [];
  canvas;
  bloomPass;
  domInstancedMesh;
  pmtInstancedMesh;
  trackPool = [];
  sapphireHighlight;
  sapphireHighlightMat;
  auroraMat;
  iceShellMat;
  stormPoints;
  stormMat;
  stormPositions;
  raycaster = new THREE2.Raycaster();
  pointerNdc = new THREE2.Vector2();
  tempColor = new THREE2.Color();
  tempMatrix = new THREE2.Matrix4();
  tempPos = new THREE2.Vector3();
  tempQuat = new THREE2.Quaternion();
  tempScale = new THREE2.Vector3();
  tempDir = new THREE2.Vector3();
  tempMid = new THREE2.Vector3();
  loadedTextures = [];
  elapsed = 0;
  stormIntensity = 0;
  autoRotateTitle = true;
  pointerDownPos = { x: 0, y: 0 };
  userHasOrbited = false;
  onUserOrbitCallback = null;
  onTrackClickCallback = null;
  disposed = false;
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE2.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE2.SRGBColorSpace;
    this.renderer.toneMapping = THREE2.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE2.PCFShadowMap;
    this.scene = new THREE2.Scene();
    this.scene.background = new THREE2.Color("#040d1e");
    this.scene.fog = new THREE2.FogExp2("#05142d", 0.017);
    this.camera = new THREE2.PerspectiveCamera(
      46,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.2,
      160
    );
    this.camera.position.set(16.2, 6.8, 17.2);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 30;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.86;
    this.controls.target.set(0, 1, 0);
    this.controls.addEventListener("start", () => {
      if (!this.userHasOrbited) {
        this.userHasOrbited = true;
        this.onUserOrbitCallback?.();
      }
    });
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE2.Vector2(
        Math.max(1, Math.floor(window.innerWidth * 0.5)),
        Math.max(1, Math.floor(window.innerHeight * 0.5))
      ),
      0.34,
      // strength
      0.42,
      // radius
      0.86
      // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    const hemiLight = new THREE2.HemisphereLight("#78c6ff", "#0b2147", 1.45);
    this.scene.add(hemiLight);
    const keyLight = new THREE2.DirectionalLight("#bfe6ff", 2.2);
    keyLight.position.set(12, 20, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    const s = 14;
    keyLight.shadow.camera.left = -s;
    keyLight.shadow.camera.right = s;
    keyLight.shadow.camera.top = s;
    keyLight.shadow.camera.bottom = -s;
    this.scene.add(keyLight);
    const rimLight = new THREE2.DirectionalLight("#ffcf66", 0.85);
    rimLight.position.set(-14, -8, -12);
    rimLight.castShadow = false;
    this.scene.add(rimLight);
    this.buildSkyDome();
    this.auroraMat = this.buildAuroraRibbons();
    this.buildSurfaceAndBedrock();
    this.iceShellMat = this.buildIceCubeShell();
    const { domMesh, pmtMesh } = this.buildSensorArray();
    this.domInstancedMesh = domMesh;
    this.pmtInstancedMesh = pmtMesh;
    const highlight = this.buildSapphireRegionHighlight();
    this.sapphireHighlight = highlight.mesh;
    this.sapphireHighlightMat = highlight.mat;
    this.scene.add(this.sapphireHighlight);
    this.buildTrackPool();
    const storm = this.buildStormParticles();
    this.stormPoints = storm.points;
    this.stormMat = storm.mat;
    this.stormPositions = storm.positions;
    this.scene.add(this.stormPoints);
    this.buildAmbientSparkles();
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("pointerup", this.handlePointerUp);
    this.canvas.addEventListener("webglcontextlost", this.handleContextLost);
    window.addEventListener("resize", this.handleResize);
  }
  async loadAssetsAndWarmup() {
    const loader = new GLTFLoader();
    const texLoader = new THREE2.TextureLoader();
    const iceTex = await new Promise((resolve) => {
      texLoader.load(
        "assets/textures/ice_surface.png",
        (tex) => {
          tex.colorSpace = THREE2.SRGBColorSpace;
          tex.wrapS = THREE2.RepeatWrapping;
          tex.wrapT = THREE2.RepeatWrapping;
          tex.repeat.set(5, 5);
          this.loadedTextures.push(tex);
          resolve(tex);
        },
        void 0,
        () => resolve(null)
      );
    });
    if (iceTex) {
      const shelf = this.scene.getObjectByName("AntarcticIceShelf");
      if (shelf && shelf.material instanceof THREE2.MeshStandardMaterial) {
        shelf.material.map = iceTex;
        shelf.material.needsUpdate = true;
      }
    }
    await new Promise((resolve) => {
      loader.load(
        "assets/models/surface_lab.glb",
        (gltf) => {
          const root = gltf.scene;
          const box = new THREE2.Box3().setFromObject(root);
          const size = new THREE2.Vector3();
          box.getSize(size);
          const targetWidth = 3.8;
          const scale = targetWidth / Math.max(size.x, 0.01);
          root.scale.setScalar(scale);
          root.position.set(0, 6.2 - box.min.y * scale, 0);
          root.traverse((obj) => {
            if (obj instanceof THREE2.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          this.scene.add(root);
          resolve();
        },
        void 0,
        () => resolve()
      );
    });
    await new Promise((resolve) => {
      loader.load(
        "assets/models/dom_module.glb",
        (gltf) => {
          const root = gltf.scene;
          const box = new THREE2.Box3().setFromObject(root);
          const size = new THREE2.Vector3();
          box.getSize(size);
          const scale = 0.72 / Math.max(size.y, 0.01);
          root.scale.setScalar(scale);
          root.position.set(0, 5.25 - box.min.y * scale, 0);
          root.name = "HeroBoreholeDOM";
          this.scene.add(root);
          resolve();
        },
        void 0,
        () => resolve()
      );
    });
    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer,
      textures: this.loadedTextures
    });
  }
  setCallbacks(opts) {
    this.onUserOrbitCallback = opts.onUserOrbit ?? null;
    this.onTrackClickCallback = opts.onTrackClick ?? null;
  }
  setAutoRotate(enabled) {
    this.autoRotateTitle = enabled;
  }
  resetCamera() {
    this.camera.position.set(16.2, 6.8, 17.2);
    this.controls.target.set(0, 1, 0);
    this.controls.update();
  }
  getOrbitAngle() {
    return this.controls.getAzimuthalAngle();
  }
  updateVisuals(dt, activeTracks, selectedTrackId, stormActive) {
    if (this.disposed) return;
    this.elapsed += dt;
    if (this.autoRotateTitle) {
      const ang = this.elapsed * 0.14;
      this.camera.position.x = Math.cos(ang) * 18.5;
      this.camera.position.z = Math.sin(ang) * 18.5;
      this.camera.position.y = 5.2 + Math.sin(this.elapsed * 0.35) * 0.8;
      this.controls.target.set(0, 0.3, 0);
    }
    this.controls.update();
    this.auroraMat.uniforms.uTime.value = this.elapsed;
    this.iceShellMat.uniforms.uTime.value = this.elapsed;
    this.sapphireHighlightMat.uniforms.uTime.value = this.elapsed;
    const targetStorm = stormActive ? 1 : 0;
    this.stormIntensity += (targetStorm - this.stormIntensity) * Math.min(1, dt * 3.5);
    this.stormMat.opacity = this.stormIntensity * 0.72;
    if (this.stormIntensity > 0.02) {
      const posAttr = this.stormPoints.geometry.getAttribute("position");
      for (let i = 0; i < this.stormPositions.length; i += 3) {
        this.stormPositions[i + 1] -= dt * (6.5 + i % 5 * 0.9);
        if (this.stormPositions[i + 1] < -5.2) {
          this.stormPositions[i + 1] = 5.4;
        }
      }
      posAttr.needsUpdate = true;
    }
    const selectedTrack = activeTracks.find((t) => t.id === selectedTrackId) ?? null;
    for (let i = 0; i < POOL_SIZE; i++) {
      const poolItem = this.trackPool[i];
      const track = activeTracks[i];
      if (!track) {
        poolItem.group.visible = false;
        poolItem.assignedTrackId = null;
        continue;
      }
      poolItem.group.visible = true;
      poolItem.assignedTrackId = track.id;
      const isSelected = track.id === selectedTrackId;
      const isNeutrino = track.type === "neutrino";
      this.tempDir.subVectors(track.end, track.start);
      const len = Math.max(this.tempDir.length(), 0.01);
      this.tempDir.divideScalar(len);
      this.tempMid.addVectors(track.start, track.end).multiplyScalar(0.5);
      this.tempQuat.setFromUnitVectors(UP_VEC, this.tempDir);
      poolItem.beam.position.copy(this.tempMid);
      poolItem.beam.quaternion.copy(this.tempQuat);
      poolItem.beam.scale.set(isSelected ? 1.6 : 1, len, isSelected ? 1.6 : 1);
      poolItem.hitMesh.position.copy(this.tempMid);
      poolItem.hitMesh.quaternion.copy(this.tempQuat);
      poolItem.hitMesh.scale.set(1, len, 1);
      const baseHex = isNeutrino ? 6088447 : 16752458;
      poolItem.beamMat.color.setHex(baseHex);
      poolItem.beamMat.opacity = isSelected ? 0.78 : 0.42;
      const p = track.wavePhase;
      this.tempPos.lerpVectors(track.start, track.end, p);
      poolItem.waveHead.position.copy(this.tempPos);
      const headScale = (isSelected ? 1.25 : 0.92) * (0.9 + 0.18 * Math.sin(this.elapsed * 10));
      poolItem.waveHead.scale.setScalar(headScale);
      poolItem.waveHeadMat.color.setHex(isNeutrino ? 10287103 : 16765058);
      const conePos = Math.max(0.05, p - 0.12);
      poolItem.cherenkovCone.position.lerpVectors(track.start, track.end, conePos);
      poolItem.cherenkovCone.quaternion.copy(this.tempQuat);
      poolItem.cherenkovConeMat.color.setHex(isNeutrino ? 4048127 : 16747578);
      poolItem.cherenkovConeMat.opacity = isSelected ? 0.46 : 0.25;
      for (let c = 0; c < poolItem.chevrons.length; c++) {
        const frac = (c + 0.5) / poolItem.chevrons.length;
        const ch = poolItem.chevrons[c];
        ch.position.lerpVectors(track.start, track.end, frac);
        ch.quaternion.copy(this.tempQuat);
        const distWave = Math.abs((p - frac + 1.5) % 1 - 0.5);
        const pulse = Math.max(0.55, 1.35 - distWave * 2.4);
        ch.scale.setScalar(pulse * (isSelected ? 1.2 : 0.95));
      }
      poolItem.chevronMat.color.setHex(isNeutrino ? 16769149 : 16757091);
      poolItem.chevronMat.opacity = isSelected ? 0.92 : 0.58;
      poolItem.selectRing.visible = isSelected;
      if (isSelected) {
        poolItem.selectRing.position.copy(this.tempMid);
        poolItem.selectRing.lookAt(this.camera.position);
        const sRing = 1 + 0.12 * Math.sin(this.elapsed * 5);
        poolItem.selectRing.scale.setScalar(sRing);
        poolItem.selectRingMat.color.setHex(isNeutrino ? 6088447 : 16764774);
      }
    }
    if (selectedTrack) {
      this.tempMid.addVectors(selectedTrack.start, selectedTrack.end).multiplyScalar(0.5);
      this.sapphireHighlight.visible = true;
      this.sapphireHighlight.position.lerp(
        new THREE2.Vector3(this.tempMid.x, 0, this.tempMid.z),
        Math.min(1, dt * 8)
      );
      this.sapphireHighlightMat.uniforms.uOpacity.value = 0.28 + 0.1 * Math.sin(this.elapsed * 3.2);
    } else {
      this.sapphireHighlight.visible = false;
    }
    this.updateDomGlow(activeTracks, selectedTrackId);
  }
  render() {
    if (this.disposed) return;
    this.composer.render();
  }
  dispose() {
    this.disposed = true;
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.canvas.removeEventListener("webglcontextlost", this.handleContextLost);
    window.removeEventListener("resize", this.handleResize);
    this.controls.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
  updateDomGlow(activeTracks, selectedTrackId) {
    const domCount = this.domNodes.length;
    const hitIntensity = new Float32Array(domCount);
    const hitType = new Uint8Array(domCount);
    const hitSelected = new Uint8Array(domCount);
    for (const track of activeTracks) {
      const isSel = track.id === selectedTrackId ? 1 : 0;
      const tVal = track.type === "neutrino" ? 2 : 1;
      const trackVec = this.tempDir.subVectors(track.end, track.start);
      const lenSq = Math.max(trackVec.lengthSq(), 1e-3);
      for (const domIdx of track.domIndices) {
        const node = this.domNodes[domIdx];
        if (!node) continue;
        const proj = Math.max(
          0,
          Math.min(
            1,
            ((node.position.x - track.start.x) * trackVec.x + (node.position.y - track.start.y) * trackVec.y + (node.position.z - track.start.z) * trackVec.z) / lenSq
          )
        );
        let waveDiff = track.wavePhase - proj;
        if (waveDiff < 0) waveDiff += 1;
        const glow = waveDiff < 0.45 ? 1 - waveDiff / 0.45 : 0.22;
        const boost = (isSel ? 1.25 : 0.85) * glow;
        if (boost > hitIntensity[domIdx]) {
          hitIntensity[domIdx] = boost;
          hitType[domIdx] = tVal;
          hitSelected[domIdx] = isSel;
        }
      }
    }
    for (let i = 0; i < domCount; i++) {
      const node = this.domNodes[i];
      const inten = hitIntensity[i];
      if (inten > 0.01) {
        if (hitType[i] === 2) {
          this.tempColor.setRGB(
            0.35 + inten * 0.95,
            0.85 + inten * 0.75,
            1.15 + inten * 0.65
          );
        } else {
          this.tempColor.setRGB(
            1.1 + inten * 0.75,
            0.55 + inten * 0.55,
            0.2 + inten * 0.25
          );
        }
        const scale = 1 + inten * (hitSelected[i] ? 1.05 : 0.65);
        this.tempScale.setScalar(scale);
      } else {
        const shimmer = 0.86 + 0.14 * Math.sin(this.elapsed * 1.4 + node.stringIndex * 0.7 + node.levelIndex * 0.4);
        this.tempColor.copy(node.baseColor).multiplyScalar(shimmer);
        this.tempScale.setScalar(1);
      }
      this.tempMatrix.compose(node.position, new THREE2.Quaternion(), this.tempScale);
      this.domInstancedMesh.setMatrixAt(i, this.tempMatrix);
      this.domInstancedMesh.setColorAt(i, this.tempColor);
    }
    this.domInstancedMesh.instanceMatrix.needsUpdate = true;
    if (this.domInstancedMesh.instanceColor) {
      this.domInstancedMesh.instanceColor.needsUpdate = true;
    }
  }
  buildSkyDome() {
    const geo = new THREE2.SphereGeometry(78, 32, 20);
    const mat = new THREE2.ShaderMaterial({
      side: THREE2.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE2.Color("#020817") },
        uHorizon: { value: new THREE2.Color("#0c3366") },
        uGround: { value: new THREE2.Color("#020a1a") }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, -1.0, 1.0);
          vec3 col = h >= 0.0
            ? mix(uHorizon, uZenith, pow(max(h, 1e-4), 0.52))
            : mix(uHorizon, uGround, pow(max(-h, 1e-4), 0.48));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    this.scene.add(new THREE2.Mesh(geo, mat));
  }
  buildAuroraRibbons() {
    const geo = new THREE2.CylinderGeometry(34, 42, 16, 48, 1, true);
    const mat = new THREE2.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE2.DoubleSide,
      blending: THREE2.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.x * 18.849 + uTime * 0.45) * 0.5 + 0.5;
          float wave2 = sin(vUv.x * 31.415 - uTime * 0.3) * 0.5 + 0.5;
          float band = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
          float alpha = band * (0.14 + 0.2 * wave * wave2);
          vec3 col = mix(vec3(0.12, 0.72, 0.96), vec3(0.22, 0.95, 0.72), wave);
          gl_FragColor = vec4(col, alpha * 0.65);
        }
      `
    });
    const mesh = new THREE2.Mesh(geo, mat);
    mesh.position.y = 17.5;
    this.scene.add(mesh);
    return mat;
  }
  buildSurfaceAndBedrock() {
    const shelfGeo = new THREE2.CylinderGeometry(24, 26, 0.6, 36);
    const shelfMat = new THREE2.MeshStandardMaterial({
      color: "#6fb4e8",
      roughness: 0.85,
      metalness: 0.02,
      emissive: "#082040",
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.84
    });
    const shelf = new THREE2.Mesh(shelfGeo, shelfMat);
    shelf.name = "AntarcticIceShelf";
    shelf.position.y = 5.9;
    shelf.receiveShadow = true;
    this.scene.add(shelf);
    const ringGeo = new THREE2.RingGeometry(4.8, 5.25, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE2.MeshBasicMaterial({
      color: "#5ce6ff",
      transparent: true,
      opacity: 0.35,
      side: THREE2.DoubleSide
    });
    const ring = new THREE2.Mesh(ringGeo, ringMat);
    ring.position.y = 6.22;
    this.scene.add(ring);
    const bedGeo = new THREE2.CircleGeometry(15, 36);
    bedGeo.rotateX(-Math.PI / 2);
    const bedMat = new THREE2.MeshBasicMaterial({
      color: "#071c3d",
      transparent: true,
      opacity: 0.72
    });
    const bed = new THREE2.Mesh(bedGeo, bedMat);
    bed.position.y = -5.65;
    this.scene.add(bed);
    const earthRingGeo = new THREE2.RingGeometry(5.3, 5.55, 48);
    earthRingGeo.rotateX(-Math.PI / 2);
    const earthRingMat = new THREE2.MeshBasicMaterial({
      color: "#3d9eff",
      transparent: true,
      opacity: 0.45,
      side: THREE2.DoubleSide
    });
    const earthRing = new THREE2.Mesh(earthRingGeo, earthRingMat);
    earthRing.position.y = -5.6;
    this.scene.add(earthRing);
  }
  buildIceCubeShell() {
    const size = CUBE_HALF * 2 + 1;
    const boxGeo = new THREE2.BoxGeometry(size, size, size);
    const shellMat = new THREE2.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE2.FrontSide,
      uniforms: {
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
          float pulse = 0.88 + 0.12 * sin(uTime * 1.6 + vLocalPos.y * 0.5);
          vec3 col = mix(vec3(0.08, 0.32, 0.68), vec3(0.32, 0.82, 1.0), fresnel);
          float alpha = (0.045 + fresnel * 0.24) * pulse;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const shell = new THREE2.Mesh(boxGeo, shellMat);
    this.scene.add(shell);
    const edges = new THREE2.EdgesGeometry(boxGeo);
    const edgeMat = new THREE2.LineBasicMaterial({
      color: "#4fc3ff",
      transparent: true,
      opacity: 0.52
    });
    this.scene.add(new THREE2.LineSegments(edges, edgeMat));
    const bottomGrid = new THREE2.GridHelper(size, 6, "#5ce6ff", "#1b508f");
    bottomGrid.position.y = -size / 2;
    this.scene.add(bottomGrid);
    const topGrid = new THREE2.GridHelper(size, 6, "#ffcf66", "#284a78");
    topGrid.position.y = size / 2;
    this.scene.add(topGrid);
    return shellMat;
  }
  buildSensorArray() {
    const totalDoms = GRID_N * GRID_N * LEVELS_Y;
    const spacingXZ = CUBE_HALF * 2 / (GRID_N - 1);
    const spacingY = CUBE_HALF * 2 / (LEVELS_Y - 1);
    const linePositions = [];
    const domGeo = new THREE2.SphereGeometry(0.145, 12, 10);
    const domMat = new THREE2.MeshStandardMaterial({
      color: "#ffffff",
      emissive: "#2266aa",
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.15
    });
    const domMesh = new THREE2.InstancedMesh(domGeo, domMat, totalDoms);
    domMesh.instanceMatrix.setUsage(THREE2.DynamicDrawUsage);
    const pmtGeo = new THREE2.TorusGeometry(0.16, 0.025, 6, 12);
    pmtGeo.rotateX(Math.PI / 2);
    const pmtMat = new THREE2.MeshStandardMaterial({
      color: "#ffcf66",
      emissive: "#ffb838",
      emissiveIntensity: 0.8,
      roughness: 0.25,
      metalness: 0.75
    });
    const pmtMesh = new THREE2.InstancedMesh(pmtGeo, pmtMat, totalDoms);
    let idx = 0;
    let stringIdx = 0;
    const dummyMat = new THREE2.Matrix4();
    for (let gx = 0; gx < GRID_N; gx++) {
      for (let gz = 0; gz < GRID_N; gz++) {
        const x = -CUBE_HALF + gx * spacingXZ;
        const z = -CUBE_HALF + gz * spacingXZ;
        linePositions.push(x, -CUBE_HALF - 0.35, z, x, 5.75, z);
        const isGoldenString = (gx + gz) % 2 === 0;
        const baseCol = isGoldenString ? new THREE2.Color("#ffd373") : new THREE2.Color("#5ce6ff");
        for (let ly = 0; ly < LEVELS_Y; ly++) {
          const y = -CUBE_HALF + ly * spacingY;
          const pos = new THREE2.Vector3(x, y, z);
          this.domNodes.push({
            index: idx,
            position: pos,
            stringIndex: stringIdx,
            levelIndex: ly,
            baseColor: baseCol.clone()
          });
          dummyMat.makeTranslation(x, y, z);
          domMesh.setMatrixAt(idx, dummyMat);
          domMesh.setColorAt(idx, baseCol);
          pmtMesh.setMatrixAt(idx, dummyMat);
          idx++;
        }
        stringIdx++;
      }
    }
    domMesh.instanceMatrix.needsUpdate = true;
    if (domMesh.instanceColor) domMesh.instanceColor.needsUpdate = true;
    pmtMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(domMesh);
    this.scene.add(pmtMesh);
    const cableGeo = new THREE2.BufferGeometry();
    cableGeo.setAttribute("position", new THREE2.Float32BufferAttribute(linePositions, 3));
    const cableMat = new THREE2.LineBasicMaterial({
      color: "#3489c8",
      transparent: true,
      opacity: 0.36
    });
    this.scene.add(new THREE2.LineSegments(cableGeo, cableMat));
    return { domMesh, pmtMesh };
  }
  buildSapphireRegionHighlight() {
    const geo = new THREE2.CylinderGeometry(2.15, 2.15, CUBE_HALF * 2 + 0.6, 28, 1, true);
    const mat = new THREE2.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE2.DoubleSide,
      blending: THREE2.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.25 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float edge = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
          float scan = 0.65 + 0.35 * sin(vUv.y * 24.0 - uTime * 3.5);
          vec3 col = vec3(0.24, 0.72, 1.0);
          gl_FragColor = vec4(col, edge * scan * uOpacity);
        }
      `
    });
    const mesh = new THREE2.Mesh(geo, mat);
    mesh.visible = false;
    return { mesh, mat };
  }
  buildTrackPool() {
    const beamGeo = new THREE2.CylinderGeometry(0.06, 0.06, 1, 8, 1, true);
    const hitGeo = new THREE2.CylinderGeometry(0.82, 0.82, 1, 8, 1, false);
    const headGeo = new THREE2.SphereGeometry(0.32, 14, 12);
    const coneGeo = new THREE2.ConeGeometry(0.88, 1.75, 18, 1, true);
    const ringGeo = new THREE2.RingGeometry(0.85, 1.02, 28);
    const chevGeo = new THREE2.ConeGeometry(0.22, 0.42, 6);
    const hitMat = new THREE2.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    for (let i = 0; i < POOL_SIZE; i++) {
      const group = new THREE2.Group();
      group.visible = false;
      const beamMat = new THREE2.MeshBasicMaterial({
        color: "#5ce6ff",
        transparent: true,
        opacity: 0.6,
        blending: THREE2.AdditiveBlending,
        depthWrite: false
      });
      const beam = new THREE2.Mesh(beamGeo, beamMat);
      group.add(beam);
      const waveHeadMat = new THREE2.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.95,
        blending: THREE2.AdditiveBlending,
        depthWrite: false
      });
      const waveHead = new THREE2.Mesh(headGeo, waveHeadMat);
      group.add(waveHead);
      const cherenkovConeMat = new THREE2.MeshBasicMaterial({
        color: "#3dc4ff",
        transparent: true,
        opacity: 0.35,
        side: THREE2.DoubleSide,
        blending: THREE2.AdditiveBlending,
        depthWrite: false
      });
      const cherenkovCone = new THREE2.Mesh(coneGeo, cherenkovConeMat);
      group.add(cherenkovCone);
      const selectRingMat = new THREE2.MeshBasicMaterial({
        color: "#5ce6ff",
        transparent: true,
        opacity: 0.85,
        side: THREE2.DoubleSide,
        blending: THREE2.AdditiveBlending,
        depthWrite: false
      });
      const selectRing = new THREE2.Mesh(ringGeo, selectRingMat);
      group.add(selectRing);
      const chevronMat = new THREE2.MeshBasicMaterial({
        color: "#ffcf66",
        transparent: true,
        opacity: 0.85,
        blending: THREE2.AdditiveBlending,
        depthWrite: false
      });
      const chevrons = [];
      for (let c = 0; c < 4; c++) {
        const ch = new THREE2.Mesh(chevGeo, chevronMat);
        group.add(ch);
        chevrons.push(ch);
      }
      const hitMesh = new THREE2.Mesh(hitGeo, hitMat);
      hitMesh.userData.poolIndex = i;
      group.add(hitMesh);
      this.scene.add(group);
      this.trackPool.push({
        group,
        beam,
        beamMat,
        waveHead,
        waveHeadMat,
        cherenkovCone,
        cherenkovConeMat,
        selectRing,
        selectRingMat,
        hitMesh,
        chevrons,
        chevronMat,
        assignedTrackId: null
      });
    }
  }
  buildStormParticles() {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 10.2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10.2;
    }
    const geo = new THREE2.BufferGeometry();
    geo.setAttribute("position", new THREE2.BufferAttribute(positions, 3));
    const mat = new THREE2.PointsMaterial({
      color: "#ffab5e",
      size: 0.18,
      transparent: true,
      opacity: 0,
      blending: THREE2.AdditiveBlending,
      depthWrite: false
    });
    const points = new THREE2.Points(geo, mat);
    return { points, mat, positions };
  }
  buildAmbientSparkles() {
    const count = 110;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 24;
      pos[i * 3 + 1] = -6 + Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const geo = new THREE2.BufferGeometry();
    geo.setAttribute("position", new THREE2.BufferAttribute(pos, 3));
    const mat = new THREE2.PointsMaterial({
      color: "#88ddff",
      size: 0.11,
      transparent: true,
      opacity: 0.35,
      blending: THREE2.AdditiveBlending,
      depthWrite: false
    });
    this.scene.add(new THREE2.Points(geo, mat));
  }
  handlePointerDown = (e) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };
  handlePointerUp = (e) => {
    if (!this.onTrackClickCallback) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 10) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = (e.clientX - rect.left) / rect.width * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hitMeshes = this.trackPool.filter((p) => p.group.visible && p.assignedTrackId !== null).map((p) => p.hitMesh);
    if (hitMeshes.length === 0) return;
    const hits = this.raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      const pIdx = hits[0].object.userData.poolIndex;
      const trackId = this.trackPool[pIdx]?.assignedTrackId;
      if (trackId !== null && trackId !== void 0) {
        this.onTrackClickCallback(trackId);
      }
    }
  };
  handleContextLost = (e) => {
    e.preventDefault();
  };
  handleResize = () => {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(
      Math.max(1, Math.floor(w * 0.5)),
      Math.max(1, Math.floor(h * 0.5))
    );
  };
};

// src/game/Simulation.ts
import * as THREE3 from "three";

// src/data/profiles.ts
var COSMIC_PROFILES = [
  {
    id: "supernova",
    title: "Core-Collapse Supernova",
    classification: "Exploding Giant Star (SN-1987A Class)",
    distance: "168,000 Light-Years",
    energyRange: "10 \u2013 40 MeV Burst / TeV Shock",
    typicalZenith: "118\xB0 \u2013 165\xB0 (Through Earth)",
    summary: "When a massive star runs out of fuel, its core collapses in less than a second. Almost 99% of the explosion\u2019s energy escapes immediately as a flood of ghost-like neutrinos\u2014hours before the bright flash of light even reaches the star\u2019s surface!",
    whyItMatters: "Neutrinos give astronomers an early-warning alarm to point optical telescopes at a dying star before the visible supernova explosion brightens the sky."
  },
  {
    id: "blazar",
    title: "Relativistic Blazar Jet",
    classification: "Supermassive Black Hole Accelerator",
    distance: "4.0 Billion Light-Years",
    energyRange: "120 \u2013 300 TeV",
    typicalZenith: "96\xB0 \u2013 130\xB0 (Northern Sky)",
    summary: "At the heart of a distant active galaxy sits a spinning supermassive black hole firing a jet of superheated plasma almost directly toward Earth. Protons accelerated inside this cosmic beam collide and produce ultra-high-energy neutrinos.",
    whyItMatters: "Tracing a single upward neutrino back to a flaring blazar solved a century-old mystery about where the universe\u2019s most energetic cosmic rays are born."
  },
  {
    id: "galactic_core",
    title: "Dust-Shrouded Galactic Core",
    classification: "Active Seyfert Galaxy (NGC-1068 Class)",
    distance: "47 Million Light-Years",
    energyRange: "15 \u2013 85 TeV",
    typicalZenith: "102\xB0 \u2013 140\xB0 (Through Earth)",
    summary: "Some active galactic cores are wrapped in dense clouds of gas and dust so thick that ordinary starlight and X-rays cannot escape. Neutrinos sail right through that opaque curtain completely untouched.",
    whyItMatters: "Neutrino astronomy acts like X-ray vision for the cosmos, letting scientists peek straight into hidden black-hole engines invisible to normal telescopes."
  },
  {
    id: "kilonova",
    title: "Neutron Star Merger",
    classification: "Kilonova Collision",
    distance: "130 Million Light-Years",
    energyRange: "50 \u2013 200 TeV",
    typicalZenith: "110\xB0 \u2013 170\xB0 (Deep Earth Core)",
    summary: "Two city-sized neutron stars spiral together and smash into each other, rippling space-time with gravitational waves and forging heavy elements like gold and platinum.",
    whyItMatters: 'Combining neutrino alerts with gravitational-wave detectors creates "multi-messenger astronomy"\u2014observing the same cosmic crash with completely different senses.'
  },
  {
    id: "tidal_disruption",
    title: "Tidal Disruption Event",
    classification: "Star Shredded by a Black Hole",
    distance: "750 Million Light-Years",
    energyRange: "80 \u2013 240 TeV",
    typicalZenith: "105\xB0 \u2013 155\xB0 (Through Earth)",
    summary: "When an unlucky star wanders too close to a dormant supermassive black hole, gravity stretches it into a glowing ribbon of plasma. Shockwaves in the swirling debris launch high-energy neutrinos across space.",
    whyItMatters: "Each neutrino burst reveals how sleeping black holes wake up and feed on surrounding stars, acting as natural particle accelerators far stronger than any lab on Earth."
  },
  {
    id: "milky_way",
    title: "Milky Way Galactic Plane",
    classification: "Diffuse Interstellar Neutrino Glow",
    distance: "26,000 Light-Years (Home Galaxy)",
    energyRange: "5 \u2013 60 TeV",
    typicalZenith: "94\xB0 \u2013 148\xB0 (Through Earth)",
    summary: "High-speed cosmic rays zipping through our own Milky Way crash into clouds of hydrogen gas along the galactic disk, creating a faint, steady glow of neutrinos painting a portrait of our home galaxy.",
    whyItMatters: "For the first time in history, physicists mapped the Milky Way using matter-penetrating particles instead of light, revealing hidden star-forming nurseries."
  }
];
var GLOSSARY_ENTRIES = [
  {
    term: 'Neutrino ("Ghost Particle")',
    plainDefinition: "A tiny, nearly weightless subatomic particle with no electric charge. Trillions pass through your thumb every second\u2014and they can fly straight through a light-year of solid lead without stopping!"
  },
  {
    term: "Cherenkov Flash",
    plainDefinition: "A faint blue cone of light created when a fast charged particle moves through crystal-clear ice faster than light travels inside ice\u2014just like a supersonic jet creates a sonic boom in air."
  },
  {
    term: "Atmospheric Muon (Noise)",
    plainDefinition: "A heavier cousin of the electron created when space radiation hits Earth\u2019s upper atmosphere. Muons rain DOWNWARD into the ice from above, so physicists filter them out to find rare cosmic neutrinos."
  },
  {
    term: "Upward Cosmic Neutrino (Signal)",
    plainDefinition: "A neutrino from a distant supernova or black hole that entered the Northern Hemisphere, passed straight through the entire planet Earth, and triggered an UPWARD flash in our South Pole ice!"
  },
  {
    term: "DOM (Digital Optical Module)",
    plainDefinition: "A basketball-sized glass sphere housing an ultra-sensitive light sensor buried up to 2.5 kilometers deep inside pitch-black Antarctic ice, strung along vertical cables like glowing beads."
  },
  {
    term: "Zenith Angle",
    plainDefinition: "The angle a particle track arrives from. 0\xB0\u201389\xB0 means coming DOWN from the sky above Antarctica (muon noise). 91\xB0\u2013180\xB0 means coming UP from below through the Earth (cosmic neutrino!)."
  }
];
var SHIFTS = [
  {
    shiftNumber: 1,
    name: "Shift 1 \xB7 Quiet Ice",
    neutrinosNeeded: 2,
    spawnIntervalSec: 4.8,
    maxActiveTracks: 2,
    neutrinoChance: 0.45,
    trackLifetimeSec: 17,
    hasStorms: false,
    profileUnlockId: "supernova"
  },
  {
    shiftNumber: 2,
    name: "Shift 2 \xB7 Polar Squall",
    neutrinosNeeded: 3,
    spawnIntervalSec: 4.2,
    maxActiveTracks: 3,
    neutrinoChance: 0.38,
    trackLifetimeSec: 15.5,
    hasStorms: true,
    profileUnlockId: "blazar"
  },
  {
    shiftNumber: 3,
    name: "Shift 3 \xB7 Deep Core Scan",
    neutrinosNeeded: 3,
    spawnIntervalSec: 3.7,
    maxActiveTracks: 3,
    neutrinoChance: 0.36,
    trackLifetimeSec: 14.5,
    hasStorms: true,
    profileUnlockId: "galactic_core"
  },
  {
    shiftNumber: 4,
    name: "Shift 4 \xB7 Multi-Messenger",
    neutrinosNeeded: 4,
    spawnIntervalSec: 3.3,
    maxActiveTracks: 4,
    neutrinoChance: 0.34,
    trackLifetimeSec: 13.5,
    hasStorms: true,
    profileUnlockId: "kilonova"
  },
  {
    shiftNumber: 5,
    name: "Shift 5 \xB7 Galactic Horizon",
    neutrinosNeeded: 4,
    spawnIntervalSec: 3,
    maxActiveTracks: 4,
    neutrinoChance: 0.33,
    trackLifetimeSec: 12.5,
    hasStorms: true,
    profileUnlockId: "tidal_disruption"
  },
  {
    shiftNumber: 6,
    name: "Shift 6 \xB7 Milky Way Survey",
    neutrinosNeeded: 5,
    spawnIntervalSec: 2.8,
    maxActiveTracks: 4,
    neutrinoChance: 0.34,
    trackLifetimeSec: 12,
    hasStorms: true,
    profileUnlockId: "milky_way"
  }
];

// src/game/Simulation.ts
var CUBE_SPAN = 4.55;
var ObservatorySimulation = class {
  screen = "title";
  score = 0;
  highScore = 0;
  clarity = 100;
  // 0..100 (5 bars = 20 each)
  combo = 1;
  shiftIndex = 0;
  neutrinosTaggedInShift = 0;
  totalNeutrinosTagged = 0;
  totalMuonsFiltered = 0;
  tutorialStep = "orbit";
  slowMo = false;
  stormActive = false;
  paused = false;
  activeTracks = [];
  selectedTrackId = null;
  unlockedProfiles = /* @__PURE__ */ new Set();
  calibrationDone = false;
  domNodes;
  cb;
  nextTrackId = 1;
  spawnTimer = 0;
  stormTimer = 14;
  stormDurationLeft = 0;
  stormExplained = false;
  slowMoExplained = false;
  guaranteedNeutrinoCounter = 0;
  constructor(domNodes, cb) {
    this.domNodes = domNodes;
    this.cb = cb;
  }
  hydrateSave(save) {
    this.highScore = Number.isFinite(save.highScore) ? Math.max(0, save.highScore) : 0;
    this.calibrationDone = Boolean(save.calibrationDone);
    this.unlockedProfiles = new Set(
      Array.isArray(save.unlockedProfiles) ? save.unlockedProfiles : []
    );
  }
  buildSave() {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.score),
      bestShift: Math.max(1, this.shiftIndex + 1),
      calibrationDone: this.calibrationDone,
      unlockedProfiles: Array.from(this.unlockedProfiles)
    };
  }
  getCurrentShift() {
    return SHIFTS[Math.min(this.shiftIndex, SHIFTS.length - 1)];
  }
  startNewSession(skipCalibration = false) {
    this.screen = "playing";
    this.score = 0;
    this.clarity = 100;
    this.combo = 1;
    this.shiftIndex = 0;
    this.neutrinosTaggedInShift = 0;
    this.totalNeutrinosTagged = 0;
    this.totalMuonsFiltered = 0;
    this.activeTracks = [];
    this.selectedTrackId = null;
    this.slowMo = false;
    this.stormActive = false;
    this.stormDurationLeft = 0;
    this.stormTimer = 13;
    this.spawnTimer = 0.8;
    this.paused = false;
    if (skipCalibration) {
      this.tutorialStep = "done";
      this.calibrationDone = true;
      this.cb.onMentorChange(null);
      this.cb.onBanner("Shift 1 Started \xB7 Catch 2 Upward Cosmic Neutrinos!", "info", 3.5);
      this.spawnEvent("muon");
    } else {
      this.tutorialStep = "orbit";
      this.showCalibrationOrbitMentor();
    }
    this.cb.onStateChange();
  }
  retryCurrentShift() {
    this.screen = "playing";
    this.clarity = 100;
    this.combo = 1;
    this.neutrinosTaggedInShift = 0;
    this.activeTracks = [];
    this.selectedTrackId = null;
    this.stormActive = false;
    this.stormDurationLeft = 0;
    this.stormTimer = 14;
    this.spawnTimer = 0.9;
    this.paused = false;
    this.tutorialStep = "done";
    this.cb.onMentorChange(null);
    this.cb.onBanner(`Retrying ${this.getCurrentShift().name}`, "info", 3);
    this.spawnEvent("muon");
    this.cb.onStateChange();
  }
  notifyUserOrbited() {
    if (this.screen === "playing" && this.tutorialStep === "orbit") {
      this.advanceToMuonWarmup();
    }
  }
  advanceToMuonWarmup() {
    if (this.tutorialStep !== "orbit") return;
    this.tutorialStep = "muon_warmup";
    this.activeTracks = [];
    const muon = this.spawnEvent("muon", true);
    this.selectedTrackId = muon.id;
    this.cb.onMentorChange({
      stepBadge: "Calibration 2/3",
      title: "Warm-Up: Trace a Downward Atmospheric Muon",
      bodyHtml: "Watch the amber-gold <strong>Cherenkov flash</strong> travel <strong>DOWNWARD (\u2193)</strong> from the sky above. Particles coming from above (Zenith &lt; 90\xB0) are <strong>atmospheric muons</strong>\u2014background noise! Click <strong>Filter Muon</strong> to clear it."
    });
    this.cb.onStateChange();
  }
  advanceToNeutrinoWarmup() {
    this.tutorialStep = "neutrino_warmup";
    this.activeTracks = [];
    const neutrino = this.spawnEvent("neutrino", true);
    this.selectedTrackId = neutrino.id;
    this.cb.onMentorChange({
      stepBadge: "Calibration 3/3",
      title: "Pinpoint an Upward Cosmic Neutrino!",
      bodyHtml: "Look at that luminous cyan-gold flash rising <strong>UPWARD (\u2191)</strong> from beneath the ice! Only a <strong>cosmic neutrino</strong> can fly straight through the entire Earth (Zenith &gt; 90\xB0). Click <strong>Tag Neutrino</strong> to capture it!",
      highlightGold: true
    });
    this.cb.onStateChange();
  }
  selectTrack(trackId) {
    const found = this.activeTracks.find((t) => t.id === trackId);
    if (!found) return;
    this.selectedTrackId = found.id;
    this.cb.onSfx("select");
    this.cb.onStateChange();
  }
  selectNextTrack() {
    if (this.activeTracks.length === 0) {
      this.selectedTrackId = null;
      return null;
    }
    const idx = this.activeTracks.findIndex((t) => t.id === this.selectedTrackId);
    const next = this.activeTracks[(idx + 1) % this.activeTracks.length];
    this.selectedTrackId = next.id;
    this.cb.onSfx("select");
    this.cb.onStateChange();
    return next.id;
  }
  toggleSlowMo() {
    this.slowMo = !this.slowMo;
    this.cb.onSfx("ui_click");
    this.cb.onStateChange();
  }
  classifySelected(choice) {
    if (this.screen !== "playing" || this.paused) return false;
    let track = this.activeTracks.find((t) => t.id === this.selectedTrackId);
    if (!track && this.activeTracks.length > 0) {
      track = this.activeTracks[0];
      this.selectedTrackId = track.id;
    }
    if (!track) return false;
    const correct = track.type === choice;
    if (this.tutorialStep === "muon_warmup") {
      if (correct) {
        this.cb.onSfx("filter_ok");
        this.totalMuonsFiltered++;
        this.score += 100;
        this.cb.onBanner("Great job! Atmospheric muon noise filtered.", "success", 2.4);
        this.advanceToNeutrinoWarmup();
      } else {
        this.cb.onSfx("error");
        this.cb.onBanner(
          "Wait\u2014look at the downward arrows (\u2193) and Zenith < 90\xB0. Try Filter Muon!",
          "warn",
          3.2
        );
      }
      this.cb.onStateChange();
      return correct;
    }
    if (this.tutorialStep === "neutrino_warmup") {
      if (correct) {
        this.cb.onSfx("neutrino_lock");
        this.totalNeutrinosTagged++;
        this.score += 350;
        this.calibrationDone = true;
        this.tutorialStep = "done";
        this.activeTracks = [];
        this.selectedTrackId = null;
        this.spawnTimer = 1.1;
        this.cb.onSaveCheckpoint(this.buildSave());
        this.cb.onBanner("Calibration Complete! Entering Shift 1 \xB7 Quiet Ice", "success", 3.4);
        this.cb.onMentorChange({
          stepBadge: "Live Shift 1",
          title: "Observatory Online \xB7 Happy Hunting!",
          bodyHtml: "You are now live! <strong>Filter downward muons (\u2193)</strong> and <strong>Tag upward cosmic neutrinos (\u2191)</strong>. Catch <strong>2 cosmic neutrinos</strong> to unlock your first Astrophysical Profile!",
          actionLabel: "Got It",
          onAction: () => {
            this.cb.onMentorChange(null);
          }
        });
      } else {
        this.cb.onSfx("error");
        this.cb.onBanner(
          "That flash rises UP from Earth (\u2191, Zenith > 90\xB0)! Press Tag Neutrino.",
          "warn",
          3.2
        );
      }
      this.cb.onStateChange();
      return correct;
    }
    this.removeTrack(track.id);
    if (correct) {
      if (choice === "muon") {
        this.totalMuonsFiltered++;
        const pts = 100 * this.combo;
        this.score += pts;
        this.combo = Math.min(8, this.combo + 1);
        this.cb.onSfx("filter_ok");
        this.cb.onBanner(`Muon Filtered \xB7 +${pts} pts (\xD7${this.combo} streak)`, "info", 1.8);
      } else {
        this.totalNeutrinosTagged++;
        this.neutrinosTaggedInShift++;
        const pts = 350 * this.combo;
        this.score += pts;
        this.combo = Math.min(8, this.combo + 1);
        this.clarity = Math.min(100, this.clarity + 10);
        this.cb.onSfx("neutrino_lock");
        this.cb.onBanner(
          `Cosmic Neutrino Locked! (${track.energyTeV} TeV) \xB7 +${pts} pts`,
          "success",
          2.6
        );
        this.checkShiftCompletion();
      }
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }
    } else {
      this.combo = 1;
      this.clarity = Math.max(0, this.clarity - 20);
      this.cb.onSfx("error");
      if (track.type === "muon") {
        this.cb.onBanner(
          `False Alarm! Zenith ${track.zenithDeg}\xB0 came DOWN from the sky (Atmospheric Muon).`,
          "warn",
          3.4
        );
      } else {
        this.cb.onBanner(
          `Missed Discovery! Zenith ${track.zenithDeg}\xB0 rose UP through Earth (Cosmic Neutrino).`,
          "warn",
          3.4
        );
      }
      if (this.clarity <= 0) {
        this.triggerGameOver();
      }
    }
    if (this.selectedTrackId === null && this.activeTracks.length > 0) {
      this.selectedTrackId = this.activeTracks[0].id;
    }
    this.cb.onStateChange();
    return correct;
  }
  step(dt) {
    if (this.screen !== "playing" || this.paused) return;
    const simDt = this.slowMo ? dt * 0.3 : dt;
    for (let i = this.activeTracks.length - 1; i >= 0; i--) {
      const t = this.activeTracks[i];
      const waveSpeed = t.isCalibration ? 0.42 : 0.65;
      t.wavePhase = (t.wavePhase + simDt * waveSpeed) % 1;
      if (!t.isCalibration) {
        t.age += simDt;
        if (t.age >= t.maxLifetime) {
          this.handleTrackExpired(t);
        }
      }
    }
    if (this.tutorialStep !== "done") return;
    const shift = this.getCurrentShift();
    if (shift.hasStorms) {
      if (this.stormActive) {
        this.stormDurationLeft -= dt;
        if (this.stormDurationLeft <= 0) {
          this.stormActive = false;
          this.stormTimer = 18 + Math.random() * 8;
          this.cb.onBanner("Atmospheric Muon Storm Subsiding \xB7 Clear Ice Restored", "info", 2.4);
          this.cb.onStateChange();
        }
      } else {
        this.stormTimer -= dt;
        if (this.stormTimer <= 0) {
          this.triggerAtmosphericStorm();
        }
      }
    }
    this.spawnTimer -= simDt;
    const maxCap = this.stormActive ? Math.min(5, shift.maxActiveTracks + 1) : shift.maxActiveTracks;
    if (this.spawnTimer <= 0 && this.activeTracks.length < maxCap) {
      this.guaranteedNeutrinoCounter++;
      const forceNeutrino = this.guaranteedNeutrinoCounter >= 3;
      const isNeutrino = forceNeutrino || Math.random() < shift.neutrinoChance;
      if (isNeutrino) this.guaranteedNeutrinoCounter = 0;
      this.spawnEvent(isNeutrino ? "neutrino" : "muon");
      const interval = this.stormActive ? shift.spawnIntervalSec * 0.58 : shift.spawnIntervalSec;
      this.spawnTimer = interval;
      if (!this.slowMoExplained && this.shiftIndex === 0 && this.activeTracks.length >= 2) {
        this.slowMoExplained = true;
        this.cb.onMentorChange({
          stepBadge: "Lab Tip",
          title: "Tool Unlocked: Slow-Mo Photon Replay",
          bodyHtml: "Multiple flashes in the ice at once? Tap <strong>Slow-Mo</strong> (or press <strong>Space</strong>) to slow time to 0.3\xD7 so you can calmly check each track\u2019s upward or downward path!",
          actionLabel: "Got It",
          onAction: () => this.cb.onMentorChange(null)
        });
      }
    }
  }
  getSnapshot(orbitAngle = 0) {
    const shift = this.getCurrentShift();
    return {
      screen: this.screen,
      score: this.score,
      highScore: Math.max(this.highScore, this.score),
      lives: Math.ceil(this.clarity / 20),
      clarity: this.clarity,
      combo: this.combo,
      shift: this.shiftIndex + 1,
      shiftName: this.tutorialStep === "done" ? shift.name : "Calibration",
      neutrinosTaggedInShift: this.neutrinosTaggedInShift,
      neutrinosNeededInShift: this.tutorialStep === "done" ? shift.neutrinosNeeded : 1,
      totalNeutrinosTagged: this.totalNeutrinosTagged,
      totalMuonsFiltered: this.totalMuonsFiltered,
      tutorialStep: this.tutorialStep,
      stormActive: this.stormActive,
      slowMo: this.slowMo,
      selectedTrackId: this.selectedTrackId,
      activeTrackCount: this.activeTracks.length,
      unlockedProfiles: Array.from(this.unlockedProfiles),
      player: {
        orbitAngle,
        selectedTrackId: this.selectedTrackId
      }
    };
  }
  showCalibrationOrbitMentor() {
    this.cb.onMentorChange({
      stepBadge: "Calibration 1/3",
      title: "Welcome to the South Pole Deep-Ice Observatory",
      bodyHtml: "You\u2019re looking 2 km beneath Antarctica at <strong>360 glass light sensors (DOMs)</strong> frozen in clear sapphire ice. Drag to orbit around the ice cube\u2014or press <strong>Start Warm-Up</strong> when ready!",
      actionLabel: "Start Warm-Up",
      onAction: () => this.advanceToMuonWarmup()
    });
  }
  triggerAtmosphericStorm() {
    this.stormActive = true;
    this.stormDurationLeft = 9.5;
    this.cb.onSfx("storm");
    this.cb.onBanner("\u26A0 ATMOSPHERIC MUON STORM \xB7 Heavy Downward Interference!", "warn", 3.5);
    if (!this.stormExplained) {
      this.stormExplained = true;
      this.cb.onMentorChange({
        stepBadge: "New Phenomenon",
        title: "Sudden Atmospheric Muon Storm!",
        bodyHtml: "A solar-weather burst in the upper atmosphere is showering the ice with extra <strong>downward muons (\u2193)</strong>! Filter out the noise and stay alert\u2014a real <strong>upward cosmic neutrino (\u2191)</strong> may sneak through!",
        actionLabel: "Understood",
        onAction: () => this.cb.onMentorChange(null)
      });
    }
    if (this.activeTracks.length < 4) this.spawnEvent("muon");
    if (this.activeTracks.length < 4) this.spawnEvent("neutrino");
    this.cb.onStateChange();
  }
  handleTrackExpired(track) {
    this.removeTrack(track.id);
    if (track.type === "neutrino") {
      this.combo = 1;
      this.clarity = Math.max(0, this.clarity - 15);
      this.cb.onSfx("error");
      this.cb.onBanner("An upward cosmic neutrino faded before logging!", "warn", 2.4);
      if (this.clarity <= 0) {
        this.triggerGameOver();
      }
    }
    this.cb.onStateChange();
  }
  checkShiftCompletion() {
    const shift = this.getCurrentShift();
    if (this.neutrinosTaggedInShift < shift.neutrinosNeeded) return;
    const profile = COSMIC_PROFILES.find((p) => p.id === shift.profileUnlockId) ?? COSMIC_PROFILES[0];
    const isNew = !this.unlockedProfiles.has(profile.id);
    this.unlockedProfiles.add(profile.id);
    this.shiftIndex = Math.min(this.shiftIndex + 1, SHIFTS.length - 1);
    this.neutrinosTaggedInShift = 0;
    this.clarity = Math.min(100, this.clarity + 25);
    this.activeTracks = [];
    this.selectedTrackId = null;
    this.stormActive = false;
    this.paused = true;
    this.cb.onSfx("unlock");
    this.cb.onSaveCheckpoint(this.buildSave());
    this.cb.onProfileUnlocked(profile, isNew, this.getCurrentShift().name);
  }
  triggerGameOver() {
    this.screen = "gameover";
    this.paused = true;
    this.stormActive = false;
    this.cb.onSaveCheckpoint(this.buildSave());
    this.cb.onStateChange();
  }
  removeTrack(id) {
    this.activeTracks = this.activeTracks.filter((t) => t.id !== id);
    if (this.selectedTrackId === id) {
      this.selectedTrackId = this.activeTracks.length > 0 ? this.activeTracks[0].id : null;
    }
  }
  spawnEvent(type, isCalibration = false) {
    const shift = this.getCurrentShift();
    const x1 = isCalibration ? -1.8 : (Math.random() - 0.5) * 6.8;
    const z1 = isCalibration ? -1.2 : (Math.random() - 0.5) * 6.8;
    const x2 = isCalibration ? 1.8 : (Math.random() - 0.5) * 6.8;
    const z2 = isCalibration ? 1.2 : (Math.random() - 0.5) * 6.8;
    const start = new THREE3.Vector3(x1, type === "muon" ? CUBE_SPAN : -CUBE_SPAN, z1);
    const end = new THREE3.Vector3(x2, type === "muon" ? -CUBE_SPAN : CUBE_SPAN, z2);
    const dir = new THREE3.Vector3().subVectors(end, start).normalize();
    const incomingY = -dir.y;
    const zenithDeg = Math.round(
      THREE3.MathUtils.radToDeg(Math.acos(THREE3.MathUtils.clamp(incomingY, -1, 1)))
    );
    const energyTeV = type === "neutrino" ? Math.round(28 + Math.random() * 210) : Math.round(3 + Math.random() * 19);
    const domIndices = [];
    const segVec = new THREE3.Vector3().subVectors(end, start);
    const lenSq = Math.max(segVec.lengthSq(), 1e-3);
    const radius = 2.15;
    for (const node of this.domNodes) {
      const t = THREE3.MathUtils.clamp(
        ((node.position.x - start.x) * segVec.x + (node.position.y - start.y) * segVec.y + (node.position.z - start.z) * segVec.z) / lenSq,
        0,
        1
      );
      const px = start.x + segVec.x * t;
      const py = start.y + segVec.y * t;
      const pz = start.z + segVec.z * t;
      const dist = Math.hypot(node.position.x - px, node.position.y - py, node.position.z - pz);
      if (dist <= radius) {
        domIndices.push(node.index);
      }
    }
    const evt = {
      id: this.nextTrackId++,
      type,
      start,
      end,
      zenithDeg,
      energyTeV,
      domIndices,
      age: 0,
      maxLifetime: isCalibration ? 999 : shift.trackLifetimeSec,
      wavePhase: 0,
      resolved: false,
      isCalibration
    };
    this.activeTracks.push(evt);
    if (this.selectedTrackId === null) {
      this.selectedTrackId = evt.id;
    }
    this.cb.onSfx(type === "neutrino" ? "cherenkov_up" : "cherenkov_down");
    this.cb.onStateChange();
    return evt;
  }
};

// src/ui/HudController.ts
var HudController = class {
  cb;
  titleOverlay = document.getElementById("title-overlay");
  uiRoot = document.getElementById("ui-root");
  borderPulse = document.getElementById("sapphire-border-pulse");
  btnStart = document.getElementById("btn-start");
  btnSkipCal = document.getElementById("btn-skip-cal");
  titleHint = document.getElementById("title-hint");
  hudShift = document.getElementById("hud-shift");
  hudScore = document.getElementById("hud-score");
  hudProgress = document.getElementById("hud-progress");
  hudClarityFill = document.getElementById("hud-clarity-fill");
  hudCatalogCount = document.getElementById("hud-catalog-count");
  statusBanner = document.getElementById("status-banner");
  mentorCard = document.getElementById("mentor-card");
  mentorStepBadge = document.getElementById("mentor-step-badge");
  mentorTitle = document.getElementById("mentor-title");
  mentorBody = document.getElementById("mentor-body");
  mentorActions = document.getElementById("mentor-actions");
  trackCountPill = document.getElementById("track-count-pill");
  inspectorEmpty = document.getElementById("inspector-empty");
  inspectorBody = document.getElementById("inspector-body");
  teleDir = document.getElementById("tele-dir");
  teleZenith = document.getElementById("tele-zenith");
  teleEnergy = document.getElementById("tele-energy");
  teleDoms = document.getElementById("tele-doms");
  trackTimerFill = document.getElementById("track-timer-fill");
  btnFilterMuon = document.getElementById("btn-filter-muon");
  btnTagNeutrino = document.getElementById("btn-tag-neutrino");
  btnSlowMo = document.getElementById("btn-slowmo");
  btnNextTrack = document.getElementById("btn-next-track");
  btnCatalog = document.getElementById("btn-catalog");
  btnGlossary = document.getElementById("btn-glossary");
  btnCamReset = document.getElementById("btn-cam-reset");
  btnMute = document.getElementById("btn-mute");
  modalBackdrop = document.getElementById("modal-backdrop");
  modalCard = document.getElementById("modal-card");
  bannerTimeout = null;
  modalOpen = false;
  lastUnlockedSet = /* @__PURE__ */ new Set();
  constructor(cb) {
    this.cb = cb;
    const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
    if (isCoarse) {
      this.titleHint.textContent = "Drag to orbit \xB7 Pinch to zoom \xB7 Tap glowing tracks to inspect";
    }
    this.btnStart.addEventListener("click", () => {
      this.cb.onUiClick();
      this.cb.onStart(false);
    });
    this.btnSkipCal.addEventListener("click", () => {
      this.cb.onUiClick();
      this.cb.onStart(true);
    });
    this.btnFilterMuon.addEventListener("click", () => this.cb.onClassify("muon"));
    this.btnTagNeutrino.addEventListener("click", () => this.cb.onClassify("neutrino"));
    this.btnSlowMo.addEventListener("click", () => this.cb.onToggleSlowMo());
    this.btnNextTrack.addEventListener("click", () => this.cb.onNextTrack());
    this.btnCamReset.addEventListener("click", () => {
      this.cb.onUiClick();
      this.cb.onResetCamera();
    });
    this.btnMute.addEventListener("click", () => {
      const muted = this.cb.onToggleMute();
      this.btnMute.textContent = muted ? "Audio: Off" : "Audio: On";
    });
    this.btnCatalog.addEventListener("click", () => {
      this.cb.onUiClick();
      this.openCatalogModal(this.lastUnlockedSet);
    });
    this.btnGlossary.addEventListener("click", () => {
      this.cb.onUiClick();
      this.openGlossaryModal();
    });
    this.modalBackdrop.addEventListener("click", (e) => {
      if (e.target === this.modalBackdrop) {
        this.closeModal();
      }
    });
  }
  setReady(calibrationDone, isMuted) {
    this.btnStart.disabled = false;
    this.btnStart.setAttribute("data-gate", "ready");
    this.btnStart.textContent = calibrationDone ? "Replay Calibration" : "Start Calibration";
    if (calibrationDone) {
      this.btnSkipCal.classList.remove("hidden");
    }
    this.btnMute.textContent = isMuted ? "Audio: Off" : "Audio: On";
  }
  syncState(snap, selectedTrack) {
    this.lastUnlockedSet = new Set(snap.unlockedProfiles);
    if (snap.screen === "title") {
      this.titleOverlay.classList.remove("hidden");
      this.uiRoot.classList.add("hidden");
      this.borderPulse.classList.remove("active", "storm");
      return;
    }
    this.titleOverlay.classList.add("hidden");
    this.uiRoot.classList.remove("hidden");
    this.hudShift.textContent = snap.shiftName;
    this.hudScore.textContent = snap.combo > 1 ? `${snap.score} (\xD7${snap.combo})` : `${snap.score}`;
    this.hudProgress.textContent = `${snap.neutrinosTaggedInShift} / ${snap.neutrinosNeededInShift}`;
    this.hudCatalogCount.textContent = `${snap.unlockedProfiles.length}`;
    this.hudClarityFill.style.width = `${snap.clarity}%`;
    this.hudClarityFill.classList.toggle("low", snap.clarity <= 40);
    if (snap.stormActive) {
      this.borderPulse.classList.add("storm");
      this.borderPulse.classList.remove("active");
    } else if (snap.activeTrackCount > 0) {
      this.borderPulse.classList.add("active");
      this.borderPulse.classList.remove("storm");
    } else {
      this.borderPulse.classList.remove("active", "storm");
    }
    this.trackCountPill.textContent = snap.activeTrackCount === 1 ? "1 active" : `${snap.activeTrackCount} active`;
    this.btnSlowMo.textContent = snap.slowMo ? "Slow-Mo: 0.3\xD7" : "Slow-Mo: Off";
    if (selectedTrack) {
      this.inspectorEmpty.classList.add("hidden");
      this.inspectorBody.classList.remove("hidden");
      const isUp = selectedTrack.type === "neutrino";
      this.teleDir.textContent = isUp ? "\u2191 UPWARD \xB7 THROUGH EARTH" : "\u2193 DOWNWARD \xB7 FROM SKY";
      this.teleDir.className = `dir-badge ${isUp ? "up" : "down"}`;
      this.teleZenith.textContent = `${selectedTrack.zenithDeg}\xB0`;
      this.teleZenith.className = `tele-v ${isUp ? "up" : "down"}`;
      this.teleEnergy.textContent = `${selectedTrack.energyTeV} TeV`;
      this.teleDoms.textContent = `${selectedTrack.domIndices.length} DOMs`;
      const pct = selectedTrack.isCalibration ? 100 : Math.max(0, 100 * (1 - selectedTrack.age / selectedTrack.maxLifetime));
      this.trackTimerFill.style.width = `${pct}%`;
    } else {
      this.inspectorEmpty.classList.remove("hidden");
      this.inspectorBody.classList.add("hidden");
    }
    if (snap.screen === "gameover" && !this.modalOpen) {
      this.openGameOverModal(snap);
    }
  }
  showMentor(msg) {
    if (!msg) {
      this.mentorCard.classList.add("hidden");
      return;
    }
    this.mentorCard.classList.remove("hidden");
    this.mentorCard.classList.toggle("highlight-gold", Boolean(msg.highlightGold));
    this.mentorStepBadge.textContent = msg.stepBadge;
    this.mentorTitle.textContent = msg.title;
    this.mentorBody.innerHTML = msg.bodyHtml;
    this.mentorActions.innerHTML = "";
    if (msg.actionLabel && msg.onAction) {
      const btn = document.createElement("button");
      btn.className = "btn btn-primary btn-compact";
      btn.textContent = msg.actionLabel;
      btn.addEventListener("click", () => {
        this.cb.onUiClick();
        msg.onAction?.();
      });
      this.mentorActions.appendChild(btn);
    }
  }
  showBanner(text, tone, durationSec = 2.6) {
    this.statusBanner.textContent = text;
    this.statusBanner.className = tone === "info" ? "" : tone;
    this.statusBanner.classList.remove("hidden");
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      this.statusBanner.classList.add("hidden");
    }, durationSec * 1e3);
  }
  openProfileUnlockModal(profile, isNew, nextShiftName) {
    this.modalOpen = true;
    this.cb.onPauseChange(true);
    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">${isNew ? "\u2605 New Astrophysical Profile Unlocked" : "\u2605 Cosmic Signal Confirmed"}</div>
          <h2 class="modal-title">${profile.title}</h2>
        </div>
      </div>
      <div class="profile-stats">
        <div class="profile-stat">
          <div class="profile-stat-k">Source Class</div>
          <div class="profile-stat-v">${profile.classification}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Distance</div>
          <div class="profile-stat-v">${profile.distance}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Energy Band</div>
          <div class="profile-stat-v">${profile.energyRange}</div>
        </div>
      </div>
      <p class="profile-body">${profile.summary}</p>
      <div class="profile-takeaway">
        <strong>Why Neutrinos Matter:</strong> ${profile.whyItMatters}
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
        <button id="modal-continue-btn" class="btn btn-primary">Continue to ${nextShiftName}</button>
      </div>
    `;
    this.modalBackdrop.classList.remove("hidden");
    document.getElementById("modal-continue-btn")?.addEventListener("click", () => {
      this.cb.onUiClick();
      this.closeModal();
    });
  }
  openCatalogModal(unlockedIds) {
    this.modalOpen = true;
    this.cb.onPauseChange(true);
    const cardsHtml = COSMIC_PROFILES.map((p) => {
      const unlocked = unlockedIds.has(p.id);
      return `
        <div class="catalog-item ${unlocked ? "" : "locked"}" data-profile-id="${p.id}">
          <div class="catalog-item-title">${unlocked ? p.title : "Locked Cosmic Source"}</div>
          <div class="catalog-item-meta">${unlocked ? `${p.distance} \xB7 ${p.energyRange}` : "Tag upward neutrinos to unlock"}</div>
          <div class="catalog-item-desc">${unlocked ? p.summary : "Complete more observation shifts to map this astrophysical source."}</div>
        </div>
      `;
    }).join("");
    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">South Pole Observatory Archive</div>
          <h2 class="modal-title">Astrophysical Profiles (${unlockedIds.size}/${COSMIC_PROFILES.length})</h2>
        </div>
        <button id="modal-close-btn" class="btn btn-compact">Close</button>
      </div>
      <div class="catalog-list">${cardsHtml}</div>
    `;
    this.modalBackdrop.classList.remove("hidden");
    document.getElementById("modal-close-btn")?.addEventListener("click", () => {
      this.cb.onUiClick();
      this.closeModal();
    });
    this.modalCard.querySelectorAll(".catalog-item:not(.locked)").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.getAttribute("data-profile-id");
        const prof = COSMIC_PROFILES.find((p) => p.id === id);
        if (prof) {
          this.cb.onUiClick();
          this.openSingleProfileDetail(prof, unlockedIds);
        }
      });
    });
  }
  openSingleProfileDetail(profile, unlockedIds) {
    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">Astrophysical Profile</div>
          <h2 class="modal-title">${profile.title}</h2>
        </div>
        <button id="modal-back-btn" class="btn btn-compact">Back</button>
      </div>
      <div class="profile-stats">
        <div class="profile-stat">
          <div class="profile-stat-k">Source Class</div>
          <div class="profile-stat-v">${profile.classification}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Distance</div>
          <div class="profile-stat-v">${profile.distance}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Typical Zenith</div>
          <div class="profile-stat-v">${profile.typicalZenith}</div>
        </div>
      </div>
      <p class="profile-body">${profile.summary}</p>
      <div class="profile-takeaway">
        <strong>Why Neutrinos Matter:</strong> ${profile.whyItMatters}
      </div>
    `;
    document.getElementById("modal-back-btn")?.addEventListener("click", () => {
      this.cb.onUiClick();
      this.openCatalogModal(unlockedIds);
    });
  }
  openGlossaryModal() {
    this.modalOpen = true;
    this.cb.onPauseChange(true);
    const itemsHtml = GLOSSARY_ENTRIES.map(
      (g) => `
        <div class="glossary-item">
          <div class="glossary-term">${g.term}</div>
          <div class="glossary-def">${g.plainDefinition}</div>
        </div>
      `
    ).join("");
    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">Plain-Language Physics Guide</div>
          <h2 class="modal-title">Observatory Glossary</h2>
        </div>
        <button id="modal-close-btn" class="btn btn-compact">Close</button>
      </div>
      ${itemsHtml}
    `;
    this.modalBackdrop.classList.remove("hidden");
    document.getElementById("modal-close-btn")?.addEventListener("click", () => {
      this.cb.onUiClick();
      this.closeModal();
    });
  }
  openGameOverModal(snap) {
    this.modalOpen = true;
    this.modalCard.innerHTML = `
      <div class="modal-head">
        <div>
          <div class="modal-kicker">Signal Clarity Depleted</div>
          <h2 class="modal-title">Observation Shift Interrupted</h2>
        </div>
      </div>
      <p class="profile-body">
        Too much atmospheric muon interference or missed cosmic tracks degraded the array\u2019s signal-to-noise ratio. Remember: <strong>Downward (\u2193, Zenith &lt; 90\xB0) = Filter Muon</strong>, and <strong>Upward (\u2191, Zenith &gt; 90\xB0) = Tag Neutrino</strong>!
      </p>
      <div class="profile-stats">
        <div class="profile-stat">
          <div class="profile-stat-k">Final Score</div>
          <div class="profile-stat-v">${snap.score}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Neutrinos Logged</div>
          <div class="profile-stat-v">${snap.totalNeutrinosTagged}</div>
        </div>
        <div class="profile-stat">
          <div class="profile-stat-k">Muons Filtered</div>
          <div class="profile-stat-v">${snap.totalMuonsFiltered}</div>
        </div>
      </div>
      <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
        <button id="modal-retry-btn" class="btn btn-primary">Retry Shift</button>
      </div>
    `;
    this.modalBackdrop.classList.remove("hidden");
    document.getElementById("modal-retry-btn")?.addEventListener("click", () => {
      this.cb.onUiClick();
      this.closeModal();
      this.cb.onRetry();
    });
  }
  closeModal() {
    if (!this.modalOpen) return;
    this.modalOpen = false;
    this.modalBackdrop.classList.add("hidden");
    this.cb.onPauseChange(false);
  }
};

// src/main.ts
var SAVE_KEY = "antarctic_neutrino_save_v1";
var DEFAULT_SAVE = {
  schemaVersion: 1,
  highScore: 0,
  bestShift: 1,
  calibrationDone: false,
  unlockedProfiles: []
};
async function boot() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) throw new Error("Missing #game-canvas");
  const audio = new ObservatoryAudio();
  const scene3d = new IceArrayScene(canvas);
  let hud;
  const sim = new ObservatorySimulation(scene3d.domNodes, {
    onSfx: (key) => audio.play(key),
    onBanner: (text, tone, dur) => hud.showBanner(text, tone, dur),
    onMentorChange: (msg) => hud.showMentor(msg),
    onProfileUnlocked: (profile, isNew, nextShiftName) => hud.openProfileUnlockModal(profile, isNew, nextShiftName),
    onSaveCheckpoint: (save) => {
      void saveState(SAVE_KEY, save);
    },
    onStateChange: () => syncAll()
  });
  hud = new HudController({
    onStart: (skipCalibration) => {
      audio.unlockAndStartBgm();
      scene3d.setAutoRotate(false);
      sim.startNewSession(skipCalibration);
      syncAll();
    },
    onClassify: (choice) => {
      audio.unlockAndStartBgm();
      sim.classifySelected(choice);
      syncAll();
    },
    onToggleSlowMo: () => {
      sim.toggleSlowMo();
      syncAll();
    },
    onNextTrack: () => {
      sim.selectNextTrack();
      syncAll();
    },
    onResetCamera: () => scene3d.resetCamera(),
    onToggleMute: () => audio.toggleMute(),
    onRetry: () => {
      sim.retryCurrentShift();
      syncAll();
    },
    onPauseChange: (paused) => {
      if (sim.screen === "playing") {
        sim.paused = paused;
      }
    },
    onUiClick: () => {
      audio.unlockAndStartBgm();
      audio.play("ui_click");
    }
  });
  scene3d.setCallbacks({
    onUserOrbit: () => {
      if (sim.screen === "playing") {
        sim.notifyUserOrbited();
      }
    },
    onTrackClick: (trackId) => {
      audio.unlockAndStartBgm();
      if (sim.screen === "playing" && !sim.paused) {
        sim.selectTrack(trackId);
        syncAll();
      }
    }
  });
  function syncAll() {
    const snap = sim.getSnapshot(scene3d.getOrbitAngle());
    const sel = sim.activeTracks.find((t) => t.id === sim.selectedTrackId) ?? null;
    hud.syncState(snap, sel);
    if (window.game) {
      window.game.state = snap;
    }
  }
  window.game = {
    state: sim.getSnapshot(0),
    sim(seconds) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
        scene3d.updateVisuals(dt, sim.activeTracks, sim.selectedTrackId, sim.stormActive);
      }
      syncAll();
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    startGame(skipCalibration = false) {
      scene3d.setAutoRotate(false);
      sim.startNewSession(skipCalibration);
      syncAll();
    },
    selectFirstTrack() {
      if (sim.activeTracks.length === 0) return null;
      sim.selectTrack(sim.activeTracks[0].id);
      syncAll();
      return sim.activeTracks[0].id;
    },
    classifySelected(choice) {
      const res = sim.classifySelected(choice);
      syncAll();
      return res;
    },
    openCatalog() {
      hud.openCatalogModal(sim.unlockedProfiles);
    },
    closeModal() {
      hud.closeModal();
    }
  };
  window.addEventListener("keydown", (e) => {
    if (sim.screen !== "playing" || sim.paused) return;
    if (e.code === "KeyF") {
      e.preventDefault();
      sim.classifySelected("muon");
      syncAll();
    } else if (e.code === "KeyT") {
      e.preventDefault();
      sim.classifySelected("neutrino");
      syncAll();
    } else if (e.code === "Space") {
      e.preventDefault();
      sim.toggleSlowMo();
      syncAll();
    } else if (e.code === "Tab") {
      e.preventDefault();
      sim.selectNextTrack();
      syncAll();
    } else if (e.code === "KeyR") {
      scene3d.resetCamera();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      audio.suspend();
    } else {
      audio.resume();
    }
  });
  const [saved] = await Promise.all([
    loadState(SAVE_KEY, DEFAULT_SAVE),
    audio.init(),
    scene3d.loadAssetsAndWarmup(),
    document.fonts?.ready ?? Promise.resolve()
  ]);
  sim.hydrateSave({ ...DEFAULT_SAVE, ...saved });
  registerAutoSave(() => sim.buildSave(), { intervalMs: 12e3, key: SAVE_KEY });
  hud.setReady(sim.calibrationDone, audio.isMuted());
  syncAll();
  const timer = new THREE4.Timer();
  let hudTickAccum = 0;
  function animate(time) {
    requestAnimationFrame(animate);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    sim.step(dt);
    scene3d.updateVisuals(dt, sim.activeTracks, sim.selectedTrackId, sim.stormActive);
    scene3d.render();
    hudTickAccum += dt;
    if (hudTickAccum >= 0.066) {
      hudTickAccum = 0;
      syncAll();
    }
  }
  requestAnimationFrame(animate);
}
void boot();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vc3JjL21haW4udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmUvSWNlQXJyYXlTY2VuZS50cyIsICIuLi9zcmMvc2hhZGVyV2FybXVwLnRzIiwgIi4uL3NyYy9nYW1lL1NpbXVsYXRpb24udHMiLCAiLi4vc3JjL2RhdGEvcHJvZmlsZXMudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImltcG9ydCAqIGFzIFRIUkVFIGZyb20gJ3RocmVlJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBPYnNlcnZhdG9yeUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBJY2VBcnJheVNjZW5lIH0gZnJvbSAnLi9zY2VuZS9JY2VBcnJheVNjZW5lJztcbmltcG9ydCB7IE9ic2VydmF0b3J5U2ltdWxhdGlvbiB9IGZyb20gJy4vZ2FtZS9TaW11bGF0aW9uJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdhbnRhcmN0aWNfbmV1dHJpbm9fc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFNoaWZ0OiAxLFxuICBjYWxpYnJhdGlvbkRvbmU6IGZhbHNlLFxuICB1bmxvY2tlZFByb2ZpbGVzOiBbXSxcbn07XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICBpZiAoIWNhbnZhcykgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNnYW1lLWNhbnZhcycpO1xuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IE9ic2VydmF0b3J5QXVkaW8oKTtcbiAgY29uc3Qgc2NlbmUzZCA9IG5ldyBJY2VBcnJheVNjZW5lKGNhbnZhcyk7XG5cbiAgbGV0IGh1ZCE6IEh1ZENvbnRyb2xsZXI7XG4gIGNvbnN0IHNpbSA9IG5ldyBPYnNlcnZhdG9yeVNpbXVsYXRpb24oc2NlbmUzZC5kb21Ob2Rlcywge1xuICAgIG9uU2Z4OiAoa2V5KSA9PiBhdWRpby5wbGF5KGtleSksXG4gICAgb25CYW5uZXI6ICh0ZXh0LCB0b25lLCBkdXIpID0+IGh1ZC5zaG93QmFubmVyKHRleHQsIHRvbmUsIGR1ciksXG4gICAgb25NZW50b3JDaGFuZ2U6IChtc2cpID0+IGh1ZC5zaG93TWVudG9yKG1zZyksXG4gICAgb25Qcm9maWxlVW5sb2NrZWQ6IChwcm9maWxlLCBpc05ldywgbmV4dFNoaWZ0TmFtZSkgPT5cbiAgICAgIGh1ZC5vcGVuUHJvZmlsZVVubG9ja01vZGFsKHByb2ZpbGUsIGlzTmV3LCBuZXh0U2hpZnROYW1lKSxcbiAgICBvblNhdmVDaGVja3BvaW50OiAoc2F2ZSkgPT4ge1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHNhdmUpO1xuICAgIH0sXG4gICAgb25TdGF0ZUNoYW5nZTogKCkgPT4gc3luY0FsbCgpLFxuICB9KTtcblxuICBodWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgb25TdGFydDogKHNraXBDYWxpYnJhdGlvbikgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNjZW5lM2Quc2V0QXV0b1JvdGF0ZShmYWxzZSk7XG4gICAgICBzaW0uc3RhcnROZXdTZXNzaW9uKHNraXBDYWxpYnJhdGlvbik7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBvbkNsYXNzaWZ5OiAoY2hvaWNlKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc2ltLmNsYXNzaWZ5U2VsZWN0ZWQoY2hvaWNlKTtcbiAgICAgIHN5bmNBbGwoKTtcbiAgICB9LFxuICAgIG9uVG9nZ2xlU2xvd01vOiAoKSA9PiB7XG4gICAgICBzaW0udG9nZ2xlU2xvd01vKCk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBvbk5leHRUcmFjazogKCkgPT4ge1xuICAgICAgc2ltLnNlbGVjdE5leHRUcmFjaygpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gICAgb25SZXNldENhbWVyYTogKCkgPT4gc2NlbmUzZC5yZXNldENhbWVyYSgpLFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYXVkaW8udG9nZ2xlTXV0ZSgpLFxuICAgIG9uUmV0cnk6ICgpID0+IHtcbiAgICAgIHNpbS5yZXRyeUN1cnJlbnRTaGlmdCgpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gICAgb25QYXVzZUNoYW5nZTogKHBhdXNlZCkgPT4ge1xuICAgICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBzaW0ucGF1c2VkID0gcGF1c2VkO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25VaUNsaWNrOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICB9LFxuICB9KTtcblxuICBzY2VuZTNkLnNldENhbGxiYWNrcyh7XG4gICAgb25Vc2VyT3JiaXQ6ICgpID0+IHtcbiAgICAgIGlmIChzaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgc2ltLm5vdGlmeVVzZXJPcmJpdGVkKCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBvblRyYWNrQ2xpY2s6ICh0cmFja0lkKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc2ltLnBhdXNlZCkge1xuICAgICAgICBzaW0uc2VsZWN0VHJhY2sodHJhY2tJZCk7XG4gICAgICAgIHN5bmNBbGwoKTtcbiAgICAgIH1cbiAgICB9LFxuICB9KTtcblxuICBmdW5jdGlvbiBzeW5jQWxsKCk6IHZvaWQge1xuICAgIGNvbnN0IHNuYXAgPSBzaW0uZ2V0U25hcHNob3Qoc2NlbmUzZC5nZXRPcmJpdEFuZ2xlKCkpO1xuICAgIGNvbnN0IHNlbCA9IHNpbS5hY3RpdmVUcmFja3MuZmluZCgodCkgPT4gdC5pZCA9PT0gc2ltLnNlbGVjdGVkVHJhY2tJZCkgPz8gbnVsbDtcbiAgICBodWQuc3luY1N0YXRlKHNuYXAsIHNlbCk7XG4gICAgaWYgKHdpbmRvdy5nYW1lKSB7XG4gICAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHNuYXA7XG4gICAgfVxuICB9XG5cbiAgLy8gUmVnaXN0ZXIgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgZGVidWdnaW5nXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiBzaW0uZ2V0U25hcHNob3QoMCksXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgICBzY2VuZTNkLnVwZGF0ZVZpc3VhbHMoZHQsIHNpbS5hY3RpdmVUcmFja3MsIHNpbS5zZWxlY3RlZFRyYWNrSWQsIHNpbS5zdG9ybUFjdGl2ZSk7XG4gICAgICB9XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNpbS5wYXVzZWQgPSB0cnVlO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgc2ltLnBhdXNlZCA9IGZhbHNlO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKHNraXBDYWxpYnJhdGlvbiA9IGZhbHNlKSB7XG4gICAgICBzY2VuZTNkLnNldEF1dG9Sb3RhdGUoZmFsc2UpO1xuICAgICAgc2ltLnN0YXJ0TmV3U2Vzc2lvbihza2lwQ2FsaWJyYXRpb24pO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0sXG4gICAgc2VsZWN0Rmlyc3RUcmFjaygpIHtcbiAgICAgIGlmIChzaW0uYWN0aXZlVHJhY2tzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIG51bGw7XG4gICAgICBzaW0uc2VsZWN0VHJhY2soc2ltLmFjdGl2ZVRyYWNrc1swXS5pZCk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgICByZXR1cm4gc2ltLmFjdGl2ZVRyYWNrc1swXS5pZDtcbiAgICB9LFxuICAgIGNsYXNzaWZ5U2VsZWN0ZWQoY2hvaWNlKSB7XG4gICAgICBjb25zdCByZXMgPSBzaW0uY2xhc3NpZnlTZWxlY3RlZChjaG9pY2UpO1xuICAgICAgc3luY0FsbCgpO1xuICAgICAgcmV0dXJuIHJlcztcbiAgICB9LFxuICAgIG9wZW5DYXRhbG9nKCkge1xuICAgICAgaHVkLm9wZW5DYXRhbG9nTW9kYWwoc2ltLnVubG9ja2VkUHJvZmlsZXMpO1xuICAgIH0sXG4gICAgY2xvc2VNb2RhbCgpIHtcbiAgICAgIGh1ZC5jbG9zZU1vZGFsKCk7XG4gICAgfSxcbiAgfTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgZm9yIGRlc2t0b3AgYWNjZXNzaWJpbGl0eVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgaWYgKHNpbS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzaW0ucGF1c2VkKSByZXR1cm47XG4gICAgaWYgKGUuY29kZSA9PT0gJ0tleUYnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzaW0uY2xhc3NpZnlTZWxlY3RlZCgnbXVvbicpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5VCcpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNpbS5jbGFzc2lmeVNlbGVjdGVkKCduZXV0cmlubycpO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzaW0udG9nZ2xlU2xvd01vKCk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdUYWInKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzaW0uc2VsZWN0TmV4dFRyYWNrKCk7XG4gICAgICBzeW5jQWxsKCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlSJykge1xuICAgICAgc2NlbmUzZC5yZXNldENhbWVyYSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gUGF1c2UgJiBzdXNwZW5kIGF1ZGlvIGNsZWFubHkgb24gYmFja2dyb3VuZCB0YWJcbiAgZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigndmlzaWJpbGl0eWNoYW5nZScsICgpID0+IHtcbiAgICBpZiAoZG9jdW1lbnQuaGlkZGVuKSB7XG4gICAgICBhdWRpby5zdXNwZW5kKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGF1ZGlvLnJlc3VtZSgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gTG9hZCBzYXZlZCBwcm9ncmVzcywgYXVkaW8sIDNEIEdMQiBhc3NldHMsIGFuZCB3YXJtIHVwIHNoYWRlcnMgaW4gcGFyYWxsZWxcbiAgY29uc3QgW3NhdmVkXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBsb2FkU3RhdGU8U2F2ZURhdGE+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpLFxuICAgIGF1ZGlvLmluaXQoKSxcbiAgICBzY2VuZTNkLmxvYWRBc3NldHNBbmRXYXJtdXAoKSxcbiAgICBkb2N1bWVudC5mb250cz8ucmVhZHkgPz8gUHJvbWlzZS5yZXNvbHZlKCksXG4gIF0pO1xuXG4gIHNpbS5oeWRyYXRlU2F2ZSh7IC4uLkRFRkFVTFRfU0FWRSwgLi4uc2F2ZWQgfSk7XG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gc2ltLmJ1aWxkU2F2ZSgpLCB7IGludGVydmFsTXM6IDEyMDAwLCBrZXk6IFNBVkVfS0VZIH0pO1xuXG4gIGh1ZC5zZXRSZWFkeShzaW0uY2FsaWJyYXRpb25Eb25lLCBhdWRpby5pc011dGVkKCkpO1xuICBzeW5jQWxsKCk7XG5cbiAgLy8gTWFpbiByZW5kZXIgJiBzaW11bGF0aW9uIGxvb3Agd2l0aCBUSFJFRS5UaW1lclxuICBjb25zdCB0aW1lciA9IG5ldyBUSFJFRS5UaW1lcigpO1xuICBsZXQgaHVkVGlja0FjY3VtID0gMDtcblxuICBmdW5jdGlvbiBhbmltYXRlKHRpbWU6IG51bWJlcik6IHZvaWQge1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShhbmltYXRlKTtcbiAgICB0aW1lci51cGRhdGUodGltZSk7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbih0aW1lci5nZXREZWx0YSgpLCAwLjA1KTtcblxuICAgIHNpbS5zdGVwKGR0KTtcbiAgICBzY2VuZTNkLnVwZGF0ZVZpc3VhbHMoZHQsIHNpbS5hY3RpdmVUcmFja3MsIHNpbS5zZWxlY3RlZFRyYWNrSWQsIHNpbS5zdG9ybUFjdGl2ZSk7XG4gICAgc2NlbmUzZC5yZW5kZXIoKTtcblxuICAgIC8vIFVwZGF0ZSBsaXZlIHRpbWVyIGJhciBhdCB+MTUgSHogZHVyaW5nIGdhbWVwbGF5IHdpdGhvdXQgRE9NIHRocmFzaGluZ1xuICAgIGh1ZFRpY2tBY2N1bSArPSBkdDtcbiAgICBpZiAoaHVkVGlja0FjY3VtID49IDAuMDY2KSB7XG4gICAgICBodWRUaWNrQWNjdW0gPSAwO1xuICAgICAgc3luY0FsbCgpO1xuICAgIH1cbiAgfVxuXG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShhbmltYXRlKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjaGVyZW5rb3ZfdXAnXG4gIHwgJ2NoZXJlbmtvdl9kb3duJ1xuICB8ICdzZWxlY3QnXG4gIHwgJ2ZpbHRlcl9vaydcbiAgfCAnbmV1dHJpbm9fbG9jaydcbiAgfCAnZXJyb3InXG4gIHwgJ3N0b3JtJ1xuICB8ICd1bmxvY2snXG4gIHwgJ3VpX2NsaWNrJztcblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5QXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC40MixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnYW50YXJjdGljX25ldXRyaW5vX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2RlZXBfaWNlX2FtYmllbmNlLm1wMycsXG4gICAgICBjaGVyZW5rb3ZfdXA6ICdhc3NldHMvYXVkaW8vc2Z4X2NoZXJlbmtvdl91cC53YXYnLFxuICAgICAgY2hlcmVua292X2Rvd246ICdhc3NldHMvYXVkaW8vc2Z4X2NoZXJlbmtvdl9kb3duLndhdicsXG4gICAgICBzZWxlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X3NlbGVjdC53YXYnLFxuICAgICAgZmlsdGVyX29rOiAnYXNzZXRzL2F1ZGlvL3NmeF9maWx0ZXJfb2sud2F2JyxcbiAgICAgIG5ldXRyaW5vX2xvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X25ldXRyaW5vX2xvY2sud2F2JyxcbiAgICAgIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxuICAgICAgc3Rvcm06ICdhc3NldHMvYXVkaW8vc2Z4X3N0b3JtLndhdicsXG4gICAgICB1bmxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VubG9jay53YXYnLFxuICAgICAgdWlfY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG4gICAgfSk7XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLm1nci51bmxvY2soKS50aGVuKCgpID0+IHtcbiAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmIHRoaXMubG9hZGVkKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjQyLCBmYWRlTXM6IDEyMDAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCByYXRlID0gMS4wKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCB7XG4gICAgICB2b2x1bWU6IGtleSA9PT0gJ3VpX2NsaWNrJyA/IDAuNTUgOiAwLjc4LFxuICAgICAgcmF0ZSxcbiAgICAgIGppdHRlcjogMC4wNCxcbiAgICB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHN1c3BlbmQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWdyLmNvbnRleHQgJiYgdGhpcy5tZ3IuY29udGV4dC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICB2b2lkIHRoaXMubWdyLmNvbnRleHQuc3VzcGVuZCgpO1xuICAgIH1cbiAgfVxuXG4gIHJlc3VtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tZ3IuY29udGV4dCAmJiB0aGlzLm1nci5jb250ZXh0LnN0YXRlID09PSAnc3VzcGVuZGVkJyAmJiAhdGhpcy5tZ3IuaXNNdXRlZCgpKSB7XG4gICAgICB2b2lkIHRoaXMubWdyLmNvbnRleHQucmVzdW1lKCk7XG4gICAgfVxuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBPcmJpdENvbnRyb2xzIH0gZnJvbSAndGhyZWUvYWRkb25zL2NvbnRyb2xzL09yYml0Q29udHJvbHMuanMnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgRWZmZWN0Q29tcG9zZXIgfSBmcm9tICd0aHJlZS9hZGRvbnMvcG9zdHByb2Nlc3NpbmcvRWZmZWN0Q29tcG9zZXIuanMnO1xuaW1wb3J0IHsgUmVuZGVyUGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9SZW5kZXJQYXNzLmpzJztcbmltcG9ydCB7IFVucmVhbEJsb29tUGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9VbnJlYWxCbG9vbVBhc3MuanMnO1xuaW1wb3J0IHsgT3V0cHV0UGFzcyB9IGZyb20gJ3RocmVlL2FkZG9ucy9wb3N0cHJvY2Vzc2luZy9PdXRwdXRQYXNzLmpzJztcbmltcG9ydCB0eXBlIHsgUGFydGljbGVFdmVudCB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IHdhcm11cFNoYWRlcnMgfSBmcm9tICcuLi9zaGFkZXJXYXJtdXAnO1xuXG5leHBvcnQgaW50ZXJmYWNlIERvbU5vZGUge1xuICBpbmRleDogbnVtYmVyO1xuICBwb3NpdGlvbjogVEhSRUUuVmVjdG9yMztcbiAgc3RyaW5nSW5kZXg6IG51bWJlcjtcbiAgbGV2ZWxJbmRleDogbnVtYmVyO1xuICBiYXNlQ29sb3I6IFRIUkVFLkNvbG9yO1xufVxuXG5pbnRlcmZhY2UgUG9vbGVkVHJhY2tWaXN1YWwge1xuICBncm91cDogVEhSRUUuR3JvdXA7XG4gIGJlYW06IFRIUkVFLk1lc2g7XG4gIGJlYW1NYXQ6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICB3YXZlSGVhZDogVEhSRUUuTWVzaDtcbiAgd2F2ZUhlYWRNYXQ6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBjaGVyZW5rb3ZDb25lOiBUSFJFRS5NZXNoO1xuICBjaGVyZW5rb3ZDb25lTWF0OiBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgc2VsZWN0UmluZzogVEhSRUUuTWVzaDtcbiAgc2VsZWN0UmluZ01hdDogVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWw7XG4gIGhpdE1lc2g6IFRIUkVFLk1lc2g7XG4gIGNoZXZyb25zOiBUSFJFRS5NZXNoW107XG4gIGNoZXZyb25NYXQ6IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsO1xuICBhc3NpZ25lZFRyYWNrSWQ6IG51bWJlciB8IG51bGw7XG59XG5cbmNvbnN0IEdSSURfTiA9IDY7XG5jb25zdCBMRVZFTFNfWSA9IDEwO1xuY29uc3QgQ1VCRV9IQUxGID0gNC42O1xuY29uc3QgUE9PTF9TSVpFID0gNjtcblxuY29uc3QgVVBfVkVDID0gbmV3IFRIUkVFLlZlY3RvcjMoMCwgMSwgMCk7XG5cbmV4cG9ydCBjbGFzcyBJY2VBcnJheVNjZW5lIHtcbiAgcHVibGljIHJlYWRvbmx5IHJlbmRlcmVyOiBUSFJFRS5XZWJHTFJlbmRlcmVyO1xuICBwdWJsaWMgcmVhZG9ubHkgc2NlbmU6IFRIUkVFLlNjZW5lO1xuICBwdWJsaWMgcmVhZG9ubHkgY2FtZXJhOiBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYTtcbiAgcHVibGljIHJlYWRvbmx5IGNvbnRyb2xzOiBPcmJpdENvbnRyb2xzO1xuICBwdWJsaWMgcmVhZG9ubHkgY29tcG9zZXI6IEVmZmVjdENvbXBvc2VyO1xuICBwdWJsaWMgcmVhZG9ubHkgZG9tTm9kZXM6IERvbU5vZGVbXSA9IFtdO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBibG9vbVBhc3M6IFVucmVhbEJsb29tUGFzcztcbiAgcHJpdmF0ZSByZWFkb25seSBkb21JbnN0YW5jZWRNZXNoOiBUSFJFRS5JbnN0YW5jZWRNZXNoO1xuICBwcml2YXRlIHJlYWRvbmx5IHBtdEluc3RhbmNlZE1lc2g6IFRIUkVFLkluc3RhbmNlZE1lc2g7XG4gIHByaXZhdGUgcmVhZG9ubHkgdHJhY2tQb29sOiBQb29sZWRUcmFja1Zpc3VhbFtdID0gW107XG4gIHByaXZhdGUgcmVhZG9ubHkgc2FwcGhpcmVIaWdobGlnaHQ6IFRIUkVFLk1lc2g7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2FwcGhpcmVIaWdobGlnaHRNYXQ6IFRIUkVFLlNoYWRlck1hdGVyaWFsO1xuICBwcml2YXRlIHJlYWRvbmx5IGF1cm9yYU1hdDogVEhSRUUuU2hhZGVyTWF0ZXJpYWw7XG4gIHByaXZhdGUgcmVhZG9ubHkgaWNlU2hlbGxNYXQ6IFRIUkVFLlNoYWRlck1hdGVyaWFsO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0b3JtUG9pbnRzOiBUSFJFRS5Qb2ludHM7XG4gIHByaXZhdGUgcmVhZG9ubHkgc3Rvcm1NYXQ6IFRIUkVFLlBvaW50c01hdGVyaWFsO1xuICBwcml2YXRlIHJlYWRvbmx5IHN0b3JtUG9zaXRpb25zOiBGbG9hdDMyQXJyYXk7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmF5Y2FzdGVyID0gbmV3IFRIUkVFLlJheWNhc3RlcigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHBvaW50ZXJOZGMgPSBuZXcgVEhSRUUuVmVjdG9yMigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRlbXBDb2xvciA9IG5ldyBUSFJFRS5Db2xvcigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRlbXBNYXRyaXggPSBuZXcgVEhSRUUuTWF0cml4NCgpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRlbXBQb3MgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRlbXBRdWF0ID0gbmV3IFRIUkVFLlF1YXRlcm5pb24oKTtcbiAgcHJpdmF0ZSByZWFkb25seSB0ZW1wU2NhbGUgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRlbXBEaXIgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuICBwcml2YXRlIHJlYWRvbmx5IHRlbXBNaWQgPSBuZXcgVEhSRUUuVmVjdG9yMygpO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgbG9hZGVkVGV4dHVyZXM6IFRIUkVFLlRleHR1cmVbXSA9IFtdO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHN0b3JtSW50ZW5zaXR5ID0gMDtcbiAgcHJpdmF0ZSBhdXRvUm90YXRlVGl0bGUgPSB0cnVlO1xuICBwcml2YXRlIHBvaW50ZXJEb3duUG9zID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgdXNlckhhc09yYml0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBvblVzZXJPcmJpdENhbGxiYWNrOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBvblRyYWNrQ2xpY2tDYWxsYmFjazogKCh0cmFja0lkOiBudW1iZXIpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZGlzcG9zZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG5cbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFRIUkVFLldlYkdMUmVuZGVyZXIoe1xuICAgICAgY2FudmFzLFxuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gICAgfSk7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMS41KTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oZHByKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNldFNpemUod2luZG93LmlubmVyV2lkdGgsIHdpbmRvdy5pbm5lckhlaWdodCwgZmFsc2UpO1xuICAgIHRoaXMucmVuZGVyZXIub3V0cHV0Q29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xuICAgIHRoaXMucmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BQ0VTRmlsbWljVG9uZU1hcHBpbmc7XG4gICAgdGhpcy5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMS4wODtcbiAgICB0aGlzLnJlbmRlcmVyLnNoYWRvd01hcC5lbmFibGVkID0gdHJ1ZTtcbiAgICB0aGlzLnJlbmRlcmVyLnNoYWRvd01hcC50eXBlID0gVEhSRUUuUENGU2hhZG93TWFwO1xuXG4gICAgdGhpcy5zY2VuZSA9IG5ldyBUSFJFRS5TY2VuZSgpO1xuICAgIHRoaXMuc2NlbmUuYmFja2dyb3VuZCA9IG5ldyBUSFJFRS5Db2xvcignIzA0MGQxZScpO1xuICAgIHRoaXMuc2NlbmUuZm9nID0gbmV3IFRIUkVFLkZvZ0V4cDIoJyMwNTE0MmQnLCAwLjAxNyk7XG5cbiAgICB0aGlzLmNhbWVyYSA9IG5ldyBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYShcbiAgICAgIDQ2LFxuICAgICAgd2luZG93LmlubmVyV2lkdGggLyBNYXRoLm1heCh3aW5kb3cuaW5uZXJIZWlnaHQsIDEpLFxuICAgICAgMC4yLFxuICAgICAgMTYwXG4gICAgKTtcbiAgICB0aGlzLmNhbWVyYS5wb3NpdGlvbi5zZXQoMTYuMiwgNi44LCAxNy4yKTtcblxuICAgIHRoaXMuY29udHJvbHMgPSBuZXcgT3JiaXRDb250cm9scyh0aGlzLmNhbWVyYSwgY2FudmFzKTtcbiAgICB0aGlzLmNvbnRyb2xzLmVuYWJsZURhbXBpbmcgPSB0cnVlO1xuICAgIHRoaXMuY29udHJvbHMuZGFtcGluZ0ZhY3RvciA9IDAuMDY1O1xuICAgIHRoaXMuY29udHJvbHMuZW5hYmxlUGFuID0gZmFsc2U7XG4gICAgdGhpcy5jb250cm9scy5taW5EaXN0YW5jZSA9IDEyLjA7XG4gICAgdGhpcy5jb250cm9scy5tYXhEaXN0YW5jZSA9IDMwLjA7XG4gICAgdGhpcy5jb250cm9scy5taW5Qb2xhckFuZ2xlID0gTWF0aC5QSSAqIDAuMTQ7XG4gICAgdGhpcy5jb250cm9scy5tYXhQb2xhckFuZ2xlID0gTWF0aC5QSSAqIDAuODY7XG4gICAgdGhpcy5jb250cm9scy50YXJnZXQuc2V0KDAsIDEuMCwgMCk7XG4gICAgdGhpcy5jb250cm9scy5hZGRFdmVudExpc3RlbmVyKCdzdGFydCcsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy51c2VySGFzT3JiaXRlZCkge1xuICAgICAgICB0aGlzLnVzZXJIYXNPcmJpdGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5vblVzZXJPcmJpdENhbGxiYWNrPy4oKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFBvc3QtcHJvY2Vzc2luZyBwaXBlbGluZSAoc2luZ2xlIHBpcGVsaW5lIGFjcm9zcyBhbGwgcmVuZGVyZXJzKVxuICAgIHRoaXMuY29tcG9zZXIgPSBuZXcgRWZmZWN0Q29tcG9zZXIodGhpcy5yZW5kZXJlcik7XG4gICAgdGhpcy5jb21wb3Nlci5hZGRQYXNzKG5ldyBSZW5kZXJQYXNzKHRoaXMuc2NlbmUsIHRoaXMuY2FtZXJhKSk7XG4gICAgdGhpcy5ibG9vbVBhc3MgPSBuZXcgVW5yZWFsQmxvb21QYXNzKFxuICAgICAgbmV3IFRIUkVFLlZlY3RvcjIoXG4gICAgICAgIE1hdGgubWF4KDEsIE1hdGguZmxvb3Iod2luZG93LmlubmVyV2lkdGggKiAwLjUpKSxcbiAgICAgICAgTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjUpKVxuICAgICAgKSxcbiAgICAgIDAuMzQsIC8vIHN0cmVuZ3RoXG4gICAgICAwLjQyLCAvLyByYWRpdXNcbiAgICAgIDAuODYgLy8gdGhyZXNob2xkXG4gICAgKTtcbiAgICB0aGlzLmNvbXBvc2VyLmFkZFBhc3ModGhpcy5ibG9vbVBhc3MpO1xuICAgIHRoaXMuY29tcG9zZXIuYWRkUGFzcyhuZXcgT3V0cHV0UGFzcygpKTtcblxuICAgIC8vIDMtcG9pbnQgYmFsYW5jZWQgcG9sYXIgbGlnaHRpbmcgKGNvbnN0YW50IGxpZ2h0IGNvdW50ISlcbiAgICBjb25zdCBoZW1pTGlnaHQgPSBuZXcgVEhSRUUuSGVtaXNwaGVyZUxpZ2h0KCcjNzhjNmZmJywgJyMwYjIxNDcnLCAxLjQ1KTtcbiAgICB0aGlzLnNjZW5lLmFkZChoZW1pTGlnaHQpO1xuXG4gICAgY29uc3Qga2V5TGlnaHQgPSBuZXcgVEhSRUUuRGlyZWN0aW9uYWxMaWdodCgnI2JmZTZmZicsIDIuMik7XG4gICAga2V5TGlnaHQucG9zaXRpb24uc2V0KDEyLCAyMCwgMTApO1xuICAgIGtleUxpZ2h0LmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgIGtleUxpZ2h0LnNoYWRvdy5tYXBTaXplLnNldCgxMDI0LCAxMDI0KTtcbiAgICBrZXlMaWdodC5zaGFkb3cuY2FtZXJhLm5lYXIgPSAyO1xuICAgIGtleUxpZ2h0LnNoYWRvdy5jYW1lcmEuZmFyID0gNDg7XG4gICAgY29uc3QgcyA9IDE0O1xuICAgIGtleUxpZ2h0LnNoYWRvdy5jYW1lcmEubGVmdCA9IC1zO1xuICAgIGtleUxpZ2h0LnNoYWRvdy5jYW1lcmEucmlnaHQgPSBzO1xuICAgIGtleUxpZ2h0LnNoYWRvdy5jYW1lcmEudG9wID0gcztcbiAgICBrZXlMaWdodC5zaGFkb3cuY2FtZXJhLmJvdHRvbSA9IC1zO1xuICAgIHRoaXMuc2NlbmUuYWRkKGtleUxpZ2h0KTtcblxuICAgIGNvbnN0IHJpbUxpZ2h0ID0gbmV3IFRIUkVFLkRpcmVjdGlvbmFsTGlnaHQoJyNmZmNmNjYnLCAwLjg1KTtcbiAgICByaW1MaWdodC5wb3NpdGlvbi5zZXQoLTE0LCAtOCwgLTEyKTtcbiAgICByaW1MaWdodC5jYXN0U2hhZG93ID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQocmltTGlnaHQpO1xuXG4gICAgLy8gU2t5IGRvbWUgJiBhdXJvcmEgY3VydGFpblxuICAgIHRoaXMuYnVpbGRTa3lEb21lKCk7XG4gICAgdGhpcy5hdXJvcmFNYXQgPSB0aGlzLmJ1aWxkQXVyb3JhUmliYm9ucygpO1xuXG4gICAgLy8gSWNlIHN1cmZhY2Ugc2hlbGYgJiBkZWVwIGJlZHJvY2sgZ2xvd1xuICAgIHRoaXMuYnVpbGRTdXJmYWNlQW5kQmVkcm9jaygpO1xuXG4gICAgLy8gRGVlcCBzYXBwaGlyZSBjcnlzdGFsIGljZSBjdWJlIHNoZWxsICYgZnJhbWVcbiAgICB0aGlzLmljZVNoZWxsTWF0ID0gdGhpcy5idWlsZEljZUN1YmVTaGVsbCgpO1xuXG4gICAgLy8gMzYgdmVydGljYWwgc2Vuc29yIHN0cmluZ3MgJiAzNjAgRE9NIG9wdGljYWwgc3BoZXJlcyAoSW5zdGFuY2VkTWVzaClcbiAgICBjb25zdCB7IGRvbU1lc2gsIHBtdE1lc2ggfSA9IHRoaXMuYnVpbGRTZW5zb3JBcnJheSgpO1xuICAgIHRoaXMuZG9tSW5zdGFuY2VkTWVzaCA9IGRvbU1lc2g7XG4gICAgdGhpcy5wbXRJbnN0YW5jZWRNZXNoID0gcG10TWVzaDtcblxuICAgIC8vIFNvZnQgc2FwcGhpcmUgYWN0aXZlLXJlZ2lvbiBoaWdobGlnaHQgY3lsaW5kZXJcbiAgICBjb25zdCBoaWdobGlnaHQgPSB0aGlzLmJ1aWxkU2FwcGhpcmVSZWdpb25IaWdobGlnaHQoKTtcbiAgICB0aGlzLnNhcHBoaXJlSGlnaGxpZ2h0ID0gaGlnaGxpZ2h0Lm1lc2g7XG4gICAgdGhpcy5zYXBwaGlyZUhpZ2hsaWdodE1hdCA9IGhpZ2hsaWdodC5tYXQ7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zYXBwaGlyZUhpZ2hsaWdodCk7XG5cbiAgICAvLyBQb29sZWQgcGFydGljbGUgdHJhY2sgdmlzdWFsc1xuICAgIHRoaXMuYnVpbGRUcmFja1Bvb2woKTtcblxuICAgIC8vIEF0bW9zcGhlcmljIG11b24gc3Rvcm0gaW50ZXJmZXJlbmNlIHBhcnRpY2xlc1xuICAgIGNvbnN0IHN0b3JtID0gdGhpcy5idWlsZFN0b3JtUGFydGljbGVzKCk7XG4gICAgdGhpcy5zdG9ybVBvaW50cyA9IHN0b3JtLnBvaW50cztcbiAgICB0aGlzLnN0b3JtTWF0ID0gc3Rvcm0ubWF0O1xuICAgIHRoaXMuc3Rvcm1Qb3NpdGlvbnMgPSBzdG9ybS5wb3NpdGlvbnM7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5zdG9ybVBvaW50cyk7XG5cbiAgICAvLyBBbWJpZW50IHN1c3BlbmRlZCBnbGFjaWFsIHNwYXJrbGVzXG4gICAgdGhpcy5idWlsZEFtYmllbnRTcGFya2xlcygpO1xuXG4gICAgLy8gUG9pbnRlciBsaXN0ZW5lcnMgZm9yIHRyYWNrIHBpY2tpbmdcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHRoaXMuaGFuZGxlUG9pbnRlckRvd24pO1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHRoaXMuaGFuZGxlUG9pbnRlclVwKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgdGhpcy5oYW5kbGVDb250ZXh0TG9zdCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBsb2FkQXNzZXRzQW5kV2FybXVwKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IGxvYWRlciA9IG5ldyBHTFRGTG9hZGVyKCk7XG4gICAgY29uc3QgdGV4TG9hZGVyID0gbmV3IFRIUkVFLlRleHR1cmVMb2FkZXIoKTtcblxuICAgIC8vIExvYWQgdGlsZWFibGUgaWNlIHN1cmZhY2UgdGV4dHVyZVxuICAgIGNvbnN0IGljZVRleCA9IGF3YWl0IG5ldyBQcm9taXNlPFRIUkVFLlRleHR1cmUgfCBudWxsPigocmVzb2x2ZSkgPT4ge1xuICAgICAgdGV4TG9hZGVyLmxvYWQoXG4gICAgICAgICdhc3NldHMvdGV4dHVyZXMvaWNlX3N1cmZhY2UucG5nJyxcbiAgICAgICAgKHRleCkgPT4ge1xuICAgICAgICAgIHRleC5jb2xvclNwYWNlID0gVEhSRUUuU1JHQkNvbG9yU3BhY2U7XG4gICAgICAgICAgdGV4LndyYXBTID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgdGV4LndyYXBUID0gVEhSRUUuUmVwZWF0V3JhcHBpbmc7XG4gICAgICAgICAgdGV4LnJlcGVhdC5zZXQoNSwgNSk7XG4gICAgICAgICAgdGhpcy5sb2FkZWRUZXh0dXJlcy5wdXNoKHRleCk7XG4gICAgICAgICAgcmVzb2x2ZSh0ZXgpO1xuICAgICAgICB9LFxuICAgICAgICB1bmRlZmluZWQsXG4gICAgICAgICgpID0+IHJlc29sdmUobnVsbClcbiAgICAgICk7XG4gICAgfSk7XG5cbiAgICBpZiAoaWNlVGV4KSB7XG4gICAgICBjb25zdCBzaGVsZiA9IHRoaXMuc2NlbmUuZ2V0T2JqZWN0QnlOYW1lKCdBbnRhcmN0aWNJY2VTaGVsZicpIGFzIFRIUkVFLk1lc2ggfCB1bmRlZmluZWQ7XG4gICAgICBpZiAoc2hlbGYgJiYgc2hlbGYubWF0ZXJpYWwgaW5zdGFuY2VvZiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCkge1xuICAgICAgICBzaGVsZi5tYXRlcmlhbC5tYXAgPSBpY2VUZXg7XG4gICAgICAgIHNoZWxmLm1hdGVyaWFsLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBMb2FkIFNvdXRoIFBvbGUgU3VyZmFjZSBMYWIgR0xCXG4gICAgYXdhaXQgbmV3IFByb21pc2U8dm9pZD4oKHJlc29sdmUpID0+IHtcbiAgICAgIGxvYWRlci5sb2FkKFxuICAgICAgICAnYXNzZXRzL21vZGVscy9zdXJmYWNlX2xhYi5nbGInLFxuICAgICAgICAoZ2x0ZikgPT4ge1xuICAgICAgICAgIGNvbnN0IHJvb3QgPSBnbHRmLnNjZW5lO1xuICAgICAgICAgIGNvbnN0IGJveCA9IG5ldyBUSFJFRS5Cb3gzKCkuc2V0RnJvbU9iamVjdChyb290KTtcbiAgICAgICAgICBjb25zdCBzaXplID0gbmV3IFRIUkVFLlZlY3RvcjMoKTtcbiAgICAgICAgICBib3guZ2V0U2l6ZShzaXplKTtcbiAgICAgICAgICBjb25zdCB0YXJnZXRXaWR0aCA9IDMuODtcbiAgICAgICAgICBjb25zdCBzY2FsZSA9IHRhcmdldFdpZHRoIC8gTWF0aC5tYXgoc2l6ZS54LCAwLjAxKTtcbiAgICAgICAgICByb290LnNjYWxlLnNldFNjYWxhcihzY2FsZSk7XG4gICAgICAgICAgcm9vdC5wb3NpdGlvbi5zZXQoMCwgNi4yIC0gYm94Lm1pbi55ICogc2NhbGUsIDApO1xuICAgICAgICAgIHJvb3QudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLk1lc2gpIHtcbiAgICAgICAgICAgICAgb2JqLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgICAgICAgICBvYmoucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgdGhpcy5zY2VuZS5hZGQocm9vdCk7XG4gICAgICAgICAgcmVzb2x2ZSgpO1xuICAgICAgICB9LFxuICAgICAgICB1bmRlZmluZWQsXG4gICAgICAgICgpID0+IHJlc29sdmUoKVxuICAgICAgKTtcbiAgICB9KTtcblxuICAgIC8vIExvYWQgSGVybyBET00gTW9kdWxlIEdMQiBtb3VudGVkIGF0IHRvcCBib3JlaG9sZSBjb2xsYXJcbiAgICBhd2FpdCBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4ge1xuICAgICAgbG9hZGVyLmxvYWQoXG4gICAgICAgICdhc3NldHMvbW9kZWxzL2RvbV9tb2R1bGUuZ2xiJyxcbiAgICAgICAgKGdsdGYpID0+IHtcbiAgICAgICAgICBjb25zdCByb290ID0gZ2x0Zi5zY2VuZTtcbiAgICAgICAgICBjb25zdCBib3ggPSBuZXcgVEhSRUUuQm94MygpLnNldEZyb21PYmplY3Qocm9vdCk7XG4gICAgICAgICAgY29uc3Qgc2l6ZSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7XG4gICAgICAgICAgYm94LmdldFNpemUoc2l6ZSk7XG4gICAgICAgICAgY29uc3Qgc2NhbGUgPSAwLjcyIC8gTWF0aC5tYXgoc2l6ZS55LCAwLjAxKTtcbiAgICAgICAgICByb290LnNjYWxlLnNldFNjYWxhcihzY2FsZSk7XG4gICAgICAgICAgcm9vdC5wb3NpdGlvbi5zZXQoMCwgNS4yNSAtIGJveC5taW4ueSAqIHNjYWxlLCAwKTtcbiAgICAgICAgICByb290Lm5hbWUgPSAnSGVyb0JvcmVob2xlRE9NJztcbiAgICAgICAgICB0aGlzLnNjZW5lLmFkZChyb290KTtcbiAgICAgICAgICByZXNvbHZlKCk7XG4gICAgICAgIH0sXG4gICAgICAgIHVuZGVmaW5lZCxcbiAgICAgICAgKCkgPT4gcmVzb2x2ZSgpXG4gICAgICApO1xuICAgIH0pO1xuXG4gICAgLy8gV2FybSB1cCBhbGwgc2hhZGVycyArIEVmZmVjdENvbXBvc2VyIHBhc3NlcyBhc3luY2hyb25vdXNseVxuICAgIGF3YWl0IHdhcm11cFNoYWRlcnMoe1xuICAgICAgcmVuZGVyZXI6IHRoaXMucmVuZGVyZXIsXG4gICAgICBzY2VuZTogdGhpcy5zY2VuZSxcbiAgICAgIGNhbWVyYTogdGhpcy5jYW1lcmEsXG4gICAgICBjb21wb3NlcjogdGhpcy5jb21wb3NlcixcbiAgICAgIHRleHR1cmVzOiB0aGlzLmxvYWRlZFRleHR1cmVzLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldENhbGxiYWNrcyhvcHRzOiB7XG4gICAgb25Vc2VyT3JiaXQ/OiAoKSA9PiB2b2lkO1xuICAgIG9uVHJhY2tDbGljaz86ICh0cmFja0lkOiBudW1iZXIpID0+IHZvaWQ7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLm9uVXNlck9yYml0Q2FsbGJhY2sgPSBvcHRzLm9uVXNlck9yYml0ID8/IG51bGw7XG4gICAgdGhpcy5vblRyYWNrQ2xpY2tDYWxsYmFjayA9IG9wdHMub25UcmFja0NsaWNrID8/IG51bGw7XG4gIH1cblxuICBwdWJsaWMgc2V0QXV0b1JvdGF0ZShlbmFibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hdXRvUm90YXRlVGl0bGUgPSBlbmFibGVkO1xuICB9XG5cbiAgcHVibGljIHJlc2V0Q2FtZXJhKCk6IHZvaWQge1xuICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnNldCgxNi4yLCA2LjgsIDE3LjIpO1xuICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LnNldCgwLCAxLjAsIDApO1xuICAgIHRoaXMuY29udHJvbHMudXBkYXRlKCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0T3JiaXRBbmdsZSgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmNvbnRyb2xzLmdldEF6aW11dGhhbEFuZ2xlKCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlVmlzdWFscyhcbiAgICBkdDogbnVtYmVyLFxuICAgIGFjdGl2ZVRyYWNrczogUGFydGljbGVFdmVudFtdLFxuICAgIHNlbGVjdGVkVHJhY2tJZDogbnVtYmVyIHwgbnVsbCxcbiAgICBzdG9ybUFjdGl2ZTogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIGlmICh0aGlzLmF1dG9Sb3RhdGVUaXRsZSkge1xuICAgICAgY29uc3QgYW5nID0gdGhpcy5lbGFwc2VkICogMC4xNDtcbiAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnggPSBNYXRoLmNvcyhhbmcpICogMTguNTtcbiAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnogPSBNYXRoLnNpbihhbmcpICogMTguNTtcbiAgICAgIHRoaXMuY2FtZXJhLnBvc2l0aW9uLnkgPSA1LjIgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjM1KSAqIDAuODtcbiAgICAgIHRoaXMuY29udHJvbHMudGFyZ2V0LnNldCgwLCAwLjMsIDApO1xuICAgIH1cbiAgICB0aGlzLmNvbnRyb2xzLnVwZGF0ZSgpO1xuXG4gICAgdGhpcy5hdXJvcmFNYXQudW5pZm9ybXMudVRpbWUudmFsdWUgPSB0aGlzLmVsYXBzZWQ7XG4gICAgdGhpcy5pY2VTaGVsbE1hdC51bmlmb3Jtcy51VGltZS52YWx1ZSA9IHRoaXMuZWxhcHNlZDtcbiAgICB0aGlzLnNhcHBoaXJlSGlnaGxpZ2h0TWF0LnVuaWZvcm1zLnVUaW1lLnZhbHVlID0gdGhpcy5lbGFwc2VkO1xuXG4gICAgLy8gU21vb3RoIHN0b3JtIGludGVuc2l0eVxuICAgIGNvbnN0IHRhcmdldFN0b3JtID0gc3Rvcm1BY3RpdmUgPyAxLjAgOiAwLjA7XG4gICAgdGhpcy5zdG9ybUludGVuc2l0eSArPSAodGFyZ2V0U3Rvcm0gLSB0aGlzLnN0b3JtSW50ZW5zaXR5KSAqIE1hdGgubWluKDEsIGR0ICogMy41KTtcbiAgICB0aGlzLnN0b3JtTWF0Lm9wYWNpdHkgPSB0aGlzLnN0b3JtSW50ZW5zaXR5ICogMC43MjtcbiAgICBpZiAodGhpcy5zdG9ybUludGVuc2l0eSA+IDAuMDIpIHtcbiAgICAgIGNvbnN0IHBvc0F0dHIgPSB0aGlzLnN0b3JtUG9pbnRzLmdlb21ldHJ5LmdldEF0dHJpYnV0ZSgncG9zaXRpb24nKSBhcyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGU7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc3Rvcm1Qb3NpdGlvbnMubGVuZ3RoOyBpICs9IDMpIHtcbiAgICAgICAgdGhpcy5zdG9ybVBvc2l0aW9uc1tpICsgMV0gLT0gZHQgKiAoNi41ICsgKGkgJSA1KSAqIDAuOSk7XG4gICAgICAgIGlmICh0aGlzLnN0b3JtUG9zaXRpb25zW2kgKyAxXSA8IC01LjIpIHtcbiAgICAgICAgICB0aGlzLnN0b3JtUG9zaXRpb25zW2kgKyAxXSA9IDUuNDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcG9zQXR0ci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHBvb2xlZCB0cmFjayB2aXN1YWxzXG4gICAgY29uc3Qgc2VsZWN0ZWRUcmFjayA9IGFjdGl2ZVRyYWNrcy5maW5kKCh0KSA9PiB0LmlkID09PSBzZWxlY3RlZFRyYWNrSWQpID8/IG51bGw7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBQT09MX1NJWkU7IGkrKykge1xuICAgICAgY29uc3QgcG9vbEl0ZW0gPSB0aGlzLnRyYWNrUG9vbFtpXTtcbiAgICAgIGNvbnN0IHRyYWNrID0gYWN0aXZlVHJhY2tzW2ldO1xuICAgICAgaWYgKCF0cmFjaykge1xuICAgICAgICBwb29sSXRlbS5ncm91cC52aXNpYmxlID0gZmFsc2U7XG4gICAgICAgIHBvb2xJdGVtLmFzc2lnbmVkVHJhY2tJZCA9IG51bGw7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBwb29sSXRlbS5ncm91cC52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIHBvb2xJdGVtLmFzc2lnbmVkVHJhY2tJZCA9IHRyYWNrLmlkO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHRyYWNrLmlkID09PSBzZWxlY3RlZFRyYWNrSWQ7XG4gICAgICBjb25zdCBpc05ldXRyaW5vID0gdHJhY2sudHlwZSA9PT0gJ25ldXRyaW5vJztcblxuICAgICAgdGhpcy50ZW1wRGlyLnN1YlZlY3RvcnModHJhY2suZW5kLCB0cmFjay5zdGFydCk7XG4gICAgICBjb25zdCBsZW4gPSBNYXRoLm1heCh0aGlzLnRlbXBEaXIubGVuZ3RoKCksIDAuMDEpO1xuICAgICAgdGhpcy50ZW1wRGlyLmRpdmlkZVNjYWxhcihsZW4pO1xuICAgICAgdGhpcy50ZW1wTWlkLmFkZFZlY3RvcnModHJhY2suc3RhcnQsIHRyYWNrLmVuZCkubXVsdGlwbHlTY2FsYXIoMC41KTtcbiAgICAgIHRoaXMudGVtcFF1YXQuc2V0RnJvbVVuaXRWZWN0b3JzKFVQX1ZFQywgdGhpcy50ZW1wRGlyKTtcblxuICAgICAgLy8gQmVhbSAmIGhpdCBjeWxpbmRlclxuICAgICAgcG9vbEl0ZW0uYmVhbS5wb3NpdGlvbi5jb3B5KHRoaXMudGVtcE1pZCk7XG4gICAgICBwb29sSXRlbS5iZWFtLnF1YXRlcm5pb24uY29weSh0aGlzLnRlbXBRdWF0KTtcbiAgICAgIHBvb2xJdGVtLmJlYW0uc2NhbGUuc2V0KGlzU2VsZWN0ZWQgPyAxLjYgOiAxLjAsIGxlbiwgaXNTZWxlY3RlZCA/IDEuNiA6IDEuMCk7XG5cbiAgICAgIHBvb2xJdGVtLmhpdE1lc2gucG9zaXRpb24uY29weSh0aGlzLnRlbXBNaWQpO1xuICAgICAgcG9vbEl0ZW0uaGl0TWVzaC5xdWF0ZXJuaW9uLmNvcHkodGhpcy50ZW1wUXVhdCk7XG4gICAgICBwb29sSXRlbS5oaXRNZXNoLnNjYWxlLnNldCgxLCBsZW4sIDEpO1xuXG4gICAgICBjb25zdCBiYXNlSGV4ID0gaXNOZXV0cmlubyA/IDB4NWNlNmZmIDogMHhmZjlmNGE7XG4gICAgICBwb29sSXRlbS5iZWFtTWF0LmNvbG9yLnNldEhleChiYXNlSGV4KTtcbiAgICAgIHBvb2xJdGVtLmJlYW1NYXQub3BhY2l0eSA9IGlzU2VsZWN0ZWQgPyAwLjc4IDogMC40MjtcblxuICAgICAgLy8gQW5pbWF0ZWQgdHJhdmVsaW5nIENoZXJlbmtvdiBwaG90b24gd2F2ZSBmcm9udCBhbG9uZyBzdGFydCAtPiBlbmRcbiAgICAgIGNvbnN0IHAgPSB0cmFjay53YXZlUGhhc2U7XG4gICAgICB0aGlzLnRlbXBQb3MubGVycFZlY3RvcnModHJhY2suc3RhcnQsIHRyYWNrLmVuZCwgcCk7XG4gICAgICBwb29sSXRlbS53YXZlSGVhZC5wb3NpdGlvbi5jb3B5KHRoaXMudGVtcFBvcyk7XG4gICAgICBjb25zdCBoZWFkU2NhbGUgPSAoaXNTZWxlY3RlZCA/IDEuMjUgOiAwLjkyKSAqICgwLjkgKyAwLjE4ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMTApKTtcbiAgICAgIHBvb2xJdGVtLndhdmVIZWFkLnNjYWxlLnNldFNjYWxhcihoZWFkU2NhbGUpO1xuICAgICAgcG9vbEl0ZW0ud2F2ZUhlYWRNYXQuY29sb3Iuc2V0SGV4KGlzTmV1dHJpbm8gPyAweDljZjdmZiA6IDB4ZmZkMDgyKTtcblxuICAgICAgLy8gQ2hlcmVua292IGNvbmUgdHJhaWxpbmcgYmVoaW5kIHRoZSBtb3ZpbmcgcGhvdG9uIGZyb250XG4gICAgICBjb25zdCBjb25lUG9zID0gTWF0aC5tYXgoMC4wNSwgcCAtIDAuMTIpO1xuICAgICAgcG9vbEl0ZW0uY2hlcmVua292Q29uZS5wb3NpdGlvbi5sZXJwVmVjdG9ycyh0cmFjay5zdGFydCwgdHJhY2suZW5kLCBjb25lUG9zKTtcbiAgICAgIHBvb2xJdGVtLmNoZXJlbmtvdkNvbmUucXVhdGVybmlvbi5jb3B5KHRoaXMudGVtcFF1YXQpO1xuICAgICAgcG9vbEl0ZW0uY2hlcmVua292Q29uZU1hdC5jb2xvci5zZXRIZXgoaXNOZXV0cmlubyA/IDB4M2RjNGZmIDogMHhmZjhjM2EpO1xuICAgICAgcG9vbEl0ZW0uY2hlcmVua292Q29uZU1hdC5vcGFjaXR5ID0gaXNTZWxlY3RlZCA/IDAuNDYgOiAwLjI1O1xuXG4gICAgICAvLyBEaXJlY3Rpb24gY2hldnJvbnMgcHVsc2luZyBzZXF1ZW50aWFsbHkgZnJvbSBzdGFydCB0byBlbmRcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgcG9vbEl0ZW0uY2hldnJvbnMubGVuZ3RoOyBjKyspIHtcbiAgICAgICAgY29uc3QgZnJhYyA9IChjICsgMC41KSAvIHBvb2xJdGVtLmNoZXZyb25zLmxlbmd0aDtcbiAgICAgICAgY29uc3QgY2ggPSBwb29sSXRlbS5jaGV2cm9uc1tjXTtcbiAgICAgICAgY2gucG9zaXRpb24ubGVycFZlY3RvcnModHJhY2suc3RhcnQsIHRyYWNrLmVuZCwgZnJhYyk7XG4gICAgICAgIGNoLnF1YXRlcm5pb24uY29weSh0aGlzLnRlbXBRdWF0KTtcbiAgICAgICAgY29uc3QgZGlzdFdhdmUgPSBNYXRoLmFicygoKHAgLSBmcmFjICsgMS41KSAlIDEuMCkgLSAwLjUpO1xuICAgICAgICBjb25zdCBwdWxzZSA9IE1hdGgubWF4KDAuNTUsIDEuMzUgLSBkaXN0V2F2ZSAqIDIuNCk7XG4gICAgICAgIGNoLnNjYWxlLnNldFNjYWxhcihwdWxzZSAqIChpc1NlbGVjdGVkID8gMS4yIDogMC45NSkpO1xuICAgICAgfVxuICAgICAgcG9vbEl0ZW0uY2hldnJvbk1hdC5jb2xvci5zZXRIZXgoaXNOZXV0cmlubyA/IDB4ZmZlMDdkIDogMHhmZmIxNjMpO1xuICAgICAgcG9vbEl0ZW0uY2hldnJvbk1hdC5vcGFjaXR5ID0gaXNTZWxlY3RlZCA/IDAuOTIgOiAwLjU4O1xuXG4gICAgICAvLyBTZWxlY3Rpb24gcmluZyBhcm91bmQgbWlkcG9pbnRcbiAgICAgIHBvb2xJdGVtLnNlbGVjdFJpbmcudmlzaWJsZSA9IGlzU2VsZWN0ZWQ7XG4gICAgICBpZiAoaXNTZWxlY3RlZCkge1xuICAgICAgICBwb29sSXRlbS5zZWxlY3RSaW5nLnBvc2l0aW9uLmNvcHkodGhpcy50ZW1wTWlkKTtcbiAgICAgICAgcG9vbEl0ZW0uc2VsZWN0UmluZy5sb29rQXQodGhpcy5jYW1lcmEucG9zaXRpb24pO1xuICAgICAgICBjb25zdCBzUmluZyA9IDEuMCArIDAuMTIgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA1LjApO1xuICAgICAgICBwb29sSXRlbS5zZWxlY3RSaW5nLnNjYWxlLnNldFNjYWxhcihzUmluZyk7XG4gICAgICAgIHBvb2xJdGVtLnNlbGVjdFJpbmdNYXQuY29sb3Iuc2V0SGV4KGlzTmV1dHJpbm8gPyAweDVjZTZmZiA6IDB4ZmZjZjY2KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTb2Z0IHNhcHBoaXJlIGFjdGl2ZS1yZWdpb24gaGlnaGxpZ2h0IGZyYW1pbmcgc2VsZWN0ZWQgdHJhY2tcbiAgICBpZiAoc2VsZWN0ZWRUcmFjaykge1xuICAgICAgdGhpcy50ZW1wTWlkLmFkZFZlY3RvcnMoc2VsZWN0ZWRUcmFjay5zdGFydCwgc2VsZWN0ZWRUcmFjay5lbmQpLm11bHRpcGx5U2NhbGFyKDAuNSk7XG4gICAgICB0aGlzLnNhcHBoaXJlSGlnaGxpZ2h0LnZpc2libGUgPSB0cnVlO1xuICAgICAgdGhpcy5zYXBwaGlyZUhpZ2hsaWdodC5wb3NpdGlvbi5sZXJwKFxuICAgICAgICBuZXcgVEhSRUUuVmVjdG9yMyh0aGlzLnRlbXBNaWQueCwgMCwgdGhpcy50ZW1wTWlkLnopLFxuICAgICAgICBNYXRoLm1pbigxLCBkdCAqIDgpXG4gICAgICApO1xuICAgICAgdGhpcy5zYXBwaGlyZUhpZ2hsaWdodE1hdC51bmlmb3Jtcy51T3BhY2l0eS52YWx1ZSA9IDAuMjggKyAwLjEgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNhcHBoaXJlSGlnaGxpZ2h0LnZpc2libGUgPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJbGx1bWluYXRlIERPTSBvcHRpY2FsIHNwaGVyZXMgYWxvbmcgYWN0aXZlIHRyYWNrcyB3aXRoIHRpbWUtb2YtYXJyaXZhbCBnbG93IVxuICAgIHRoaXMudXBkYXRlRG9tR2xvdyhhY3RpdmVUcmFja3MsIHNlbGVjdGVkVHJhY2tJZCk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmRpc3Bvc2VkKSByZXR1cm47XG4gICAgdGhpcy5jb21wb3Nlci5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuZGlzcG9zZWQgPSB0cnVlO1xuICAgIHRoaXMuY2FudmFzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93bik7XG4gICAgdGhpcy5jYW52YXMucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVQb2ludGVyVXApO1xuICAgIHRoaXMuY2FudmFzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCB0aGlzLmhhbmRsZUNvbnRleHRMb3N0KTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUpO1xuICAgIHRoaXMuY29udHJvbHMuZGlzcG9zZSgpO1xuICAgIHRoaXMuY29tcG9zZXIuZGlzcG9zZSgpO1xuICAgIHRoaXMucmVuZGVyZXIuZGlzcG9zZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEb21HbG93KGFjdGl2ZVRyYWNrczogUGFydGljbGVFdmVudFtdLCBzZWxlY3RlZFRyYWNrSWQ6IG51bWJlciB8IG51bGwpOiB2b2lkIHtcbiAgICBjb25zdCBkb21Db3VudCA9IHRoaXMuZG9tTm9kZXMubGVuZ3RoO1xuICAgIGNvbnN0IGhpdEludGVuc2l0eSA9IG5ldyBGbG9hdDMyQXJyYXkoZG9tQ291bnQpO1xuICAgIGNvbnN0IGhpdFR5cGUgPSBuZXcgVWludDhBcnJheShkb21Db3VudCk7IC8vIDEgPSBtdW9uLCAyID0gbmV1dHJpbm9cbiAgICBjb25zdCBoaXRTZWxlY3RlZCA9IG5ldyBVaW50OEFycmF5KGRvbUNvdW50KTtcblxuICAgIGZvciAoY29uc3QgdHJhY2sgb2YgYWN0aXZlVHJhY2tzKSB7XG4gICAgICBjb25zdCBpc1NlbCA9IHRyYWNrLmlkID09PSBzZWxlY3RlZFRyYWNrSWQgPyAxIDogMDtcbiAgICAgIGNvbnN0IHRWYWwgPSB0cmFjay50eXBlID09PSAnbmV1dHJpbm8nID8gMiA6IDE7XG4gICAgICBjb25zdCB0cmFja1ZlYyA9IHRoaXMudGVtcERpci5zdWJWZWN0b3JzKHRyYWNrLmVuZCwgdHJhY2suc3RhcnQpO1xuICAgICAgY29uc3QgbGVuU3EgPSBNYXRoLm1heCh0cmFja1ZlYy5sZW5ndGhTcSgpLCAwLjAwMSk7XG5cbiAgICAgIGZvciAoY29uc3QgZG9tSWR4IG9mIHRyYWNrLmRvbUluZGljZXMpIHtcbiAgICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuZG9tTm9kZXNbZG9tSWR4XTtcbiAgICAgICAgaWYgKCFub2RlKSBjb250aW51ZTtcbiAgICAgICAgLy8gUHJvamVjdCBET00gb250byB0cmFjayBbMC4uMV1cbiAgICAgICAgY29uc3QgcHJvaiA9IE1hdGgubWF4KFxuICAgICAgICAgIDAsXG4gICAgICAgICAgTWF0aC5taW4oXG4gICAgICAgICAgICAxLFxuICAgICAgICAgICAgKChub2RlLnBvc2l0aW9uLnggLSB0cmFjay5zdGFydC54KSAqIHRyYWNrVmVjLnggK1xuICAgICAgICAgICAgICAobm9kZS5wb3NpdGlvbi55IC0gdHJhY2suc3RhcnQueSkgKiB0cmFja1ZlYy55ICtcbiAgICAgICAgICAgICAgKG5vZGUucG9zaXRpb24ueiAtIHRyYWNrLnN0YXJ0LnopICogdHJhY2tWZWMueikgL1xuICAgICAgICAgICAgICBsZW5TcVxuICAgICAgICAgIClcbiAgICAgICAgKTtcbiAgICAgICAgLy8gV2F2ZSBhcnJpdmFsIHB1bHNlOiBET00gbGlnaHRzIGJyaWdodGx5IHJpZ2h0IGFzIHBob3RvbiB3YXZlIHBhc3NlcyBpdFxuICAgICAgICBsZXQgd2F2ZURpZmYgPSB0cmFjay53YXZlUGhhc2UgLSBwcm9qO1xuICAgICAgICBpZiAod2F2ZURpZmYgPCAwKSB3YXZlRGlmZiArPSAxLjA7XG4gICAgICAgIGNvbnN0IGdsb3cgPSB3YXZlRGlmZiA8IDAuNDUgPyAxLjAgLSB3YXZlRGlmZiAvIDAuNDUgOiAwLjIyO1xuICAgICAgICBjb25zdCBib29zdCA9IChpc1NlbCA/IDEuMjUgOiAwLjg1KSAqIGdsb3c7XG4gICAgICAgIGlmIChib29zdCA+IGhpdEludGVuc2l0eVtkb21JZHhdKSB7XG4gICAgICAgICAgaGl0SW50ZW5zaXR5W2RvbUlkeF0gPSBib29zdDtcbiAgICAgICAgICBoaXRUeXBlW2RvbUlkeF0gPSB0VmFsO1xuICAgICAgICAgIGhpdFNlbGVjdGVkW2RvbUlkeF0gPSBpc1NlbDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgZG9tQ291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuZG9tTm9kZXNbaV07XG4gICAgICBjb25zdCBpbnRlbiA9IGhpdEludGVuc2l0eVtpXTtcbiAgICAgIGlmIChpbnRlbiA+IDAuMDEpIHtcbiAgICAgICAgaWYgKGhpdFR5cGVbaV0gPT09IDIpIHtcbiAgICAgICAgICAvLyBVcHdhcmQgQ29zbWljIE5ldXRyaW5vOiBsdW1pbm91cyBlbGVjdHJpYyBjeWFuIC0+IGdvbGRlbi13aGl0ZSBwZWFrXG4gICAgICAgICAgdGhpcy50ZW1wQ29sb3Iuc2V0UkdCKFxuICAgICAgICAgICAgMC4zNSArIGludGVuICogMC45NSxcbiAgICAgICAgICAgIDAuODUgKyBpbnRlbiAqIDAuNzUsXG4gICAgICAgICAgICAxLjE1ICsgaW50ZW4gKiAwLjY1XG4gICAgICAgICAgKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBEb3dud2FyZCBBdG1vc3BoZXJpYyBNdW9uOiB3YXJtIGFtYmVyLWdvbGQgaW50ZXJmZXJlbmNlIGdsb3dcbiAgICAgICAgICB0aGlzLnRlbXBDb2xvci5zZXRSR0IoXG4gICAgICAgICAgICAxLjEgKyBpbnRlbiAqIDAuNzUsXG4gICAgICAgICAgICAwLjU1ICsgaW50ZW4gKiAwLjU1LFxuICAgICAgICAgICAgMC4yICsgaW50ZW4gKiAwLjI1XG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBzY2FsZSA9IDEuMCArIGludGVuICogKGhpdFNlbGVjdGVkW2ldID8gMS4wNSA6IDAuNjUpO1xuICAgICAgICB0aGlzLnRlbXBTY2FsZS5zZXRTY2FsYXIoc2NhbGUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ2FsbSBpZGxlIHNhcHBoaXJlL2dvbGQgc2hpbW1lclxuICAgICAgICBjb25zdCBzaGltbWVyID0gMC44NiArIDAuMTQgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjQgKyBub2RlLnN0cmluZ0luZGV4ICogMC43ICsgbm9kZS5sZXZlbEluZGV4ICogMC40KTtcbiAgICAgICAgdGhpcy50ZW1wQ29sb3IuY29weShub2RlLmJhc2VDb2xvcikubXVsdGlwbHlTY2FsYXIoc2hpbW1lcik7XG4gICAgICAgIHRoaXMudGVtcFNjYWxlLnNldFNjYWxhcigxLjApO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnRlbXBNYXRyaXguY29tcG9zZShub2RlLnBvc2l0aW9uLCBuZXcgVEhSRUUuUXVhdGVybmlvbigpLCB0aGlzLnRlbXBTY2FsZSk7XG4gICAgICB0aGlzLmRvbUluc3RhbmNlZE1lc2guc2V0TWF0cml4QXQoaSwgdGhpcy50ZW1wTWF0cml4KTtcbiAgICAgIHRoaXMuZG9tSW5zdGFuY2VkTWVzaC5zZXRDb2xvckF0KGksIHRoaXMudGVtcENvbG9yKTtcbiAgICB9XG5cbiAgICB0aGlzLmRvbUluc3RhbmNlZE1lc2guaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIGlmICh0aGlzLmRvbUluc3RhbmNlZE1lc2guaW5zdGFuY2VDb2xvcikge1xuICAgICAgdGhpcy5kb21JbnN0YW5jZWRNZXNoLmluc3RhbmNlQ29sb3IubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTa3lEb21lKCk6IHZvaWQge1xuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSg3OCwgMzIsIDIwKTtcbiAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgc2lkZTogVEhSRUUuQmFja1NpZGUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVaZW5pdGg6IHsgdmFsdWU6IG5ldyBUSFJFRS5Db2xvcignIzAyMDgxNycpIH0sXG4gICAgICAgIHVIb3Jpem9uOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMwYzMzNjYnKSB9LFxuICAgICAgICB1R3JvdW5kOiB7IHZhbHVlOiBuZXcgVEhSRUUuQ29sb3IoJyMwMjBhMWEnKSB9LFxuICAgICAgfSxcbiAgICAgIHZlcnRleFNoYWRlcjogYFxuICAgICAgICB2YXJ5aW5nIHZlYzMgdkRpcjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZEaXIgPSBub3JtYWxpemUocG9zaXRpb24pO1xuICAgICAgICAgIGdsX1Bvc2l0aW9uID0gcHJvamVjdGlvbk1hdHJpeCAqIG1vZGVsVmlld01hdHJpeCAqIHZlYzQocG9zaXRpb24sIDEuMCk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIHZlYzMgdVplbml0aDtcbiAgICAgICAgdW5pZm9ybSB2ZWMzIHVIb3Jpem9uO1xuICAgICAgICB1bmlmb3JtIHZlYzMgdUdyb3VuZDtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZEaXI7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICBmbG9hdCBoID0gY2xhbXAodkRpci55LCAtMS4wLCAxLjApO1xuICAgICAgICAgIHZlYzMgY29sID0gaCA+PSAwLjBcbiAgICAgICAgICAgID8gbWl4KHVIb3Jpem9uLCB1WmVuaXRoLCBwb3cobWF4KGgsIDFlLTQpLCAwLjUyKSlcbiAgICAgICAgICAgIDogbWl4KHVIb3Jpem9uLCB1R3JvdW5kLCBwb3cobWF4KC1oLCAxZS00KSwgMC40OCkpO1xuICAgICAgICAgIGdsX0ZyYWdDb2xvciA9IHZlYzQoY29sLCAxLjApO1xuICAgICAgICAgICNpbmNsdWRlIDx0b25lbWFwcGluZ19mcmFnbWVudD5cbiAgICAgICAgICAjaW5jbHVkZSA8Y29sb3JzcGFjZV9mcmFnbWVudD5cbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcbiAgICB0aGlzLnNjZW5lLmFkZChuZXcgVEhSRUUuTWVzaChnZW8sIG1hdCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEF1cm9yYVJpYmJvbnMoKTogVEhSRUUuU2hhZGVyTWF0ZXJpYWwge1xuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDM0LCA0MiwgMTYsIDQ4LCAxLCB0cnVlKTtcbiAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVUaW1lOiB7IHZhbHVlOiAwIH0sXG4gICAgICB9LFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2VXYgPSB1djtcbiAgICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiBtb2RlbFZpZXdNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1VGltZTtcbiAgICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIGZsb2F0IHdhdmUgPSBzaW4odlV2LnggKiAxOC44NDkgKyB1VGltZSAqIDAuNDUpICogMC41ICsgMC41O1xuICAgICAgICAgIGZsb2F0IHdhdmUyID0gc2luKHZVdi54ICogMzEuNDE1IC0gdVRpbWUgKiAwLjMpICogMC41ICsgMC41O1xuICAgICAgICAgIGZsb2F0IGJhbmQgPSBzbW9vdGhzdGVwKDAuMCwgMC4zNSwgdlV2LnkpICogKDEuMCAtIHNtb290aHN0ZXAoMC40NSwgMS4wLCB2VXYueSkpO1xuICAgICAgICAgIGZsb2F0IGFscGhhID0gYmFuZCAqICgwLjE0ICsgMC4yICogd2F2ZSAqIHdhdmUyKTtcbiAgICAgICAgICB2ZWMzIGNvbCA9IG1peCh2ZWMzKDAuMTIsIDAuNzIsIDAuOTYpLCB2ZWMzKDAuMjIsIDAuOTUsIDAuNzIpLCB3YXZlKTtcbiAgICAgICAgICBnbF9GcmFnQ29sb3IgPSB2ZWM0KGNvbCwgYWxwaGEgKiAwLjY1KTtcbiAgICAgICAgfVxuICAgICAgYCxcbiAgICB9KTtcbiAgICBjb25zdCBtZXNoID0gbmV3IFRIUkVFLk1lc2goZ2VvLCBtYXQpO1xuICAgIG1lc2gucG9zaXRpb24ueSA9IDE3LjU7XG4gICAgdGhpcy5zY2VuZS5hZGQobWVzaCk7XG4gICAgcmV0dXJuIG1hdDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdXJmYWNlQW5kQmVkcm9jaygpOiB2b2lkIHtcbiAgICAvLyBBbnRhcmN0aWMgaWNlIHN1cmZhY2Ugc2hlbGYgYWJvdmUgdGhlIGN1YmljLWtpbG9tZXRlciBkZXRlY3RvclxuICAgIGNvbnN0IHNoZWxmR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMjQsIDI2LCAwLjYsIDM2KTtcbiAgICBjb25zdCBzaGVsZk1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyM2ZmI0ZTgnLFxuICAgICAgcm91Z2huZXNzOiAwLjg1LFxuICAgICAgbWV0YWxuZXNzOiAwLjAyLFxuICAgICAgZW1pc3NpdmU6ICcjMDgyMDQwJyxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjM1LFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjg0LFxuICAgIH0pO1xuICAgIGNvbnN0IHNoZWxmID0gbmV3IFRIUkVFLk1lc2goc2hlbGZHZW8sIHNoZWxmTWF0KTtcbiAgICBzaGVsZi5uYW1lID0gJ0FudGFyY3RpY0ljZVNoZWxmJztcbiAgICBzaGVsZi5wb3NpdGlvbi55ID0gNS45O1xuICAgIHNoZWxmLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHRoaXMuc2NlbmUuYWRkKHNoZWxmKTtcblxuICAgIC8vIFN1YnRsZSBnbG93aW5nIHJpbmcgYXJvdW5kIHRoZSBib3JlaG9sZSBvbiB0aGUgaWNlIHN1cmZhY2VcbiAgICBjb25zdCByaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSg0LjgsIDUuMjUsIDQ4KTtcbiAgICByaW5nR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBjb25zdCByaW5nTWF0ID0gbmV3IFRIUkVFLk1lc2hCYXNpY01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAnIzVjZTZmZicsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMzUsXG4gICAgICBzaWRlOiBUSFJFRS5Eb3VibGVTaWRlLFxuICAgIH0pO1xuICAgIGNvbnN0IHJpbmcgPSBuZXcgVEhSRUUuTWVzaChyaW5nR2VvLCByaW5nTWF0KTtcbiAgICByaW5nLnBvc2l0aW9uLnkgPSA2LjIyO1xuICAgIHRoaXMuc2NlbmUuYWRkKHJpbmcpO1xuXG4gICAgLy8gRGVlcCBFYXJ0aCBCZWRyb2NrIHBsYW5lIGJlbG93IHRoZSBpY2UgY3ViZSAodmlzdWFsbHkgY3VlcyBcIlRocm91Z2ggRWFydGggXHUyMTkxXCIpXG4gICAgY29uc3QgYmVkR2VvID0gbmV3IFRIUkVFLkNpcmNsZUdlb21ldHJ5KDE1LCAzNik7XG4gICAgYmVkR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICBjb25zdCBiZWRNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6ICcjMDcxYzNkJyxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC43MixcbiAgICB9KTtcbiAgICBjb25zdCBiZWQgPSBuZXcgVEhSRUUuTWVzaChiZWRHZW8sIGJlZE1hdCk7XG4gICAgYmVkLnBvc2l0aW9uLnkgPSAtNS42NTtcbiAgICB0aGlzLnNjZW5lLmFkZChiZWQpO1xuXG4gICAgY29uc3QgZWFydGhSaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSg1LjMsIDUuNTUsIDQ4KTtcbiAgICBlYXJ0aFJpbmdHZW8ucm90YXRlWCgtTWF0aC5QSSAvIDIpO1xuICAgIGNvbnN0IGVhcnRoUmluZ01hdCA9IG5ldyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyMzZDllZmYnLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjQ1LFxuICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICB9KTtcbiAgICBjb25zdCBlYXJ0aFJpbmcgPSBuZXcgVEhSRUUuTWVzaChlYXJ0aFJpbmdHZW8sIGVhcnRoUmluZ01hdCk7XG4gICAgZWFydGhSaW5nLnBvc2l0aW9uLnkgPSAtNS42O1xuICAgIHRoaXMuc2NlbmUuYWRkKGVhcnRoUmluZyk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkSWNlQ3ViZVNoZWxsKCk6IFRIUkVFLlNoYWRlck1hdGVyaWFsIHtcbiAgICBjb25zdCBzaXplID0gQ1VCRV9IQUxGICogMiArIDEuMDtcbiAgICBjb25zdCBib3hHZW8gPSBuZXcgVEhSRUUuQm94R2VvbWV0cnkoc2l6ZSwgc2l6ZSwgc2l6ZSk7XG5cbiAgICAvLyBGcmVzbmVsIHRyYW5zbHVjZW50IHNhcHBoaXJlIGNyeXN0YWwgc2hlbGxcbiAgICBjb25zdCBzaGVsbE1hdCA9IG5ldyBUSFJFRS5TaGFkZXJNYXRlcmlhbCh7XG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgc2lkZTogVEhSRUUuRnJvbnRTaWRlLFxuICAgICAgdW5pZm9ybXM6IHtcbiAgICAgICAgdVRpbWU6IHsgdmFsdWU6IDAgfSxcbiAgICAgIH0sXG4gICAgICB2ZXJ0ZXhTaGFkZXI6IGBcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZOb3JtYWw7XG4gICAgICAgIHZhcnlpbmcgdmVjMyB2Vmlld1BvcztcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZMb2NhbFBvcztcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIHZMb2NhbFBvcyA9IHBvc2l0aW9uO1xuICAgICAgICAgIHZOb3JtYWwgPSBub3JtYWxpemUobm9ybWFsTWF0cml4ICogbm9ybWFsKTtcbiAgICAgICAgICB2ZWM0IG12ID0gbW9kZWxWaWV3TWF0cml4ICogdmVjNChwb3NpdGlvbiwgMS4wKTtcbiAgICAgICAgICB2Vmlld1BvcyA9IC1tdi54eXo7XG4gICAgICAgICAgZ2xfUG9zaXRpb24gPSBwcm9qZWN0aW9uTWF0cml4ICogbXY7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgICBmcmFnbWVudFNoYWRlcjogYFxuICAgICAgICB1bmlmb3JtIGZsb2F0IHVUaW1lO1xuICAgICAgICB2YXJ5aW5nIHZlYzMgdk5vcm1hbDtcbiAgICAgICAgdmFyeWluZyB2ZWMzIHZWaWV3UG9zO1xuICAgICAgICB2YXJ5aW5nIHZlYzMgdkxvY2FsUG9zO1xuICAgICAgICB2b2lkIG1haW4oKSB7XG4gICAgICAgICAgdmVjMyBOID0gbm9ybWFsaXplKHZOb3JtYWwpO1xuICAgICAgICAgIHZlYzMgViA9IG5vcm1hbGl6ZSh2Vmlld1Bvcyk7XG4gICAgICAgICAgZmxvYXQgZnJlc25lbCA9IHBvdygxLjAgLSBtYXgoZG90KE4sIFYpLCAwLjApLCAyLjQpO1xuICAgICAgICAgIGZsb2F0IHB1bHNlID0gMC44OCArIDAuMTIgKiBzaW4odVRpbWUgKiAxLjYgKyB2TG9jYWxQb3MueSAqIDAuNSk7XG4gICAgICAgICAgdmVjMyBjb2wgPSBtaXgodmVjMygwLjA4LCAwLjMyLCAwLjY4KSwgdmVjMygwLjMyLCAwLjgyLCAxLjApLCBmcmVzbmVsKTtcbiAgICAgICAgICBmbG9hdCBhbHBoYSA9ICgwLjA0NSArIGZyZXNuZWwgKiAwLjI0KSAqIHB1bHNlO1xuICAgICAgICAgIGdsX0ZyYWdDb2xvciA9IHZlYzQoY29sLCBhbHBoYSk7XG4gICAgICAgIH1cbiAgICAgIGAsXG4gICAgfSk7XG4gICAgY29uc3Qgc2hlbGwgPSBuZXcgVEhSRUUuTWVzaChib3hHZW8sIHNoZWxsTWF0KTtcbiAgICB0aGlzLnNjZW5lLmFkZChzaGVsbCk7XG5cbiAgICAvLyBDcmlzcCBsdW1pbm91cyBzYXBwaGlyZSB3aXJlZnJhbWUgZWRnZXMgb2YgdGhlIDEga21cdTAwQjMgaWNlIGJsb2NrXG4gICAgY29uc3QgZWRnZXMgPSBuZXcgVEhSRUUuRWRnZXNHZW9tZXRyeShib3hHZW8pO1xuICAgIGNvbnN0IGVkZ2VNYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6ICcjNGZjM2ZmJyxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC41MixcbiAgICB9KTtcbiAgICB0aGlzLnNjZW5lLmFkZChuZXcgVEhSRUUuTGluZVNlZ21lbnRzKGVkZ2VzLCBlZGdlTWF0KSk7XG5cbiAgICAvLyBCb3R0b20gXCJUaHJvdWdoIEVhcnRoIFx1MjE5MVwiIHNhcHBoaXJlIGdyaWRcbiAgICBjb25zdCBib3R0b21HcmlkID0gbmV3IFRIUkVFLkdyaWRIZWxwZXIoc2l6ZSwgNiwgJyM1Y2U2ZmYnLCAnIzFiNTA4ZicpO1xuICAgIGJvdHRvbUdyaWQucG9zaXRpb24ueSA9IC1zaXplIC8gMjtcbiAgICB0aGlzLnNjZW5lLmFkZChib3R0b21HcmlkKTtcblxuICAgIC8vIFRvcCBcIkF0bW9zcGhlcmUgXHUyMTkzXCIgd2FybS1nb2xkIHRpbnRlZCBncmlkXG4gICAgY29uc3QgdG9wR3JpZCA9IG5ldyBUSFJFRS5HcmlkSGVscGVyKHNpemUsIDYsICcjZmZjZjY2JywgJyMyODRhNzgnKTtcbiAgICB0b3BHcmlkLnBvc2l0aW9uLnkgPSBzaXplIC8gMjtcbiAgICB0aGlzLnNjZW5lLmFkZCh0b3BHcmlkKTtcblxuICAgIHJldHVybiBzaGVsbE1hdDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTZW5zb3JBcnJheSgpOiB7XG4gICAgZG9tTWVzaDogVEhSRUUuSW5zdGFuY2VkTWVzaDtcbiAgICBwbXRNZXNoOiBUSFJFRS5JbnN0YW5jZWRNZXNoO1xuICB9IHtcbiAgICBjb25zdCB0b3RhbERvbXMgPSBHUklEX04gKiBHUklEX04gKiBMRVZFTFNfWTtcbiAgICBjb25zdCBzcGFjaW5nWFogPSAoQ1VCRV9IQUxGICogMikgLyAoR1JJRF9OIC0gMSk7XG4gICAgY29uc3Qgc3BhY2luZ1kgPSAoQ1VCRV9IQUxGICogMikgLyAoTEVWRUxTX1kgLSAxKTtcblxuICAgIGNvbnN0IGxpbmVQb3NpdGlvbnM6IG51bWJlcltdID0gW107XG4gICAgY29uc3QgZG9tR2VvID0gbmV3IFRIUkVFLlNwaGVyZUdlb21ldHJ5KDAuMTQ1LCAxMiwgMTApO1xuICAgIGNvbnN0IGRvbU1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgZW1pc3NpdmU6ICcjMjI2NmFhJyxcbiAgICAgIGVtaXNzaXZlSW50ZW5zaXR5OiAwLjU1LFxuICAgICAgcm91Z2huZXNzOiAwLjE4LFxuICAgICAgbWV0YWxuZXNzOiAwLjE1LFxuICAgIH0pO1xuICAgIGNvbnN0IGRvbU1lc2ggPSBuZXcgVEhSRUUuSW5zdGFuY2VkTWVzaChkb21HZW8sIGRvbU1hdCwgdG90YWxEb21zKTtcbiAgICBkb21NZXNoLmluc3RhbmNlTWF0cml4LnNldFVzYWdlKFRIUkVFLkR5bmFtaWNEcmF3VXNhZ2UpO1xuXG4gICAgY29uc3QgcG10R2VvID0gbmV3IFRIUkVFLlRvcnVzR2VvbWV0cnkoMC4xNiwgMC4wMjUsIDYsIDEyKTtcbiAgICBwbXRHZW8ucm90YXRlWChNYXRoLlBJIC8gMik7XG4gICAgY29uc3QgcG10TWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAnI2ZmY2Y2NicsXG4gICAgICBlbWlzc2l2ZTogJyNmZmI4MzgnLFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDAuOCxcbiAgICAgIHJvdWdobmVzczogMC4yNSxcbiAgICAgIG1ldGFsbmVzczogMC43NSxcbiAgICB9KTtcbiAgICBjb25zdCBwbXRNZXNoID0gbmV3IFRIUkVFLkluc3RhbmNlZE1lc2gocG10R2VvLCBwbXRNYXQsIHRvdGFsRG9tcyk7XG5cbiAgICBsZXQgaWR4ID0gMDtcbiAgICBsZXQgc3RyaW5nSWR4ID0gMDtcbiAgICBjb25zdCBkdW1teU1hdCA9IG5ldyBUSFJFRS5NYXRyaXg0KCk7XG5cbiAgICBmb3IgKGxldCBneCA9IDA7IGd4IDwgR1JJRF9OOyBneCsrKSB7XG4gICAgICBmb3IgKGxldCBneiA9IDA7IGd6IDwgR1JJRF9OOyBneisrKSB7XG4gICAgICAgIGNvbnN0IHggPSAtQ1VCRV9IQUxGICsgZ3ggKiBzcGFjaW5nWFo7XG4gICAgICAgIGNvbnN0IHogPSAtQ1VCRV9IQUxGICsgZ3ogKiBzcGFjaW5nWFo7XG5cbiAgICAgICAgLy8gVmVydGljYWwgZ2xvd2luZyBmaWJlci1vcHRpYyBjYWJsZSB1cCB0byB0aGUgc3VyZmFjZSBzaGVsZlxuICAgICAgICBsaW5lUG9zaXRpb25zLnB1c2goeCwgLUNVQkVfSEFMRiAtIDAuMzUsIHosIHgsIDUuNzUsIHopO1xuXG4gICAgICAgIGNvbnN0IGlzR29sZGVuU3RyaW5nID0gKGd4ICsgZ3opICUgMiA9PT0gMDtcbiAgICAgICAgY29uc3QgYmFzZUNvbCA9IGlzR29sZGVuU3RyaW5nXG4gICAgICAgICAgPyBuZXcgVEhSRUUuQ29sb3IoJyNmZmQzNzMnKVxuICAgICAgICAgIDogbmV3IFRIUkVFLkNvbG9yKCcjNWNlNmZmJyk7XG5cbiAgICAgICAgZm9yIChsZXQgbHkgPSAwOyBseSA8IExFVkVMU19ZOyBseSsrKSB7XG4gICAgICAgICAgY29uc3QgeSA9IC1DVUJFX0hBTEYgKyBseSAqIHNwYWNpbmdZO1xuICAgICAgICAgIGNvbnN0IHBvcyA9IG5ldyBUSFJFRS5WZWN0b3IzKHgsIHksIHopO1xuXG4gICAgICAgICAgdGhpcy5kb21Ob2Rlcy5wdXNoKHtcbiAgICAgICAgICAgIGluZGV4OiBpZHgsXG4gICAgICAgICAgICBwb3NpdGlvbjogcG9zLFxuICAgICAgICAgICAgc3RyaW5nSW5kZXg6IHN0cmluZ0lkeCxcbiAgICAgICAgICAgIGxldmVsSW5kZXg6IGx5LFxuICAgICAgICAgICAgYmFzZUNvbG9yOiBiYXNlQ29sLmNsb25lKCksXG4gICAgICAgICAgfSk7XG5cbiAgICAgICAgICBkdW1teU1hdC5tYWtlVHJhbnNsYXRpb24oeCwgeSwgeik7XG4gICAgICAgICAgZG9tTWVzaC5zZXRNYXRyaXhBdChpZHgsIGR1bW15TWF0KTtcbiAgICAgICAgICBkb21NZXNoLnNldENvbG9yQXQoaWR4LCBiYXNlQ29sKTtcbiAgICAgICAgICBwbXRNZXNoLnNldE1hdHJpeEF0KGlkeCwgZHVtbXlNYXQpO1xuICAgICAgICAgIGlkeCsrO1xuICAgICAgICB9XG4gICAgICAgIHN0cmluZ0lkeCsrO1xuICAgICAgfVxuICAgIH1cblxuICAgIGRvbU1lc2guaW5zdGFuY2VNYXRyaXgubmVlZHNVcGRhdGUgPSB0cnVlO1xuICAgIGlmIChkb21NZXNoLmluc3RhbmNlQ29sb3IpIGRvbU1lc2guaW5zdGFuY2VDb2xvci5uZWVkc1VwZGF0ZSA9IHRydWU7XG4gICAgcG10TWVzaC5pbnN0YW5jZU1hdHJpeC5uZWVkc1VwZGF0ZSA9IHRydWU7XG5cbiAgICB0aGlzLnNjZW5lLmFkZChkb21NZXNoKTtcbiAgICB0aGlzLnNjZW5lLmFkZChwbXRNZXNoKTtcblxuICAgIC8vIFZlcnRpY2FsIHNlbnNvciBjYWJsZXNcbiAgICBjb25zdCBjYWJsZUdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGNhYmxlR2VvLnNldEF0dHJpYnV0ZSgncG9zaXRpb24nLCBuZXcgVEhSRUUuRmxvYXQzMkJ1ZmZlckF0dHJpYnV0ZShsaW5lUG9zaXRpb25zLCAzKSk7XG4gICAgY29uc3QgY2FibGVNYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6ICcjMzQ4OWM4JyxcbiAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgb3BhY2l0eTogMC4zNixcbiAgICB9KTtcbiAgICB0aGlzLnNjZW5lLmFkZChuZXcgVEhSRUUuTGluZVNlZ21lbnRzKGNhYmxlR2VvLCBjYWJsZU1hdCkpO1xuXG4gICAgcmV0dXJuIHsgZG9tTWVzaCwgcG10TWVzaCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhcHBoaXJlUmVnaW9uSGlnaGxpZ2h0KCk6IHtcbiAgICBtZXNoOiBUSFJFRS5NZXNoO1xuICAgIG1hdDogVEhSRUUuU2hhZGVyTWF0ZXJpYWw7XG4gIH0ge1xuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KDIuMTUsIDIuMTUsIENVQkVfSEFMRiAqIDIgKyAwLjYsIDI4LCAxLCB0cnVlKTtcbiAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuU2hhZGVyTWF0ZXJpYWwoe1xuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIHNpZGU6IFRIUkVFLkRvdWJsZVNpZGUsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgIHVuaWZvcm1zOiB7XG4gICAgICAgIHVUaW1lOiB7IHZhbHVlOiAwIH0sXG4gICAgICAgIHVPcGFjaXR5OiB7IHZhbHVlOiAwLjI1IH0sXG4gICAgICB9LFxuICAgICAgdmVydGV4U2hhZGVyOiBgXG4gICAgICAgIHZhcnlpbmcgdmVjMiB2VXY7XG4gICAgICAgIHZvaWQgbWFpbigpIHtcbiAgICAgICAgICB2VXYgPSB1djtcbiAgICAgICAgICBnbF9Qb3NpdGlvbiA9IHByb2plY3Rpb25NYXRyaXggKiBtb2RlbFZpZXdNYXRyaXggKiB2ZWM0KHBvc2l0aW9uLCAxLjApO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgICAgZnJhZ21lbnRTaGFkZXI6IGBcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1VGltZTtcbiAgICAgICAgdW5pZm9ybSBmbG9hdCB1T3BhY2l0eTtcbiAgICAgICAgdmFyeWluZyB2ZWMyIHZVdjtcbiAgICAgICAgdm9pZCBtYWluKCkge1xuICAgICAgICAgIGZsb2F0IGVkZ2UgPSBzbW9vdGhzdGVwKDAuMCwgMC4xNSwgdlV2LnkpICogKDEuMCAtIHNtb290aHN0ZXAoMC44NSwgMS4wLCB2VXYueSkpO1xuICAgICAgICAgIGZsb2F0IHNjYW4gPSAwLjY1ICsgMC4zNSAqIHNpbih2VXYueSAqIDI0LjAgLSB1VGltZSAqIDMuNSk7XG4gICAgICAgICAgdmVjMyBjb2wgPSB2ZWMzKDAuMjQsIDAuNzIsIDEuMCk7XG4gICAgICAgICAgZ2xfRnJhZ0NvbG9yID0gdmVjNChjb2wsIGVkZ2UgKiBzY2FuICogdU9wYWNpdHkpO1xuICAgICAgICB9XG4gICAgICBgLFxuICAgIH0pO1xuICAgIGNvbnN0IG1lc2ggPSBuZXcgVEhSRUUuTWVzaChnZW8sIG1hdCk7XG4gICAgbWVzaC52aXNpYmxlID0gZmFsc2U7XG4gICAgcmV0dXJuIHsgbWVzaCwgbWF0IH07XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkVHJhY2tQb29sKCk6IHZvaWQge1xuICAgIGNvbnN0IGJlYW1HZW8gPSBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjA2LCAwLjA2LCAxLCA4LCAxLCB0cnVlKTtcbiAgICBjb25zdCBoaXRHZW8gPSBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjgyLCAwLjgyLCAxLCA4LCAxLCBmYWxzZSk7XG4gICAgY29uc3QgaGVhZEdlbyA9IG5ldyBUSFJFRS5TcGhlcmVHZW9tZXRyeSgwLjMyLCAxNCwgMTIpO1xuICAgIGNvbnN0IGNvbmVHZW8gPSBuZXcgVEhSRUUuQ29uZUdlb21ldHJ5KDAuODgsIDEuNzUsIDE4LCAxLCB0cnVlKTtcbiAgICBjb25zdCByaW5nR2VvID0gbmV3IFRIUkVFLlJpbmdHZW9tZXRyeSgwLjg1LCAxLjAyLCAyOCk7XG4gICAgY29uc3QgY2hldkdlbyA9IG5ldyBUSFJFRS5Db25lR2VvbWV0cnkoMC4yMiwgMC40MiwgNik7XG5cbiAgICBjb25zdCBoaXRNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjAsXG4gICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICB9KTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgUE9PTF9TSVpFOyBpKyspIHtcbiAgICAgIGNvbnN0IGdyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gICAgICBncm91cC52aXNpYmxlID0gZmFsc2U7XG5cbiAgICAgIGNvbnN0IGJlYW1NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogJyM1Y2U2ZmYnLFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC42LFxuICAgICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgICAgZGVwdGhXcml0ZTogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIGNvbnN0IGJlYW0gPSBuZXcgVEhSRUUuTWVzaChiZWFtR2VvLCBiZWFtTWF0KTtcbiAgICAgIGdyb3VwLmFkZChiZWFtKTtcblxuICAgICAgY29uc3Qgd2F2ZUhlYWRNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC45NSxcbiAgICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCB3YXZlSGVhZCA9IG5ldyBUSFJFRS5NZXNoKGhlYWRHZW8sIHdhdmVIZWFkTWF0KTtcbiAgICAgIGdyb3VwLmFkZCh3YXZlSGVhZCk7XG5cbiAgICAgIGNvbnN0IGNoZXJlbmtvdkNvbmVNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogJyMzZGM0ZmYnLFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC4zNSxcbiAgICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBjaGVyZW5rb3ZDb25lID0gbmV3IFRIUkVFLk1lc2goY29uZUdlbywgY2hlcmVua292Q29uZU1hdCk7XG4gICAgICBncm91cC5hZGQoY2hlcmVua292Q29uZSk7XG5cbiAgICAgIGNvbnN0IHNlbGVjdFJpbmdNYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogJyM1Y2U2ZmYnLFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC44NSxcbiAgICAgICAgc2lkZTogVEhSRUUuRG91YmxlU2lkZSxcbiAgICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBzZWxlY3RSaW5nID0gbmV3IFRIUkVFLk1lc2gocmluZ0dlbywgc2VsZWN0UmluZ01hdCk7XG4gICAgICBncm91cC5hZGQoc2VsZWN0UmluZyk7XG5cbiAgICAgIGNvbnN0IGNoZXZyb25NYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogJyNmZmNmNjYnLFxuICAgICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgICAgb3BhY2l0eTogMC44NSxcbiAgICAgICAgYmxlbmRpbmc6IFRIUkVFLkFkZGl0aXZlQmxlbmRpbmcsXG4gICAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBjaGV2cm9uczogVEhSRUUuTWVzaFtdID0gW107XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDQ7IGMrKykge1xuICAgICAgICBjb25zdCBjaCA9IG5ldyBUSFJFRS5NZXNoKGNoZXZHZW8sIGNoZXZyb25NYXQpO1xuICAgICAgICBncm91cC5hZGQoY2gpO1xuICAgICAgICBjaGV2cm9ucy5wdXNoKGNoKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgaGl0TWVzaCA9IG5ldyBUSFJFRS5NZXNoKGhpdEdlbywgaGl0TWF0KTtcbiAgICAgIGhpdE1lc2gudXNlckRhdGEucG9vbEluZGV4ID0gaTtcbiAgICAgIGdyb3VwLmFkZChoaXRNZXNoKTtcblxuICAgICAgdGhpcy5zY2VuZS5hZGQoZ3JvdXApO1xuICAgICAgdGhpcy50cmFja1Bvb2wucHVzaCh7XG4gICAgICAgIGdyb3VwLFxuICAgICAgICBiZWFtLFxuICAgICAgICBiZWFtTWF0LFxuICAgICAgICB3YXZlSGVhZCxcbiAgICAgICAgd2F2ZUhlYWRNYXQsXG4gICAgICAgIGNoZXJlbmtvdkNvbmUsXG4gICAgICAgIGNoZXJlbmtvdkNvbmVNYXQsXG4gICAgICAgIHNlbGVjdFJpbmcsXG4gICAgICAgIHNlbGVjdFJpbmdNYXQsXG4gICAgICAgIGhpdE1lc2gsXG4gICAgICAgIGNoZXZyb25zLFxuICAgICAgICBjaGV2cm9uTWF0LFxuICAgICAgICBhc3NpZ25lZFRyYWNrSWQ6IG51bGwsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU3Rvcm1QYXJ0aWNsZXMoKToge1xuICAgIHBvaW50czogVEhSRUUuUG9pbnRzO1xuICAgIG1hdDogVEhSRUUuUG9pbnRzTWF0ZXJpYWw7XG4gICAgcG9zaXRpb25zOiBGbG9hdDMyQXJyYXk7XG4gIH0ge1xuICAgIGNvbnN0IGNvdW50ID0gMTQwO1xuICAgIGNvbnN0IHBvc2l0aW9ucyA9IG5ldyBGbG9hdDMyQXJyYXkoY291bnQgKiAzKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIHBvc2l0aW9uc1tpICogM10gPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMC4yO1xuICAgICAgcG9zaXRpb25zW2kgKiAzICsgMV0gPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMC4yO1xuICAgICAgcG9zaXRpb25zW2kgKiAzICsgMl0gPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMC4yO1xuICAgIH1cbiAgICBjb25zdCBnZW8gPSBuZXcgVEhSRUUuQnVmZmVyR2VvbWV0cnkoKTtcbiAgICBnZW8uc2V0QXR0cmlidXRlKCdwb3NpdGlvbicsIG5ldyBUSFJFRS5CdWZmZXJBdHRyaWJ1dGUocG9zaXRpb25zLCAzKSk7XG4gICAgY29uc3QgbWF0ID0gbmV3IFRIUkVFLlBvaW50c01hdGVyaWFsKHtcbiAgICAgIGNvbG9yOiAnI2ZmYWI1ZScsXG4gICAgICBzaXplOiAwLjE4LFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjAsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIGNvbnN0IHBvaW50cyA9IG5ldyBUSFJFRS5Qb2ludHMoZ2VvLCBtYXQpO1xuICAgIHJldHVybiB7IHBvaW50cywgbWF0LCBwb3NpdGlvbnMgfTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRBbWJpZW50U3BhcmtsZXMoKTogdm9pZCB7XG4gICAgY29uc3QgY291bnQgPSAxMTA7XG4gICAgY29uc3QgcG9zID0gbmV3IEZsb2F0MzJBcnJheShjb3VudCAqIDMpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgcG9zW2kgKiAzXSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI0O1xuICAgICAgcG9zW2kgKiAzICsgMV0gPSAtNiArIE1hdGgucmFuZG9tKCkgKiAxODtcbiAgICAgIHBvc1tpICogMyArIDJdID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjQ7XG4gICAgfVxuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGdlby5zZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJywgbmV3IFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZShwb3MsIDMpKTtcbiAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuUG9pbnRzTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6ICcjODhkZGZmJyxcbiAgICAgIHNpemU6IDAuMTEsXG4gICAgICB0cmFuc3BhcmVudDogdHJ1ZSxcbiAgICAgIG9wYWNpdHk6IDAuMzUsXG4gICAgICBibGVuZGluZzogVEhSRUUuQWRkaXRpdmVCbGVuZGluZyxcbiAgICAgIGRlcHRoV3JpdGU6IGZhbHNlLFxuICAgIH0pO1xuICAgIHRoaXMuc2NlbmUuYWRkKG5ldyBUSFJFRS5Qb2ludHMoZ2VvLCBtYXQpKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlckRvd24gPSAoZTogUG9pbnRlckV2ZW50KTogdm9pZCA9PiB7XG4gICAgdGhpcy5wb2ludGVyRG93blBvcyA9IHsgeDogZS5jbGllbnRYLCB5OiBlLmNsaWVudFkgfTtcbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJVcCA9IChlOiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAoIXRoaXMub25UcmFja0NsaWNrQ2FsbGJhY2spIHJldHVybjtcbiAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIHRoaXMucG9pbnRlckRvd25Qb3MueDtcbiAgICBjb25zdCBkeSA9IGUuY2xpZW50WSAtIHRoaXMucG9pbnRlckRvd25Qb3MueTtcbiAgICAvLyBPbmx5IHRyZWF0IGFzIGEgY2xpY2svdGFwIGlmIHRoZSB1c2VyIGRpZG4ndCBkcmFnIHRvIG9yYml0XG4gICAgaWYgKE1hdGguaHlwb3QoZHgsIGR5KSA+IDEwKSByZXR1cm47XG5cbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy5wb2ludGVyTmRjLnggPSAoKGUuY2xpZW50WCAtIHJlY3QubGVmdCkgLyByZWN0LndpZHRoKSAqIDIgLSAxO1xuICAgIHRoaXMucG9pbnRlck5kYy55ID0gLSgoZS5jbGllbnRZIC0gcmVjdC50b3ApIC8gcmVjdC5oZWlnaHQpICogMiArIDE7XG5cbiAgICB0aGlzLnJheWNhc3Rlci5zZXRGcm9tQ2FtZXJhKHRoaXMucG9pbnRlck5kYywgdGhpcy5jYW1lcmEpO1xuICAgIGNvbnN0IGhpdE1lc2hlcyA9IHRoaXMudHJhY2tQb29sXG4gICAgICAuZmlsdGVyKChwKSA9PiBwLmdyb3VwLnZpc2libGUgJiYgcC5hc3NpZ25lZFRyYWNrSWQgIT09IG51bGwpXG4gICAgICAubWFwKChwKSA9PiBwLmhpdE1lc2gpO1xuXG4gICAgaWYgKGhpdE1lc2hlcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGNvbnN0IGhpdHMgPSB0aGlzLnJheWNhc3Rlci5pbnRlcnNlY3RPYmplY3RzKGhpdE1lc2hlcywgZmFsc2UpO1xuICAgIGlmIChoaXRzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IHBJZHggPSBoaXRzWzBdLm9iamVjdC51c2VyRGF0YS5wb29sSW5kZXggYXMgbnVtYmVyO1xuICAgICAgY29uc3QgdHJhY2tJZCA9IHRoaXMudHJhY2tQb29sW3BJZHhdPy5hc3NpZ25lZFRyYWNrSWQ7XG4gICAgICBpZiAodHJhY2tJZCAhPT0gbnVsbCAmJiB0cmFja0lkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgdGhpcy5vblRyYWNrQ2xpY2tDYWxsYmFjayh0cmFja0lkKTtcbiAgICAgIH1cbiAgICB9XG4gIH07XG5cbiAgcHJpdmF0ZSBoYW5kbGVDb250ZXh0TG9zdCA9IChlOiBFdmVudCk6IHZvaWQgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfTtcblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KHdpbmRvdy5pbm5lckhlaWdodCwgMSk7XG4gICAgdGhpcy5jYW1lcmEuYXNwZWN0ID0gdyAvIGg7XG4gICAgdGhpcy5jYW1lcmEudXBkYXRlUHJvamVjdGlvbk1hdHJpeCgpO1xuICAgIHRoaXMucmVuZGVyZXIuc2V0U2l6ZSh3LCBoLCBmYWxzZSk7XG4gICAgdGhpcy5jb21wb3Nlci5zZXRTaXplKHcsIGgpO1xuICAgIHRoaXMuYmxvb21QYXNzLnNldFNpemUoXG4gICAgICBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHcgKiAwLjUpKSxcbiAgICAgIE1hdGgubWF4KDEsIE1hdGguZmxvb3IoaCAqIDAuNSkpXG4gICAgKTtcbiAgfTtcbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgdHlwZSB7IEVmZmVjdENvbXBvc2VyIH0gZnJvbSAndGhyZWUvYWRkb25zL3Bvc3Rwcm9jZXNzaW5nL0VmZmVjdENvbXBvc2VyLmpzJztcblxuZXhwb3J0IGludGVyZmFjZSBXYXJtdXBPcHRpb25zIHtcbiAgcmVuZGVyZXI6IFRIUkVFLldlYkdMUmVuZGVyZXI7XG4gIHNjZW5lOiBUSFJFRS5TY2VuZTtcbiAgY2FtZXJhOiBUSFJFRS5DYW1lcmE7XG4gIGNvbXBvc2VyPzogRWZmZWN0Q29tcG9zZXI7XG4gIGRlZmVycmVkT2JqZWN0cz86IFRIUkVFLk9iamVjdDNEW107XG4gIHRleHR1cmVzPzogVEhSRUUuVGV4dHVyZVtdO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gd2FybXVwU2hhZGVycyh7XG4gIHJlbmRlcmVyLFxuICBzY2VuZSxcbiAgY2FtZXJhLFxuICBjb21wb3NlcixcbiAgZGVmZXJyZWRPYmplY3RzID0gW10sXG4gIHRleHR1cmVzID0gW10sXG59OiBXYXJtdXBPcHRpb25zKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHNhdmVkU3RhdGU6IEFycmF5PHtcbiAgICBvYmo6IFRIUkVFLk9iamVjdDNEO1xuICAgIHZpc2libGU6IGJvb2xlYW47XG4gICAgZnJ1c3R1bUN1bGxlZDogYm9vbGVhbjtcbiAgfT4gPSBbXTtcblxuICBjb25zdCBsaXZlVmlzaWJsZUxpZ2h0cyA9IG5ldyBTZXQ8VEhSRUUuTGlnaHQ+KCk7XG4gIHNjZW5lLnRyYXZlcnNlVmlzaWJsZSgob2JqKSA9PiB7XG4gICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkxpZ2h0KSBsaXZlVmlzaWJsZUxpZ2h0cy5hZGQob2JqKTtcbiAgfSk7XG5cbiAgY29uc3Qgc3RhZ2luZ0dyb3VwID0gbmV3IFRIUkVFLkdyb3VwKCk7XG4gIHN0YWdpbmdHcm91cC5uYW1lID0gJ19TaGFkZXJXYXJtdXBTdGFnaW5nJztcbiAgZm9yIChjb25zdCBvYmogb2YgZGVmZXJyZWRPYmplY3RzKSB7XG4gICAgaWYgKCFvYmoucGFyZW50KSBzdGFnaW5nR3JvdXAuYWRkKG9iaik7XG4gIH1cbiAgaWYgKHN0YWdpbmdHcm91cC5jaGlsZHJlbi5sZW5ndGggPiAwKSBzY2VuZS5hZGQoc3RhZ2luZ0dyb3VwKTtcblxuICBjb25zdCBwcmV2VGFyZ2V0ID0gcmVuZGVyZXIuZ2V0UmVuZGVyVGFyZ2V0KCk7XG4gIGNvbnN0IHVzZXNPZmZzY3JlZW5QYXNzID1cbiAgICBjb21wb3NlciAhPT0gdW5kZWZpbmVkICYmXG4gICAgY29tcG9zZXIucGFzc2VzLmZpbHRlcigocGFzcykgPT4gcGFzcy5lbmFibGVkKS5sZW5ndGggPiAxO1xuXG4gIHRyeSB7XG4gICAgc2NlbmUudHJhdmVyc2UoKG9iaikgPT4ge1xuICAgICAgaWYgKG9iaiBpbnN0YW5jZW9mIFRIUkVFLkxpZ2h0KSB7XG4gICAgICAgIGlmIChvYmoudmlzaWJsZSAmJiAhbGl2ZVZpc2libGVMaWdodHMuaGFzKG9iaikpIHtcbiAgICAgICAgICBzYXZlZFN0YXRlLnB1c2goe1xuICAgICAgICAgICAgb2JqLFxuICAgICAgICAgICAgdmlzaWJsZTogb2JqLnZpc2libGUsXG4gICAgICAgICAgICBmcnVzdHVtQ3VsbGVkOiBvYmouZnJ1c3R1bUN1bGxlZCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBvYmoudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChvYmogaW5zdGFuY2VvZiBUSFJFRS5DYW1lcmEpIHJldHVybjtcbiAgICAgIGlmICghb2JqLnZpc2libGUgfHwgb2JqLmZydXN0dW1DdWxsZWQpIHtcbiAgICAgICAgc2F2ZWRTdGF0ZS5wdXNoKHtcbiAgICAgICAgICBvYmosXG4gICAgICAgICAgdmlzaWJsZTogb2JqLnZpc2libGUsXG4gICAgICAgICAgZnJ1c3R1bUN1bGxlZDogb2JqLmZydXN0dW1DdWxsZWQsXG4gICAgICAgIH0pO1xuICAgICAgICBvYmoudmlzaWJsZSA9IHRydWU7XG4gICAgICAgIG9iai5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IHRleCBvZiB0ZXh0dXJlcykgcmVuZGVyZXIuaW5pdFRleHR1cmUodGV4KTtcblxuICAgIGlmICh1c2VzT2Zmc2NyZWVuUGFzcyAmJiBjb21wb3Nlcikge1xuICAgICAgcmVuZGVyZXIuc2V0UmVuZGVyVGFyZ2V0KGNvbXBvc2VyLnJlYWRCdWZmZXIpO1xuICAgIH1cbiAgICBhd2FpdCByZW5kZXJlci5jb21waWxlQXN5bmMoc2NlbmUsIGNhbWVyYSk7XG4gICAgaWYgKHVzZXNPZmZzY3JlZW5QYXNzKSByZW5kZXJlci5zZXRSZW5kZXJUYXJnZXQocHJldlRhcmdldCk7XG5cbiAgICBpZiAoY29tcG9zZXIpIGNvbXBvc2VyLnJlbmRlcigpO1xuICAgIGVsc2UgcmVuZGVyZXIucmVuZGVyKHNjZW5lLCBjYW1lcmEpO1xuXG4gICAgYXdhaXQgbmV3IFByb21pc2U8dm9pZD4oKHJlc29sdmUpID0+IHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiByZXNvbHZlKCkpKTtcbiAgfSBmaW5hbGx5IHtcbiAgICBpZiAodXNlc09mZnNjcmVlblBhc3MpIHJlbmRlcmVyLnNldFJlbmRlclRhcmdldChwcmV2VGFyZ2V0KTtcbiAgICBmb3IgKGNvbnN0IGVudHJ5IG9mIHNhdmVkU3RhdGUpIHtcbiAgICAgIGVudHJ5Lm9iai52aXNpYmxlID0gZW50cnkudmlzaWJsZTtcbiAgICAgIGVudHJ5Lm9iai5mcnVzdHVtQ3VsbGVkID0gZW50cnkuZnJ1c3R1bUN1bGxlZDtcbiAgICB9XG4gICAgaWYgKHN0YWdpbmdHcm91cC5wYXJlbnQpIHtcbiAgICAgIGZvciAoY29uc3QgY2hpbGQgb2YgWy4uLnN0YWdpbmdHcm91cC5jaGlsZHJlbl0pIHN0YWdpbmdHcm91cC5yZW1vdmUoY2hpbGQpO1xuICAgICAgc2NlbmUucmVtb3ZlKHN0YWdpbmdHcm91cCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHR5cGUge1xuICBDb3NtaWNQcm9maWxlLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTWVudG9yTWVzc2FnZSxcbiAgUGFydGljbGVFdmVudCxcbiAgUGFydGljbGVUeXBlLFxuICBTYXZlRGF0YSxcbiAgU2hpZnRDb25maWcsXG4gIFR1dG9yaWFsU3RlcCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgQ09TTUlDX1BST0ZJTEVTLCBTSElGVFMgfSBmcm9tICcuLi9kYXRhL3Byb2ZpbGVzJztcbmltcG9ydCB0eXBlIHsgRG9tTm9kZSB9IGZyb20gJy4uL3NjZW5lL0ljZUFycmF5U2NlbmUnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUNhbGxiYWNrcyB7XG4gIG9uU2Z4OiAoXG4gICAga2V5OlxuICAgICAgfCAnY2hlcmVua292X3VwJ1xuICAgICAgfCAnY2hlcmVua292X2Rvd24nXG4gICAgICB8ICdzZWxlY3QnXG4gICAgICB8ICdmaWx0ZXJfb2snXG4gICAgICB8ICduZXV0cmlub19sb2NrJ1xuICAgICAgfCAnZXJyb3InXG4gICAgICB8ICdzdG9ybSdcbiAgICAgIHwgJ3VubG9jaydcbiAgICAgIHwgJ3VpX2NsaWNrJ1xuICApID0+IHZvaWQ7XG4gIG9uQmFubmVyOiAodGV4dDogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnd2FybicgfCAnc3VjY2VzcycsIGR1cmF0aW9uU2VjPzogbnVtYmVyKSA9PiB2b2lkO1xuICBvbk1lbnRvckNoYW5nZTogKG1zZzogTWVudG9yTWVzc2FnZSB8IG51bGwpID0+IHZvaWQ7XG4gIG9uUHJvZmlsZVVubG9ja2VkOiAocHJvZmlsZTogQ29zbWljUHJvZmlsZSwgaXNOZXc6IGJvb2xlYW4sIG5leHRTaGlmdE5hbWU6IHN0cmluZykgPT4gdm9pZDtcbiAgb25TYXZlQ2hlY2twb2ludDogKHNhdmU6IFNhdmVEYXRhKSA9PiB2b2lkO1xuICBvblN0YXRlQ2hhbmdlOiAoKSA9PiB2b2lkO1xufVxuXG5jb25zdCBDVUJFX1NQQU4gPSA0LjU1O1xuXG5leHBvcnQgY2xhc3MgT2JzZXJ2YXRvcnlTaW11bGF0aW9uIHtcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBoaWdoU2NvcmUgPSAwO1xuICBwdWJsaWMgY2xhcml0eSA9IDEwMDsgLy8gMC4uMTAwICg1IGJhcnMgPSAyMCBlYWNoKVxuICBwdWJsaWMgY29tYm8gPSAxO1xuICBwdWJsaWMgc2hpZnRJbmRleCA9IDA7XG4gIHB1YmxpYyBuZXV0cmlub3NUYWdnZWRJblNoaWZ0ID0gMDtcbiAgcHVibGljIHRvdGFsTmV1dHJpbm9zVGFnZ2VkID0gMDtcbiAgcHVibGljIHRvdGFsTXVvbnNGaWx0ZXJlZCA9IDA7XG4gIHB1YmxpYyB0dXRvcmlhbFN0ZXA6IFR1dG9yaWFsU3RlcCA9ICdvcmJpdCc7XG4gIHB1YmxpYyBzbG93TW8gPSBmYWxzZTtcbiAgcHVibGljIHN0b3JtQWN0aXZlID0gZmFsc2U7XG4gIHB1YmxpYyBwYXVzZWQgPSBmYWxzZTtcblxuICBwdWJsaWMgYWN0aXZlVHJhY2tzOiBQYXJ0aWNsZUV2ZW50W10gPSBbXTtcbiAgcHVibGljIHNlbGVjdGVkVHJhY2tJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyB1bmxvY2tlZFByb2ZpbGVzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHB1YmxpYyBjYWxpYnJhdGlvbkRvbmUgPSBmYWxzZTtcblxuICBwcml2YXRlIHJlYWRvbmx5IGRvbU5vZGVzOiBEb21Ob2RlW107XG4gIHByaXZhdGUgcmVhZG9ubHkgY2I6IFNpbUNhbGxiYWNrcztcbiAgcHJpdmF0ZSBuZXh0VHJhY2tJZCA9IDE7XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgc3Rvcm1UaW1lciA9IDE0O1xuICBwcml2YXRlIHN0b3JtRHVyYXRpb25MZWZ0ID0gMDtcbiAgcHJpdmF0ZSBzdG9ybUV4cGxhaW5lZCA9IGZhbHNlO1xuICBwcml2YXRlIHNsb3dNb0V4cGxhaW5lZCA9IGZhbHNlO1xuICBwcml2YXRlIGd1YXJhbnRlZWROZXV0cmlub0NvdW50ZXIgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGRvbU5vZGVzOiBEb21Ob2RlW10sIGNiOiBTaW1DYWxsYmFja3MpIHtcbiAgICB0aGlzLmRvbU5vZGVzID0gZG9tTm9kZXM7XG4gICAgdGhpcy5jYiA9IGNiO1xuICB9XG5cbiAgcHVibGljIGh5ZHJhdGVTYXZlKHNhdmU6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5oaWdoU2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZS5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgc2F2ZS5oaWdoU2NvcmUpIDogMDtcbiAgICB0aGlzLmNhbGlicmF0aW9uRG9uZSA9IEJvb2xlYW4oc2F2ZS5jYWxpYnJhdGlvbkRvbmUpO1xuICAgIHRoaXMudW5sb2NrZWRQcm9maWxlcyA9IG5ldyBTZXQoXG4gICAgICBBcnJheS5pc0FycmF5KHNhdmUudW5sb2NrZWRQcm9maWxlcykgPyBzYXZlLnVubG9ja2VkUHJvZmlsZXMgOiBbXVxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgYnVpbGRTYXZlKCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgYmVzdFNoaWZ0OiBNYXRoLm1heCgxLCB0aGlzLnNoaWZ0SW5kZXggKyAxKSxcbiAgICAgIGNhbGlicmF0aW9uRG9uZTogdGhpcy5jYWxpYnJhdGlvbkRvbmUsXG4gICAgICB1bmxvY2tlZFByb2ZpbGVzOiBBcnJheS5mcm9tKHRoaXMudW5sb2NrZWRQcm9maWxlcyksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50U2hpZnQoKTogU2hpZnRDb25maWcge1xuICAgIHJldHVybiBTSElGVFNbTWF0aC5taW4odGhpcy5zaGlmdEluZGV4LCBTSElGVFMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3U2Vzc2lvbihza2lwQ2FsaWJyYXRpb24gPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuY2xhcml0eSA9IDEwMDtcbiAgICB0aGlzLmNvbWJvID0gMTtcbiAgICB0aGlzLnNoaWZ0SW5kZXggPSAwO1xuICAgIHRoaXMubmV1dHJpbm9zVGFnZ2VkSW5TaGlmdCA9IDA7XG4gICAgdGhpcy50b3RhbE5ldXRyaW5vc1RhZ2dlZCA9IDA7XG4gICAgdGhpcy50b3RhbE11b25zRmlsdGVyZWQgPSAwO1xuICAgIHRoaXMuYWN0aXZlVHJhY2tzID0gW107XG4gICAgdGhpcy5zZWxlY3RlZFRyYWNrSWQgPSBudWxsO1xuICAgIHRoaXMuc2xvd01vID0gZmFsc2U7XG4gICAgdGhpcy5zdG9ybUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc3Rvcm1EdXJhdGlvbkxlZnQgPSAwO1xuICAgIHRoaXMuc3Rvcm1UaW1lciA9IDEzO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuODtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuXG4gICAgaWYgKHNraXBDYWxpYnJhdGlvbikge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAnZG9uZSc7XG4gICAgICB0aGlzLmNhbGlicmF0aW9uRG9uZSA9IHRydWU7XG4gICAgICB0aGlzLmNiLm9uTWVudG9yQ2hhbmdlKG51bGwpO1xuICAgICAgdGhpcy5jYi5vbkJhbm5lcignU2hpZnQgMSBTdGFydGVkIFx1MDBCNyBDYXRjaCAyIFVwd2FyZCBDb3NtaWMgTmV1dHJpbm9zIScsICdpbmZvJywgMy41KTtcbiAgICAgIHRoaXMuc3Bhd25FdmVudCgnbXVvbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9ICdvcmJpdCc7XG4gICAgICB0aGlzLnNob3dDYWxpYnJhdGlvbk9yYml0TWVudG9yKCk7XG4gICAgfVxuXG4gICAgdGhpcy5jYi5vblN0YXRlQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgcmV0cnlDdXJyZW50U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5jbGFyaXR5ID0gMTAwO1xuICAgIHRoaXMuY29tYm8gPSAxO1xuICAgIHRoaXMubmV1dHJpbm9zVGFnZ2VkSW5TaGlmdCA9IDA7XG4gICAgdGhpcy5hY3RpdmVUcmFja3MgPSBbXTtcbiAgICB0aGlzLnNlbGVjdGVkVHJhY2tJZCA9IG51bGw7XG4gICAgdGhpcy5zdG9ybUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc3Rvcm1EdXJhdGlvbkxlZnQgPSAwO1xuICAgIHRoaXMuc3Rvcm1UaW1lciA9IDE0O1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuOTtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gJ2RvbmUnO1xuICAgIHRoaXMuY2Iub25NZW50b3JDaGFuZ2UobnVsbCk7XG4gICAgdGhpcy5jYi5vbkJhbm5lcihgUmV0cnlpbmcgJHt0aGlzLmdldEN1cnJlbnRTaGlmdCgpLm5hbWV9YCwgJ2luZm8nLCAzLjApO1xuICAgIHRoaXMuc3Bhd25FdmVudCgnbXVvbicpO1xuICAgIHRoaXMuY2Iub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHVibGljIG5vdGlmeVVzZXJPcmJpdGVkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAnb3JiaXQnKSB7XG4gICAgICB0aGlzLmFkdmFuY2VUb011b25XYXJtdXAoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYWR2YW5jZVRvTXVvbldhcm11cCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgIT09ICdvcmJpdCcpIHJldHVybjtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9ICdtdW9uX3dhcm11cCc7XG4gICAgdGhpcy5hY3RpdmVUcmFja3MgPSBbXTtcbiAgICBjb25zdCBtdW9uID0gdGhpcy5zcGF3bkV2ZW50KCdtdW9uJywgdHJ1ZSk7XG4gICAgdGhpcy5zZWxlY3RlZFRyYWNrSWQgPSBtdW9uLmlkO1xuICAgIHRoaXMuY2Iub25NZW50b3JDaGFuZ2Uoe1xuICAgICAgc3RlcEJhZGdlOiAnQ2FsaWJyYXRpb24gMi8zJyxcbiAgICAgIHRpdGxlOiAnV2FybS1VcDogVHJhY2UgYSBEb3dud2FyZCBBdG1vc3BoZXJpYyBNdW9uJyxcbiAgICAgIGJvZHlIdG1sOlxuICAgICAgICAnV2F0Y2ggdGhlIGFtYmVyLWdvbGQgPHN0cm9uZz5DaGVyZW5rb3YgZmxhc2g8L3N0cm9uZz4gdHJhdmVsIDxzdHJvbmc+RE9XTldBUkQgKFx1MjE5Myk8L3N0cm9uZz4gZnJvbSB0aGUgc2t5IGFib3ZlLiBQYXJ0aWNsZXMgY29taW5nIGZyb20gYWJvdmUgKFplbml0aCAmbHQ7IDkwXHUwMEIwKSBhcmUgPHN0cm9uZz5hdG1vc3BoZXJpYyBtdW9uczwvc3Ryb25nPlx1MjAxNGJhY2tncm91bmQgbm9pc2UhIENsaWNrIDxzdHJvbmc+RmlsdGVyIE11b248L3N0cm9uZz4gdG8gY2xlYXIgaXQuJyxcbiAgICB9KTtcbiAgICB0aGlzLmNiLm9uU3RhdGVDaGFuZ2UoKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlVG9OZXV0cmlub1dhcm11cCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9ICduZXV0cmlub193YXJtdXAnO1xuICAgIHRoaXMuYWN0aXZlVHJhY2tzID0gW107XG4gICAgY29uc3QgbmV1dHJpbm8gPSB0aGlzLnNwYXduRXZlbnQoJ25ldXRyaW5vJywgdHJ1ZSk7XG4gICAgdGhpcy5zZWxlY3RlZFRyYWNrSWQgPSBuZXV0cmluby5pZDtcbiAgICB0aGlzLmNiLm9uTWVudG9yQ2hhbmdlKHtcbiAgICAgIHN0ZXBCYWRnZTogJ0NhbGlicmF0aW9uIDMvMycsXG4gICAgICB0aXRsZTogJ1BpbnBvaW50IGFuIFVwd2FyZCBDb3NtaWMgTmV1dHJpbm8hJyxcbiAgICAgIGJvZHlIdG1sOlxuICAgICAgICAnTG9vayBhdCB0aGF0IGx1bWlub3VzIGN5YW4tZ29sZCBmbGFzaCByaXNpbmcgPHN0cm9uZz5VUFdBUkQgKFx1MjE5MSk8L3N0cm9uZz4gZnJvbSBiZW5lYXRoIHRoZSBpY2UhIE9ubHkgYSA8c3Ryb25nPmNvc21pYyBuZXV0cmlubzwvc3Ryb25nPiBjYW4gZmx5IHN0cmFpZ2h0IHRocm91Z2ggdGhlIGVudGlyZSBFYXJ0aCAoWmVuaXRoICZndDsgOTBcdTAwQjApLiBDbGljayA8c3Ryb25nPlRhZyBOZXV0cmlubzwvc3Ryb25nPiB0byBjYXB0dXJlIGl0IScsXG4gICAgICBoaWdobGlnaHRHb2xkOiB0cnVlLFxuICAgIH0pO1xuICAgIHRoaXMuY2Iub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFRyYWNrKHRyYWNrSWQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGZvdW5kID0gdGhpcy5hY3RpdmVUcmFja3MuZmluZCgodCkgPT4gdC5pZCA9PT0gdHJhY2tJZCk7XG4gICAgaWYgKCFmb3VuZCkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRUcmFja0lkID0gZm91bmQuaWQ7XG4gICAgdGhpcy5jYi5vblNmeCgnc2VsZWN0Jyk7XG4gICAgdGhpcy5jYi5vblN0YXRlQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0TmV4dFRyYWNrKCk6IG51bWJlciB8IG51bGwge1xuICAgIGlmICh0aGlzLmFjdGl2ZVRyYWNrcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUcmFja0lkID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICBjb25zdCBpZHggPSB0aGlzLmFjdGl2ZVRyYWNrcy5maW5kSW5kZXgoKHQpID0+IHQuaWQgPT09IHRoaXMuc2VsZWN0ZWRUcmFja0lkKTtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5hY3RpdmVUcmFja3NbKGlkeCArIDEpICUgdGhpcy5hY3RpdmVUcmFja3MubGVuZ3RoXTtcbiAgICB0aGlzLnNlbGVjdGVkVHJhY2tJZCA9IG5leHQuaWQ7XG4gICAgdGhpcy5jYi5vblNmeCgnc2VsZWN0Jyk7XG4gICAgdGhpcy5jYi5vblN0YXRlQ2hhbmdlKCk7XG4gICAgcmV0dXJuIG5leHQuaWQ7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlU2xvd01vKCk6IHZvaWQge1xuICAgIHRoaXMuc2xvd01vID0gIXRoaXMuc2xvd01vO1xuICAgIHRoaXMuY2Iub25TZngoJ3VpX2NsaWNrJyk7XG4gICAgdGhpcy5jYi5vblN0YXRlQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgY2xhc3NpZnlTZWxlY3RlZChjaG9pY2U6IFBhcnRpY2xlVHlwZSk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm4gZmFsc2U7XG4gICAgbGV0IHRyYWNrID0gdGhpcy5hY3RpdmVUcmFja3MuZmluZCgodCkgPT4gdC5pZCA9PT0gdGhpcy5zZWxlY3RlZFRyYWNrSWQpO1xuICAgIGlmICghdHJhY2sgJiYgdGhpcy5hY3RpdmVUcmFja3MubGVuZ3RoID4gMCkge1xuICAgICAgdHJhY2sgPSB0aGlzLmFjdGl2ZVRyYWNrc1swXTtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUcmFja0lkID0gdHJhY2suaWQ7XG4gICAgfVxuICAgIGlmICghdHJhY2spIHJldHVybiBmYWxzZTtcblxuICAgIGNvbnN0IGNvcnJlY3QgPSB0cmFjay50eXBlID09PSBjaG9pY2U7XG5cbiAgICAvLyBIYW5kbGUgY2FsaWJyYXRpb24gd2FybS11cCBnZW50bHkgKG5ldmVyIHBlbmFsaXplIGNsYXJpdHkgZHVyaW5nIHR1dG9yaWFsKVxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gJ211b25fd2FybXVwJykge1xuICAgICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgICAgdGhpcy5jYi5vblNmeCgnZmlsdGVyX29rJyk7XG4gICAgICAgIHRoaXMudG90YWxNdW9uc0ZpbHRlcmVkKys7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgICB0aGlzLmNiLm9uQmFubmVyKCdHcmVhdCBqb2IhIEF0bW9zcGhlcmljIG11b24gbm9pc2UgZmlsdGVyZWQuJywgJ3N1Y2Nlc3MnLCAyLjQpO1xuICAgICAgICB0aGlzLmFkdmFuY2VUb05ldXRyaW5vV2FybXVwKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNiLm9uU2Z4KCdlcnJvcicpO1xuICAgICAgICB0aGlzLmNiLm9uQmFubmVyKFxuICAgICAgICAgICdXYWl0XHUyMDE0bG9vayBhdCB0aGUgZG93bndhcmQgYXJyb3dzIChcdTIxOTMpIGFuZCBaZW5pdGggPCA5MFx1MDBCMC4gVHJ5IEZpbHRlciBNdW9uIScsXG4gICAgICAgICAgJ3dhcm4nLFxuICAgICAgICAgIDMuMlxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5jYi5vblN0YXRlQ2hhbmdlKCk7XG4gICAgICByZXR1cm4gY29ycmVjdDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09ICduZXV0cmlub193YXJtdXAnKSB7XG4gICAgICBpZiAoY29ycmVjdCkge1xuICAgICAgICB0aGlzLmNiLm9uU2Z4KCduZXV0cmlub19sb2NrJyk7XG4gICAgICAgIHRoaXMudG90YWxOZXV0cmlub3NUYWdnZWQrKztcbiAgICAgICAgdGhpcy5zY29yZSArPSAzNTA7XG4gICAgICAgIHRoaXMuY2FsaWJyYXRpb25Eb25lID0gdHJ1ZTtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAnZG9uZSc7XG4gICAgICAgIHRoaXMuYWN0aXZlVHJhY2tzID0gW107XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRUcmFja0lkID0gbnVsbDtcbiAgICAgICAgdGhpcy5zcGF3blRpbWVyID0gMS4xO1xuICAgICAgICB0aGlzLmNiLm9uU2F2ZUNoZWNrcG9pbnQodGhpcy5idWlsZFNhdmUoKSk7XG4gICAgICAgIHRoaXMuY2Iub25CYW5uZXIoJ0NhbGlicmF0aW9uIENvbXBsZXRlISBFbnRlcmluZyBTaGlmdCAxIFx1MDBCNyBRdWlldCBJY2UnLCAnc3VjY2VzcycsIDMuNCk7XG4gICAgICAgIHRoaXMuY2Iub25NZW50b3JDaGFuZ2Uoe1xuICAgICAgICAgIHN0ZXBCYWRnZTogJ0xpdmUgU2hpZnQgMScsXG4gICAgICAgICAgdGl0bGU6ICdPYnNlcnZhdG9yeSBPbmxpbmUgXHUwMEI3IEhhcHB5IEh1bnRpbmchJyxcbiAgICAgICAgICBib2R5SHRtbDpcbiAgICAgICAgICAgICdZb3UgYXJlIG5vdyBsaXZlISA8c3Ryb25nPkZpbHRlciBkb3dud2FyZCBtdW9ucyAoXHUyMTkzKTwvc3Ryb25nPiBhbmQgPHN0cm9uZz5UYWcgdXB3YXJkIGNvc21pYyBuZXV0cmlub3MgKFx1MjE5MSk8L3N0cm9uZz4uIENhdGNoIDxzdHJvbmc+MiBjb3NtaWMgbmV1dHJpbm9zPC9zdHJvbmc+IHRvIHVubG9jayB5b3VyIGZpcnN0IEFzdHJvcGh5c2ljYWwgUHJvZmlsZSEnLFxuICAgICAgICAgIGFjdGlvbkxhYmVsOiAnR290IEl0JyxcbiAgICAgICAgICBvbkFjdGlvbjogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5jYi5vbk1lbnRvckNoYW5nZShudWxsKTtcbiAgICAgICAgICB9LFxuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY2Iub25TZngoJ2Vycm9yJyk7XG4gICAgICAgIHRoaXMuY2Iub25CYW5uZXIoXG4gICAgICAgICAgJ1RoYXQgZmxhc2ggcmlzZXMgVVAgZnJvbSBFYXJ0aCAoXHUyMTkxLCBaZW5pdGggPiA5MFx1MDBCMCkhIFByZXNzIFRhZyBOZXV0cmluby4nLFxuICAgICAgICAgICd3YXJuJyxcbiAgICAgICAgICAzLjJcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2Iub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgcmV0dXJuIGNvcnJlY3Q7XG4gICAgfVxuXG4gICAgLy8gTGl2ZSBTaGlmdCBzY29yaW5nICYgZmVlZGJhY2tcbiAgICB0aGlzLnJlbW92ZVRyYWNrKHRyYWNrLmlkKTtcblxuICAgIGlmIChjb3JyZWN0KSB7XG4gICAgICBpZiAoY2hvaWNlID09PSAnbXVvbicpIHtcbiAgICAgICAgdGhpcy50b3RhbE11b25zRmlsdGVyZWQrKztcbiAgICAgICAgY29uc3QgcHRzID0gMTAwICogdGhpcy5jb21ibztcbiAgICAgICAgdGhpcy5zY29yZSArPSBwdHM7XG4gICAgICAgIHRoaXMuY29tYm8gPSBNYXRoLm1pbig4LCB0aGlzLmNvbWJvICsgMSk7XG4gICAgICAgIHRoaXMuY2Iub25TZngoJ2ZpbHRlcl9vaycpO1xuICAgICAgICB0aGlzLmNiLm9uQmFubmVyKGBNdW9uIEZpbHRlcmVkIFx1MDBCNyArJHtwdHN9IHB0cyAoXHUwMEQ3JHt0aGlzLmNvbWJvfSBzdHJlYWspYCwgJ2luZm8nLCAxLjgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50b3RhbE5ldXRyaW5vc1RhZ2dlZCsrO1xuICAgICAgICB0aGlzLm5ldXRyaW5vc1RhZ2dlZEluU2hpZnQrKztcbiAgICAgICAgY29uc3QgcHRzID0gMzUwICogdGhpcy5jb21ibztcbiAgICAgICAgdGhpcy5zY29yZSArPSBwdHM7XG4gICAgICAgIHRoaXMuY29tYm8gPSBNYXRoLm1pbig4LCB0aGlzLmNvbWJvICsgMSk7XG4gICAgICAgIHRoaXMuY2xhcml0eSA9IE1hdGgubWluKDEwMCwgdGhpcy5jbGFyaXR5ICsgMTApO1xuICAgICAgICB0aGlzLmNiLm9uU2Z4KCduZXV0cmlub19sb2NrJyk7XG4gICAgICAgIHRoaXMuY2Iub25CYW5uZXIoXG4gICAgICAgICAgYENvc21pYyBOZXV0cmlubyBMb2NrZWQhICgke3RyYWNrLmVuZXJneVRlVn0gVGVWKSBcdTAwQjcgKyR7cHRzfSBwdHNgLFxuICAgICAgICAgICdzdWNjZXNzJyxcbiAgICAgICAgICAyLjZcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5jaGVja1NoaWZ0Q29tcGxldGlvbigpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29tYm8gPSAxO1xuICAgICAgdGhpcy5jbGFyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5jbGFyaXR5IC0gMjApO1xuICAgICAgdGhpcy5jYi5vblNmeCgnZXJyb3InKTtcbiAgICAgIGlmICh0cmFjay50eXBlID09PSAnbXVvbicpIHtcbiAgICAgICAgdGhpcy5jYi5vbkJhbm5lcihcbiAgICAgICAgICBgRmFsc2UgQWxhcm0hIFplbml0aCAke3RyYWNrLnplbml0aERlZ31cdTAwQjAgY2FtZSBET1dOIGZyb20gdGhlIHNreSAoQXRtb3NwaGVyaWMgTXVvbikuYCxcbiAgICAgICAgICAnd2FybicsXG4gICAgICAgICAgMy40XG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNiLm9uQmFubmVyKFxuICAgICAgICAgIGBNaXNzZWQgRGlzY292ZXJ5ISBaZW5pdGggJHt0cmFjay56ZW5pdGhEZWd9XHUwMEIwIHJvc2UgVVAgdGhyb3VnaCBFYXJ0aCAoQ29zbWljIE5ldXRyaW5vKS5gLFxuICAgICAgICAgICd3YXJuJyxcbiAgICAgICAgICAzLjRcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmNsYXJpdHkgPD0gMCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEF1dG8tc2VsZWN0IG5leHQgYWN0aXZlIHRyYWNrIGZvciBzbW9vdGggZmxvd1xuICAgIGlmICh0aGlzLnNlbGVjdGVkVHJhY2tJZCA9PT0gbnVsbCAmJiB0aGlzLmFjdGl2ZVRyYWNrcy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkVHJhY2tJZCA9IHRoaXMuYWN0aXZlVHJhY2tzWzBdLmlkO1xuICAgIH1cblxuICAgIHRoaXMuY2Iub25TdGF0ZUNoYW5nZSgpO1xuICAgIHJldHVybiBjb3JyZWN0O1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICBjb25zdCBzaW1EdCA9IHRoaXMuc2xvd01vID8gZHQgKiAwLjMgOiBkdDtcblxuICAgIC8vIEFkdmFuY2UgYWN0aXZlIHRyYWNrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmFjdGl2ZVRyYWNrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdCA9IHRoaXMuYWN0aXZlVHJhY2tzW2ldO1xuICAgICAgLy8gUGhvdG9uIHdhdmUgY3ljbGVzIHJlcGVhdGVkbHkgc28gZGlyZWN0aW9uIGlzIGFsd2F5cyByZWFkYWJsZVxuICAgICAgY29uc3Qgd2F2ZVNwZWVkID0gdC5pc0NhbGlicmF0aW9uID8gMC40MiA6IDAuNjU7XG4gICAgICB0LndhdmVQaGFzZSA9ICh0LndhdmVQaGFzZSArIHNpbUR0ICogd2F2ZVNwZWVkKSAlIDEuMDtcblxuICAgICAgaWYgKCF0LmlzQ2FsaWJyYXRpb24pIHtcbiAgICAgICAgdC5hZ2UgKz0gc2ltRHQ7XG4gICAgICAgIGlmICh0LmFnZSA+PSB0Lm1heExpZmV0aW1lKSB7XG4gICAgICAgICAgdGhpcy5oYW5kbGVUcmFja0V4cGlyZWQodCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgIT09ICdkb25lJykgcmV0dXJuO1xuXG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmdldEN1cnJlbnRTaGlmdCgpO1xuXG4gICAgLy8gSGFuZGxlIEF0bW9zcGhlcmljIE11b24gU3Rvcm0gYnVyc3RzIChpbnRyb2R1Y2VkIGluIFNoaWZ0IDIrKVxuICAgIGlmIChzaGlmdC5oYXNTdG9ybXMpIHtcbiAgICAgIGlmICh0aGlzLnN0b3JtQWN0aXZlKSB7XG4gICAgICAgIHRoaXMuc3Rvcm1EdXJhdGlvbkxlZnQgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLnN0b3JtRHVyYXRpb25MZWZ0IDw9IDApIHtcbiAgICAgICAgICB0aGlzLnN0b3JtQWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5zdG9ybVRpbWVyID0gMTggKyBNYXRoLnJhbmRvbSgpICogODtcbiAgICAgICAgICB0aGlzLmNiLm9uQmFubmVyKCdBdG1vc3BoZXJpYyBNdW9uIFN0b3JtIFN1YnNpZGluZyBcdTAwQjcgQ2xlYXIgSWNlIFJlc3RvcmVkJywgJ2luZm8nLCAyLjQpO1xuICAgICAgICAgIHRoaXMuY2Iub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0b3JtVGltZXIgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLnN0b3JtVGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMudHJpZ2dlckF0bW9zcGhlcmljU3Rvcm0oKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduIG5ldyBwYXJ0aWNsZSBldmVudHNcbiAgICB0aGlzLnNwYXduVGltZXIgLT0gc2ltRHQ7XG4gICAgY29uc3QgbWF4Q2FwID0gdGhpcy5zdG9ybUFjdGl2ZSA/IE1hdGgubWluKDUsIHNoaWZ0Lm1heEFjdGl2ZVRyYWNrcyArIDEpIDogc2hpZnQubWF4QWN0aXZlVHJhY2tzO1xuICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCAmJiB0aGlzLmFjdGl2ZVRyYWNrcy5sZW5ndGggPCBtYXhDYXApIHtcbiAgICAgIHRoaXMuZ3VhcmFudGVlZE5ldXRyaW5vQ291bnRlcisrO1xuICAgICAgY29uc3QgZm9yY2VOZXV0cmlubyA9IHRoaXMuZ3VhcmFudGVlZE5ldXRyaW5vQ291bnRlciA+PSAzO1xuICAgICAgY29uc3QgaXNOZXV0cmlubyA9IGZvcmNlTmV1dHJpbm8gfHwgTWF0aC5yYW5kb20oKSA8IHNoaWZ0Lm5ldXRyaW5vQ2hhbmNlO1xuICAgICAgaWYgKGlzTmV1dHJpbm8pIHRoaXMuZ3VhcmFudGVlZE5ldXRyaW5vQ291bnRlciA9IDA7XG5cbiAgICAgIHRoaXMuc3Bhd25FdmVudChpc05ldXRyaW5vID8gJ25ldXRyaW5vJyA6ICdtdW9uJyk7XG4gICAgICBjb25zdCBpbnRlcnZhbCA9IHRoaXMuc3Rvcm1BY3RpdmUgPyBzaGlmdC5zcGF3bkludGVydmFsU2VjICogMC41OCA6IHNoaWZ0LnNwYXduSW50ZXJ2YWxTZWM7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSBpbnRlcnZhbDtcblxuICAgICAgLy8gSW50cm9kdWNlIFNsb3ctTW8gUmVwbGF5IHRvb2wgZ2VudGx5IGR1cmluZyBTaGlmdCAxIHdoZW4gMisgdHJhY2tzIGFwcGVhclxuICAgICAgaWYgKCF0aGlzLnNsb3dNb0V4cGxhaW5lZCAmJiB0aGlzLnNoaWZ0SW5kZXggPT09IDAgJiYgdGhpcy5hY3RpdmVUcmFja3MubGVuZ3RoID49IDIpIHtcbiAgICAgICAgdGhpcy5zbG93TW9FeHBsYWluZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmNiLm9uTWVudG9yQ2hhbmdlKHtcbiAgICAgICAgICBzdGVwQmFkZ2U6ICdMYWIgVGlwJyxcbiAgICAgICAgICB0aXRsZTogJ1Rvb2wgVW5sb2NrZWQ6IFNsb3ctTW8gUGhvdG9uIFJlcGxheScsXG4gICAgICAgICAgYm9keUh0bWw6XG4gICAgICAgICAgICAnTXVsdGlwbGUgZmxhc2hlcyBpbiB0aGUgaWNlIGF0IG9uY2U/IFRhcCA8c3Ryb25nPlNsb3ctTW88L3N0cm9uZz4gKG9yIHByZXNzIDxzdHJvbmc+U3BhY2U8L3N0cm9uZz4pIHRvIHNsb3cgdGltZSB0byAwLjNcdTAwRDcgc28geW91IGNhbiBjYWxtbHkgY2hlY2sgZWFjaCB0cmFja1x1MjAxOXMgdXB3YXJkIG9yIGRvd253YXJkIHBhdGghJyxcbiAgICAgICAgICBhY3Rpb25MYWJlbDogJ0dvdCBJdCcsXG4gICAgICAgICAgb25BY3Rpb246ICgpID0+IHRoaXMuY2Iub25NZW50b3JDaGFuZ2UobnVsbCksXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdChvcmJpdEFuZ2xlID0gMCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzaGlmdCA9IHRoaXMuZ2V0Q3VycmVudFNoaWZ0KCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IE1hdGguY2VpbCh0aGlzLmNsYXJpdHkgLyAyMCksXG4gICAgICBjbGFyaXR5OiB0aGlzLmNsYXJpdHksXG4gICAgICBjb21ibzogdGhpcy5jb21ibyxcbiAgICAgIHNoaWZ0OiB0aGlzLnNoaWZ0SW5kZXggKyAxLFxuICAgICAgc2hpZnROYW1lOiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gJ2RvbmUnID8gc2hpZnQubmFtZSA6ICdDYWxpYnJhdGlvbicsXG4gICAgICBuZXV0cmlub3NUYWdnZWRJblNoaWZ0OiB0aGlzLm5ldXRyaW5vc1RhZ2dlZEluU2hpZnQsXG4gICAgICBuZXV0cmlub3NOZWVkZWRJblNoaWZ0OiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gJ2RvbmUnID8gc2hpZnQubmV1dHJpbm9zTmVlZGVkIDogMSxcbiAgICAgIHRvdGFsTmV1dHJpbm9zVGFnZ2VkOiB0aGlzLnRvdGFsTmV1dHJpbm9zVGFnZ2VkLFxuICAgICAgdG90YWxNdW9uc0ZpbHRlcmVkOiB0aGlzLnRvdGFsTXVvbnNGaWx0ZXJlZCxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBzdG9ybUFjdGl2ZTogdGhpcy5zdG9ybUFjdGl2ZSxcbiAgICAgIHNsb3dNbzogdGhpcy5zbG93TW8sXG4gICAgICBzZWxlY3RlZFRyYWNrSWQ6IHRoaXMuc2VsZWN0ZWRUcmFja0lkLFxuICAgICAgYWN0aXZlVHJhY2tDb3VudDogdGhpcy5hY3RpdmVUcmFja3MubGVuZ3RoLFxuICAgICAgdW5sb2NrZWRQcm9maWxlczogQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkUHJvZmlsZXMpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIG9yYml0QW5nbGUsXG4gICAgICAgIHNlbGVjdGVkVHJhY2tJZDogdGhpcy5zZWxlY3RlZFRyYWNrSWQsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHNob3dDYWxpYnJhdGlvbk9yYml0TWVudG9yKCk6IHZvaWQge1xuICAgIHRoaXMuY2Iub25NZW50b3JDaGFuZ2Uoe1xuICAgICAgc3RlcEJhZGdlOiAnQ2FsaWJyYXRpb24gMS8zJyxcbiAgICAgIHRpdGxlOiAnV2VsY29tZSB0byB0aGUgU291dGggUG9sZSBEZWVwLUljZSBPYnNlcnZhdG9yeScsXG4gICAgICBib2R5SHRtbDpcbiAgICAgICAgJ1lvdVx1MjAxOXJlIGxvb2tpbmcgMiBrbSBiZW5lYXRoIEFudGFyY3RpY2EgYXQgPHN0cm9uZz4zNjAgZ2xhc3MgbGlnaHQgc2Vuc29ycyAoRE9Ncyk8L3N0cm9uZz4gZnJvemVuIGluIGNsZWFyIHNhcHBoaXJlIGljZS4gRHJhZyB0byBvcmJpdCBhcm91bmQgdGhlIGljZSBjdWJlXHUyMDE0b3IgcHJlc3MgPHN0cm9uZz5TdGFydCBXYXJtLVVwPC9zdHJvbmc+IHdoZW4gcmVhZHkhJyxcbiAgICAgIGFjdGlvbkxhYmVsOiAnU3RhcnQgV2FybS1VcCcsXG4gICAgICBvbkFjdGlvbjogKCkgPT4gdGhpcy5hZHZhbmNlVG9NdW9uV2FybXVwKCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJBdG1vc3BoZXJpY1N0b3JtKCk6IHZvaWQge1xuICAgIHRoaXMuc3Rvcm1BY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuc3Rvcm1EdXJhdGlvbkxlZnQgPSA5LjU7XG4gICAgdGhpcy5jYi5vblNmeCgnc3Rvcm0nKTtcbiAgICB0aGlzLmNiLm9uQmFubmVyKCdcdTI2QTAgQVRNT1NQSEVSSUMgTVVPTiBTVE9STSBcdTAwQjcgSGVhdnkgRG93bndhcmQgSW50ZXJmZXJlbmNlIScsICd3YXJuJywgMy41KTtcblxuICAgIGlmICghdGhpcy5zdG9ybUV4cGxhaW5lZCkge1xuICAgICAgdGhpcy5zdG9ybUV4cGxhaW5lZCA9IHRydWU7XG4gICAgICB0aGlzLmNiLm9uTWVudG9yQ2hhbmdlKHtcbiAgICAgICAgc3RlcEJhZGdlOiAnTmV3IFBoZW5vbWVub24nLFxuICAgICAgICB0aXRsZTogJ1N1ZGRlbiBBdG1vc3BoZXJpYyBNdW9uIFN0b3JtIScsXG4gICAgICAgIGJvZHlIdG1sOlxuICAgICAgICAgICdBIHNvbGFyLXdlYXRoZXIgYnVyc3QgaW4gdGhlIHVwcGVyIGF0bW9zcGhlcmUgaXMgc2hvd2VyaW5nIHRoZSBpY2Ugd2l0aCBleHRyYSA8c3Ryb25nPmRvd253YXJkIG11b25zIChcdTIxOTMpPC9zdHJvbmc+ISBGaWx0ZXIgb3V0IHRoZSBub2lzZSBhbmQgc3RheSBhbGVydFx1MjAxNGEgcmVhbCA8c3Ryb25nPnVwd2FyZCBjb3NtaWMgbmV1dHJpbm8gKFx1MjE5MSk8L3N0cm9uZz4gbWF5IHNuZWFrIHRocm91Z2ghJyxcbiAgICAgICAgYWN0aW9uTGFiZWw6ICdVbmRlcnN0b29kJyxcbiAgICAgICAgb25BY3Rpb246ICgpID0+IHRoaXMuY2Iub25NZW50b3JDaGFuZ2UobnVsbCksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biAyIHF1aWNrIG11b25zICsgMSBuZXV0cmlubyBpZiBzcGFjZSBhbGxvd3NcbiAgICBpZiAodGhpcy5hY3RpdmVUcmFja3MubGVuZ3RoIDwgNCkgdGhpcy5zcGF3bkV2ZW50KCdtdW9uJyk7XG4gICAgaWYgKHRoaXMuYWN0aXZlVHJhY2tzLmxlbmd0aCA8IDQpIHRoaXMuc3Bhd25FdmVudCgnbmV1dHJpbm8nKTtcbiAgICB0aGlzLmNiLm9uU3RhdGVDaGFuZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVHJhY2tFeHBpcmVkKHRyYWNrOiBQYXJ0aWNsZUV2ZW50KTogdm9pZCB7XG4gICAgdGhpcy5yZW1vdmVUcmFjayh0cmFjay5pZCk7XG4gICAgaWYgKHRyYWNrLnR5cGUgPT09ICduZXV0cmlubycpIHtcbiAgICAgIHRoaXMuY29tYm8gPSAxO1xuICAgICAgdGhpcy5jbGFyaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5jbGFyaXR5IC0gMTUpO1xuICAgICAgdGhpcy5jYi5vblNmeCgnZXJyb3InKTtcbiAgICAgIHRoaXMuY2Iub25CYW5uZXIoJ0FuIHVwd2FyZCBjb3NtaWMgbmV1dHJpbm8gZmFkZWQgYmVmb3JlIGxvZ2dpbmchJywgJ3dhcm4nLCAyLjQpO1xuICAgICAgaWYgKHRoaXMuY2xhcml0eSA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuY2Iub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1NoaWZ0Q29tcGxldGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCBzaGlmdCA9IHRoaXMuZ2V0Q3VycmVudFNoaWZ0KCk7XG4gICAgaWYgKHRoaXMubmV1dHJpbm9zVGFnZ2VkSW5TaGlmdCA8IHNoaWZ0Lm5ldXRyaW5vc05lZWRlZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHJvZmlsZSA9XG4gICAgICBDT1NNSUNfUFJPRklMRVMuZmluZCgocCkgPT4gcC5pZCA9PT0gc2hpZnQucHJvZmlsZVVubG9ja0lkKSA/PyBDT1NNSUNfUFJPRklMRVNbMF07XG4gICAgY29uc3QgaXNOZXcgPSAhdGhpcy51bmxvY2tlZFByb2ZpbGVzLmhhcyhwcm9maWxlLmlkKTtcbiAgICB0aGlzLnVubG9ja2VkUHJvZmlsZXMuYWRkKHByb2ZpbGUuaWQpO1xuXG4gICAgdGhpcy5zaGlmdEluZGV4ID0gTWF0aC5taW4odGhpcy5zaGlmdEluZGV4ICsgMSwgU0hJRlRTLmxlbmd0aCAtIDEpO1xuICAgIHRoaXMubmV1dHJpbm9zVGFnZ2VkSW5TaGlmdCA9IDA7XG4gICAgdGhpcy5jbGFyaXR5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmNsYXJpdHkgKyAyNSk7XG4gICAgdGhpcy5hY3RpdmVUcmFja3MgPSBbXTtcbiAgICB0aGlzLnNlbGVjdGVkVHJhY2tJZCA9IG51bGw7XG4gICAgdGhpcy5zdG9ybUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcblxuICAgIHRoaXMuY2Iub25TZngoJ3VubG9jaycpO1xuICAgIHRoaXMuY2Iub25TYXZlQ2hlY2twb2ludCh0aGlzLmJ1aWxkU2F2ZSgpKTtcbiAgICB0aGlzLmNiLm9uUHJvZmlsZVVubG9ja2VkKHByb2ZpbGUsIGlzTmV3LCB0aGlzLmdldEN1cnJlbnRTaGlmdCgpLm5hbWUpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICB0aGlzLnN0b3JtQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5jYi5vblNhdmVDaGVja3BvaW50KHRoaXMuYnVpbGRTYXZlKCkpO1xuICAgIHRoaXMuY2Iub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW1vdmVUcmFjayhpZDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVUcmFja3MgPSB0aGlzLmFjdGl2ZVRyYWNrcy5maWx0ZXIoKHQpID0+IHQuaWQgIT09IGlkKTtcbiAgICBpZiAodGhpcy5zZWxlY3RlZFRyYWNrSWQgPT09IGlkKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkVHJhY2tJZCA9IHRoaXMuYWN0aXZlVHJhY2tzLmxlbmd0aCA+IDAgPyB0aGlzLmFjdGl2ZVRyYWNrc1swXS5pZCA6IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkV2ZW50KHR5cGU6IFBhcnRpY2xlVHlwZSwgaXNDYWxpYnJhdGlvbiA9IGZhbHNlKTogUGFydGljbGVFdmVudCB7XG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmdldEN1cnJlbnRTaGlmdCgpO1xuICAgIGNvbnN0IHgxID0gaXNDYWxpYnJhdGlvbiA/IC0xLjggOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2Ljg7XG4gICAgY29uc3QgejEgPSBpc0NhbGlicmF0aW9uID8gLTEuMiA6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYuODtcbiAgICBjb25zdCB4MiA9IGlzQ2FsaWJyYXRpb24gPyAxLjggOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2Ljg7XG4gICAgY29uc3QgejIgPSBpc0NhbGlicmF0aW9uID8gMS4yIDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNi44O1xuXG4gICAgY29uc3Qgc3RhcnQgPSBuZXcgVEhSRUUuVmVjdG9yMyh4MSwgdHlwZSA9PT0gJ211b24nID8gQ1VCRV9TUEFOIDogLUNVQkVfU1BBTiwgejEpO1xuICAgIGNvbnN0IGVuZCA9IG5ldyBUSFJFRS5WZWN0b3IzKHgyLCB0eXBlID09PSAnbXVvbicgPyAtQ1VCRV9TUEFOIDogQ1VCRV9TUEFOLCB6Mik7XG5cbiAgICBjb25zdCBkaXIgPSBuZXcgVEhSRUUuVmVjdG9yMygpLnN1YlZlY3RvcnMoZW5kLCBzdGFydCkubm9ybWFsaXplKCk7XG4gICAgLy8gWmVuaXRoIGFuZ2xlOiBhbmdsZSBmcm9tICtZIGF4aXMgdG93YXJkIGluY29taW5nIGRpcmVjdGlvbiAoLWRpcikuXG4gICAgLy8gSW5jb21pbmcgZnJvbSBzdHJhaWdodCBhYm92ZSAoK1kpIC0+IDBcdTAwQjAsIHN0cmFpZ2h0IGJlbG93ICgtWSwgdGhyb3VnaCBFYXJ0aCkgLT4gMTgwXHUwMEIwLlxuICAgIGNvbnN0IGluY29taW5nWSA9IC1kaXIueTtcbiAgICBjb25zdCB6ZW5pdGhEZWcgPSBNYXRoLnJvdW5kKFxuICAgICAgVEhSRUUuTWF0aFV0aWxzLnJhZFRvRGVnKE1hdGguYWNvcyhUSFJFRS5NYXRoVXRpbHMuY2xhbXAoaW5jb21pbmdZLCAtMSwgMSkpKVxuICAgICk7XG5cbiAgICBjb25zdCBlbmVyZ3lUZVYgPVxuICAgICAgdHlwZSA9PT0gJ25ldXRyaW5vJ1xuICAgICAgICA/IE1hdGgucm91bmQoMjggKyBNYXRoLnJhbmRvbSgpICogMjEwKVxuICAgICAgICA6IE1hdGgucm91bmQoMyArIE1hdGgucmFuZG9tKCkgKiAxOSk7XG5cbiAgICAvLyBGaW5kIG5lYXJieSBET00gc2Vuc29ycyB3aXRoaW4gQ2hlcmVua292IGxpZ2h0IHJhZGl1c1xuICAgIGNvbnN0IGRvbUluZGljZXM6IG51bWJlcltdID0gW107XG4gICAgY29uc3Qgc2VnVmVjID0gbmV3IFRIUkVFLlZlY3RvcjMoKS5zdWJWZWN0b3JzKGVuZCwgc3RhcnQpO1xuICAgIGNvbnN0IGxlblNxID0gTWF0aC5tYXgoc2VnVmVjLmxlbmd0aFNxKCksIDAuMDAxKTtcbiAgICBjb25zdCByYWRpdXMgPSAyLjE1O1xuXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuZG9tTm9kZXMpIHtcbiAgICAgIGNvbnN0IHQgPSBUSFJFRS5NYXRoVXRpbHMuY2xhbXAoXG4gICAgICAgICgobm9kZS5wb3NpdGlvbi54IC0gc3RhcnQueCkgKiBzZWdWZWMueCArXG4gICAgICAgICAgKG5vZGUucG9zaXRpb24ueSAtIHN0YXJ0LnkpICogc2VnVmVjLnkgK1xuICAgICAgICAgIChub2RlLnBvc2l0aW9uLnogLSBzdGFydC56KSAqIHNlZ1ZlYy56KSAvXG4gICAgICAgICAgbGVuU3EsXG4gICAgICAgIDAsXG4gICAgICAgIDFcbiAgICAgICk7XG4gICAgICBjb25zdCBweCA9IHN0YXJ0LnggKyBzZWdWZWMueCAqIHQ7XG4gICAgICBjb25zdCBweSA9IHN0YXJ0LnkgKyBzZWdWZWMueSAqIHQ7XG4gICAgICBjb25zdCBweiA9IHN0YXJ0LnogKyBzZWdWZWMueiAqIHQ7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChub2RlLnBvc2l0aW9uLnggLSBweCwgbm9kZS5wb3NpdGlvbi55IC0gcHksIG5vZGUucG9zaXRpb24ueiAtIHB6KTtcbiAgICAgIGlmIChkaXN0IDw9IHJhZGl1cykge1xuICAgICAgICBkb21JbmRpY2VzLnB1c2gobm9kZS5pbmRleCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgZXZ0OiBQYXJ0aWNsZUV2ZW50ID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dFRyYWNrSWQrKyxcbiAgICAgIHR5cGUsXG4gICAgICBzdGFydCxcbiAgICAgIGVuZCxcbiAgICAgIHplbml0aERlZyxcbiAgICAgIGVuZXJneVRlVixcbiAgICAgIGRvbUluZGljZXMsXG4gICAgICBhZ2U6IDAsXG4gICAgICBtYXhMaWZldGltZTogaXNDYWxpYnJhdGlvbiA/IDk5OSA6IHNoaWZ0LnRyYWNrTGlmZXRpbWVTZWMsXG4gICAgICB3YXZlUGhhc2U6IDAsXG4gICAgICByZXNvbHZlZDogZmFsc2UsXG4gICAgICBpc0NhbGlicmF0aW9uLFxuICAgIH07XG5cbiAgICB0aGlzLmFjdGl2ZVRyYWNrcy5wdXNoKGV2dCk7XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRUcmFja0lkID09PSBudWxsKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkVHJhY2tJZCA9IGV2dC5pZDtcbiAgICB9XG5cbiAgICB0aGlzLmNiLm9uU2Z4KHR5cGUgPT09ICduZXV0cmlubycgPyAnY2hlcmVua292X3VwJyA6ICdjaGVyZW5rb3ZfZG93bicpO1xuICAgIHRoaXMuY2Iub25TdGF0ZUNoYW5nZSgpO1xuICAgIHJldHVybiBldnQ7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvc21pY1Byb2ZpbGUsIEdsb3NzYXJ5RW50cnksIFNoaWZ0Q29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09TTUlDX1BST0ZJTEVTOiBDb3NtaWNQcm9maWxlW10gPSBbXG4gIHtcbiAgICBpZDogJ3N1cGVybm92YScsXG4gICAgdGl0bGU6ICdDb3JlLUNvbGxhcHNlIFN1cGVybm92YScsXG4gICAgY2xhc3NpZmljYXRpb246ICdFeHBsb2RpbmcgR2lhbnQgU3RhciAoU04tMTk4N0EgQ2xhc3MpJyxcbiAgICBkaXN0YW5jZTogJzE2OCwwMDAgTGlnaHQtWWVhcnMnLFxuICAgIGVuZXJneVJhbmdlOiAnMTAgXHUyMDEzIDQwIE1lViBCdXJzdCAvIFRlViBTaG9jaycsXG4gICAgdHlwaWNhbFplbml0aDogJzExOFx1MDBCMCBcdTIwMTMgMTY1XHUwMEIwIChUaHJvdWdoIEVhcnRoKScsXG4gICAgc3VtbWFyeTpcbiAgICAgICdXaGVuIGEgbWFzc2l2ZSBzdGFyIHJ1bnMgb3V0IG9mIGZ1ZWwsIGl0cyBjb3JlIGNvbGxhcHNlcyBpbiBsZXNzIHRoYW4gYSBzZWNvbmQuIEFsbW9zdCA5OSUgb2YgdGhlIGV4cGxvc2lvblx1MjAxOXMgZW5lcmd5IGVzY2FwZXMgaW1tZWRpYXRlbHkgYXMgYSBmbG9vZCBvZiBnaG9zdC1saWtlIG5ldXRyaW5vc1x1MjAxNGhvdXJzIGJlZm9yZSB0aGUgYnJpZ2h0IGZsYXNoIG9mIGxpZ2h0IGV2ZW4gcmVhY2hlcyB0aGUgc3Rhclx1MjAxOXMgc3VyZmFjZSEnLFxuICAgIHdoeUl0TWF0dGVyczpcbiAgICAgICdOZXV0cmlub3MgZ2l2ZSBhc3Ryb25vbWVycyBhbiBlYXJseS13YXJuaW5nIGFsYXJtIHRvIHBvaW50IG9wdGljYWwgdGVsZXNjb3BlcyBhdCBhIGR5aW5nIHN0YXIgYmVmb3JlIHRoZSB2aXNpYmxlIHN1cGVybm92YSBleHBsb3Npb24gYnJpZ2h0ZW5zIHRoZSBza3kuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmxhemFyJyxcbiAgICB0aXRsZTogJ1JlbGF0aXZpc3RpYyBCbGF6YXIgSmV0JyxcbiAgICBjbGFzc2lmaWNhdGlvbjogJ1N1cGVybWFzc2l2ZSBCbGFjayBIb2xlIEFjY2VsZXJhdG9yJyxcbiAgICBkaXN0YW5jZTogJzQuMCBCaWxsaW9uIExpZ2h0LVllYXJzJyxcbiAgICBlbmVyZ3lSYW5nZTogJzEyMCBcdTIwMTMgMzAwIFRlVicsXG4gICAgdHlwaWNhbFplbml0aDogJzk2XHUwMEIwIFx1MjAxMyAxMzBcdTAwQjAgKE5vcnRoZXJuIFNreSknLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQXQgdGhlIGhlYXJ0IG9mIGEgZGlzdGFudCBhY3RpdmUgZ2FsYXh5IHNpdHMgYSBzcGlubmluZyBzdXBlcm1hc3NpdmUgYmxhY2sgaG9sZSBmaXJpbmcgYSBqZXQgb2Ygc3VwZXJoZWF0ZWQgcGxhc21hIGFsbW9zdCBkaXJlY3RseSB0b3dhcmQgRWFydGguIFByb3RvbnMgYWNjZWxlcmF0ZWQgaW5zaWRlIHRoaXMgY29zbWljIGJlYW0gY29sbGlkZSBhbmQgcHJvZHVjZSB1bHRyYS1oaWdoLWVuZXJneSBuZXV0cmlub3MuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnVHJhY2luZyBhIHNpbmdsZSB1cHdhcmQgbmV1dHJpbm8gYmFjayB0byBhIGZsYXJpbmcgYmxhemFyIHNvbHZlZCBhIGNlbnR1cnktb2xkIG15c3RlcnkgYWJvdXQgd2hlcmUgdGhlIHVuaXZlcnNlXHUyMDE5cyBtb3N0IGVuZXJnZXRpYyBjb3NtaWMgcmF5cyBhcmUgYm9ybi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnYWxhY3RpY19jb3JlJyxcbiAgICB0aXRsZTogJ0R1c3QtU2hyb3VkZWQgR2FsYWN0aWMgQ29yZScsXG4gICAgY2xhc3NpZmljYXRpb246ICdBY3RpdmUgU2V5ZmVydCBHYWxheHkgKE5HQy0xMDY4IENsYXNzKScsXG4gICAgZGlzdGFuY2U6ICc0NyBNaWxsaW9uIExpZ2h0LVllYXJzJyxcbiAgICBlbmVyZ3lSYW5nZTogJzE1IFx1MjAxMyA4NSBUZVYnLFxuICAgIHR5cGljYWxaZW5pdGg6ICcxMDJcdTAwQjAgXHUyMDEzIDE0MFx1MDBCMCAoVGhyb3VnaCBFYXJ0aCknLFxuICAgIHN1bW1hcnk6XG4gICAgICAnU29tZSBhY3RpdmUgZ2FsYWN0aWMgY29yZXMgYXJlIHdyYXBwZWQgaW4gZGVuc2UgY2xvdWRzIG9mIGdhcyBhbmQgZHVzdCBzbyB0aGljayB0aGF0IG9yZGluYXJ5IHN0YXJsaWdodCBhbmQgWC1yYXlzIGNhbm5vdCBlc2NhcGUuIE5ldXRyaW5vcyBzYWlsIHJpZ2h0IHRocm91Z2ggdGhhdCBvcGFxdWUgY3VydGFpbiBjb21wbGV0ZWx5IHVudG91Y2hlZC4nLFxuICAgIHdoeUl0TWF0dGVyczpcbiAgICAgICdOZXV0cmlubyBhc3Ryb25vbXkgYWN0cyBsaWtlIFgtcmF5IHZpc2lvbiBmb3IgdGhlIGNvc21vcywgbGV0dGluZyBzY2llbnRpc3RzIHBlZWsgc3RyYWlnaHQgaW50byBoaWRkZW4gYmxhY2staG9sZSBlbmdpbmVzIGludmlzaWJsZSB0byBub3JtYWwgdGVsZXNjb3Blcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdraWxvbm92YScsXG4gICAgdGl0bGU6ICdOZXV0cm9uIFN0YXIgTWVyZ2VyJyxcbiAgICBjbGFzc2lmaWNhdGlvbjogJ0tpbG9ub3ZhIENvbGxpc2lvbicsXG4gICAgZGlzdGFuY2U6ICcxMzAgTWlsbGlvbiBMaWdodC1ZZWFycycsXG4gICAgZW5lcmd5UmFuZ2U6ICc1MCBcdTIwMTMgMjAwIFRlVicsXG4gICAgdHlwaWNhbFplbml0aDogJzExMFx1MDBCMCBcdTIwMTMgMTcwXHUwMEIwIChEZWVwIEVhcnRoIENvcmUpJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1R3byBjaXR5LXNpemVkIG5ldXRyb24gc3RhcnMgc3BpcmFsIHRvZ2V0aGVyIGFuZCBzbWFzaCBpbnRvIGVhY2ggb3RoZXIsIHJpcHBsaW5nIHNwYWNlLXRpbWUgd2l0aCBncmF2aXRhdGlvbmFsIHdhdmVzIGFuZCBmb3JnaW5nIGhlYXZ5IGVsZW1lbnRzIGxpa2UgZ29sZCBhbmQgcGxhdGludW0uJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnQ29tYmluaW5nIG5ldXRyaW5vIGFsZXJ0cyB3aXRoIGdyYXZpdGF0aW9uYWwtd2F2ZSBkZXRlY3RvcnMgY3JlYXRlcyBcIm11bHRpLW1lc3NlbmdlciBhc3Ryb25vbXlcIlx1MjAxNG9ic2VydmluZyB0aGUgc2FtZSBjb3NtaWMgY3Jhc2ggd2l0aCBjb21wbGV0ZWx5IGRpZmZlcmVudCBzZW5zZXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGlkYWxfZGlzcnVwdGlvbicsXG4gICAgdGl0bGU6ICdUaWRhbCBEaXNydXB0aW9uIEV2ZW50JyxcbiAgICBjbGFzc2lmaWNhdGlvbjogJ1N0YXIgU2hyZWRkZWQgYnkgYSBCbGFjayBIb2xlJyxcbiAgICBkaXN0YW5jZTogJzc1MCBNaWxsaW9uIExpZ2h0LVllYXJzJyxcbiAgICBlbmVyZ3lSYW5nZTogJzgwIFx1MjAxMyAyNDAgVGVWJyxcbiAgICB0eXBpY2FsWmVuaXRoOiAnMTA1XHUwMEIwIFx1MjAxMyAxNTVcdTAwQjAgKFRocm91Z2ggRWFydGgpJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1doZW4gYW4gdW5sdWNreSBzdGFyIHdhbmRlcnMgdG9vIGNsb3NlIHRvIGEgZG9ybWFudCBzdXBlcm1hc3NpdmUgYmxhY2sgaG9sZSwgZ3Jhdml0eSBzdHJldGNoZXMgaXQgaW50byBhIGdsb3dpbmcgcmliYm9uIG9mIHBsYXNtYS4gU2hvY2t3YXZlcyBpbiB0aGUgc3dpcmxpbmcgZGVicmlzIGxhdW5jaCBoaWdoLWVuZXJneSBuZXV0cmlub3MgYWNyb3NzIHNwYWNlLicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0VhY2ggbmV1dHJpbm8gYnVyc3QgcmV2ZWFscyBob3cgc2xlZXBpbmcgYmxhY2sgaG9sZXMgd2FrZSB1cCBhbmQgZmVlZCBvbiBzdXJyb3VuZGluZyBzdGFycywgYWN0aW5nIGFzIG5hdHVyYWwgcGFydGljbGUgYWNjZWxlcmF0b3JzIGZhciBzdHJvbmdlciB0aGFuIGFueSBsYWIgb24gRWFydGguJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWlsa3lfd2F5JyxcbiAgICB0aXRsZTogJ01pbGt5IFdheSBHYWxhY3RpYyBQbGFuZScsXG4gICAgY2xhc3NpZmljYXRpb246ICdEaWZmdXNlIEludGVyc3RlbGxhciBOZXV0cmlubyBHbG93JyxcbiAgICBkaXN0YW5jZTogJzI2LDAwMCBMaWdodC1ZZWFycyAoSG9tZSBHYWxheHkpJyxcbiAgICBlbmVyZ3lSYW5nZTogJzUgXHUyMDEzIDYwIFRlVicsXG4gICAgdHlwaWNhbFplbml0aDogJzk0XHUwMEIwIFx1MjAxMyAxNDhcdTAwQjAgKFRocm91Z2ggRWFydGgpJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0hpZ2gtc3BlZWQgY29zbWljIHJheXMgemlwcGluZyB0aHJvdWdoIG91ciBvd24gTWlsa3kgV2F5IGNyYXNoIGludG8gY2xvdWRzIG9mIGh5ZHJvZ2VuIGdhcyBhbG9uZyB0aGUgZ2FsYWN0aWMgZGlzaywgY3JlYXRpbmcgYSBmYWludCwgc3RlYWR5IGdsb3cgb2YgbmV1dHJpbm9zIHBhaW50aW5nIGEgcG9ydHJhaXQgb2Ygb3VyIGhvbWUgZ2FsYXh5LicsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0ZvciB0aGUgZmlyc3QgdGltZSBpbiBoaXN0b3J5LCBwaHlzaWNpc3RzIG1hcHBlZCB0aGUgTWlsa3kgV2F5IHVzaW5nIG1hdHRlci1wZW5ldHJhdGluZyBwYXJ0aWNsZXMgaW5zdGVhZCBvZiBsaWdodCwgcmV2ZWFsaW5nIGhpZGRlbiBzdGFyLWZvcm1pbmcgbnVyc2VyaWVzLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgdGVybTogJ05ldXRyaW5vIChcIkdob3N0IFBhcnRpY2xlXCIpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSB0aW55LCBuZWFybHkgd2VpZ2h0bGVzcyBzdWJhdG9taWMgcGFydGljbGUgd2l0aCBubyBlbGVjdHJpYyBjaGFyZ2UuIFRyaWxsaW9ucyBwYXNzIHRocm91Z2ggeW91ciB0aHVtYiBldmVyeSBzZWNvbmRcdTIwMTRhbmQgdGhleSBjYW4gZmx5IHN0cmFpZ2h0IHRocm91Z2ggYSBsaWdodC15ZWFyIG9mIHNvbGlkIGxlYWQgd2l0aG91dCBzdG9wcGluZyEnLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0NoZXJlbmtvdiBGbGFzaCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgZmFpbnQgYmx1ZSBjb25lIG9mIGxpZ2h0IGNyZWF0ZWQgd2hlbiBhIGZhc3QgY2hhcmdlZCBwYXJ0aWNsZSBtb3ZlcyB0aHJvdWdoIGNyeXN0YWwtY2xlYXIgaWNlIGZhc3RlciB0aGFuIGxpZ2h0IHRyYXZlbHMgaW5zaWRlIGljZVx1MjAxNGp1c3QgbGlrZSBhIHN1cGVyc29uaWMgamV0IGNyZWF0ZXMgYSBzb25pYyBib29tIGluIGFpci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0F0bW9zcGhlcmljIE11b24gKE5vaXNlKScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgaGVhdmllciBjb3VzaW4gb2YgdGhlIGVsZWN0cm9uIGNyZWF0ZWQgd2hlbiBzcGFjZSByYWRpYXRpb24gaGl0cyBFYXJ0aFx1MjAxOXMgdXBwZXIgYXRtb3NwaGVyZS4gTXVvbnMgcmFpbiBET1dOV0FSRCBpbnRvIHRoZSBpY2UgZnJvbSBhYm92ZSwgc28gcGh5c2ljaXN0cyBmaWx0ZXIgdGhlbSBvdXQgdG8gZmluZCByYXJlIGNvc21pYyBuZXV0cmlub3MuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdVcHdhcmQgQ29zbWljIE5ldXRyaW5vIChTaWduYWwpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBuZXV0cmlubyBmcm9tIGEgZGlzdGFudCBzdXBlcm5vdmEgb3IgYmxhY2sgaG9sZSB0aGF0IGVudGVyZWQgdGhlIE5vcnRoZXJuIEhlbWlzcGhlcmUsIHBhc3NlZCBzdHJhaWdodCB0aHJvdWdoIHRoZSBlbnRpcmUgcGxhbmV0IEVhcnRoLCBhbmQgdHJpZ2dlcmVkIGFuIFVQV0FSRCBmbGFzaCBpbiBvdXIgU291dGggUG9sZSBpY2UhJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdET00gKERpZ2l0YWwgT3B0aWNhbCBNb2R1bGUpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBiYXNrZXRiYWxsLXNpemVkIGdsYXNzIHNwaGVyZSBob3VzaW5nIGFuIHVsdHJhLXNlbnNpdGl2ZSBsaWdodCBzZW5zb3IgYnVyaWVkIHVwIHRvIDIuNSBraWxvbWV0ZXJzIGRlZXAgaW5zaWRlIHBpdGNoLWJsYWNrIEFudGFyY3RpYyBpY2UsIHN0cnVuZyBhbG9uZyB2ZXJ0aWNhbCBjYWJsZXMgbGlrZSBnbG93aW5nIGJlYWRzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnWmVuaXRoIEFuZ2xlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIGFuZ2xlIGEgcGFydGljbGUgdHJhY2sgYXJyaXZlcyBmcm9tLiAwXHUwMEIwXHUyMDEzODlcdTAwQjAgbWVhbnMgY29taW5nIERPV04gZnJvbSB0aGUgc2t5IGFib3ZlIEFudGFyY3RpY2EgKG11b24gbm9pc2UpLiA5MVx1MDBCMFx1MjAxMzE4MFx1MDBCMCBtZWFucyBjb21pbmcgVVAgZnJvbSBiZWxvdyB0aHJvdWdoIHRoZSBFYXJ0aCAoY29zbWljIG5ldXRyaW5vISkuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBTSElGVFM6IFNoaWZ0Q29uZmlnW10gPSBbXG4gIHtcbiAgICBzaGlmdE51bWJlcjogMSxcbiAgICBuYW1lOiAnU2hpZnQgMSBcdTAwQjcgUXVpZXQgSWNlJyxcbiAgICBuZXV0cmlub3NOZWVkZWQ6IDIsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogNC44LFxuICAgIG1heEFjdGl2ZVRyYWNrczogMixcbiAgICBuZXV0cmlub0NoYW5jZTogMC40NSxcbiAgICB0cmFja0xpZmV0aW1lU2VjOiAxNyxcbiAgICBoYXNTdG9ybXM6IGZhbHNlLFxuICAgIHByb2ZpbGVVbmxvY2tJZDogJ3N1cGVybm92YScsXG4gIH0sXG4gIHtcbiAgICBzaGlmdE51bWJlcjogMixcbiAgICBuYW1lOiAnU2hpZnQgMiBcdTAwQjcgUG9sYXIgU3F1YWxsJyxcbiAgICBuZXV0cmlub3NOZWVkZWQ6IDMsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogNC4yLFxuICAgIG1heEFjdGl2ZVRyYWNrczogMyxcbiAgICBuZXV0cmlub0NoYW5jZTogMC4zOCxcbiAgICB0cmFja0xpZmV0aW1lU2VjOiAxNS41LFxuICAgIGhhc1N0b3JtczogdHJ1ZSxcbiAgICBwcm9maWxlVW5sb2NrSWQ6ICdibGF6YXInLFxuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDMsXG4gICAgbmFtZTogJ1NoaWZ0IDMgXHUwMEI3IERlZXAgQ29yZSBTY2FuJyxcbiAgICBuZXV0cmlub3NOZWVkZWQ6IDMsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogMy43LFxuICAgIG1heEFjdGl2ZVRyYWNrczogMyxcbiAgICBuZXV0cmlub0NoYW5jZTogMC4zNixcbiAgICB0cmFja0xpZmV0aW1lU2VjOiAxNC41LFxuICAgIGhhc1N0b3JtczogdHJ1ZSxcbiAgICBwcm9maWxlVW5sb2NrSWQ6ICdnYWxhY3RpY19jb3JlJyxcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiA0LFxuICAgIG5hbWU6ICdTaGlmdCA0IFx1MDBCNyBNdWx0aS1NZXNzZW5nZXInLFxuICAgIG5ldXRyaW5vc05lZWRlZDogNCxcbiAgICBzcGF3bkludGVydmFsU2VjOiAzLjMsXG4gICAgbWF4QWN0aXZlVHJhY2tzOiA0LFxuICAgIG5ldXRyaW5vQ2hhbmNlOiAwLjM0LFxuICAgIHRyYWNrTGlmZXRpbWVTZWM6IDEzLjUsXG4gICAgaGFzU3Rvcm1zOiB0cnVlLFxuICAgIHByb2ZpbGVVbmxvY2tJZDogJ2tpbG9ub3ZhJyxcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiA1LFxuICAgIG5hbWU6ICdTaGlmdCA1IFx1MDBCNyBHYWxhY3RpYyBIb3Jpem9uJyxcbiAgICBuZXV0cmlub3NOZWVkZWQ6IDQsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogMy4wLFxuICAgIG1heEFjdGl2ZVRyYWNrczogNCxcbiAgICBuZXV0cmlub0NoYW5jZTogMC4zMyxcbiAgICB0cmFja0xpZmV0aW1lU2VjOiAxMi41LFxuICAgIGhhc1N0b3JtczogdHJ1ZSxcbiAgICBwcm9maWxlVW5sb2NrSWQ6ICd0aWRhbF9kaXNydXB0aW9uJyxcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiA2LFxuICAgIG5hbWU6ICdTaGlmdCA2IFx1MDBCNyBNaWxreSBXYXkgU3VydmV5JyxcbiAgICBuZXV0cmlub3NOZWVkZWQ6IDUsXG4gICAgc3Bhd25JbnRlcnZhbFNlYzogMi44LFxuICAgIG1heEFjdGl2ZVRyYWNrczogNCxcbiAgICBuZXV0cmlub0NoYW5jZTogMC4zNCxcbiAgICB0cmFja0xpZmV0aW1lU2VjOiAxMi4wLFxuICAgIGhhc1N0b3JtczogdHJ1ZSxcbiAgICBwcm9maWxlVW5sb2NrSWQ6ICdtaWxreV93YXknLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IENvc21pY1Byb2ZpbGUsIEdhbWVTdGF0ZVNuYXBzaG90LCBNZW50b3JNZXNzYWdlLCBQYXJ0aWNsZUV2ZW50LCBQYXJ0aWNsZVR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBDT1NNSUNfUFJPRklMRVMsIEdMT1NTQVJZX0VOVFJJRVMgfSBmcm9tICcuLi9kYXRhL3Byb2ZpbGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoc2tpcENhbGlicmF0aW9uOiBib29sZWFuKSA9PiB2b2lkO1xuICBvbkNsYXNzaWZ5OiAoY2hvaWNlOiBQYXJ0aWNsZVR5cGUpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlU2xvd01vOiAoKSA9PiB2b2lkO1xuICBvbk5leHRUcmFjazogKCkgPT4gdm9pZDtcbiAgb25SZXNldENhbWVyYTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvblJldHJ5OiAoKSA9PiB2b2lkO1xuICBvblBhdXNlQ2hhbmdlOiAocGF1c2VkOiBib29sZWFuKSA9PiB2b2lkO1xuICBvblVpQ2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSByZWFkb25seSBjYjogSHVkQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYm9yZGVyUHVsc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2FwcGhpcmUtYm9yZGVyLXB1bHNlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blNraXBDYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNraXAtY2FsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWhpbnQnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBodWRTaGlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpZnQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wcm9ncmVzcycpITtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRDbGFyaXR5RmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2xhcml0eS1maWxsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZENhdGFsb2dDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2F0YWxvZy1jb3VudCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSBzdGF0dXNCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLWJhbm5lcicpITtcblxuICBwcml2YXRlIHJlYWRvbmx5IG1lbnRvckNhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLWNhcmQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWVudG9yU3RlcEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1zdGVwLWJhZGdlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IG1lbnRvclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci10aXRsZScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBtZW50b3JCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1ib2R5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IG1lbnRvckFjdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLWFjdGlvbnMnKSE7XG5cbiAgcHJpdmF0ZSByZWFkb25seSB0cmFja0NvdW50UGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmFjay1jb3VudC1waWxsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGluc3BlY3RvckVtcHR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3BlY3Rvci1lbXB0eScpITtcbiAgcHJpdmF0ZSByZWFkb25seSBpbnNwZWN0b3JCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3BlY3Rvci1ib2R5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHRlbGVEaXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVsZS1kaXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGVsZVplbml0aCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLXplbml0aCcpITtcbiAgcHJpdmF0ZSByZWFkb25seSB0ZWxlRW5lcmd5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtZW5lcmd5JykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHRlbGVEb21zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtZG9tcycpITtcbiAgcHJpdmF0ZSByZWFkb25seSB0cmFja1RpbWVyRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmFjay10aW1lci1maWxsJykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuRmlsdGVyTXVvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZmlsdGVyLW11b24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5UYWdOZXV0cmlubyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGFnLW5ldXRyaW5vJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuU2xvd01vID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zbG93bW8nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5OZXh0VHJhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtdHJhY2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5DYXRhbG9nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jYXRhbG9nJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuQ2FtUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNhbS1yZXNldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IG1vZGFsQmFja2Ryb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtYmFja2Ryb3AnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgbW9kYWxDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNhcmQnKSE7XG5cbiAgcHJpdmF0ZSBiYW5uZXJUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtb2RhbE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0VW5sb2NrZWRTZXQgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICBjb25zdHJ1Y3RvcihjYjogSHVkQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYiA9IGNiO1xuXG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgaWYgKGlzQ29hcnNlKSB7XG4gICAgICB0aGlzLnRpdGxlSGludC50ZXh0Q29udGVudCA9ICdEcmFnIHRvIG9yYml0IFx1MDBCNyBQaW5jaCB0byB6b29tIFx1MDBCNyBUYXAgZ2xvd2luZyB0cmFja3MgdG8gaW5zcGVjdCc7XG4gICAgfVxuXG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uU3RhcnQoZmFsc2UpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuU2tpcENhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uU3RhcnQodHJ1ZSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5GaWx0ZXJNdW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNsYXNzaWZ5KCdtdW9uJykpO1xuICAgIHRoaXMuYnRuVGFnTmV1dHJpbm8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQ2xhc3NpZnkoJ25ldXRyaW5vJykpO1xuICAgIHRoaXMuYnRuU2xvd01vLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZVNsb3dNbygpKTtcbiAgICB0aGlzLmJ0bk5leHRUcmFjay5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25OZXh0VHJhY2soKSk7XG4gICAgdGhpcy5idG5DYW1SZXNldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uUmVzZXRDYW1lcmEoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBdWRpbzogT2ZmJyA6ICdBdWRpbzogT24nO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuQ2F0YWxvZy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5DYXRhbG9nTW9kYWwodGhpcy5sYXN0VW5sb2NrZWRTZXQpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5vcGVuR2xvc3NhcnlNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbEJhY2tkcm9wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5tb2RhbEJhY2tkcm9wKSB7XG4gICAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldFJlYWR5KGNhbGlicmF0aW9uRG9uZTogYm9vbGVhbiwgaXNNdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJ0blN0YXJ0LnNldEF0dHJpYnV0ZSgnZGF0YS1nYXRlJywgJ3JlYWR5Jyk7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9IGNhbGlicmF0aW9uRG9uZSA/ICdSZXBsYXkgQ2FsaWJyYXRpb24nIDogJ1N0YXJ0IENhbGlicmF0aW9uJztcbiAgICBpZiAoY2FsaWJyYXRpb25Eb25lKSB7XG4gICAgICB0aGlzLmJ0blNraXBDYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IGlzTXV0ZWQgPyAnQXVkaW86IE9mZicgOiAnQXVkaW86IE9uJztcbiAgfVxuXG4gIHB1YmxpYyBzeW5jU3RhdGUoc25hcDogR2FtZVN0YXRlU25hcHNob3QsIHNlbGVjdGVkVHJhY2s6IFBhcnRpY2xlRXZlbnQgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0VW5sb2NrZWRTZXQgPSBuZXcgU2V0KHNuYXAudW5sb2NrZWRQcm9maWxlcyk7XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51aVJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJvcmRlclB1bHNlLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScsICdzdG9ybScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudWlSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5odWRTaGlmdC50ZXh0Q29udGVudCA9IHNuYXAuc2hpZnROYW1lO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPVxuICAgICAgc25hcC5jb21ibyA+IDEgPyBgJHtzbmFwLnNjb3JlfSAoXHUwMEQ3JHtzbmFwLmNvbWJvfSlgIDogYCR7c25hcC5zY29yZX1gO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3MudGV4dENvbnRlbnQgPSBgJHtzbmFwLm5ldXRyaW5vc1RhZ2dlZEluU2hpZnR9IC8gJHtzbmFwLm5ldXRyaW5vc05lZWRlZEluU2hpZnR9YDtcbiAgICB0aGlzLmh1ZENhdGFsb2dDb3VudC50ZXh0Q29udGVudCA9IGAke3NuYXAudW5sb2NrZWRQcm9maWxlcy5sZW5ndGh9YDtcblxuICAgIHRoaXMuaHVkQ2xhcml0eUZpbGwuc3R5bGUud2lkdGggPSBgJHtzbmFwLmNsYXJpdHl9JWA7XG4gICAgdGhpcy5odWRDbGFyaXR5RmlsbC5jbGFzc0xpc3QudG9nZ2xlKCdsb3cnLCBzbmFwLmNsYXJpdHkgPD0gNDApO1xuXG4gICAgLy8gU29mdCBzYXBwaGlyZSBib3JkZXIgcHVsc2Ugd2hlbiBhY3RpdmUgc2Vuc29yIHJlZ2lvbnMgb3Igc3Rvcm1zIGFyZSBsaXZlXG4gICAgaWYgKHNuYXAuc3Rvcm1BY3RpdmUpIHtcbiAgICAgIHRoaXMuYm9yZGVyUHVsc2UuY2xhc3NMaXN0LmFkZCgnc3Rvcm0nKTtcbiAgICAgIHRoaXMuYm9yZGVyUHVsc2UuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgfSBlbHNlIGlmIChzbmFwLmFjdGl2ZVRyYWNrQ291bnQgPiAwKSB7XG4gICAgICB0aGlzLmJvcmRlclB1bHNlLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgdGhpcy5ib3JkZXJQdWxzZS5jbGFzc0xpc3QucmVtb3ZlKCdzdG9ybScpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJvcmRlclB1bHNlLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScsICdzdG9ybScpO1xuICAgIH1cblxuICAgIHRoaXMudHJhY2tDb3VudFBpbGwudGV4dENvbnRlbnQgPVxuICAgICAgc25hcC5hY3RpdmVUcmFja0NvdW50ID09PSAxID8gJzEgYWN0aXZlJyA6IGAke3NuYXAuYWN0aXZlVHJhY2tDb3VudH0gYWN0aXZlYDtcbiAgICB0aGlzLmJ0blNsb3dNby50ZXh0Q29udGVudCA9IHNuYXAuc2xvd01vID8gJ1Nsb3ctTW86IDAuM1x1MDBENycgOiAnU2xvdy1NbzogT2ZmJztcblxuICAgIGlmIChzZWxlY3RlZFRyYWNrKSB7XG4gICAgICB0aGlzLmluc3BlY3RvckVtcHR5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5pbnNwZWN0b3JCb2R5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgICBjb25zdCBpc1VwID0gc2VsZWN0ZWRUcmFjay50eXBlID09PSAnbmV1dHJpbm8nO1xuICAgICAgdGhpcy50ZWxlRGlyLnRleHRDb250ZW50ID0gaXNVcFxuICAgICAgICA/ICdcdTIxOTEgVVBXQVJEIFx1MDBCNyBUSFJPVUdIIEVBUlRIJ1xuICAgICAgICA6ICdcdTIxOTMgRE9XTldBUkQgXHUwMEI3IEZST00gU0tZJztcbiAgICAgIHRoaXMudGVsZURpci5jbGFzc05hbWUgPSBgZGlyLWJhZGdlICR7aXNVcCA/ICd1cCcgOiAnZG93bid9YDtcblxuICAgICAgdGhpcy50ZWxlWmVuaXRoLnRleHRDb250ZW50ID0gYCR7c2VsZWN0ZWRUcmFjay56ZW5pdGhEZWd9XHUwMEIwYDtcbiAgICAgIHRoaXMudGVsZVplbml0aC5jbGFzc05hbWUgPSBgdGVsZS12ICR7aXNVcCA/ICd1cCcgOiAnZG93bid9YDtcbiAgICAgIHRoaXMudGVsZUVuZXJneS50ZXh0Q29udGVudCA9IGAke3NlbGVjdGVkVHJhY2suZW5lcmd5VGVWfSBUZVZgO1xuICAgICAgdGhpcy50ZWxlRG9tcy50ZXh0Q29udGVudCA9IGAke3NlbGVjdGVkVHJhY2suZG9tSW5kaWNlcy5sZW5ndGh9IERPTXNgO1xuXG4gICAgICBjb25zdCBwY3QgPSBzZWxlY3RlZFRyYWNrLmlzQ2FsaWJyYXRpb25cbiAgICAgICAgPyAxMDBcbiAgICAgICAgOiBNYXRoLm1heCgwLCAxMDAgKiAoMSAtIHNlbGVjdGVkVHJhY2suYWdlIC8gc2VsZWN0ZWRUcmFjay5tYXhMaWZldGltZSkpO1xuICAgICAgdGhpcy50cmFja1RpbWVyRmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5pbnNwZWN0b3JFbXB0eS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaW5zcGVjdG9yQm9keS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgIXRoaXMubW9kYWxPcGVuKSB7XG4gICAgICB0aGlzLm9wZW5HYW1lT3Zlck1vZGFsKHNuYXApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93TWVudG9yKG1zZzogTWVudG9yTWVzc2FnZSB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIW1zZykge1xuICAgICAgdGhpcy5tZW50b3JDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLm1lbnRvckNhcmQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5tZW50b3JDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ2hpZ2hsaWdodC1nb2xkJywgQm9vbGVhbihtc2cuaGlnaGxpZ2h0R29sZCkpO1xuICAgIHRoaXMubWVudG9yU3RlcEJhZGdlLnRleHRDb250ZW50ID0gbXNnLnN0ZXBCYWRnZTtcbiAgICB0aGlzLm1lbnRvclRpdGxlLnRleHRDb250ZW50ID0gbXNnLnRpdGxlO1xuICAgIHRoaXMubWVudG9yQm9keS5pbm5lckhUTUwgPSBtc2cuYm9keUh0bWw7XG4gICAgdGhpcy5tZW50b3JBY3Rpb25zLmlubmVySFRNTCA9ICcnO1xuXG4gICAgaWYgKG1zZy5hY3Rpb25MYWJlbCAmJiBtc2cub25BY3Rpb24pIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdidG4gYnRuLXByaW1hcnkgYnRuLWNvbXBhY3QnO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gbXNnLmFjdGlvbkxhYmVsO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgICBtc2cub25BY3Rpb24/LigpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLm1lbnRvckFjdGlvbnMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0Jhbm5lcih0ZXh0OiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICd3YXJuJyB8ICdzdWNjZXNzJywgZHVyYXRpb25TZWMgPSAyLjYpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NOYW1lID0gdG9uZSA9PT0gJ2luZm8nID8gJycgOiB0b25lO1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgaWYgKHRoaXMuYmFubmVyVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmJhbm5lclRpbWVvdXQpO1xuICAgIH1cbiAgICB0aGlzLmJhbm5lclRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9LCBkdXJhdGlvblNlYyAqIDEwMDApO1xuICB9XG5cbiAgcHVibGljIG9wZW5Qcm9maWxlVW5sb2NrTW9kYWwoXG4gICAgcHJvZmlsZTogQ29zbWljUHJvZmlsZSxcbiAgICBpc05ldzogYm9vbGVhbixcbiAgICBuZXh0U2hpZnROYW1lOiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMuY2Iub25QYXVzZUNoYW5nZSh0cnVlKTtcbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZFwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj4ke2lzTmV3ID8gJ1x1MjYwNSBOZXcgQXN0cm9waHlzaWNhbCBQcm9maWxlIFVubG9ja2VkJyA6ICdcdTI2MDUgQ29zbWljIFNpZ25hbCBDb25maXJtZWQnfTwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtwcm9maWxlLnRpdGxlfTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwicHJvZmlsZS1zdGF0c1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicHJvZmlsZS1zdGF0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC1rXCI+U291cmNlIENsYXNzPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC12XCI+JHtwcm9maWxlLmNsYXNzaWZpY2F0aW9ufTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9maWxlLXN0YXQta1wiPkRpc3RhbmNlPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC12XCI+JHtwcm9maWxlLmRpc3RhbmNlfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9maWxlLXN0YXQta1wiPkVuZXJneSBCYW5kPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC12XCI+JHtwcm9maWxlLmVuZXJneVJhbmdlfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJwcm9maWxlLWJvZHlcIj4ke3Byb2ZpbGUuc3VtbWFyeX08L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwicHJvZmlsZS10YWtlYXdheVwiPlxuICAgICAgICA8c3Ryb25nPldoeSBOZXV0cmlub3MgTWF0dGVyOjwvc3Ryb25nPiAke3Byb2ZpbGUud2h5SXRNYXR0ZXJzfVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4OyBqdXN0aWZ5LWNvbnRlbnQ6ZmxleC1lbmQ7IGdhcDoxMHB4OyBmbGV4LXdyYXA6d3JhcDtcIj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cIm1vZGFsLWNvbnRpbnVlLWJ0blwiIGNsYXNzPVwiYnRuIGJ0bi1wcmltYXJ5XCI+Q29udGludWUgdG8gJHtuZXh0U2hpZnROYW1lfTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWNvbnRpbnVlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlTW9kYWwoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBvcGVuQ2F0YWxvZ01vZGFsKHVubG9ja2VkSWRzOiBTZXQ8c3RyaW5nPik6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmNiLm9uUGF1c2VDaGFuZ2UodHJ1ZSk7XG5cbiAgICBjb25zdCBjYXJkc0h0bWwgPSBDT1NNSUNfUFJPRklMRVMubWFwKChwKSA9PiB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHVubG9ja2VkSWRzLmhhcyhwLmlkKTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjYXRhbG9nLWl0ZW0gJHt1bmxvY2tlZCA/ICcnIDogJ2xvY2tlZCd9XCIgZGF0YS1wcm9maWxlLWlkPVwiJHtwLmlkfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXRhbG9nLWl0ZW0tdGl0bGVcIj4ke3VubG9ja2VkID8gcC50aXRsZSA6ICdMb2NrZWQgQ29zbWljIFNvdXJjZSd9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNhdGFsb2ctaXRlbS1tZXRhXCI+JHt1bmxvY2tlZCA/IGAke3AuZGlzdGFuY2V9IFx1MDBCNyAke3AuZW5lcmd5UmFuZ2V9YCA6ICdUYWcgdXB3YXJkIG5ldXRyaW5vcyB0byB1bmxvY2snfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXRhbG9nLWl0ZW0tZGVzY1wiPiR7dW5sb2NrZWQgPyBwLnN1bW1hcnkgOiAnQ29tcGxldGUgbW9yZSBvYnNlcnZhdGlvbiBzaGlmdHMgdG8gbWFwIHRoaXMgYXN0cm9waHlzaWNhbCBzb3VyY2UuJ308L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+U291dGggUG9sZSBPYnNlcnZhdG9yeSBBcmNoaXZlPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5Bc3Ryb3BoeXNpY2FsIFByb2ZpbGVzICgke3VubG9ja2VkSWRzLnNpemV9LyR7Q09TTUlDX1BST0ZJTEVTLmxlbmd0aH0pPC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1jbG9zZS1idG5cIiBjbGFzcz1cImJ0biBidG4tY29tcGFjdFwiPkNsb3NlPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjYXRhbG9nLWxpc3RcIj4ke2NhcmRzSHRtbH08L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1jbG9zZS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm1vZGFsQ2FyZC5xdWVyeVNlbGVjdG9yQWxsKCcuY2F0YWxvZy1pdGVtOm5vdCgubG9ja2VkKScpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWQgPSBlbC5nZXRBdHRyaWJ1dGUoJ2RhdGEtcHJvZmlsZS1pZCcpO1xuICAgICAgICBjb25zdCBwcm9mID0gQ09TTUlDX1BST0ZJTEVTLmZpbmQoKHApID0+IHAuaWQgPT09IGlkKTtcbiAgICAgICAgaWYgKHByb2YpIHtcbiAgICAgICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgICAgIHRoaXMub3BlblNpbmdsZVByb2ZpbGVEZXRhaWwocHJvZiwgdW5sb2NrZWRJZHMpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlblNpbmdsZVByb2ZpbGVEZXRhaWwocHJvZmlsZTogQ29zbWljUHJvZmlsZSwgdW5sb2NrZWRJZHM6IFNldDxzdHJpbmc+KTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRcIj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+QXN0cm9waHlzaWNhbCBQcm9maWxlPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke3Byb2ZpbGUudGl0bGV9PC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1iYWNrLWJ0blwiIGNsYXNzPVwiYnRuIGJ0bi1jb21wYWN0XCI+QmFjazwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwicHJvZmlsZS1zdGF0c1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicHJvZmlsZS1zdGF0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC1rXCI+U291cmNlIENsYXNzPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC12XCI+JHtwcm9maWxlLmNsYXNzaWZpY2F0aW9ufTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9maWxlLXN0YXQta1wiPkRpc3RhbmNlPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC12XCI+JHtwcm9maWxlLmRpc3RhbmNlfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9maWxlLXN0YXQta1wiPlR5cGljYWwgWmVuaXRoPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC12XCI+JHtwcm9maWxlLnR5cGljYWxaZW5pdGh9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8cCBjbGFzcz1cInByb2ZpbGUtYm9keVwiPiR7cHJvZmlsZS5zdW1tYXJ5fTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJwcm9maWxlLXRha2Vhd2F5XCI+XG4gICAgICAgIDxzdHJvbmc+V2h5IE5ldXRyaW5vcyBNYXR0ZXI6PC9zdHJvbmc+ICR7cHJvZmlsZS53aHlJdE1hdHRlcnN9XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1iYWNrLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLm9wZW5DYXRhbG9nTW9kYWwodW5sb2NrZWRJZHMpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIG9wZW5HbG9zc2FyeU1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmNiLm9uUGF1c2VDaGFuZ2UodHJ1ZSk7XG4gICAgY29uc3QgaXRlbXNIdG1sID0gR0xPU1NBUllfRU5UUklFUy5tYXAoXG4gICAgICAoZykgPT4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtnLnRlcm19PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7Zy5wbGFpbkRlZmluaXRpb259PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYFxuICAgICkuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZFwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5QbGFpbi1MYW5ndWFnZSBQaHlzaWNzIEd1aWRlPC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5PYnNlcnZhdG9yeSBHbG9zc2FyeTwvaDI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIGlkPVwibW9kYWwtY2xvc2UtYnRuXCIgY2xhc3M9XCJidG4gYnRuLWNvbXBhY3RcIj5DbG9zZTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgICAke2l0ZW1zSHRtbH1cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY2xvc2UtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuR2FtZU92ZXJNb2RhbChzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLm1vZGFsQ2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZFwiPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5TaWduYWwgQ2xhcml0eSBEZXBsZXRlZDwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+T2JzZXJ2YXRpb24gU2hpZnQgSW50ZXJydXB0ZWQ8L2gyPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJwcm9maWxlLWJvZHlcIj5cbiAgICAgICAgVG9vIG11Y2ggYXRtb3NwaGVyaWMgbXVvbiBpbnRlcmZlcmVuY2Ugb3IgbWlzc2VkIGNvc21pYyB0cmFja3MgZGVncmFkZWQgdGhlIGFycmF5XHUyMDE5cyBzaWduYWwtdG8tbm9pc2UgcmF0aW8uIFJlbWVtYmVyOiA8c3Ryb25nPkRvd253YXJkIChcdTIxOTMsIFplbml0aCAmbHQ7IDkwXHUwMEIwKSA9IEZpbHRlciBNdW9uPC9zdHJvbmc+LCBhbmQgPHN0cm9uZz5VcHdhcmQgKFx1MjE5MSwgWmVuaXRoICZndDsgOTBcdTAwQjApID0gVGFnIE5ldXRyaW5vPC9zdHJvbmc+IVxuICAgICAgPC9wPlxuICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdHNcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9maWxlLXN0YXQta1wiPkZpbmFsIFNjb3JlPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC12XCI+JHtzbmFwLnNjb3JlfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm9maWxlLXN0YXQta1wiPk5ldXRyaW5vcyBMb2dnZWQ8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJvZmlsZS1zdGF0LXZcIj4ke3NuYXAudG90YWxOZXV0cmlub3NUYWdnZWR9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicHJvZmlsZS1zdGF0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByb2ZpbGUtc3RhdC1rXCI+TXVvbnMgRmlsdGVyZWQ8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJvZmlsZS1zdGF0LXZcIj4ke3NuYXAudG90YWxNdW9uc0ZpbHRlcmVkfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDsganVzdGlmeS1jb250ZW50OmZsZXgtZW5kOyBnYXA6MTBweDsgZmxleC13cmFwOndyYXA7XCI+XG4gICAgICAgIDxidXR0b24gaWQ9XCJtb2RhbC1yZXRyeS1idG5cIiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiPlJldHJ5IFNoaWZ0PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtcmV0cnktYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuY2xvc2VNb2RhbCgpO1xuICAgICAgdGhpcy5jYi5vblJldHJ5KCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VNb2RhbCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubW9kYWxPcGVuKSByZXR1cm47XG4gICAgdGhpcy5tb2RhbE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLm1vZGFsQmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jYi5vblBhdXNlQ2hhbmdlKGZhbHNlKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBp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QUFXLENBQUMsTUFBTTtBQUN4QyxRQUFJLElBQUksV0FBVyxhQUFhLElBQUksT0FBUTtBQUM1QyxRQUFJLEVBQUUsU0FBUyxRQUFRO0FBQ3JCLFFBQUUsZUFBZTtBQUNqQixVQUFJLGlCQUFpQixNQUFNO0FBQzNCLGNBQVE7QUFBQSxJQUNWLFdBQVcsRUFBRSxTQUFTLFFBQVE7QUFDNUIsUUFBRSxlQUFlO0FBQ2pCLFVBQUksaUJBQWlCLFVBQVU7QUFDL0IsY0FBUTtBQUFBLElBQ1YsV0FBVyxFQUFFLFNBQVMsU0FBUztBQUM3QixRQUFFLGVBQWU7QUFDakIsVUFBSSxhQUFhO0FBQ2pCLGNBQVE7QUFBQSxJQUNWLFdBQVcsRUFBRSxTQUFTLE9BQU87QUFDM0IsUUFBRSxlQUFlO0FBQ2pCLFVBQUksZ0JBQWdCO0FBQ3BCLGNBQVE7QUFBQSxJQUNWLFdBQVcsRUFBRSxTQUFTLFFBQVE7QUFDNUIsY0FBUSxZQUFZO0FBQUEsSUFDdEI7QUFBQSxFQUNGLENBQUM7QUFHRCxXQUFTLGlCQUFpQixvQkFBb0IsTUFBTTtBQUNsRCxRQUFJLFNBQVMsUUFBUTtBQUNuQixZQUFNLFFBQVE7QUFBQSxJQUNoQixPQUFPO0FBQ0wsWUFBTSxPQUFPO0FBQUEsSUFDZjtBQUFBLEVBQ0YsQ0FBQztBQUdELFFBQU0sQ0FBQyxLQUFLLElBQUksTUFBTSxRQUFRLElBQUk7QUFBQSxJQUNoQyxVQUFvQixVQUFVLFlBQVk7QUFBQSxJQUMxQyxNQUFNLEtBQUs7QUFBQSxJQUNYLFFBQVEsb0JBQW9CO0FBQUEsSUFDNUIsU0FBUyxPQUFPLFNBQVMsUUFBUSxRQUFRO0FBQUEsRUFDM0MsQ0FBQztBQUVELE1BQUksWUFBWSxFQUFFLEdBQUcsY0FBYyxHQUFHLE1BQU0sQ0FBQztBQUM3QyxtQkFBaUIsTUFBTSxJQUFJLFVBQVUsR0FBRyxFQUFFLFlBQVksTUFBTyxLQUFLLFNBQVMsQ0FBQztBQUU1RSxNQUFJLFNBQVMsSUFBSSxpQkFBaUIsTUFBTSxRQUFRLENBQUM7QUFDakQsVUFBUTtBQUdSLFFBQU0sUUFBUSxJQUFVLGFBQU07QUFDOUIsTUFBSSxlQUFlO0FBRW5CLFdBQVMsUUFBUSxNQUFvQjtBQUNuQywwQkFBc0IsT0FBTztBQUM3QixVQUFNLE9BQU8sSUFBSTtBQUNqQixVQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sU0FBUyxHQUFHLElBQUk7QUFFMUMsUUFBSSxLQUFLLEVBQUU7QUFDWCxZQUFRLGNBQWMsSUFBSSxJQUFJLGNBQWMsSUFBSSxpQkFBaUIsSUFBSSxXQUFXO0FBQ2hGLFlBQVEsT0FBTztBQUdmLG9CQUFnQjtBQUNoQixRQUFJLGdCQUFnQixPQUFPO0FBQ3pCLHFCQUFlO0FBQ2YsY0FBUTtBQUFBLElBQ1Y7QUFBQSxFQUNGO0FBRUEsd0JBQXNCLE9BQU87QUFDL0I7QUFFQSxLQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbIlRIUkVFIiwgIlRIUkVFIiwgIlRIUkVFIl0KfQo=
