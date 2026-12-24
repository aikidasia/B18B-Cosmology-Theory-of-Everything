(() => {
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
  var GameAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.52,
        muteStorageKey: "arrow_of_entropy_muted",
        defaultSfxMinGapMs: 65
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/ambient_entropy.mp3",
        bounce: "assets/audio/bounce.wav",
        click: "assets/audio/click.wav",
        bloom: "assets/audio/bloom.wav",
        mentor: "assets/audio/mentor.wav",
        rewind: "assets/audio/rewind.wav",
        clear: "assets/audio/stage_clear.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
      }
    }
    playBounce(speedNorm) {
      const rate = 0.85 + Math.min(1, speedNorm) * 0.45;
      this.manager.playSfx("bounce", { volume: 0.22, rate, jitter: 0.08, minGapMs: 110 });
    }
    playClick() {
      this.manager.playSfx("click", { volume: 0.38, jitter: 0.05, minGapMs: 55 });
    }
    playBloom() {
      this.manager.playSfx("bloom", { volume: 0.55, minGapMs: 500 });
    }
    playMentor() {
      this.manager.playSfx("mentor", { volume: 0.44, minGapMs: 200 });
    }
    playRewind() {
      this.manager.playSfx("rewind", { volume: 0.45, minGapMs: 150 });
    }
    playClear() {
      this.manager.playSfx("clear", { volume: 0.58, minGapMs: 400 });
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/renderer.ts
  var EntropyRenderer = class {
    simCanvas;
    graphCanvas;
    fulcrumCanvas;
    simCtx;
    graphCtx;
    fulcrumCtx;
    simW = 600;
    simH = 420;
    graphW = 360;
    graphH = 160;
    fulcrumW = 360;
    fulcrumH = 90;
    constructor(simCanvas, graphCanvas, fulcrumCanvas) {
      this.simCanvas = simCanvas;
      this.graphCanvas = graphCanvas;
      this.fulcrumCanvas = fulcrumCanvas;
      this.simCtx = simCanvas.getContext("2d");
      this.graphCtx = graphCanvas.getContext("2d");
      this.fulcrumCtx = fulcrumCanvas.getContext("2d");
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.sizeCanvas(this.simCanvas, dpr, (w, h) => {
        this.simW = w;
        this.simH = h;
      });
      this.sizeCanvas(this.graphCanvas, dpr, (w, h) => {
        this.graphW = w;
        this.graphH = h;
      });
      this.sizeCanvas(this.fulcrumCanvas, dpr, (w, h) => {
        this.fulcrumW = w;
        this.fulcrumH = h;
      });
    }
    sizeCanvas(canvas, dpr, onSized) {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(100, Math.floor(rect.width));
      const h = Math.max(60, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      onSized(w, h);
    }
    render(sim) {
      this.renderChamber(sim);
      this.renderEntropyGraph(sim);
      this.renderFulcrum(sim);
    }
    renderChamber(sim) {
      const ctx = this.simCtx;
      const w = this.simW;
      const h = this.simH;
      const padX = 18;
      const padTop = 16;
      const padBottom = 64;
      const boxW = Math.max(80, w - padX * 2);
      const boxH = Math.max(80, h - padTop - padBottom);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = sim.reversed ? "#F6F3FC" : "#FAF8F4";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = sim.reversed ? "rgba(167,139,250,0.14)" : "rgba(131,149,167,0.13)";
      ctx.lineWidth = 1;
      const gridSteps = 8;
      for (let i = 0; i <= gridSteps; i++) {
        const gx = padX + boxW / gridSteps * i;
        ctx.beginPath();
        ctx.moveTo(gx, padTop);
        ctx.lineTo(gx, padTop + boxH);
        ctx.stroke();
      }
      for (let j = 0; j <= 6; j++) {
        const gy = padTop + boxH / 6 * j;
        ctx.beginPath();
        ctx.moveTo(padX, gy);
        ctx.lineTo(padX + boxW, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = sim.bloomProgress > 0.25 ? "rgba(109, 194, 177, 0.55)" : "#E2DDD5";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padX, padTop, boxW, boxH);
      if (!sim.titleDemoMode && sim.stage.id === "gas") {
        ctx.fillStyle = "rgba(242, 132, 130, 0.06)";
        ctx.fillRect(padX, padTop, boxW * 0.5, boxH);
        ctx.fillStyle = "rgba(109, 194, 177, 0.07)";
        ctx.fillRect(padX + boxW * 0.5, padTop, boxW * 0.5, boxH);
        const gateX = padX + boxW * 0.5;
        const gateAlpha = 0.2 + sim.orderWeight / 100 * 0.7;
        ctx.save();
        ctx.strokeStyle = `rgba(70, 158, 141, ${gateAlpha.toFixed(2)})`;
        ctx.lineWidth = 2 + sim.orderWeight / 100 * 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(gateX, padTop + 4);
        ctx.lineTo(gateX, padTop + boxH - 4);
        ctx.stroke();
        ctx.restore();
        ctx.font = '11px "Space Mono", monospace';
        ctx.fillStyle = "rgba(217, 100, 98, 0.75)";
        ctx.textAlign = "left";
        ctx.fillText("CORAL ZONE", padX + 10, padTop + 18);
        ctx.fillStyle = "rgba(70, 158, 141, 0.78)";
        ctx.textAlign = "right";
        ctx.fillText("MINT ZONE", padX + boxW - 10, padTop + 18);
      } else if (!sim.titleDemoMode && sim.stage.id === "ice") {
        ctx.strokeStyle = `rgba(127, 179, 213, ${(0.18 + sim.orderWeight / 100 * 0.35).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        for (const p of sim.particles) {
          const ax = padX + p.anchorX * boxW;
          const ay = padTop + p.anchorY * boxH;
          ctx.beginPath();
          ctx.arc(ax, ay, 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (!sim.titleDemoMode && sim.stage.id === "stars") {
        const cx = padX + boxW * 0.5;
        const cy = padTop + boxH * 0.5;
        const maxR = Math.min(boxW, boxH) * 0.45;
        for (let r = 1; r <= 3; r++) {
          ctx.beginPath();
          ctx.arc(cx, cy, maxR / 3 * r, 0, Math.PI * 2);
          ctx.strokeStyle = r === 1 ? `rgba(233, 180, 76, ${(0.25 + sim.orderWeight / 100 * 0.45).toFixed(2)})` : "rgba(167, 139, 250, 0.16)";
          ctx.lineWidth = r === 1 ? 1.8 : 1;
          ctx.stroke();
        }
      }
      if (sim.bloomProgress > 0.04) {
        this.renderCrystallineBloom(ctx, sim, padX, padTop, boxW, boxH);
      }
      for (const r of sim.ripples) {
        const progress = r.age / r.maxAge;
        const rx = padX + r.x * boxW;
        const ry = padTop + r.y * boxH;
        const rad = 10 + progress * Math.min(boxW, boxH) * 0.22;
        ctx.beginPath();
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(109, 194, 177, ${(1 - progress) * 0.55})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      const scaleR = Math.min(boxW, boxH);
      const isMicroDemo = !sim.titleDemoMode && sim.stage.id === "tutorial" && sim.tutorialStep === 1;
      for (const p of sim.particles) {
        const px = padX + p.x * boxW;
        const py = padTop + p.y * boxH;
        const pr = Math.max(5.5, p.radius * scaleR);
        if (p.trail.length > 1) {
          ctx.beginPath();
          for (let i = 0; i < p.trail.length; i++) {
            const tx = padX + p.trail[i].x * boxW;
            const ty = padTop + p.trail[i].y * boxH;
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
          }
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = isMicroDemo ? 0.42 : 0.2;
          ctx.lineWidth = isMicroDemo ? 3 : 2;
          ctx.lineCap = "round";
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.beginPath();
        ctx.arc(px, py, pr * 1.45, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.16;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px - pr * 0.28, py - pr * 0.28, pr * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fill();
        if (isMicroDemo) {
          const vx = p.vx * 95;
          const vy = p.vy * 95;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + vx, py + vy);
          ctx.strokeStyle = "#2C3A47";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      if (sim.reversed && !sim.titleDemoMode) {
        ctx.save();
        ctx.font = '12px "Space Mono", monospace';
        ctx.fillStyle = "rgba(91, 63, 168, 0.85)";
        ctx.textAlign = "center";
        ctx.fillText("\u27F2 TIME REVERSED", padX + boxW * 0.5, padTop + 18);
        ctx.restore();
      }
    }
    renderCrystallineBloom(ctx, sim, padX, padTop, boxW, boxH) {
      const b = sim.bloomProgress;
      const cx = padX + boxW * 0.5;
      const cy = padTop + boxH * 0.5;
      const maxR = Math.min(boxW, boxH) * 0.44 * (0.45 + 0.55 * b);
      ctx.save();
      const rings = 3;
      for (let r = 1; r <= rings; r++) {
        const rad = maxR / rings * r;
        const rot = sim.elapsed * 0.14 * (r % 2 === 0 ? -1 : 1);
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const ang = rot + i * Math.PI / 3;
          const vx = cx + Math.cos(ang) * rad;
          const vy = cy + Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(109, 194, 177, ${(0.045 * b).toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = r === rings ? `rgba(233, 180, 76, ${(0.55 * b).toFixed(3)})` : `rgba(109, 194, 177, ${(0.42 * b).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const ang = rot + i * Math.PI / 3;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
          ctx.strokeStyle = `rgba(233, 180, 76, ${(0.18 * b).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      const maxLink = 0.19;
      ctx.lineWidth = 1.1;
      for (let i = 0; i < sim.particles.length; i++) {
        const a = sim.particles[i];
        for (let j = i + 1; j < sim.particles.length; j++) {
          const p2 = sim.particles[j];
          const d = Math.hypot(a.x - p2.x, a.y - p2.y);
          if (d < maxLink) {
            const alpha = (1 - d / maxLink) * 0.45 * b;
            ctx.strokeStyle = `rgba(109, 194, 177, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(padX + a.x * boxW, padTop + a.y * boxH);
            ctx.lineTo(padX + p2.x * boxW, padTop + p2.y * boxH);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
    renderEntropyGraph(sim) {
      const ctx = this.graphCtx;
      const w = this.graphW;
      const h = this.graphH;
      const padL = 36;
      const padR = 14;
      const padT = 14;
      const padB = 22;
      const gw = Math.max(40, w - padL - padR);
      const gh = Math.max(30, h - padT - padB);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      const targetFrac = sim.stage.targetEntropy / 100;
      const targetY = padT + gh * (1 - targetFrac);
      ctx.fillStyle = "rgba(109, 194, 177, 0.16)";
      ctx.fillRect(padL, targetY, gw, padT + gh - targetY);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(70, 158, 141, 0.75)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padL, targetY);
      ctx.lineTo(padL + gw, targetY);
      ctx.stroke();
      ctx.restore();
      ctx.font = '10px "Space Mono", monospace';
      ctx.fillStyle = "#8395A7";
      ctx.textAlign = "right";
      ctx.fillText("100", padL - 6, padT + 8);
      ctx.fillText("50", padL - 6, padT + gh * 0.5 + 3);
      ctx.fillText("0", padL - 6, padT + gh + 2);
      ctx.fillStyle = "#469E8D";
      ctx.textAlign = "left";
      ctx.fillText("LOW-ENTROPY ZONE", padL + 6, padT + gh - 5);
      ctx.fillStyle = sim.reversed ? "#6D4CCB" : "#8395A7";
      ctx.textAlign = "right";
      ctx.fillText(sim.reversed ? "\u27F2 TIME REVERSED" : "ARROW OF TIME \u2192", padL + gw, h - 6);
      const hist = sim.entropyHistory;
      if (hist.length < 2) return;
      const getX = (idx) => padL + idx / (hist.length - 1) * gw;
      const getY = (val) => padT + gh * (1 - Math.max(0, Math.min(100, val)) / 100);
      const grad = ctx.createLinearGradient(0, padT, 0, padT + gh);
      grad.addColorStop(0, "rgba(242, 132, 130, 0.26)");
      grad.addColorStop(0.65, "rgba(167, 139, 250, 0.14)");
      grad.addColorStop(1, "rgba(109, 194, 177, 0.22)");
      ctx.beginPath();
      ctx.moveTo(getX(0), padT + gh);
      for (let i = 0; i < hist.length; i++) {
        ctx.lineTo(getX(i), getY(hist[i].value));
      }
      ctx.lineTo(getX(hist.length - 1), padT + gh);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = getX(i);
        const y = getY(hist[i].value);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const ordered = sim.entropy <= sim.stage.targetEntropy;
      ctx.strokeStyle = sim.reversed ? "#A78BFA" : ordered ? "#469E8D" : "#E0706E";
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.stroke();
      const lastX = getX(hist.length - 1);
      const lastY = getY(hist[hist.length - 1].value);
      ctx.beginPath();
      ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
      ctx.fillStyle = ordered ? "#469E8D" : "#D96462";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    renderFulcrum(sim) {
      const ctx = this.fulcrumCtx;
      const w = this.fulcrumW;
      const h = this.fulcrumH;
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const pivotY = h * 0.54;
      const beamHalf = Math.min(w * 0.32, 106);
      const angle = sim.fulcrumTilt * 0.16;
      ctx.fillStyle = "#E2DDD5";
      ctx.fillRect(cx - 26, h - 10, 52, 6);
      ctx.beginPath();
      ctx.moveTo(cx, pivotY - 4);
      ctx.lineTo(cx - 14, h - 10);
      ctx.lineTo(cx + 14, h - 10);
      ctx.closePath();
      ctx.fillStyle = "#576574";
      ctx.fill();
      const lx = cx - Math.cos(angle) * beamHalf;
      const ly = pivotY - Math.sin(angle) * beamHalf;
      const rx = cx + Math.cos(angle) * beamHalf;
      const ry = pivotY + Math.sin(angle) * beamHalf;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.strokeStyle = "#2C3A47";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, pivotY, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#E9B44C";
      ctx.fill();
      ctx.strokeStyle = "#2C3A47";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      this.drawScalePan(ctx, lx, ly, "#6DC2B1", "ORDER", sim.orderWeight / 100);
      const driftVisual = Math.min(1, sim.stage.thermalDriftStrength * 0.6 + sim.speedControl / 100 * 0.5);
      this.drawScalePan(ctx, rx, ry, "#F28482", "DRIFT", driftVisual);
    }
    drawScalePan(ctx, x, y, color, label, weightFrac) {
      const panW = 46;
      const blockH = 7 + weightFrac * 15;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - 16, y - blockH - 4, 32, blockH, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - panW * 0.5, y - 3);
      ctx.lineTo(x + panW * 0.5, y - 3);
      ctx.strokeStyle = "#576574";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.font = '10px "Space Mono", monospace';
      ctx.fillStyle = "#576574";
      ctx.textAlign = "center";
      ctx.fillText(label, x, y + 14);
    }
    getChamberNormalizedCoords(clientX, clientY) {
      const rect = this.simCanvas.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      const padX = 18;
      const padTop = 16;
      const padBottom = 64;
      const boxW = Math.max(80, rect.width - padX * 2);
      const boxH = Math.max(80, rect.height - padTop - padBottom);
      const nx = (lx - padX) / boxW;
      const ny = (ly - padTop) / boxH;
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
      return { x: nx, y: ny };
    }
  };

  // src/stages.ts
  var TUTORIAL_STEP2_MENTOR = {
    id: "tutorial_drift",
    tag: "New Concept: Thermal Drift & Entropy",
    title: "From 3 Particles to a Crowd",
    body: "When only 3 particles bounce, running time backward looks completely normal! Now watch 22 particles: tiny random bumps\u2014called Thermal Drift\u2014steadily spread them into disorder. Scientists call this measure of disorder Entropy.",
    realWorldLabel: "Real-World Clue",
    realWorldText: "A neat deck of cards gets messy when shuffled, because there are far more messy orders than neat ones."
  };
  var TUTORIAL_STEP3_MENTOR = {
    id: "tutorial_fulcrum",
    tag: "New Tool: Balance Scale Fulcrum",
    title: "Countering Thermal Drift",
    body: "Use the Balance Scale Fulcrum on the right! Lower Thermal Energy (speed) and raise Order Weight to tip the scale toward Order. You can also gently drag inside the chamber. Hold entropy inside the mint zone to bloom a crystal!",
    realWorldLabel: "How It Connects",
    realWorldText: "Air conditioners and refrigerators do extra work to push heat out and temporarily lower local entropy."
  };
  var STAGES = [
    {
      id: "tutorial",
      index: 0,
      shortTitle: "Tutorial: Microscopic Mirrors",
      fullTitle: "Tutorial \u2014 Microscopic Mirrors",
      dotColor: "#A78BFA",
      realWorldBadge: "Real World: Elastic Particle Bounces",
      objectiveText: 'Tap "Reverse Time" to see how tiny physics looks identical forward or backward.',
      speedLabel: "Thermal Energy (Particle Speed)",
      orderLabel: "Order Weight (Damping Field)",
      targetEntropy: 36,
      thermalDriftStrength: 0.42,
      holdDuration: 2.2,
      defaultSpeed: 68,
      defaultOrder: 18,
      introMentor: {
        id: "tutorial_intro",
        tag: "Welcome, Time Philosopher",
        title: "Reversible Laws of Physics",
        body: "At the tiniest microscopic scale, bouncing particles have no preference for forward or backward time! Watch these 3 pastel particles, then tap the glowing Reverse Time button.",
        realWorldLabel: "Think About It",
        realWorldText: "If you filmed two billiard balls colliding and played the video backward, it would still obey every law of physics."
      },
      clearTitle: "First Crystalline Bloom!",
      clearBody: "You balanced thermal drift and held the chamber in a low-entropy state! Notice how tiny collisions are reversible, yet big crowds drift toward disorder unless guided.",
      clearTakeaway: "Next up: See why mixing two gases is effortless, while un-mixing them takes careful sorting.",
      discoveryTitle: "Microscopic Symmetry",
      discoveryDesc: "Tiny elastic collisions look natural both forward and backward in time."
    },
    {
      id: "gas",
      index: 1,
      shortTitle: "Stage 1: Mixing Gas",
      fullTitle: "Stage 1 \u2014 Mixing Gas",
      dotColor: "#F28482",
      realWorldBadge: "Real World: Perfume & Cocoa Mixing",
      objectiveText: "Sort Coral gas left and Mint gas right using Speed + Smart Gate (or drag inside).",
      speedLabel: "Gas Temperature (Speed)",
      orderLabel: "Smart Partition Gate",
      targetEntropy: 34,
      thermalDriftStrength: 0.56,
      holdDuration: 2.5,
      defaultSpeed: 76,
      defaultOrder: 15,
      introMentor: {
        id: "stage_gas",
        tag: "Macroscopic Irreversibility",
        title: "Why Gas Always Mixes",
        body: "Coral and Mint gases are thoroughly mixed. There are trillions of mixed arrangements, but very few separated ones! Lower Gas Temperature and raise the Smart Partition Gate to sort Coral left and Mint right against Thermal Drift.",
        realWorldLabel: "Everyday Physics",
        realWorldText: "Once perfume sprays into a room or cream swirls into hot cocoa, random thermal motion never gathers it back into one corner on its own."
      },
      clearTitle: "Gas Un-Scrambled!",
      clearBody: "You overcame diffusion! Because mixed states vastly outnumber sorted states, entropy naturally climbs whenever barriers open.",
      clearTakeaway: "Real sorting systems\u2014like water filters and Maxwell\u2019s thought experiment\u2014must spend energy to create order.",
      discoveryTitle: "Gas Diffusion",
      discoveryDesc: "Random motion mixes gases easily because disordered states vastly outnumber sorted ones."
    },
    {
      id: "ice",
      index: 2,
      shortTitle: "Stage 2: Melting Ice",
      fullTitle: "Stage 2 \u2014 Melting Ice",
      dotColor: "#7FB3D5",
      realWorldBadge: "Real World: Ice Melting in a Glass",
      objectiveText: "Cool the water molecules and raise Cryo-Lattice to lock them into a crystal grid.",
      speedLabel: "Thermal Heat (Jitter Speed)",
      orderLabel: "Cryo-Lattice Field",
      targetEntropy: 32,
      thermalDriftStrength: 0.64,
      holdDuration: 2.5,
      defaultSpeed: 80,
      defaultOrder: 12,
      introMentor: {
        id: "stage_ice",
        tag: "Phase Transitions",
        title: "Order Melts Into Motion",
        body: "Solid ice holds molecules in a neat, low-entropy crystal pattern. Warmth adds Thermal Drift that shakes the lattice apart into free-flowing liquid! Cool the speed and raise the Cryo-Lattice Field to re-freeze the crystal.",
        realWorldLabel: "Everyday Physics",
        realWorldText: "An ice cube melts in warm water, spreading heat evenly\u2014yet a glass of lukewarm water never spontaneously forms an ice cube."
      },
      clearTitle: "Crystalline Lattice Restored!",
      clearBody: "When kinetic jitter drops and lattice bonds dominate, molecules snap back into geometric harmony\u2014a living picture of low entropy.",
      clearTakeaway: "To freeze water in your kitchen, a freezer pumps heat out into the room, increasing total entropy outside even as the ice becomes ordered.",
      discoveryTitle: "Crystalline Order",
      discoveryDesc: "Melting breaks rigid crystal grids into higher-entropy liquid motion as heat flows in."
    },
    {
      id: "stars",
      index: 3,
      shortTitle: "Stage 3: Aging Stars",
      fullTitle: "Stage 3 \u2014 Aging Stars & The Big Bang",
      dotColor: "#E9B44C",
      realWorldBadge: "Real World: The Low-Entropy Big Bang",
      objectiveText: "Balance Radiation Speed and Gravity Focus to gather cosmic energy into a dense core.",
      speedLabel: "Radiation Pressure (Expansion)",
      orderLabel: "Gravitational Focus",
      targetEntropy: 32,
      thermalDriftStrength: 0.72,
      holdDuration: 2.6,
      defaultSpeed: 82,
      defaultOrder: 14,
      introMentor: {
        id: "stage_stars",
        tag: "The Cosmic Mystery",
        title: "The Low-Entropy Big Bang",
        body: "Stars shine by radiating concentrated energy out into cold space\u2014a one-way flow! Why did the universe have low entropy to spend in the first place? Because the Big Bang began in an amazingly smooth, ultra-low-entropy state!",
        realWorldLabel: "Cosmic Arrow of Time",
        realWorldText: "Every memory you form and every star that burns is powered by the universe\u2019s steady journey from its ultra-ordered beginning toward equilibrium."
      },
      clearTitle: "Echo of the Early Cosmos!",
      clearBody: "You gathered dispersing starlight back into a glowing low-entropy core! In our real universe, gravity clumped early matter into stars, letting life and memory exist along entropy\u2019s climb.",
      clearTakeaway: "Congratulations\u2014you have traced the Arrow of Time from tiny collisions to the birth of the cosmos!",
      discoveryTitle: "Low-Entropy Big Bang",
      discoveryDesc: "Time flows strictly forward because the early universe began in an ultra-low-entropy state."
    }
  ];
  var GLOSSARY = [
    {
      term: "Entropy (S)",
      definition: "A way of counting how spread out or disordered energy and particles are. Low entropy means neat, concentrated order; high entropy means mixed, spread-out equilibrium."
    },
    {
      term: "Reversible vs. Irreversible",
      definition: "A single tiny collision is reversible\u2014it looks normal played backward. Large crowds of particles are irreversible in practice because there are vastly more messy ways to arrange them than neat ones."
    },
    {
      term: "Thermal Drift",
      definition: "The constant, gentle random jiggling of heat that nudges neat systems toward spreading out and mixing over time."
    },
    {
      term: "Balance Scale Fulcrum",
      definition: "Our puzzle instrument comparing your Ordering Force (cooling, sorting, or gravity) against the universe\u2019s continuous Thermal Drift."
    },
    {
      term: "Low-Entropy Big Bang",
      definition: "The deep cosmic clue explaining why time has a one-way arrow: 13.8 billion years ago, the universe started in an extraordinarily low-entropy state, letting entropy rise ever since."
    }
  ];

  // src/simulation.ts
  var COLORS = {
    coral: "#F28482",
    mint: "#6DC2B1",
    sky: "#7FB3D5",
    lavender: "#A78BFA",
    gold: "#E9B44C"
  };
  var EntropySimulation = class {
    particles = [];
    ripples = [];
    entropyHistory = [];
    stage = STAGES[0];
    tutorialStep = 1;
    // 1 = 3-particle reversible demo, 2 = drift intro, 3 = fulcrum puzzle
    tutorialReverseTimer = 0;
    hasReversedInTutorial = false;
    speedControl = 68;
    // 10..100
    orderWeight = 18;
    // 0..100
    reversed = false;
    entropy = 55;
    stability = 0;
    // 0..1
    bloomProgress = 0;
    // 0..1
    fulcrumTilt = 0.4;
    // -1 (order wins) .. +1 (thermal drift wins)
    stageCleared = false;
    elapsed = 0;
    titleDemoMode = true;
    sampleAccum = 0;
    bloomSoundPlayed = false;
    callbacks;
    constructor(callbacks = {}) {
      this.callbacks = callbacks;
      this.loadStage(STAGES[0], true);
    }
    loadStage(stage, isTitleDemo = false) {
      this.stage = stage;
      this.titleDemoMode = isTitleDemo;
      this.stageCleared = false;
      this.stability = 0;
      this.bloomProgress = 0;
      this.bloomSoundPlayed = false;
      this.reversed = false;
      this.elapsed = 0;
      this.ripples = [];
      this.speedControl = stage.defaultSpeed;
      this.orderWeight = stage.defaultOrder;
      this.tutorialStep = stage.id === "tutorial" ? 1 : 3;
      this.tutorialReverseTimer = 0;
      this.hasReversedInTutorial = false;
      this.spawnParticlesForStage();
      this.entropy = this.computeEntropy();
      this.entropyHistory = [];
      for (let i = 0; i < 90; i++) {
        this.entropyHistory.push({ value: this.entropy, reversed: false });
      }
    }
    advanceTutorialToCrowd() {
      if (this.stage.id !== "tutorial") return;
      this.tutorialStep = 2;
      this.reversed = false;
      this.spawnTutorialCrowd();
      this.entropy = this.computeEntropy();
    }
    advanceTutorialToFulcrum() {
      if (this.stage.id !== "tutorial") return;
      this.tutorialStep = 3;
    }
    scrambleCurrentStage() {
      this.stageCleared = false;
      this.stability = 0;
      this.bloomProgress = 0;
      this.bloomSoundPlayed = false;
      this.reversed = false;
      this.speedControl = this.stage.defaultSpeed;
      this.orderWeight = this.stage.defaultOrder;
      if (this.stage.id === "tutorial" && this.tutorialStep >= 2) {
        this.spawnTutorialCrowd();
      } else {
        this.spawnParticlesForStage();
      }
      this.entropy = this.computeEntropy();
    }
    toggleReverseTime() {
      this.reversed = !this.reversed;
      for (const p of this.particles) {
        p.vx = -p.vx;
        p.vy = -p.vy;
      }
      if (!this.titleDemoMode && this.stage.id === "tutorial" && this.tutorialStep === 1 && !this.hasReversedInTutorial) {
        this.hasReversedInTutorial = true;
        this.tutorialReverseTimer = 1.45;
      }
      return this.reversed;
    }
    applyTouchImpulse(nx, ny) {
      this.ripples.push({ x: nx, y: ny, age: 0, maxAge: 0.65 });
      const radius = 0.24;
      for (const p of this.particles) {
        const dx = p.x - nx;
        const dy = p.y - ny;
        const dist = Math.hypot(dx, dy);
        if (dist > radius) continue;
        const falloff = 1 - dist / radius;
        if (this.stage.id === "gas") {
          const targetX = p.kind === "coral" ? 0.24 : 0.76;
          p.vx += (targetX - p.x) * 1.4 * falloff;
          p.vx *= 0.88;
          p.vy *= 0.88;
        } else if (this.stage.id === "ice" || this.stage.id === "tutorial") {
          p.vx += (p.anchorX - p.x) * 1.6 * falloff;
          p.vy += (p.anchorY - p.y) * 1.6 * falloff;
          p.vx *= 0.84;
          p.vy *= 0.84;
        } else if (this.stage.id === "stars") {
          p.vx += (0.5 - p.x) * 1.7 * falloff;
          p.vy += (0.5 - p.y) * 1.7 * falloff;
          p.vx *= 0.86;
          p.vy *= 0.86;
        }
      }
    }
    step(dt) {
      const clampedDt = Math.min(dt, 0.05);
      this.elapsed += clampedDt;
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        this.ripples[i].age += clampedDt;
        if (this.ripples[i].age >= this.ripples[i].maxAge) {
          this.ripples.splice(i, 1);
        }
      }
      if (!this.titleDemoMode && this.stage.id === "tutorial" && this.tutorialStep === 1 && this.hasReversedInTutorial && this.tutorialReverseTimer > 0) {
        this.tutorialReverseTimer -= clampedDt;
        if (this.tutorialReverseTimer <= 0) {
          this.advanceTutorialToCrowd();
          this.callbacks.onTutorialStepAdvance?.(2);
        }
      }
      const isMicroDemo = !this.titleDemoMode && this.stage.id === "tutorial" && this.tutorialStep === 1;
      const speedFactor = this.titleDemoMode ? 0.45 : 0.14 + this.speedControl / 100 * 0.86;
      const orderFactor = this.titleDemoMode ? 0.35 : this.orderWeight / 100;
      const drift = isMicroDemo || this.titleDemoMode ? 0.02 : this.stage.thermalDriftStrength * (0.45 + 0.75 * (this.speedControl / 100));
      const orderPower = orderFactor * 0.82 + (1 - this.speedControl / 100) * 0.48;
      const driftPower = this.stage.thermalDriftStrength * 0.68 + this.speedControl / 100 * 0.55;
      const targetTilt = isMicroDemo ? 0 : Math.max(-1, Math.min(1, (driftPower - orderPower) * 1.9));
      this.fulcrumTilt += (targetTilt - this.fulcrumTilt) * Math.min(1, clampedDt * 6);
      for (const p of this.particles) {
        if (this.elapsed > 0) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > (isMicroDemo ? 18 : 7)) {
            p.trail.shift();
          }
        }
        if (!isMicroDemo && !this.titleDemoMode) {
          const jitter = drift * 0.58;
          p.vx += (Math.random() - 0.5) * jitter * clampedDt * 18;
          p.vy += (Math.random() - 0.5) * jitter * clampedDt * 18;
          if (this.stage.id === "tutorial") {
            const pull = orderFactor * 2.2;
            p.vx += (p.anchorX - p.x) * pull * clampedDt;
            p.vy += (p.anchorY - p.y) * pull * clampedDt;
          } else if (this.stage.id === "gas") {
            const homeX = p.kind === "coral" ? 0.25 : 0.75;
            const sortPull = orderFactor * 1.45;
            p.vx += (homeX - p.x) * sortPull * clampedDt;
            const diffPush = (0.5 - p.x) * (1 - orderFactor) * 0.35 * clampedDt;
            p.vx += diffPush;
          } else if (this.stage.id === "ice") {
            const latticePull = orderFactor * 3.1;
            p.vx += (p.anchorX - p.x) * latticePull * clampedDt;
            p.vy += (p.anchorY - p.y) * latticePull * clampedDt;
          } else if (this.stage.id === "stars") {
            const dx = 0.5 - p.x;
            const dy = 0.5 - p.y;
            const dist = Math.max(0.04, Math.hypot(dx, dy));
            const expandPush = (0.28 + this.speedControl / 100 * 0.52) * this.stage.thermalDriftStrength;
            p.vx -= dx / dist * expandPush * clampedDt;
            p.vy -= dy / dist * expandPush * clampedDt;
            const gravPull = orderFactor * 2.55;
            p.vx += dx * gravPull * clampedDt;
            p.vy += dy * gravPull * clampedDt;
            p.vx += -dy / dist * orderFactor * 0.14 * clampedDt;
            p.vy += dx / dist * orderFactor * 0.14 * clampedDt;
          }
          const targetSpeed = 0.03 + speedFactor * 0.42;
          const curSpeed = Math.hypot(p.vx, p.vy);
          if (curSpeed > 1e-4) {
            const dampRate = 2.6 + orderFactor * 2.2;
            const desired = curSpeed + (targetSpeed - curSpeed) * Math.min(1, clampedDt * dampRate);
            const calmScale = orderFactor > 0.55 && this.speedControl < 45 ? 0.94 : 1;
            const scale = desired / curSpeed * calmScale;
            p.vx *= scale;
            p.vy *= scale;
          }
        }
        const prevX = p.x;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        if (!this.titleDemoMode && this.stage.id === "gas" && orderFactor > 0.25) {
          const gateStrength = orderFactor;
          if (p.kind === "coral" && prevX <= 0.5 && p.x > 0.5 - p.radius) {
            if (Math.random() < gateStrength * 0.96) {
              p.x = 0.5 - p.radius;
              p.vx = -Math.abs(p.vx) * 0.85;
            }
          }
          if (p.kind === "mint" && prevX >= 0.5 && p.x < 0.5 + p.radius) {
            if (Math.random() < gateStrength * 0.96) {
              p.x = 0.5 + p.radius;
              p.vx = Math.abs(p.vx) * 0.85;
            }
          }
        }
        const pad = p.radius + 0.02;
        let bounced = false;
        if (p.x < pad) {
          p.x = pad;
          p.vx = Math.abs(p.vx);
          bounced = true;
        } else if (p.x > 1 - pad) {
          p.x = 1 - pad;
          p.vx = -Math.abs(p.vx);
          bounced = true;
        }
        if (p.y < pad) {
          p.y = pad;
          p.vy = Math.abs(p.vy);
          bounced = true;
        } else if (p.y > 1 - pad) {
          p.y = 1 - pad;
          p.vy = -Math.abs(p.vy);
          bounced = true;
        }
        if (bounced && !this.titleDemoMode) {
          this.callbacks.onBounce?.(Math.min(1, Math.hypot(p.vx, p.vy) / 0.5));
        }
      }
      const n = this.particles.length;
      for (let i = 0; i < n; i++) {
        const a = this.particles[i];
        for (let j = i + 1; j < n; j++) {
          const b = this.particles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.radius + b.radius + 4e-3;
          const distSq = dx * dx + dy * dy;
          if (distSq > 1e-6 && distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const impulse = -velAlongNormal;
              a.vx -= impulse * nx;
              a.vy -= impulse * ny;
              b.vx += impulse * nx;
              b.vy += impulse * ny;
              if (!this.titleDemoMode && Math.abs(velAlongNormal) > 0.08) {
                this.callbacks.onBounce?.(Math.min(1, Math.abs(velAlongNormal) / 0.5));
              }
            }
          }
        }
      }
      const rawEntropy = this.computeEntropy();
      this.entropy += (rawEntropy - this.entropy) * Math.min(1, clampedDt * 5.5);
      this.sampleAccum += clampedDt;
      if (this.sampleAccum >= 0.065) {
        this.sampleAccum = 0;
        this.entropyHistory.push({ value: this.entropy, reversed: this.reversed });
        if (this.entropyHistory.length > 140) {
          this.entropyHistory.shift();
        }
      }
      const canScore = !this.titleDemoMode && !this.stageCleared && (this.stage.id !== "tutorial" || this.tutorialStep === 3);
      if (canScore) {
        if (this.entropy <= this.stage.targetEntropy) {
          this.stability = Math.min(1, this.stability + clampedDt / this.stage.holdDuration);
          if (!this.bloomSoundPlayed && this.stability > 0.2) {
            this.bloomSoundPlayed = true;
            this.callbacks.onBloomStart?.();
          }
          if (this.stability >= 1 && !this.stageCleared) {
            this.stageCleared = true;
            const bonus = Math.round(250 + (this.stage.targetEntropy - this.entropy) * 6);
            this.callbacks.onStageClear?.(this.stage, Math.max(200, bonus));
          }
        } else {
          this.stability = Math.max(0, this.stability - clampedDt * 0.45);
          if (this.stability <= 0.02) {
            this.bloomSoundPlayed = false;
          }
        }
      }
      const targetBloom = this.stageCleared ? 1 : canScore ? Math.max(this.stability, this.entropy < this.stage.targetEntropy + 8 ? 0.18 : 0) : this.titleDemoMode ? 0.22 + 0.12 * Math.sin(this.elapsed * 0.8) : 0;
      this.bloomProgress += (targetBloom - this.bloomProgress) * Math.min(1, clampedDt * 4);
    }
    computeEntropy() {
      if (this.particles.length === 0) return 50;
      if (this.titleDemoMode) {
        return 48 + Math.sin(this.elapsed * 0.7) * 14;
      }
      if (this.stage.id === "tutorial" && this.tutorialStep === 1) {
        return 26;
      }
      const avgSpeed = this.particles.reduce((sum, p) => sum + Math.hypot(p.vx, p.vy), 0) / this.particles.length;
      const kineticTerm = Math.min(1, avgSpeed / 0.44);
      if (this.stage.id === "gas") {
        let misplaced = 0;
        for (const p of this.particles) {
          if (p.kind === "coral" && p.x > 0.49) misplaced++;
          if (p.kind === "mint" && p.x < 0.51) misplaced++;
        }
        const mixRatio = misplaced / (this.particles.length * 0.5);
        return Math.max(8, Math.min(98, (Math.min(1, mixRatio) * 0.72 + kineticTerm * 0.28) * 95));
      }
      if (this.stage.id === "ice" || this.stage.id === "tutorial") {
        let totalErr = 0;
        for (const p of this.particles) {
          totalErr += Math.hypot(p.x - p.anchorX, p.y - p.anchorY);
        }
        const avgErr = totalErr / this.particles.length;
        const spatialTerm = Math.min(1, avgErr / 0.24);
        return Math.max(8, Math.min(98, (spatialTerm * 0.68 + kineticTerm * 0.32) * 96));
      }
      if (this.stage.id === "stars") {
        let totalDist = 0;
        for (const p of this.particles) {
          totalDist += Math.hypot(p.x - 0.5, p.y - 0.5);
        }
        const avgDist = totalDist / this.particles.length;
        const radialTerm = Math.min(1, Math.max(0, (avgDist - 0.08) / 0.34));
        return Math.max(8, Math.min(98, (radialTerm * 0.72 + kineticTerm * 0.28) * 96));
      }
      return 50;
    }
    spawnParticlesForStage() {
      this.particles = [];
      if (this.titleDemoMode) {
        const kinds = ["coral", "mint", "sky", "lavender"];
        for (let i = 0; i < 24; i++) {
          const kind = kinds[i % kinds.length];
          const angle = i / 24 * Math.PI * 2;
          this.particles.push(
            this.makeParticle(
              i,
              0.15 + Math.random() * 0.7,
              0.15 + Math.random() * 0.7,
              Math.cos(angle) * 0.16,
              Math.sin(angle) * 0.16,
              0.022,
              kind,
              0.5 + Math.cos(angle) * 0.22,
              0.5 + Math.sin(angle) * 0.22
            )
          );
        }
        return;
      }
      const id = this.stage.id;
      if (id === "tutorial") {
        this.particles.push(
          this.makeParticle(0, 0.28, 0.36, 0.22, 0.14, 0.032, "coral", 0.36, 0.5),
          this.makeParticle(1, 0.72, 0.42, -0.2, 0.16, 0.032, "mint", 0.5, 0.5),
          this.makeParticle(2, 0.5, 0.74, 0.12, -0.24, 0.032, "lavender", 0.64, 0.5)
        );
        return;
      }
      if (id === "gas") {
        for (let i = 0; i < 28; i++) {
          const kind = i < 14 ? "coral" : "mint";
          const ang = Math.random() * Math.PI * 2;
          const spd = 0.24 + Math.random() * 0.14;
          this.particles.push(
            this.makeParticle(
              i,
              0.12 + Math.random() * 0.76,
              0.12 + Math.random() * 0.76,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd,
              0.021,
              kind,
              kind === "coral" ? 0.25 : 0.75,
              0.5
            )
          );
        }
        return;
      }
      if (id === "ice") {
        const cols = 5;
        const rows = 5;
        let idx = 0;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const offsetX = r % 2 === 1 ? 0.055 : 0;
            const ax = 0.21 + c * 0.135 + offsetX;
            const ay = 0.2 + r * 0.145;
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.26 + Math.random() * 0.14;
            const kind = (r + c) % 2 === 0 ? "sky" : "mint";
            this.particles.push(
              this.makeParticle(
                idx++,
                0.12 + Math.random() * 0.76,
                0.12 + Math.random() * 0.76,
                Math.cos(ang) * spd,
                Math.sin(ang) * spd,
                0.021,
                kind,
                ax,
                ay
              )
            );
          }
        }
        return;
      }
      if (id === "stars") {
        const kinds = ["lavender", "coral", "gold"];
        for (let i = 0; i < 30; i++) {
          const ang = i / 30 * Math.PI * 2 + Math.random() * 0.2;
          const rad = 0.24 + Math.random() * 0.2;
          const spd = 0.22 + Math.random() * 0.16;
          const kind = kinds[i % kinds.length];
          this.particles.push(
            this.makeParticle(
              i,
              0.5 + Math.cos(ang) * rad,
              0.5 + Math.sin(ang) * rad,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd,
              0.02,
              kind,
              0.5,
              0.5
            )
          );
        }
      }
    }
    spawnTutorialCrowd() {
      this.particles = [];
      const kinds = ["coral", "mint", "sky", "lavender"];
      const count = 20;
      for (let i = 0; i < count; i++) {
        const ring = i < 8 ? 0.11 : 0.22;
        const countInRing = i < 8 ? 8 : 12;
        const localIdx = i < 8 ? i : i - 8;
        const aAng = localIdx / countInRing * Math.PI * 2;
        const ax = 0.5 + Math.cos(aAng) * ring;
        const ay = 0.5 + Math.sin(aAng) * ring;
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.24 + Math.random() * 0.12;
        this.particles.push(
          this.makeParticle(
            i,
            0.12 + Math.random() * 0.76,
            0.12 + Math.random() * 0.76,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            0.022,
            kinds[i % kinds.length],
            ax,
            ay
          )
        );
      }
    }
    makeParticle(id, x, y, vx, vy, radius, kind, anchorX, anchorY) {
      return {
        id,
        x,
        y,
        vx,
        vy,
        radius,
        kind,
        color: COLORS[kind],
        anchorX,
        anchorY,
        trail: []
      };
    }
  };

  // src/ui.ts
  var GameUI = class {
    elStageDot = document.getElementById("hud-stage-dot");
    elStageTitle = document.getElementById("hud-stage-title");
    elScore = document.getElementById("hud-score");
    elContext = document.getElementById("hud-context");
    elObjective = document.getElementById("hud-objective");
    elStabilityFill = document.getElementById("stability-fill");
    elStabilityPct = document.getElementById("stability-pct");
    elEntropy = document.getElementById("hud-entropy");
    elBalanceState = document.getElementById("hud-balance-state");
    elLabelSpeed = document.getElementById("label-speed");
    elLabelOrder = document.getElementById("label-order");
    elValSpeed = document.getElementById("val-speed");
    elValOrder = document.getElementById("val-order");
    sliderSpeed = document.getElementById("slider-speed");
    sliderOrder = document.getElementById("slider-order");
    btnReverse = document.getElementById("btn-reverse");
    btnReset = document.getElementById("btn-reset");
    btnMute = document.getElementById("btn-mute");
    btnGlossary = document.getElementById("btn-glossary");
    btnStages = document.getElementById("btn-stages");
    overlayTitle = document.getElementById("overlay-title");
    btnStart = document.getElementById("btn-start");
    btnContinue = document.getElementById("btn-continue");
    overlayMentor = document.getElementById("overlay-mentor");
    elMentorTag = document.getElementById("mentor-tag");
    elMentorTitle = document.getElementById("mentor-title");
    elMentorBody = document.getElementById("mentor-body");
    elMentorReal = document.getElementById("mentor-realworld");
    btnMentorOk = document.getElementById("btn-mentor-ok");
    overlayClear = document.getElementById("overlay-clear");
    elClearTitle = document.getElementById("clear-title");
    elClearBody = document.getElementById("clear-body");
    elClearTakeaway = document.getElementById("clear-takeaway");
    btnClearNext = document.getElementById("btn-clear-next");
    btnClearReplay = document.getElementById("btn-clear-replay");
    overlaySummary = document.getElementById("overlay-summary");
    elSummaryScore = document.getElementById("summary-score-line");
    elSummaryBadges = document.getElementById("summary-badges");
    btnSummaryRestart = document.getElementById("btn-summary-restart");
    btnSummaryStages = document.getElementById("btn-summary-stages");
    overlayGlossary = document.getElementById("overlay-glossary");
    elGlossaryList = document.getElementById("glossary-list");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    overlayStages = document.getElementById("overlay-stages");
    elStageGrid = document.getElementById("stage-select-grid");
    btnStagesClose = document.getElementById("btn-stages-close");
    activeMentorId = "";
    handlers;
    constructor(handlers) {
      this.handlers = handlers;
      this.bindEvents();
      this.populateGlossary();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.handlers.onStartNew());
      this.btnContinue.addEventListener("click", () => this.handlers.onContinue());
      this.sliderSpeed.addEventListener("input", () => {
        const val = Number(this.sliderSpeed.value);
        this.elValSpeed.textContent = `${val}%`;
        this.handlers.onSpeedChange(val);
      });
      this.sliderOrder.addEventListener("input", () => {
        const val = Number(this.sliderOrder.value);
        this.elValOrder.textContent = `${val}%`;
        this.handlers.onOrderChange(val);
      });
      this.btnReverse.addEventListener("click", () => this.handlers.onReverseToggle());
      this.btnReset.addEventListener("click", () => this.handlers.onScramble());
      this.btnMute.addEventListener("click", () => this.handlers.onToggleMute());
      this.btnMentorOk.addEventListener("click", () => {
        const id = this.activeMentorId;
        this.hideMentor();
        this.handlers.onMentorDismiss(id);
      });
      this.btnClearNext.addEventListener("click", () => {
        this.overlayClear.classList.add("hidden");
        this.handlers.onNextStage();
      });
      this.btnClearReplay.addEventListener("click", () => {
        this.overlayClear.classList.add("hidden");
        this.handlers.onReplayStage();
      });
      this.btnSummaryRestart.addEventListener("click", () => {
        this.overlaySummary.classList.add("hidden");
        this.handlers.onStartNew();
      });
      this.btnSummaryStages.addEventListener("click", () => {
        this.overlaySummary.classList.add("hidden");
        this.overlayStages.classList.remove("hidden");
      });
      this.btnGlossary.addEventListener("click", () => {
        this.overlayGlossary.classList.remove("hidden");
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.overlayGlossary.classList.add("hidden");
      });
      this.btnStages.addEventListener("click", () => {
        this.overlayStages.classList.remove("hidden");
      });
      this.btnStagesClose.addEventListener("click", () => {
        this.overlayStages.classList.add("hidden");
      });
    }
    populateGlossary() {
      this.elGlossaryList.innerHTML = GLOSSARY.map(
        (g) => `
        <div class="glossary-item">
          <div class="g-term">${g.term}</div>
          <div class="g-def">${g.definition}</div>
        </div>
      `
      ).join("");
    }
    refreshStageSelect(completed, currentIdx) {
      this.elStageGrid.innerHTML = "";
      for (const st of STAGES) {
        const done = completed.includes(st.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "stage-select-btn";
        btn.innerHTML = `
        <div>
          <div class="s-name">${st.fullTitle}</div>
          <div class="s-sub">${st.realWorldBadge}</div>
        </div>
        <div class="s-status">${done ? "\u2713 Mastered" : st.index === currentIdx ? "Active" : "Explore"}</div>
      `;
        btn.addEventListener("click", () => {
          this.overlayStages.classList.add("hidden");
          this.handlers.onSelectStage(st.index);
        });
        this.elStageGrid.appendChild(btn);
      }
    }
    setContinueVisible(visible) {
      this.btnContinue.style.display = visible ? "inline-flex" : "none";
    }
    hideTitle() {
      document.getElementById("app")?.classList.remove("title-active");
      this.overlayTitle.classList.add("hidden");
    }
    showTitle() {
      document.getElementById("app")?.classList.add("title-active");
      this.overlayTitle.classList.remove("hidden");
    }
    showMentor(card) {
      this.activeMentorId = card.id;
      this.elMentorTag.textContent = card.tag;
      this.elMentorTitle.textContent = card.title;
      this.elMentorBody.textContent = card.body;
      this.elMentorReal.innerHTML = `<strong>${card.realWorldLabel}:</strong> ${card.realWorldText}`;
      this.overlayMentor.classList.remove("hidden");
    }
    hideMentor() {
      this.overlayMentor.classList.add("hidden");
      this.activeMentorId = "";
    }
    isMentorOpen() {
      return !this.overlayMentor.classList.contains("hidden");
    }
    isAnyModalOpen() {
      return !this.overlayTitle.classList.contains("hidden") || !this.overlayMentor.classList.contains("hidden") || !this.overlayClear.classList.contains("hidden") || !this.overlaySummary.classList.contains("hidden") || !this.overlayGlossary.classList.contains("hidden") || !this.overlayStages.classList.contains("hidden");
    }
    dismissActiveModal() {
      if (!this.overlayMentor.classList.contains("hidden")) {
        const id = this.activeMentorId;
        this.hideMentor();
        this.handlers.onMentorDismiss(id);
      } else if (!this.overlayGlossary.classList.contains("hidden")) {
        this.overlayGlossary.classList.add("hidden");
      } else if (!this.overlayStages.classList.contains("hidden")) {
        this.overlayStages.classList.add("hidden");
      }
    }
    showStageClear(stage, isFinalStage) {
      this.elClearTitle.textContent = stage.clearTitle;
      this.elClearBody.textContent = stage.clearBody;
      this.elClearTakeaway.innerHTML = `<strong>Physics Takeaway:</strong> ${stage.clearTakeaway}`;
      this.btnClearNext.textContent = isFinalStage ? "View Philosopher's Summary" : "Next Stage \u2192";
      this.overlayClear.classList.remove("hidden");
    }
    showPhilosopherSummary(score) {
      this.elSummaryScore.textContent = `Order Mastery Score: ${score} \u2014 You explored reversible micro-collisions, gas diffusion, melting ice, and the ultra-ordered Big Bang!`;
      this.elSummaryBadges.innerHTML = STAGES.map(
        (s) => `
        <div class="discovery-badge">
          <div class="b-title">\u2726 ${s.discoveryTitle}</div>
          <div class="b-desc">${s.discoveryDesc}</div>
        </div>
      `
      ).join("");
      this.overlaySummary.classList.remove("hidden");
    }
    applyStageChrome(stage, sim) {
      this.elStageDot.style.background = stage.dotColor;
      this.elStageTitle.textContent = stage.shortTitle;
      this.elContext.textContent = stage.realWorldBadge;
      this.elLabelSpeed.textContent = stage.speedLabel;
      this.elLabelOrder.textContent = stage.orderLabel;
      this.syncSliders(sim);
    }
    syncSliders(sim) {
      this.sliderSpeed.value = String(Math.round(sim.speedControl));
      this.elValSpeed.textContent = `${Math.round(sim.speedControl)}%`;
      this.sliderOrder.value = String(Math.round(sim.orderWeight));
      this.elValOrder.textContent = `${Math.round(sim.orderWeight)}%`;
    }
    updateLiveHud(sim, score, muted) {
      this.elScore.textContent = `Score: ${score}`;
      this.btnMute.textContent = muted ? "Muted" : "Sound";
      const sVal = Math.round(sim.entropy);
      const ordered = sim.entropy <= sim.stage.targetEntropy;
      this.elEntropy.textContent = `S = ${sVal}%`;
      this.elEntropy.classList.toggle("ordered", ordered);
      const pct = Math.round(sim.stability * 100);
      this.elStabilityFill.style.width = `${pct}%`;
      this.elStabilityPct.textContent = `${pct}%`;
      if (sim.fulcrumTilt < -0.15) {
        this.elBalanceState.textContent = "Order Winning";
        this.elBalanceState.style.color = "#469E8D";
      } else if (sim.fulcrumTilt > 0.15) {
        this.elBalanceState.textContent = "Drift Rising";
        this.elBalanceState.style.color = "#D96462";
      } else {
        this.elBalanceState.textContent = "Balanced";
        this.elBalanceState.style.color = "#576574";
      }
      this.btnReverse.classList.toggle("active-reverse", sim.reversed);
      this.btnReverse.textContent = sim.reversed ? "\u27F2 Reversed" : "\u27F2 Reverse Time";
      const highlightReverse = !sim.titleDemoMode && sim.stage.id === "tutorial" && sim.tutorialStep === 1 && !sim.hasReversedInTutorial;
      this.btnReverse.classList.toggle("pulse-hint", highlightReverse);
      if (sim.stage.id === "tutorial") {
        if (sim.tutorialStep === 1) {
          this.elObjective.textContent = sim.hasReversedInTutorial ? "Watch! The 3 particles retrace their bounce naturally in reverse." : 'Tap "Reverse Time" to see how tiny physics looks identical backward.';
        } else {
          this.elObjective.textContent = "Lower Thermal Energy & raise Order Weight to hold S inside the mint zone.";
        }
      } else {
        this.elObjective.textContent = sim.stage.objectiveText;
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedStages: [],
    bestScore: 0,
    lastStageIndex: 0
  };
  var VALID_STAGE_IDS = new Set(STAGES.map((s) => s.id));
  var ArrowOfEntropyApp = class {
    audio = new GameAudio();
    sim;
    renderer;
    ui;
    screen = "title";
    score = 0;
    saveData = structuredClone(DEFAULT_SAVE);
    paused = false;
    pointerDown = false;
    pointerPos = { x: 0.5, y: 0.5 };
    lastFrameTime = 0;
    rafId = 0;
    lastGamepadStep = 0;
    constructor(GameUIClass) {
      const simCanvas = document.getElementById("sim-canvas");
      const graphCanvas = document.getElementById("graph-canvas");
      const fulcrumCanvas = document.getElementById("fulcrum-canvas");
      this.sim = new EntropySimulation({
        onBounce: (spd) => this.audio.playBounce(spd),
        onBloomStart: () => this.audio.playBloom(),
        onStageClear: (stage, bonus) => this.handleStageClear(stage, bonus),
        onTutorialStepAdvance: (step) => {
          if (step === 2) {
            this.audio.playMentor();
            this.ui.showMentor(TUTORIAL_STEP2_MENTOR);
          }
        }
      });
      this.renderer = new EntropyRenderer(simCanvas, graphCanvas, fulcrumCanvas);
      this.ui = new GameUIClass({
        onStartNew: () => this.startFreshJourney(),
        onContinue: () => this.continueJourney(),
        onSpeedChange: (val) => {
          this.audio.unlockAndStartBgm();
          this.sim.speedControl = val;
          this.audio.playClick();
        },
        onOrderChange: (val) => {
          this.audio.unlockAndStartBgm();
          this.sim.orderWeight = val;
          this.audio.playClick();
        },
        onReverseToggle: () => {
          this.audio.unlockAndStartBgm();
          this.sim.toggleReverseTime();
          this.audio.playRewind();
        },
        onScramble: () => {
          this.audio.unlockAndStartBgm();
          this.sim.scrambleCurrentStage();
          this.ui.syncSliders(this.sim);
          this.audio.playClick();
        },
        onMentorDismiss: (cardId) => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          if (cardId === "tutorial_drift") {
            this.sim.advanceTutorialToFulcrum();
            this.audio.playMentor();
            this.ui.showMentor(TUTORIAL_STEP3_MENTOR);
          }
        },
        onNextStage: () => this.goToNextStage(),
        onReplayStage: () => {
          this.sim.scrambleCurrentStage();
          this.ui.syncSliders(this.sim);
        },
        onSelectStage: (index) => this.beginStage(index, true),
        onToggleMute: () => {
          this.audio.toggleMute();
          this.ui.updateLiveHud(this.sim, this.score, this.audio.isMuted());
        }
      });
      this.bindCanvasPointer(simCanvas);
      this.bindKeyboard();
      this.bindResize();
      this.registerWindowHandle();
    }
    async boot() {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      this.audio.init().catch(() => {
      });
      try {
        const raw = await loadState("entropy_save_v1", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          const completed = Array.isArray(raw.completedStages) ? raw.completedStages.filter((id) => VALID_STAGE_IDS.has(id)) : [];
          const bestScore = Number.isFinite(raw.bestScore) ? Math.max(0, Number(raw.bestScore)) : 0;
          const lastStageIndex = Number.isFinite(raw.lastStageIndex) && Number(raw.lastStageIndex) >= 0 && Number(raw.lastStageIndex) < STAGES.length ? Number(raw.lastStageIndex) : 0;
          this.saveData = {
            schemaVersion: 1,
            completedStages: completed,
            bestScore,
            lastStageIndex
          };
        }
      } catch {
        this.saveData = structuredClone(DEFAULT_SAVE);
      }
      this.ui.setContinueVisible(
        this.saveData.completedStages.length > 0 || this.saveData.lastStageIndex > 0
      );
      this.ui.refreshStageSelect(this.saveData.completedStages, this.saveData.lastStageIndex);
      this.ui.applyStageChrome(this.sim.stage, this.sim);
      registerAutoSave(
        () => ({
          entropy_save_v1: {
            ...this.saveData,
            bestScore: Math.max(this.saveData.bestScore, this.score),
            lastStageIndex: this.sim.stage.index
          }
        }),
        { intervalMs: 12e3 }
      );
      this.renderer.resize();
      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame((now) => this.loop(now));
    }
    startFreshJourney() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.score = 0;
      this.screen = "playing";
      this.ui.hideTitle();
      this.beginStage(0, true);
    }
    continueJourney() {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.screen = "playing";
      this.ui.hideTitle();
      this.beginStage(this.saveData.lastStageIndex, true);
    }
    beginStage(index, showIntroMentor) {
      const safeIdx = Math.max(0, Math.min(STAGES.length - 1, index));
      const stage = STAGES[safeIdx];
      this.screen = "playing";
      this.ui.hideTitle();
      this.sim.loadStage(stage, false);
      this.ui.applyStageChrome(stage, this.sim);
      this.ui.refreshStageSelect(this.saveData.completedStages, safeIdx);
      this.saveData.lastStageIndex = safeIdx;
      this.persistSave();
      if (showIntroMentor) {
        this.audio.playMentor();
        this.ui.showMentor(stage.introMentor);
      }
    }
    handleStageClear(stage, bonusScore) {
      this.score += bonusScore;
      if (!this.saveData.completedStages.includes(stage.id)) {
        this.saveData.completedStages.push(stage.id);
      }
      this.saveData.bestScore = Math.max(this.saveData.bestScore, this.score);
      this.ui.refreshStageSelect(this.saveData.completedStages, stage.index);
      this.persistSave();
      this.audio.playClear();
      const isFinal = stage.index >= STAGES.length - 1;
      this.ui.showStageClear(stage, isFinal);
    }
    goToNextStage() {
      const nextIdx = this.sim.stage.index + 1;
      if (nextIdx >= STAGES.length) {
        this.screen = "gameover";
        this.ui.showPhilosopherSummary(this.score);
      } else {
        this.beginStage(nextIdx, true);
      }
    }
    persistSave() {
      saveState("entropy_save_v1", this.saveData).catch(() => {
      });
    }
    bindCanvasPointer(canvas) {
      const handlePointer = (e) => {
        const coords = this.renderer.getChamberNormalizedCoords(e.clientX, e.clientY);
        if (!coords) return;
        this.pointerPos = coords;
        this.sim.applyTouchImpulse(coords.x, coords.y);
      };
      canvas.addEventListener("pointerdown", (e) => {
        this.audio.unlockAndStartBgm();
        this.pointerDown = true;
        canvas.setPointerCapture?.(e.pointerId);
        handlePointer(e);
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!this.pointerDown) return;
        handlePointer(e);
      });
      const endPointer = () => {
        this.pointerDown = false;
      };
      canvas.addEventListener("pointerup", endPointer);
      canvas.addEventListener("pointercancel", endPointer);
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startFreshJourney();
          return;
        }
        if (this.ui.isMentorOpen() && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
          e.preventDefault();
          this.ui.dismissActiveModal();
          return;
        }
        if (this.screen !== "playing" || this.ui.isAnyModalOpen()) return;
        if (e.key === "r" || e.key === "R") {
          this.audio.unlockAndStartBgm();
          this.sim.toggleReverseTime();
          this.audio.playRewind();
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          this.sim.speedControl = Math.max(10, this.sim.speedControl - 4);
          this.ui.syncSliders(this.sim);
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          this.sim.speedControl = Math.min(100, this.sim.speedControl + 4);
          this.ui.syncSliders(this.sim);
        } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          this.sim.orderWeight = Math.min(100, this.sim.orderWeight + 4);
          this.ui.syncSliders(this.sim);
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          this.sim.orderWeight = Math.max(0, this.sim.orderWeight - 4);
          this.ui.syncSliders(this.sim);
        } else if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
        }
      });
    }
    pollGamepad(now) {
      if (this.screen !== "playing" || this.ui.isAnyModalOpen()) return;
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad || now - this.lastGamepadStep < 90) return;
      const lx = pad.axes[0] ?? 0;
      const ly = pad.axes[1] ?? 0;
      let changed = false;
      if (Math.abs(lx) > 0.25) {
        this.sim.speedControl = Math.max(10, Math.min(100, this.sim.speedControl + lx * 4));
        changed = true;
      }
      if (Math.abs(ly) > 0.25) {
        this.sim.orderWeight = Math.max(0, Math.min(100, this.sim.orderWeight - ly * 4));
        changed = true;
      }
      if (pad.buttons[2]?.pressed) {
        this.sim.toggleReverseTime();
        this.audio.playRewind();
        changed = true;
      }
      if (changed) {
        this.lastGamepadStep = now;
        this.ui.syncSliders(this.sim);
      }
    }
    bindResize() {
      const onResize = () => this.renderer.resize();
      window.addEventListener("resize", onResize);
      window.addEventListener("orientationchange", onResize);
    }
    stepSimulation(dt) {
      const frozenByModal = this.screen === "playing" && this.ui.isAnyModalOpen();
      if (!this.paused && !frozenByModal) {
        this.sim.step(dt);
      }
      this.renderer.render(this.sim);
      this.ui.updateLiveHud(this.sim, this.score, this.audio.isMuted());
      this.syncWindowState();
    }
    loop(now) {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastFrameTime) / 1e3));
      this.lastFrameTime = now;
      this.pollGamepad(now);
      this.stepSimulation(dt);
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    syncWindowState() {
      if (!window.game) return;
      const st = window.game.state;
      st.screen = this.screen;
      st.score = this.score;
      st.lives = 3;
      st.stageId = this.sim.stage.id;
      st.stageIndex = this.sim.stage.index;
      st.tutorialStep = this.sim.tutorialStep;
      st.entropy = Math.round(this.sim.entropy * 10) / 10;
      st.targetEntropy = this.sim.stage.targetEntropy;
      st.stability = Math.round(this.sim.stability * 100) / 100;
      st.bloomProgress = Math.round(this.sim.bloomProgress * 100) / 100;
      st.reversed = this.sim.reversed;
      st.speedControl = this.sim.speedControl;
      st.orderWeight = this.sim.orderWeight;
      st.mentorOpen = this.ui.isMentorOpen();
      st.player = { x: Math.round(this.pointerPos.x * 100), y: Math.round(this.pointerPos.y * 100) };
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.screen,
          score: this.score,
          lives: 3,
          stageId: this.sim.stage.id,
          stageIndex: this.sim.stage.index,
          tutorialStep: this.sim.tutorialStep,
          entropy: this.sim.entropy,
          targetEntropy: this.sim.stage.targetEntropy,
          stability: this.sim.stability,
          bloomProgress: this.sim.bloomProgress,
          reversed: this.sim.reversed,
          speedControl: this.sim.speedControl,
          orderWeight: this.sim.orderWeight,
          mentorOpen: false,
          player: { x: 50, y: 50 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(1 / 60);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startStage: (index) => {
          this.beginStage(index, false);
        },
        dismissModal: () => {
          this.ui.dismissActiveModal();
        }
      };
    }
  };
  var app = new ArrowOfEntropyApp(GameUI);
  app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3N0YWdlcy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEdhbWVBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNTIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2Fycm93X29mX2VudHJvcHlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA2NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9hbWJpZW50X2VudHJvcHkubXAzJyxcbiAgICAgIGJvdW5jZTogJ2Fzc2V0cy9hdWRpby9ib3VuY2Uud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgICBibG9vbTogJ2Fzc2V0cy9hdWRpby9ibG9vbS53YXYnLFxuICAgICAgbWVudG9yOiAnYXNzZXRzL2F1ZGlvL21lbnRvci53YXYnLFxuICAgICAgcmV3aW5kOiAnYXNzZXRzL2F1ZGlvL3Jld2luZC53YXYnLFxuICAgICAgY2xlYXI6ICdhc3NldHMvYXVkaW8vc3RhZ2VfY2xlYXIud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheUJvdW5jZShzcGVlZE5vcm06IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHJhdGUgPSAwLjg1ICsgTWF0aC5taW4oMSwgc3BlZWROb3JtKSAqIDAuNDU7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2JvdW5jZScsIHsgdm9sdW1lOiAwLjIyLCByYXRlLCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiAxMTAgfSk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuMzgsIGppdHRlcjogMC4wNSwgbWluR2FwTXM6IDU1IH0pO1xuICB9XG5cbiAgcGxheUJsb29tKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdibG9vbScsIHsgdm9sdW1lOiAwLjU1LCBtaW5HYXBNczogNTAwIH0pO1xuICB9XG5cbiAgcGxheU1lbnRvcigpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnbWVudG9yJywgeyB2b2x1bWU6IDAuNDQsIG1pbkdhcE1zOiAyMDAgfSk7XG4gIH1cblxuICBwbGF5UmV3aW5kKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdyZXdpbmQnLCB7IHZvbHVtZTogMC40NSwgbWluR2FwTXM6IDE1MCB9KTtcbiAgfVxuXG4gIHBsYXlDbGVhcigpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY2xlYXInLCB7IHZvbHVtZTogMC41OCwgbWluR2FwTXM6IDQwMCB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEVudHJvcHlTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcblxuZXhwb3J0IGNsYXNzIEVudHJvcHlSZW5kZXJlciB7XG4gIHByaXZhdGUgc2ltQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBncmFwaENhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgZnVsY3J1bUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgc2ltQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgZ3JhcGhDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBmdWxjcnVtQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG5cbiAgcHJpdmF0ZSBzaW1XID0gNjAwO1xuICBwcml2YXRlIHNpbUggPSA0MjA7XG4gIHByaXZhdGUgZ3JhcGhXID0gMzYwO1xuICBwcml2YXRlIGdyYXBoSCA9IDE2MDtcbiAgcHJpdmF0ZSBmdWxjcnVtVyA9IDM2MDtcbiAgcHJpdmF0ZSBmdWxjcnVtSCA9IDkwO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHNpbUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsXG4gICAgZ3JhcGhDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LFxuICAgIGZ1bGNydW1DYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LFxuICApIHtcbiAgICB0aGlzLnNpbUNhbnZhcyA9IHNpbUNhbnZhcztcbiAgICB0aGlzLmdyYXBoQ2FudmFzID0gZ3JhcGhDYW52YXM7XG4gICAgdGhpcy5mdWxjcnVtQ2FudmFzID0gZnVsY3J1bUNhbnZhcztcbiAgICB0aGlzLnNpbUN0eCA9IHNpbUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcbiAgICB0aGlzLmdyYXBoQ3R4ID0gZ3JhcGhDYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgdGhpcy5mdWxjcnVtQ3R4ID0gZnVsY3J1bUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpITtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuc2l6ZUNhbnZhcyh0aGlzLnNpbUNhbnZhcywgZHByLCAodywgaCkgPT4ge1xuICAgICAgdGhpcy5zaW1XID0gdztcbiAgICAgIHRoaXMuc2ltSCA9IGg7XG4gICAgfSk7XG4gICAgdGhpcy5zaXplQ2FudmFzKHRoaXMuZ3JhcGhDYW52YXMsIGRwciwgKHcsIGgpID0+IHtcbiAgICAgIHRoaXMuZ3JhcGhXID0gdztcbiAgICAgIHRoaXMuZ3JhcGhIID0gaDtcbiAgICB9KTtcbiAgICB0aGlzLnNpemVDYW52YXModGhpcy5mdWxjcnVtQ2FudmFzLCBkcHIsICh3LCBoKSA9PiB7XG4gICAgICB0aGlzLmZ1bGNydW1XID0gdztcbiAgICAgIHRoaXMuZnVsY3J1bUggPSBoO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaXplQ2FudmFzKFxuICAgIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsXG4gICAgZHByOiBudW1iZXIsXG4gICAgb25TaXplZDogKHc6IG51bWJlciwgaDogbnVtYmVyKSA9PiB2b2lkLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxMDAsIE1hdGguZmxvb3IocmVjdC53aWR0aCkpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCg2MCwgTWF0aC5mbG9vcihyZWN0LmhlaWdodCkpO1xuICAgIGlmIChjYW52YXMud2lkdGggIT09IE1hdGguZmxvb3IodyAqIGRwcikgfHwgY2FudmFzLmhlaWdodCAhPT0gTWF0aC5mbG9vcihoICogZHByKSkge1xuICAgICAgY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih3ICogZHByKTtcbiAgICAgIGNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKGggKiBkcHIpO1xuICAgIH1cbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBjdHg/LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gICAgb25TaXplZCh3LCBoKTtcbiAgfVxuXG4gIHJlbmRlcihzaW06IEVudHJvcHlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJDaGFtYmVyKHNpbSk7XG4gICAgdGhpcy5yZW5kZXJFbnRyb3B5R3JhcGgoc2ltKTtcbiAgICB0aGlzLnJlbmRlckZ1bGNydW0oc2ltKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2hhbWJlcihzaW06IEVudHJvcHlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5zaW1DdHg7XG4gICAgY29uc3QgdyA9IHRoaXMuc2ltVztcbiAgICBjb25zdCBoID0gdGhpcy5zaW1IO1xuICAgIC8vIExlYXZlIGNsZWFuIGJyZWF0aGluZyByb29tIGZvciB0aGUgYm90dG9tIG9iamVjdGl2ZSBzdHJpcFxuICAgIGNvbnN0IHBhZFggPSAxODtcbiAgICBjb25zdCBwYWRUb3AgPSAxNjtcbiAgICBjb25zdCBwYWRCb3R0b20gPSA2NDtcbiAgICBjb25zdCBib3hXID0gTWF0aC5tYXgoODAsIHcgLSBwYWRYICogMik7XG4gICAgY29uc3QgYm94SCA9IE1hdGgubWF4KDgwLCBoIC0gcGFkVG9wIC0gcGFkQm90dG9tKTtcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBXYXJtIGNyZWFtIGJhY2tncm91bmQgd2l0aCBzdWJ0bGUgc2xhdGUgZ3JpZFxuICAgIGN0eC5maWxsU3R5bGUgPSBzaW0ucmV2ZXJzZWQgPyAnI0Y2RjNGQycgOiAnI0ZBRjhGNCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIGdlb21ldHJpYyBncmlkIGluc2lkZSBjaGFtYmVyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc2ltLnJldmVyc2VkID8gJ3JnYmEoMTY3LDEzOSwyNTAsMC4xNCknIDogJ3JnYmEoMTMxLDE0OSwxNjcsMC4xMyknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IGdyaWRTdGVwcyA9IDg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gZ3JpZFN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IGd4ID0gcGFkWCArIChib3hXIC8gZ3JpZFN0ZXBzKSAqIGk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGd4LCBwYWRUb3ApO1xuICAgICAgY3R4LmxpbmVUbyhneCwgcGFkVG9wICsgYm94SCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IGogPSAwOyBqIDw9IDY7IGorKykge1xuICAgICAgY29uc3QgZ3kgPSBwYWRUb3AgKyAoYm94SCAvIDYpICogajtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocGFkWCwgZ3kpO1xuICAgICAgY3R4LmxpbmVUbyhwYWRYICsgYm94VywgZ3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIENoYW1iZXIgc3VidGxlIGJvcmRlclxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNpbS5ibG9vbVByb2dyZXNzID4gMC4yNSA/ICdyZ2JhKDEwOSwgMTk0LCAxNzcsIDAuNTUpJyA6ICcjRTJEREQ1JztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2VSZWN0KHBhZFgsIHBhZFRvcCwgYm94VywgYm94SCk7XG5cbiAgICAvLyBTdGFnZS1zcGVjaWZpYyB2aXN1YWwgZ3VpZGVzXG4gICAgaWYgKCFzaW0udGl0bGVEZW1vTW9kZSAmJiBzaW0uc3RhZ2UuaWQgPT09ICdnYXMnKSB7XG4gICAgICAvLyBTb2Z0IHRpbnRlZCBsZWZ0IChDb3JhbCkgJiByaWdodCAoTWludCkgdGFyZ2V0IHpvbmVzXG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQyLCAxMzIsIDEzMCwgMC4wNiknO1xuICAgICAgY3R4LmZpbGxSZWN0KHBhZFgsIHBhZFRvcCwgYm94VyAqIDAuNSwgYm94SCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTA5LCAxOTQsIDE3NywgMC4wNyknO1xuICAgICAgY3R4LmZpbGxSZWN0KHBhZFggKyBib3hXICogMC41LCBwYWRUb3AsIGJveFcgKiAwLjUsIGJveEgpO1xuXG4gICAgICAvLyBTbWFydCBQYXJ0aXRpb24gR2F0ZSBhdCB4ID0gMC41XG4gICAgICBjb25zdCBnYXRlWCA9IHBhZFggKyBib3hXICogMC41O1xuICAgICAgY29uc3QgZ2F0ZUFscGhhID0gMC4yICsgKHNpbS5vcmRlcldlaWdodCAvIDEwMCkgKiAwLjc7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoNzAsIDE1OCwgMTQxLCAke2dhdGVBbHBoYS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIgKyAoc2ltLm9yZGVyV2VpZ2h0IC8gMTAwKSAqIDIuNTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgNl0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhnYXRlWCwgcGFkVG9wICsgNCk7XG4gICAgICBjdHgubGluZVRvKGdhdGVYLCBwYWRUb3AgKyBib3hIIC0gNCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICBjdHguZm9udCA9ICcxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIxNywgMTAwLCA5OCwgMC43NSknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC5maWxsVGV4dCgnQ09SQUwgWk9ORScsIHBhZFggKyAxMCwgcGFkVG9wICsgMTgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDcwLCAxNTgsIDE0MSwgMC43OCknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgICBjdHguZmlsbFRleHQoJ01JTlQgWk9ORScsIHBhZFggKyBib3hXIC0gMTAsIHBhZFRvcCArIDE4KTtcbiAgICB9IGVsc2UgaWYgKCFzaW0udGl0bGVEZW1vTW9kZSAmJiBzaW0uc3RhZ2UuaWQgPT09ICdpY2UnKSB7XG4gICAgICAvLyBGYWludCBoZXhhZ29uYWwgbGF0dGljZSBhbmNob3IgcmluZ3NcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDEyNywgMTc5LCAyMTMsICR7KDAuMTggKyAoc2ltLm9yZGVyV2VpZ2h0IC8gMTAwKSAqIDAuMzUpLnRvRml4ZWQoMil9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgZm9yIChjb25zdCBwIG9mIHNpbS5wYXJ0aWNsZXMpIHtcbiAgICAgICAgY29uc3QgYXggPSBwYWRYICsgcC5hbmNob3JYICogYm94VztcbiAgICAgICAgY29uc3QgYXkgPSBwYWRUb3AgKyBwLmFuY2hvclkgKiBib3hIO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoYXgsIGF5LCA1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKCFzaW0udGl0bGVEZW1vTW9kZSAmJiBzaW0uc3RhZ2UuaWQgPT09ICdzdGFycycpIHtcbiAgICAgIC8vIENvbmNlbnRyaWMgY29zbWljIGV4cGFuc2lvbiByaW5nc1xuICAgICAgY29uc3QgY3ggPSBwYWRYICsgYm94VyAqIDAuNTtcbiAgICAgIGNvbnN0IGN5ID0gcGFkVG9wICsgYm94SCAqIDAuNTtcbiAgICAgIGNvbnN0IG1heFIgPSBNYXRoLm1pbihib3hXLCBib3hIKSAqIDAuNDU7XG4gICAgICBmb3IgKGxldCByID0gMTsgciA8PSAzOyByKyspIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGN4LCBjeSwgKG1heFIgLyAzKSAqIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gciA9PT0gMVxuICAgICAgICAgID8gYHJnYmEoMjMzLCAxODAsIDc2LCAkeygwLjI1ICsgKHNpbS5vcmRlcldlaWdodCAvIDEwMCkgKiAwLjQ1KS50b0ZpeGVkKDIpfSlgXG4gICAgICAgICAgOiAncmdiYSgxNjcsIDEzOSwgMjUwLCAwLjE2KSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSByID09PSAxID8gMS44IDogMTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNvZnQgZ2VvbWV0cmljIENyeXN0YWxsaW5lIFBhdHRlcm4gQmxvb20gd2hlbiBhY2hpZXZpbmcgbG93IGVudHJvcHlcbiAgICBpZiAoc2ltLmJsb29tUHJvZ3Jlc3MgPiAwLjA0KSB7XG4gICAgICB0aGlzLnJlbmRlckNyeXN0YWxsaW5lQmxvb20oY3R4LCBzaW0sIHBhZFgsIHBhZFRvcCwgYm94VywgYm94SCk7XG4gICAgfVxuXG4gICAgLy8gVG91Y2ggcmlwcGxlc1xuICAgIGZvciAoY29uc3QgciBvZiBzaW0ucmlwcGxlcykge1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSByLmFnZSAvIHIubWF4QWdlO1xuICAgICAgY29uc3QgcnggPSBwYWRYICsgci54ICogYm94VztcbiAgICAgIGNvbnN0IHJ5ID0gcGFkVG9wICsgci55ICogYm94SDtcbiAgICAgIGNvbnN0IHJhZCA9IDEwICsgcHJvZ3Jlc3MgKiBNYXRoLm1pbihib3hXLCBib3hIKSAqIDAuMjI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHJ4LCByeSwgcmFkLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgxMDksIDE5NCwgMTc3LCAkeygxIC0gcHJvZ3Jlc3MpICogMC41NX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgcGFydGljbGUgdHJhaWxzICYgcGFzdGVsIHBhcnRpY2xlc1xuICAgIGNvbnN0IHNjYWxlUiA9IE1hdGgubWluKGJveFcsIGJveEgpO1xuICAgIGNvbnN0IGlzTWljcm9EZW1vID0gIXNpbS50aXRsZURlbW9Nb2RlICYmIHNpbS5zdGFnZS5pZCA9PT0gJ3R1dG9yaWFsJyAmJiBzaW0udHV0b3JpYWxTdGVwID09PSAxO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHNpbS5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IHB4ID0gcGFkWCArIHAueCAqIGJveFc7XG4gICAgICBjb25zdCBweSA9IHBhZFRvcCArIHAueSAqIGJveEg7XG4gICAgICBjb25zdCBwciA9IE1hdGgubWF4KDUuNSwgcC5yYWRpdXMgKiBzY2FsZVIpO1xuXG4gICAgICAvLyBTb2Z0IG1vdGlvbiB0cmFpbFxuICAgICAgaWYgKHAudHJhaWwubGVuZ3RoID4gMSkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcC50cmFpbC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGNvbnN0IHR4ID0gcGFkWCArIHAudHJhaWxbaV0ueCAqIGJveFc7XG4gICAgICAgICAgY29uc3QgdHkgPSBwYWRUb3AgKyBwLnRyYWlsW2ldLnkgKiBib3hIO1xuICAgICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHR4LCB0eSk7XG4gICAgICAgICAgZWxzZSBjdHgubGluZVRvKHR4LCB0eSk7XG4gICAgICAgIH1cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gcC5jb2xvcjtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gaXNNaWNyb0RlbW8gPyAwLjQyIDogMC4yO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gaXNNaWNyb0RlbW8gPyAzIDogMjtcbiAgICAgICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgICB9XG5cbiAgICAgIC8vIFNvZnQgcmFkaWFsIGF1cmFcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCBwciAqIDEuNDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC4xNjtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgICAvLyBDb3JlIHBhc3RlbCBzcGhlcmVcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCBwciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuY29sb3I7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LDI1NSwyNTUsMC44NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gU3BlY3VsYXIgcGFzdGVsIGhpZ2hsaWdodFxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCAtIHByICogMC4yOCwgcHkgLSBwciAqIDAuMjgsIHByICogMC4yOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwyNTUsMjU1LDAuNjUpJztcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFZlbG9jaXR5IGFycm93IGluIFR1dG9yaWFsIFN0ZXAgMSBzbyByZXZlcnNpYmxlIGJvdW5jZSBkaXJlY3Rpb24gaXMgY3J5c3RhbCBjbGVhclxuICAgICAgaWYgKGlzTWljcm9EZW1vKSB7XG4gICAgICAgIGNvbnN0IHZ4ID0gcC52eCAqIDk1O1xuICAgICAgICBjb25zdCB2eSA9IHAudnkgKiA5NTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGN0eC5saW5lVG8ocHggKyB2eCwgcHkgKyB2eSk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMkMzQTQ3JztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZXZlcnNlZCBUaW1lIHdhdGVybWFyayBiYWRnZSBpbiB0b3AtcmlnaHQgb2YgY2hhbWJlclxuICAgIGlmIChzaW0ucmV2ZXJzZWQgJiYgIXNpbS50aXRsZURlbW9Nb2RlKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmZvbnQgPSAnMTJweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5MSwgNjMsIDE2OCwgMC44NSknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KCdcdTI3RjIgVElNRSBSRVZFUlNFRCcsIHBhZFggKyBib3hXICogMC41LCBwYWRUb3AgKyAxOCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ3J5c3RhbGxpbmVCbG9vbShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzaW06IEVudHJvcHlTaW11bGF0aW9uLFxuICAgIHBhZFg6IG51bWJlcixcbiAgICBwYWRUb3A6IG51bWJlcixcbiAgICBib3hXOiBudW1iZXIsXG4gICAgYm94SDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBiID0gc2ltLmJsb29tUHJvZ3Jlc3M7XG4gICAgY29uc3QgY3ggPSBwYWRYICsgYm94VyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHBhZFRvcCArIGJveEggKiAwLjU7XG4gICAgY29uc3QgbWF4UiA9IE1hdGgubWluKGJveFcsIGJveEgpICogMC40NCAqICgwLjQ1ICsgMC41NSAqIGIpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyAxLiBFeHBhbmRpbmcgc2FjcmVkLWdlb21ldHJ5IGhleGFnb25hbCBjcnlzdGFsIHJpbmdzXG4gICAgY29uc3QgcmluZ3MgPSAzO1xuICAgIGZvciAobGV0IHIgPSAxOyByIDw9IHJpbmdzOyByKyspIHtcbiAgICAgIGNvbnN0IHJhZCA9IChtYXhSIC8gcmluZ3MpICogcjtcbiAgICAgIGNvbnN0IHJvdCA9IHNpbS5lbGFwc2VkICogMC4xNCAqIChyICUgMiA9PT0gMCA/IC0xIDogMSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSA2OyBpKyspIHtcbiAgICAgICAgY29uc3QgYW5nID0gcm90ICsgKGkgKiBNYXRoLlBJKSAvIDM7XG4gICAgICAgIGNvbnN0IHZ4ID0gY3ggKyBNYXRoLmNvcyhhbmcpICogcmFkO1xuICAgICAgICBjb25zdCB2eSA9IGN5ICsgTWF0aC5zaW4oYW5nKSAqIHJhZDtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8odngsIHZ5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHZ4LCB2eSk7XG4gICAgICB9XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMTA5LCAxOTQsIDE3NywgJHsoMC4wNDUgKiBiKS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHIgPT09IHJpbmdzXG4gICAgICAgID8gYHJnYmEoMjMzLCAxODAsIDc2LCAkeygwLjU1ICogYikudG9GaXhlZCgzKX0pYFxuICAgICAgICA6IGByZ2JhKDEwOSwgMTk0LCAxNzcsICR7KDAuNDIgKiBiKS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gUmFkaWFsIGNyeXN0YWxsaW5lIHNwb2tlc1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgICAgY29uc3QgYW5nID0gcm90ICsgKGkgKiBNYXRoLlBJKSAvIDM7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhjeCwgY3kpO1xuICAgICAgICBjdHgubGluZVRvKGN4ICsgTWF0aC5jb3MoYW5nKSAqIHJhZCwgY3kgKyBNYXRoLnNpbihhbmcpICogcmFkKTtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjMzLCAxODAsIDc2LCAkeygwLjE4ICogYikudG9GaXhlZCgzKX0pYDtcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBDb25uZWN0IG5lYXJieSBwYXJ0aWNsZXMgd2l0aCBkZWxpY2F0ZSBjcnlzdGFsbGluZSBmYWNldCBsaW5lc1xuICAgIGNvbnN0IG1heExpbmsgPSAwLjE5O1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjE7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzaW0ucGFydGljbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gc2ltLnBhcnRpY2xlc1tpXTtcbiAgICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IHNpbS5wYXJ0aWNsZXMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgY29uc3QgcDIgPSBzaW0ucGFydGljbGVzW2pdO1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChhLnggLSBwMi54LCBhLnkgLSBwMi55KTtcbiAgICAgICAgaWYgKGQgPCBtYXhMaW5rKSB7XG4gICAgICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIGQgLyBtYXhMaW5rKSAqIDAuNDUgKiBiO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDEwOSwgMTk0LCAxNzcsICR7YWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4Lm1vdmVUbyhwYWRYICsgYS54ICogYm94VywgcGFkVG9wICsgYS55ICogYm94SCk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhwYWRYICsgcDIueCAqIGJveFcsIHBhZFRvcCArIHAyLnkgKiBib3hIKTtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRW50cm9weUdyYXBoKHNpbTogRW50cm9weVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmdyYXBoQ3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLmdyYXBoVztcbiAgICBjb25zdCBoID0gdGhpcy5ncmFwaEg7XG4gICAgY29uc3QgcGFkTCA9IDM2O1xuICAgIGNvbnN0IHBhZFIgPSAxNDtcbiAgICBjb25zdCBwYWRUID0gMTQ7XG4gICAgY29uc3QgcGFkQiA9IDIyO1xuICAgIGNvbnN0IGd3ID0gTWF0aC5tYXgoNDAsIHcgLSBwYWRMIC0gcGFkUik7XG4gICAgY29uc3QgZ2ggPSBNYXRoLm1heCgzMCwgaCAtIHBhZFQgLSBwYWRCKTtcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGRkZGJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBUYXJnZXQgTG93LUVudHJvcHkgWm9uZSAobWludCBzaGFkZWQgYmFuZCBhdCBib3R0b20pXG4gICAgY29uc3QgdGFyZ2V0RnJhYyA9IHNpbS5zdGFnZS50YXJnZXRFbnRyb3B5IC8gMTAwO1xuICAgIGNvbnN0IHRhcmdldFkgPSBwYWRUICsgZ2ggKiAoMSAtIHRhcmdldEZyYWMpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMDksIDE5NCwgMTc3LCAwLjE2KSc7XG4gICAgY3R4LmZpbGxSZWN0KHBhZEwsIHRhcmdldFksIGd3LCBwYWRUICsgZ2ggLSB0YXJnZXRZKTtcblxuICAgIC8vIERhc2hlZCB0YXJnZXQgdGhyZXNob2xkIGxpbmVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgNV0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcwLCAxNTgsIDE0MSwgMC43NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocGFkTCwgdGFyZ2V0WSk7XG4gICAgY3R4LmxpbmVUbyhwYWRMICsgZ3csIHRhcmdldFkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gU3VidGxlIFktYXhpcyBsYWJlbHNcbiAgICBjdHguZm9udCA9ICcxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzgzOTVBNyc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LmZpbGxUZXh0KCcxMDAnLCBwYWRMIC0gNiwgcGFkVCArIDgpO1xuICAgIGN0eC5maWxsVGV4dCgnNTAnLCBwYWRMIC0gNiwgcGFkVCArIGdoICogMC41ICsgMyk7XG4gICAgY3R4LmZpbGxUZXh0KCcwJywgcGFkTCAtIDYsIHBhZFQgKyBnaCArIDIpO1xuXG4gICAgLy8gVGFyZ2V0IHpvbmUgY2FwdGlvblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzQ2OUU4RCc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFRleHQoJ0xPVy1FTlRST1BZIFpPTkUnLCBwYWRMICsgNiwgcGFkVCArIGdoIC0gNSk7XG5cbiAgICAvLyBBcnJvdyBvZiBUaW1lIFgtYXhpcyBjYXB0aW9uXG4gICAgY3R4LmZpbGxTdHlsZSA9IHNpbS5yZXZlcnNlZCA/ICcjNkQ0Q0NCJyA6ICcjODM5NUE3JztcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHguZmlsbFRleHQoc2ltLnJldmVyc2VkID8gJ1x1MjdGMiBUSU1FIFJFVkVSU0VEJyA6ICdBUlJPVyBPRiBUSU1FIFx1MjE5MicsIHBhZEwgKyBndywgaCAtIDYpO1xuXG4gICAgLy8gUGxvdCBzd2VlcGluZyBlbnRyb3B5IGN1cnZlXG4gICAgY29uc3QgaGlzdCA9IHNpbS5lbnRyb3B5SGlzdG9yeTtcbiAgICBpZiAoaGlzdC5sZW5ndGggPCAyKSByZXR1cm47XG5cbiAgICBjb25zdCBnZXRYID0gKGlkeDogbnVtYmVyKSA9PiBwYWRMICsgKGlkeCAvIChoaXN0Lmxlbmd0aCAtIDEpKSAqIGd3O1xuICAgIGNvbnN0IGdldFkgPSAodmFsOiBudW1iZXIpID0+IHBhZFQgKyBnaCAqICgxIC0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB2YWwpKSAvIDEwMCk7XG5cbiAgICAvLyBHcmFkaWVudCBhcmVhIGZpbGwgdW5kZXIgY3VydmVcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHBhZFQsIDAsIHBhZFQgKyBnaCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjQyLCAxMzIsIDEzMCwgMC4yNiknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjY1LCAncmdiYSgxNjcsIDEzOSwgMjUwLCAwLjE0KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEwOSwgMTk0LCAxNzcsIDAuMjIpJyk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhnZXRYKDApLCBwYWRUICsgZ2gpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaGlzdC5sZW5ndGg7IGkrKykge1xuICAgICAgY3R4LmxpbmVUbyhnZXRYKGkpLCBnZXRZKGhpc3RbaV0udmFsdWUpKTtcbiAgICB9XG4gICAgY3R4LmxpbmVUbyhnZXRYKGhpc3QubGVuZ3RoIC0gMSksIHBhZFQgKyBnaCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTd2VlcGluZyBzdHJva2UgbGluZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGhpc3QubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSBnZXRYKGkpO1xuICAgICAgY29uc3QgeSA9IGdldFkoaGlzdFtpXS52YWx1ZSk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY29uc3Qgb3JkZXJlZCA9IHNpbS5lbnRyb3B5IDw9IHNpbS5zdGFnZS50YXJnZXRFbnRyb3B5O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNpbS5yZXZlcnNlZCA/ICcjQTc4QkZBJyA6IG9yZGVyZWQgPyAnIzQ2OUU4RCcgOiAnI0UwNzA2RSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIExpdmUgY3Vyc29yIGRvdFxuICAgIGNvbnN0IGxhc3RYID0gZ2V0WChoaXN0Lmxlbmd0aCAtIDEpO1xuICAgIGNvbnN0IGxhc3RZID0gZ2V0WShoaXN0W2hpc3QubGVuZ3RoIC0gMV0udmFsdWUpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGxhc3RYLCBsYXN0WSwgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBvcmRlcmVkID8gJyM0NjlFOEQnIDogJyNEOTY0NjInO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNGRkZGRkYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnVsY3J1bShzaW06IEVudHJvcHlTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5mdWxjcnVtQ3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLmZ1bGNydW1XO1xuICAgIGNvbnN0IGggPSB0aGlzLmZ1bGNydW1IO1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBwaXZvdFkgPSBoICogMC41NDtcbiAgICBjb25zdCBiZWFtSGFsZiA9IE1hdGgubWluKHcgKiAwLjMyLCAxMDYpO1xuICAgIGNvbnN0IGFuZ2xlID0gc2ltLmZ1bGNydW1UaWx0ICogMC4xNjsgLy8gcmFkaWFuczogbmVnYXRpdmUgPSBsZWZ0IChvcmRlcikgbG93ZXIsIHBvc2l0aXZlID0gcmlnaHQgKGRyaWZ0KSBsb3dlclxuXG4gICAgLy8gQmFzZSBwZWRlc3RhbFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI0UyRERENSc7XG4gICAgY3R4LmZpbGxSZWN0KGN4IC0gMjYsIGggLSAxMCwgNTIsIDYpO1xuXG4gICAgLy8gVHJpYW5ndWxhciBmdWxjcnVtXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIHBpdm90WSAtIDQpO1xuICAgIGN0eC5saW5lVG8oY3ggLSAxNCwgaCAtIDEwKTtcbiAgICBjdHgubGluZVRvKGN4ICsgMTQsIGggLSAxMCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzU3NjU3NCc7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFRpbHRpbmcgYmVhbVxuICAgIGNvbnN0IGx4ID0gY3ggLSBNYXRoLmNvcyhhbmdsZSkgKiBiZWFtSGFsZjtcbiAgICBjb25zdCBseSA9IHBpdm90WSAtIE1hdGguc2luKGFuZ2xlKSAqIGJlYW1IYWxmO1xuICAgIGNvbnN0IHJ4ID0gY3ggKyBNYXRoLmNvcyhhbmdsZSkgKiBiZWFtSGFsZjtcbiAgICBjb25zdCByeSA9IHBpdm90WSArIE1hdGguc2luKGFuZ2xlKSAqIGJlYW1IYWxmO1xuXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8obHgsIGx5KTtcbiAgICBjdHgubGluZVRvKHJ4LCByeSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMyQzNBNDcnO1xuICAgIGN0eC5saW5lV2lkdGggPSA0O1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBDZW50ZXIgcGl2b3QgcGluXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIHBpdm90WSwgNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0U5QjQ0Qyc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzJDM0E0Nyc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBMZWZ0IFBhbjogT3JkZXIgRm9yY2UgKE1pbnQpXG4gICAgdGhpcy5kcmF3U2NhbGVQYW4oY3R4LCBseCwgbHksICcjNkRDMkIxJywgJ09SREVSJywgc2ltLm9yZGVyV2VpZ2h0IC8gMTAwKTtcbiAgICAvLyBSaWdodCBQYW46IFRoZXJtYWwgRHJpZnQgKENvcmFsKVxuICAgIGNvbnN0IGRyaWZ0VmlzdWFsID0gTWF0aC5taW4oMSwgc2ltLnN0YWdlLnRoZXJtYWxEcmlmdFN0cmVuZ3RoICogMC42ICsgKHNpbS5zcGVlZENvbnRyb2wgLyAxMDApICogMC41KTtcbiAgICB0aGlzLmRyYXdTY2FsZVBhbihjdHgsIHJ4LCByeSwgJyNGMjg0ODInLCAnRFJJRlQnLCBkcmlmdFZpc3VhbCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTY2FsZVBhbihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgbGFiZWw6IHN0cmluZyxcbiAgICB3ZWlnaHRGcmFjOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHBhblcgPSA0NjtcbiAgICBjb25zdCBibG9ja0ggPSA3ICsgd2VpZ2h0RnJhYyAqIDE1O1xuXG4gICAgLy8gV2VpZ2h0IGJsb2NrIHJlc3Rpbmcgb24gcGFuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHggLSAxNiwgeSAtIGJsb2NrSCAtIDQsIDMyLCBibG9ja0gsIDUpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBQYW4gcGxhdGVcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4IC0gcGFuVyAqIDAuNSwgeSAtIDMpO1xuICAgIGN0eC5saW5lVG8oeCArIHBhblcgKiAwLjUsIHkgLSAzKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzU3NjU3NCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIExhYmVsIGJlbG93IHBhblxuICAgIGN0eC5mb250ID0gJzEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNTc2NTc0JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCB4LCB5ICsgMTQpO1xuICB9XG5cbiAgZ2V0Q2hhbWJlck5vcm1hbGl6ZWRDb29yZHMoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5zaW1DYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgbHggPSBjbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgIGNvbnN0IGx5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGNvbnN0IHBhZFggPSAxODtcbiAgICBjb25zdCBwYWRUb3AgPSAxNjtcbiAgICBjb25zdCBwYWRCb3R0b20gPSA2NDtcbiAgICBjb25zdCBib3hXID0gTWF0aC5tYXgoODAsIHJlY3Qud2lkdGggLSBwYWRYICogMik7XG4gICAgY29uc3QgYm94SCA9IE1hdGgubWF4KDgwLCByZWN0LmhlaWdodCAtIHBhZFRvcCAtIHBhZEJvdHRvbSk7XG4gICAgY29uc3QgbnggPSAobHggLSBwYWRYKSAvIGJveFc7XG4gICAgY29uc3QgbnkgPSAobHkgLSBwYWRUb3ApIC8gYm94SDtcbiAgICBpZiAobnggPCAwIHx8IG54ID4gMSB8fCBueSA8IDAgfHwgbnkgPiAxKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyB4OiBueCwgeTogbnkgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEdsb3NzYXJ5VGVybSwgTWVudG9yQ2FyZCwgU3RhZ2VDb25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVAyX01FTlRPUjogTWVudG9yQ2FyZCA9IHtcbiAgaWQ6ICd0dXRvcmlhbF9kcmlmdCcsXG4gIHRhZzogJ05ldyBDb25jZXB0OiBUaGVybWFsIERyaWZ0ICYgRW50cm9weScsXG4gIHRpdGxlOiAnRnJvbSAzIFBhcnRpY2xlcyB0byBhIENyb3dkJyxcbiAgYm9keTogJ1doZW4gb25seSAzIHBhcnRpY2xlcyBib3VuY2UsIHJ1bm5pbmcgdGltZSBiYWNrd2FyZCBsb29rcyBjb21wbGV0ZWx5IG5vcm1hbCEgTm93IHdhdGNoIDIyIHBhcnRpY2xlczogdGlueSByYW5kb20gYnVtcHNcdTIwMTRjYWxsZWQgVGhlcm1hbCBEcmlmdFx1MjAxNHN0ZWFkaWx5IHNwcmVhZCB0aGVtIGludG8gZGlzb3JkZXIuIFNjaWVudGlzdHMgY2FsbCB0aGlzIG1lYXN1cmUgb2YgZGlzb3JkZXIgRW50cm9weS4nLFxuICByZWFsV29ybGRMYWJlbDogJ1JlYWwtV29ybGQgQ2x1ZScsXG4gIHJlYWxXb3JsZFRleHQ6ICdBIG5lYXQgZGVjayBvZiBjYXJkcyBnZXRzIG1lc3N5IHdoZW4gc2h1ZmZsZWQsIGJlY2F1c2UgdGhlcmUgYXJlIGZhciBtb3JlIG1lc3N5IG9yZGVycyB0aGFuIG5lYXQgb25lcy4nLFxufTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVAzX01FTlRPUjogTWVudG9yQ2FyZCA9IHtcbiAgaWQ6ICd0dXRvcmlhbF9mdWxjcnVtJyxcbiAgdGFnOiAnTmV3IFRvb2w6IEJhbGFuY2UgU2NhbGUgRnVsY3J1bScsXG4gIHRpdGxlOiAnQ291bnRlcmluZyBUaGVybWFsIERyaWZ0JyxcbiAgYm9keTogJ1VzZSB0aGUgQmFsYW5jZSBTY2FsZSBGdWxjcnVtIG9uIHRoZSByaWdodCEgTG93ZXIgVGhlcm1hbCBFbmVyZ3kgKHNwZWVkKSBhbmQgcmFpc2UgT3JkZXIgV2VpZ2h0IHRvIHRpcCB0aGUgc2NhbGUgdG93YXJkIE9yZGVyLiBZb3UgY2FuIGFsc28gZ2VudGx5IGRyYWcgaW5zaWRlIHRoZSBjaGFtYmVyLiBIb2xkIGVudHJvcHkgaW5zaWRlIHRoZSBtaW50IHpvbmUgdG8gYmxvb20gYSBjcnlzdGFsIScsXG4gIHJlYWxXb3JsZExhYmVsOiAnSG93IEl0IENvbm5lY3RzJyxcbiAgcmVhbFdvcmxkVGV4dDogJ0FpciBjb25kaXRpb25lcnMgYW5kIHJlZnJpZ2VyYXRvcnMgZG8gZXh0cmEgd29yayB0byBwdXNoIGhlYXQgb3V0IGFuZCB0ZW1wb3JhcmlseSBsb3dlciBsb2NhbCBlbnRyb3B5LicsXG59O1xuXG5leHBvcnQgY29uc3QgU1RBR0VTOiBTdGFnZUNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICd0dXRvcmlhbCcsXG4gICAgaW5kZXg6IDAsXG4gICAgc2hvcnRUaXRsZTogJ1R1dG9yaWFsOiBNaWNyb3Njb3BpYyBNaXJyb3JzJyxcbiAgICBmdWxsVGl0bGU6ICdUdXRvcmlhbCBcdTIwMTQgTWljcm9zY29waWMgTWlycm9ycycsXG4gICAgZG90Q29sb3I6ICcjQTc4QkZBJyxcbiAgICByZWFsV29ybGRCYWRnZTogJ1JlYWwgV29ybGQ6IEVsYXN0aWMgUGFydGljbGUgQm91bmNlcycsXG4gICAgb2JqZWN0aXZlVGV4dDogJ1RhcCBcIlJldmVyc2UgVGltZVwiIHRvIHNlZSBob3cgdGlueSBwaHlzaWNzIGxvb2tzIGlkZW50aWNhbCBmb3J3YXJkIG9yIGJhY2t3YXJkLicsXG4gICAgc3BlZWRMYWJlbDogJ1RoZXJtYWwgRW5lcmd5IChQYXJ0aWNsZSBTcGVlZCknLFxuICAgIG9yZGVyTGFiZWw6ICdPcmRlciBXZWlnaHQgKERhbXBpbmcgRmllbGQpJyxcbiAgICB0YXJnZXRFbnRyb3B5OiAzNixcbiAgICB0aGVybWFsRHJpZnRTdHJlbmd0aDogMC40MixcbiAgICBob2xkRHVyYXRpb246IDIuMixcbiAgICBkZWZhdWx0U3BlZWQ6IDY4LFxuICAgIGRlZmF1bHRPcmRlcjogMTgsXG4gICAgaW50cm9NZW50b3I6IHtcbiAgICAgIGlkOiAndHV0b3JpYWxfaW50cm8nLFxuICAgICAgdGFnOiAnV2VsY29tZSwgVGltZSBQaGlsb3NvcGhlcicsXG4gICAgICB0aXRsZTogJ1JldmVyc2libGUgTGF3cyBvZiBQaHlzaWNzJyxcbiAgICAgIGJvZHk6ICdBdCB0aGUgdGluaWVzdCBtaWNyb3Njb3BpYyBzY2FsZSwgYm91bmNpbmcgcGFydGljbGVzIGhhdmUgbm8gcHJlZmVyZW5jZSBmb3IgZm9yd2FyZCBvciBiYWNrd2FyZCB0aW1lISBXYXRjaCB0aGVzZSAzIHBhc3RlbCBwYXJ0aWNsZXMsIHRoZW4gdGFwIHRoZSBnbG93aW5nIFJldmVyc2UgVGltZSBidXR0b24uJyxcbiAgICAgIHJlYWxXb3JsZExhYmVsOiAnVGhpbmsgQWJvdXQgSXQnLFxuICAgICAgcmVhbFdvcmxkVGV4dDogJ0lmIHlvdSBmaWxtZWQgdHdvIGJpbGxpYXJkIGJhbGxzIGNvbGxpZGluZyBhbmQgcGxheWVkIHRoZSB2aWRlbyBiYWNrd2FyZCwgaXQgd291bGQgc3RpbGwgb2JleSBldmVyeSBsYXcgb2YgcGh5c2ljcy4nLFxuICAgIH0sXG4gICAgY2xlYXJUaXRsZTogJ0ZpcnN0IENyeXN0YWxsaW5lIEJsb29tIScsXG4gICAgY2xlYXJCb2R5OiAnWW91IGJhbGFuY2VkIHRoZXJtYWwgZHJpZnQgYW5kIGhlbGQgdGhlIGNoYW1iZXIgaW4gYSBsb3ctZW50cm9weSBzdGF0ZSEgTm90aWNlIGhvdyB0aW55IGNvbGxpc2lvbnMgYXJlIHJldmVyc2libGUsIHlldCBiaWcgY3Jvd2RzIGRyaWZ0IHRvd2FyZCBkaXNvcmRlciB1bmxlc3MgZ3VpZGVkLicsXG4gICAgY2xlYXJUYWtlYXdheTogJ05leHQgdXA6IFNlZSB3aHkgbWl4aW5nIHR3byBnYXNlcyBpcyBlZmZvcnRsZXNzLCB3aGlsZSB1bi1taXhpbmcgdGhlbSB0YWtlcyBjYXJlZnVsIHNvcnRpbmcuJyxcbiAgICBkaXNjb3ZlcnlUaXRsZTogJ01pY3Jvc2NvcGljIFN5bW1ldHJ5JyxcbiAgICBkaXNjb3ZlcnlEZXNjOiAnVGlueSBlbGFzdGljIGNvbGxpc2lvbnMgbG9vayBuYXR1cmFsIGJvdGggZm9yd2FyZCBhbmQgYmFja3dhcmQgaW4gdGltZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnYXMnLFxuICAgIGluZGV4OiAxLFxuICAgIHNob3J0VGl0bGU6ICdTdGFnZSAxOiBNaXhpbmcgR2FzJyxcbiAgICBmdWxsVGl0bGU6ICdTdGFnZSAxIFx1MjAxNCBNaXhpbmcgR2FzJyxcbiAgICBkb3RDb2xvcjogJyNGMjg0ODInLFxuICAgIHJlYWxXb3JsZEJhZGdlOiAnUmVhbCBXb3JsZDogUGVyZnVtZSAmIENvY29hIE1peGluZycsXG4gICAgb2JqZWN0aXZlVGV4dDogJ1NvcnQgQ29yYWwgZ2FzIGxlZnQgYW5kIE1pbnQgZ2FzIHJpZ2h0IHVzaW5nIFNwZWVkICsgU21hcnQgR2F0ZSAob3IgZHJhZyBpbnNpZGUpLicsXG4gICAgc3BlZWRMYWJlbDogJ0dhcyBUZW1wZXJhdHVyZSAoU3BlZWQpJyxcbiAgICBvcmRlckxhYmVsOiAnU21hcnQgUGFydGl0aW9uIEdhdGUnLFxuICAgIHRhcmdldEVudHJvcHk6IDM0LFxuICAgIHRoZXJtYWxEcmlmdFN0cmVuZ3RoOiAwLjU2LFxuICAgIGhvbGREdXJhdGlvbjogMi41LFxuICAgIGRlZmF1bHRTcGVlZDogNzYsXG4gICAgZGVmYXVsdE9yZGVyOiAxNSxcbiAgICBpbnRyb01lbnRvcjoge1xuICAgICAgaWQ6ICdzdGFnZV9nYXMnLFxuICAgICAgdGFnOiAnTWFjcm9zY29waWMgSXJyZXZlcnNpYmlsaXR5JyxcbiAgICAgIHRpdGxlOiAnV2h5IEdhcyBBbHdheXMgTWl4ZXMnLFxuICAgICAgYm9keTogJ0NvcmFsIGFuZCBNaW50IGdhc2VzIGFyZSB0aG9yb3VnaGx5IG1peGVkLiBUaGVyZSBhcmUgdHJpbGxpb25zIG9mIG1peGVkIGFycmFuZ2VtZW50cywgYnV0IHZlcnkgZmV3IHNlcGFyYXRlZCBvbmVzISBMb3dlciBHYXMgVGVtcGVyYXR1cmUgYW5kIHJhaXNlIHRoZSBTbWFydCBQYXJ0aXRpb24gR2F0ZSB0byBzb3J0IENvcmFsIGxlZnQgYW5kIE1pbnQgcmlnaHQgYWdhaW5zdCBUaGVybWFsIERyaWZ0LicsXG4gICAgICByZWFsV29ybGRMYWJlbDogJ0V2ZXJ5ZGF5IFBoeXNpY3MnLFxuICAgICAgcmVhbFdvcmxkVGV4dDogJ09uY2UgcGVyZnVtZSBzcHJheXMgaW50byBhIHJvb20gb3IgY3JlYW0gc3dpcmxzIGludG8gaG90IGNvY29hLCByYW5kb20gdGhlcm1hbCBtb3Rpb24gbmV2ZXIgZ2F0aGVycyBpdCBiYWNrIGludG8gb25lIGNvcm5lciBvbiBpdHMgb3duLicsXG4gICAgfSxcbiAgICBjbGVhclRpdGxlOiAnR2FzIFVuLVNjcmFtYmxlZCEnLFxuICAgIGNsZWFyQm9keTogJ1lvdSBvdmVyY2FtZSBkaWZmdXNpb24hIEJlY2F1c2UgbWl4ZWQgc3RhdGVzIHZhc3RseSBvdXRudW1iZXIgc29ydGVkIHN0YXRlcywgZW50cm9weSBuYXR1cmFsbHkgY2xpbWJzIHdoZW5ldmVyIGJhcnJpZXJzIG9wZW4uJyxcbiAgICBjbGVhclRha2Vhd2F5OiAnUmVhbCBzb3J0aW5nIHN5c3RlbXNcdTIwMTRsaWtlIHdhdGVyIGZpbHRlcnMgYW5kIE1heHdlbGxcdTIwMTlzIHRob3VnaHQgZXhwZXJpbWVudFx1MjAxNG11c3Qgc3BlbmQgZW5lcmd5IHRvIGNyZWF0ZSBvcmRlci4nLFxuICAgIGRpc2NvdmVyeVRpdGxlOiAnR2FzIERpZmZ1c2lvbicsXG4gICAgZGlzY292ZXJ5RGVzYzogJ1JhbmRvbSBtb3Rpb24gbWl4ZXMgZ2FzZXMgZWFzaWx5IGJlY2F1c2UgZGlzb3JkZXJlZCBzdGF0ZXMgdmFzdGx5IG91dG51bWJlciBzb3J0ZWQgb25lcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpY2UnLFxuICAgIGluZGV4OiAyLFxuICAgIHNob3J0VGl0bGU6ICdTdGFnZSAyOiBNZWx0aW5nIEljZScsXG4gICAgZnVsbFRpdGxlOiAnU3RhZ2UgMiBcdTIwMTQgTWVsdGluZyBJY2UnLFxuICAgIGRvdENvbG9yOiAnIzdGQjNENScsXG4gICAgcmVhbFdvcmxkQmFkZ2U6ICdSZWFsIFdvcmxkOiBJY2UgTWVsdGluZyBpbiBhIEdsYXNzJyxcbiAgICBvYmplY3RpdmVUZXh0OiAnQ29vbCB0aGUgd2F0ZXIgbW9sZWN1bGVzIGFuZCByYWlzZSBDcnlvLUxhdHRpY2UgdG8gbG9jayB0aGVtIGludG8gYSBjcnlzdGFsIGdyaWQuJyxcbiAgICBzcGVlZExhYmVsOiAnVGhlcm1hbCBIZWF0IChKaXR0ZXIgU3BlZWQpJyxcbiAgICBvcmRlckxhYmVsOiAnQ3J5by1MYXR0aWNlIEZpZWxkJyxcbiAgICB0YXJnZXRFbnRyb3B5OiAzMixcbiAgICB0aGVybWFsRHJpZnRTdHJlbmd0aDogMC42NCxcbiAgICBob2xkRHVyYXRpb246IDIuNSxcbiAgICBkZWZhdWx0U3BlZWQ6IDgwLFxuICAgIGRlZmF1bHRPcmRlcjogMTIsXG4gICAgaW50cm9NZW50b3I6IHtcbiAgICAgIGlkOiAnc3RhZ2VfaWNlJyxcbiAgICAgIHRhZzogJ1BoYXNlIFRyYW5zaXRpb25zJyxcbiAgICAgIHRpdGxlOiAnT3JkZXIgTWVsdHMgSW50byBNb3Rpb24nLFxuICAgICAgYm9keTogJ1NvbGlkIGljZSBob2xkcyBtb2xlY3VsZXMgaW4gYSBuZWF0LCBsb3ctZW50cm9weSBjcnlzdGFsIHBhdHRlcm4uIFdhcm10aCBhZGRzIFRoZXJtYWwgRHJpZnQgdGhhdCBzaGFrZXMgdGhlIGxhdHRpY2UgYXBhcnQgaW50byBmcmVlLWZsb3dpbmcgbGlxdWlkISBDb29sIHRoZSBzcGVlZCBhbmQgcmFpc2UgdGhlIENyeW8tTGF0dGljZSBGaWVsZCB0byByZS1mcmVlemUgdGhlIGNyeXN0YWwuJyxcbiAgICAgIHJlYWxXb3JsZExhYmVsOiAnRXZlcnlkYXkgUGh5c2ljcycsXG4gICAgICByZWFsV29ybGRUZXh0OiAnQW4gaWNlIGN1YmUgbWVsdHMgaW4gd2FybSB3YXRlciwgc3ByZWFkaW5nIGhlYXQgZXZlbmx5XHUyMDE0eWV0IGEgZ2xhc3Mgb2YgbHVrZXdhcm0gd2F0ZXIgbmV2ZXIgc3BvbnRhbmVvdXNseSBmb3JtcyBhbiBpY2UgY3ViZS4nLFxuICAgIH0sXG4gICAgY2xlYXJUaXRsZTogJ0NyeXN0YWxsaW5lIExhdHRpY2UgUmVzdG9yZWQhJyxcbiAgICBjbGVhckJvZHk6ICdXaGVuIGtpbmV0aWMgaml0dGVyIGRyb3BzIGFuZCBsYXR0aWNlIGJvbmRzIGRvbWluYXRlLCBtb2xlY3VsZXMgc25hcCBiYWNrIGludG8gZ2VvbWV0cmljIGhhcm1vbnlcdTIwMTRhIGxpdmluZyBwaWN0dXJlIG9mIGxvdyBlbnRyb3B5LicsXG4gICAgY2xlYXJUYWtlYXdheTogJ1RvIGZyZWV6ZSB3YXRlciBpbiB5b3VyIGtpdGNoZW4sIGEgZnJlZXplciBwdW1wcyBoZWF0IG91dCBpbnRvIHRoZSByb29tLCBpbmNyZWFzaW5nIHRvdGFsIGVudHJvcHkgb3V0c2lkZSBldmVuIGFzIHRoZSBpY2UgYmVjb21lcyBvcmRlcmVkLicsXG4gICAgZGlzY292ZXJ5VGl0bGU6ICdDcnlzdGFsbGluZSBPcmRlcicsXG4gICAgZGlzY292ZXJ5RGVzYzogJ01lbHRpbmcgYnJlYWtzIHJpZ2lkIGNyeXN0YWwgZ3JpZHMgaW50byBoaWdoZXItZW50cm9weSBsaXF1aWQgbW90aW9uIGFzIGhlYXQgZmxvd3MgaW4uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3RhcnMnLFxuICAgIGluZGV4OiAzLFxuICAgIHNob3J0VGl0bGU6ICdTdGFnZSAzOiBBZ2luZyBTdGFycycsXG4gICAgZnVsbFRpdGxlOiAnU3RhZ2UgMyBcdTIwMTQgQWdpbmcgU3RhcnMgJiBUaGUgQmlnIEJhbmcnLFxuICAgIGRvdENvbG9yOiAnI0U5QjQ0QycsXG4gICAgcmVhbFdvcmxkQmFkZ2U6ICdSZWFsIFdvcmxkOiBUaGUgTG93LUVudHJvcHkgQmlnIEJhbmcnLFxuICAgIG9iamVjdGl2ZVRleHQ6ICdCYWxhbmNlIFJhZGlhdGlvbiBTcGVlZCBhbmQgR3Jhdml0eSBGb2N1cyB0byBnYXRoZXIgY29zbWljIGVuZXJneSBpbnRvIGEgZGVuc2UgY29yZS4nLFxuICAgIHNwZWVkTGFiZWw6ICdSYWRpYXRpb24gUHJlc3N1cmUgKEV4cGFuc2lvbiknLFxuICAgIG9yZGVyTGFiZWw6ICdHcmF2aXRhdGlvbmFsIEZvY3VzJyxcbiAgICB0YXJnZXRFbnRyb3B5OiAzMixcbiAgICB0aGVybWFsRHJpZnRTdHJlbmd0aDogMC43MixcbiAgICBob2xkRHVyYXRpb246IDIuNixcbiAgICBkZWZhdWx0U3BlZWQ6IDgyLFxuICAgIGRlZmF1bHRPcmRlcjogMTQsXG4gICAgaW50cm9NZW50b3I6IHtcbiAgICAgIGlkOiAnc3RhZ2Vfc3RhcnMnLFxuICAgICAgdGFnOiAnVGhlIENvc21pYyBNeXN0ZXJ5JyxcbiAgICAgIHRpdGxlOiAnVGhlIExvdy1FbnRyb3B5IEJpZyBCYW5nJyxcbiAgICAgIGJvZHk6ICdTdGFycyBzaGluZSBieSByYWRpYXRpbmcgY29uY2VudHJhdGVkIGVuZXJneSBvdXQgaW50byBjb2xkIHNwYWNlXHUyMDE0YSBvbmUtd2F5IGZsb3chIFdoeSBkaWQgdGhlIHVuaXZlcnNlIGhhdmUgbG93IGVudHJvcHkgdG8gc3BlbmQgaW4gdGhlIGZpcnN0IHBsYWNlPyBCZWNhdXNlIHRoZSBCaWcgQmFuZyBiZWdhbiBpbiBhbiBhbWF6aW5nbHkgc21vb3RoLCB1bHRyYS1sb3ctZW50cm9weSBzdGF0ZSEnLFxuICAgICAgcmVhbFdvcmxkTGFiZWw6ICdDb3NtaWMgQXJyb3cgb2YgVGltZScsXG4gICAgICByZWFsV29ybGRUZXh0OiAnRXZlcnkgbWVtb3J5IHlvdSBmb3JtIGFuZCBldmVyeSBzdGFyIHRoYXQgYnVybnMgaXMgcG93ZXJlZCBieSB0aGUgdW5pdmVyc2VcdTIwMTlzIHN0ZWFkeSBqb3VybmV5IGZyb20gaXRzIHVsdHJhLW9yZGVyZWQgYmVnaW5uaW5nIHRvd2FyZCBlcXVpbGlicml1bS4nLFxuICAgIH0sXG4gICAgY2xlYXJUaXRsZTogJ0VjaG8gb2YgdGhlIEVhcmx5IENvc21vcyEnLFxuICAgIGNsZWFyQm9keTogJ1lvdSBnYXRoZXJlZCBkaXNwZXJzaW5nIHN0YXJsaWdodCBiYWNrIGludG8gYSBnbG93aW5nIGxvdy1lbnRyb3B5IGNvcmUhIEluIG91ciByZWFsIHVuaXZlcnNlLCBncmF2aXR5IGNsdW1wZWQgZWFybHkgbWF0dGVyIGludG8gc3RhcnMsIGxldHRpbmcgbGlmZSBhbmQgbWVtb3J5IGV4aXN0IGFsb25nIGVudHJvcHlcdTIwMTlzIGNsaW1iLicsXG4gICAgY2xlYXJUYWtlYXdheTogJ0NvbmdyYXR1bGF0aW9uc1x1MjAxNHlvdSBoYXZlIHRyYWNlZCB0aGUgQXJyb3cgb2YgVGltZSBmcm9tIHRpbnkgY29sbGlzaW9ucyB0byB0aGUgYmlydGggb2YgdGhlIGNvc21vcyEnLFxuICAgIGRpc2NvdmVyeVRpdGxlOiAnTG93LUVudHJvcHkgQmlnIEJhbmcnLFxuICAgIGRpc2NvdmVyeURlc2M6ICdUaW1lIGZsb3dzIHN0cmljdGx5IGZvcndhcmQgYmVjYXVzZSB0aGUgZWFybHkgdW5pdmVyc2UgYmVnYW4gaW4gYW4gdWx0cmEtbG93LWVudHJvcHkgc3RhdGUuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWTogR2xvc3NhcnlUZXJtW10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnRW50cm9weSAoUyknLFxuICAgIGRlZmluaXRpb246ICdBIHdheSBvZiBjb3VudGluZyBob3cgc3ByZWFkIG91dCBvciBkaXNvcmRlcmVkIGVuZXJneSBhbmQgcGFydGljbGVzIGFyZS4gTG93IGVudHJvcHkgbWVhbnMgbmVhdCwgY29uY2VudHJhdGVkIG9yZGVyOyBoaWdoIGVudHJvcHkgbWVhbnMgbWl4ZWQsIHNwcmVhZC1vdXQgZXF1aWxpYnJpdW0uJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdSZXZlcnNpYmxlIHZzLiBJcnJldmVyc2libGUnLFxuICAgIGRlZmluaXRpb246ICdBIHNpbmdsZSB0aW55IGNvbGxpc2lvbiBpcyByZXZlcnNpYmxlXHUyMDE0aXQgbG9va3Mgbm9ybWFsIHBsYXllZCBiYWNrd2FyZC4gTGFyZ2UgY3Jvd2RzIG9mIHBhcnRpY2xlcyBhcmUgaXJyZXZlcnNpYmxlIGluIHByYWN0aWNlIGJlY2F1c2UgdGhlcmUgYXJlIHZhc3RseSBtb3JlIG1lc3N5IHdheXMgdG8gYXJyYW5nZSB0aGVtIHRoYW4gbmVhdCBvbmVzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnVGhlcm1hbCBEcmlmdCcsXG4gICAgZGVmaW5pdGlvbjogJ1RoZSBjb25zdGFudCwgZ2VudGxlIHJhbmRvbSBqaWdnbGluZyBvZiBoZWF0IHRoYXQgbnVkZ2VzIG5lYXQgc3lzdGVtcyB0b3dhcmQgc3ByZWFkaW5nIG91dCBhbmQgbWl4aW5nIG92ZXIgdGltZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0JhbGFuY2UgU2NhbGUgRnVsY3J1bScsXG4gICAgZGVmaW5pdGlvbjogJ091ciBwdXp6bGUgaW5zdHJ1bWVudCBjb21wYXJpbmcgeW91ciBPcmRlcmluZyBGb3JjZSAoY29vbGluZywgc29ydGluZywgb3IgZ3Jhdml0eSkgYWdhaW5zdCB0aGUgdW5pdmVyc2VcdTIwMTlzIGNvbnRpbnVvdXMgVGhlcm1hbCBEcmlmdC4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0xvdy1FbnRyb3B5IEJpZyBCYW5nJyxcbiAgICBkZWZpbml0aW9uOiAnVGhlIGRlZXAgY29zbWljIGNsdWUgZXhwbGFpbmluZyB3aHkgdGltZSBoYXMgYSBvbmUtd2F5IGFycm93OiAxMy44IGJpbGxpb24geWVhcnMgYWdvLCB0aGUgdW5pdmVyc2Ugc3RhcnRlZCBpbiBhbiBleHRyYW9yZGluYXJpbHkgbG93LWVudHJvcHkgc3RhdGUsIGxldHRpbmcgZW50cm9weSByaXNlIGV2ZXIgc2luY2UuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgU1RBR0VTIH0gZnJvbSAnLi9zdGFnZXMnO1xuaW1wb3J0IHtcbiAgRW50cm9weVNhbXBsZSxcbiAgUGFydGljbGUsXG4gIFBhcnRpY2xlS2luZCxcbiAgU3RhZ2VDb25maWcsXG4gIFN0YWdlSWQsXG4gIFRvdWNoUmlwcGxlLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgQ09MT1JTOiBSZWNvcmQ8UGFydGljbGVLaW5kLCBzdHJpbmc+ID0ge1xuICBjb3JhbDogJyNGMjg0ODInLFxuICBtaW50OiAnIzZEQzJCMScsXG4gIHNreTogJyM3RkIzRDUnLFxuICBsYXZlbmRlcjogJyNBNzhCRkEnLFxuICBnb2xkOiAnI0U5QjQ0QycsXG59O1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUNhbGxiYWNrcyB7XG4gIG9uQm91bmNlPzogKHNwZWVkTm9ybTogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkJsb29tU3RhcnQ/OiAoKSA9PiB2b2lkO1xuICBvblN0YWdlQ2xlYXI/OiAoc3RhZ2U6IFN0YWdlQ29uZmlnLCBib251c1Njb3JlOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxTdGVwQWR2YW5jZT86IChuZXdTdGVwOiBudW1iZXIpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBFbnRyb3B5U2ltdWxhdGlvbiB7XG4gIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuICByaXBwbGVzOiBUb3VjaFJpcHBsZVtdID0gW107XG4gIGVudHJvcHlIaXN0b3J5OiBFbnRyb3B5U2FtcGxlW10gPSBbXTtcbiAgc3RhZ2U6IFN0YWdlQ29uZmlnID0gU1RBR0VTWzBdO1xuICB0dXRvcmlhbFN0ZXAgPSAxOyAvLyAxID0gMy1wYXJ0aWNsZSByZXZlcnNpYmxlIGRlbW8sIDIgPSBkcmlmdCBpbnRybywgMyA9IGZ1bGNydW0gcHV6emxlXG4gIHR1dG9yaWFsUmV2ZXJzZVRpbWVyID0gMDtcbiAgaGFzUmV2ZXJzZWRJblR1dG9yaWFsID0gZmFsc2U7XG5cbiAgc3BlZWRDb250cm9sID0gNjg7IC8vIDEwLi4xMDBcbiAgb3JkZXJXZWlnaHQgPSAxODsgLy8gMC4uMTAwXG4gIHJldmVyc2VkID0gZmFsc2U7XG4gIGVudHJvcHkgPSA1NTtcbiAgc3RhYmlsaXR5ID0gMDsgLy8gMC4uMVxuICBibG9vbVByb2dyZXNzID0gMDsgLy8gMC4uMVxuICBmdWxjcnVtVGlsdCA9IDAuNDsgLy8gLTEgKG9yZGVyIHdpbnMpIC4uICsxICh0aGVybWFsIGRyaWZ0IHdpbnMpXG4gIHN0YWdlQ2xlYXJlZCA9IGZhbHNlO1xuICBlbGFwc2VkID0gMDtcbiAgdGl0bGVEZW1vTW9kZSA9IHRydWU7XG5cbiAgcHJpdmF0ZSBzYW1wbGVBY2N1bSA9IDA7XG4gIHByaXZhdGUgYmxvb21Tb3VuZFBsYXllZCA9IGZhbHNlO1xuICBwcml2YXRlIGNhbGxiYWNrczogU2ltQ2FsbGJhY2tzO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogU2ltQ2FsbGJhY2tzID0ge30pIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmxvYWRTdGFnZShTVEFHRVNbMF0sIHRydWUpO1xuICB9XG5cbiAgbG9hZFN0YWdlKHN0YWdlOiBTdGFnZUNvbmZpZywgaXNUaXRsZURlbW8gPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2UgPSBzdGFnZTtcbiAgICB0aGlzLnRpdGxlRGVtb01vZGUgPSBpc1RpdGxlRGVtbztcbiAgICB0aGlzLnN0YWdlQ2xlYXJlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhYmlsaXR5ID0gMDtcbiAgICB0aGlzLmJsb29tUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuYmxvb21Tb3VuZFBsYXllZCA9IGZhbHNlO1xuICAgIHRoaXMucmV2ZXJzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMucmlwcGxlcyA9IFtdO1xuICAgIHRoaXMuc3BlZWRDb250cm9sID0gc3RhZ2UuZGVmYXVsdFNwZWVkO1xuICAgIHRoaXMub3JkZXJXZWlnaHQgPSBzdGFnZS5kZWZhdWx0T3JkZXI7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSBzdGFnZS5pZCA9PT0gJ3R1dG9yaWFsJyA/IDEgOiAzO1xuICAgIHRoaXMudHV0b3JpYWxSZXZlcnNlVGltZXIgPSAwO1xuICAgIHRoaXMuaGFzUmV2ZXJzZWRJblR1dG9yaWFsID0gZmFsc2U7XG5cbiAgICB0aGlzLnNwYXduUGFydGljbGVzRm9yU3RhZ2UoKTtcbiAgICB0aGlzLmVudHJvcHkgPSB0aGlzLmNvbXB1dGVFbnRyb3B5KCk7XG4gICAgdGhpcy5lbnRyb3B5SGlzdG9yeSA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgOTA7IGkrKykge1xuICAgICAgdGhpcy5lbnRyb3B5SGlzdG9yeS5wdXNoKHsgdmFsdWU6IHRoaXMuZW50cm9weSwgcmV2ZXJzZWQ6IGZhbHNlIH0pO1xuICAgIH1cbiAgfVxuXG4gIGFkdmFuY2VUdXRvcmlhbFRvQ3Jvd2QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhZ2UuaWQgIT09ICd0dXRvcmlhbCcpIHJldHVybjtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDI7XG4gICAgdGhpcy5yZXZlcnNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3Bhd25UdXRvcmlhbENyb3dkKCk7XG4gICAgdGhpcy5lbnRyb3B5ID0gdGhpcy5jb21wdXRlRW50cm9weSgpO1xuICB9XG5cbiAgYWR2YW5jZVR1dG9yaWFsVG9GdWxjcnVtKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YWdlLmlkICE9PSAndHV0b3JpYWwnKSByZXR1cm47XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICB9XG5cbiAgc2NyYW1ibGVDdXJyZW50U3RhZ2UoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZUNsZWFyZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IDA7XG4gICAgdGhpcy5ibG9vbVByb2dyZXNzID0gMDtcbiAgICB0aGlzLmJsb29tU291bmRQbGF5ZWQgPSBmYWxzZTtcbiAgICB0aGlzLnJldmVyc2VkID0gZmFsc2U7XG4gICAgdGhpcy5zcGVlZENvbnRyb2wgPSB0aGlzLnN0YWdlLmRlZmF1bHRTcGVlZDtcbiAgICB0aGlzLm9yZGVyV2VpZ2h0ID0gdGhpcy5zdGFnZS5kZWZhdWx0T3JkZXI7XG4gICAgaWYgKHRoaXMuc3RhZ2UuaWQgPT09ICd0dXRvcmlhbCcgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPj0gMikge1xuICAgICAgdGhpcy5zcGF3blR1dG9yaWFsQ3Jvd2QoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zcGF3blBhcnRpY2xlc0ZvclN0YWdlKCk7XG4gICAgfVxuICAgIHRoaXMuZW50cm9weSA9IHRoaXMuY29tcHV0ZUVudHJvcHkoKTtcbiAgfVxuXG4gIHRvZ2dsZVJldmVyc2VUaW1lKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMucmV2ZXJzZWQgPSAhdGhpcy5yZXZlcnNlZDtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIHAudnggPSAtcC52eDtcbiAgICAgIHAudnkgPSAtcC52eTtcbiAgICB9XG4gICAgaWYgKFxuICAgICAgIXRoaXMudGl0bGVEZW1vTW9kZSAmJlxuICAgICAgdGhpcy5zdGFnZS5pZCA9PT0gJ3R1dG9yaWFsJyAmJlxuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiZcbiAgICAgICF0aGlzLmhhc1JldmVyc2VkSW5UdXRvcmlhbFxuICAgICkge1xuICAgICAgdGhpcy5oYXNSZXZlcnNlZEluVHV0b3JpYWwgPSB0cnVlO1xuICAgICAgdGhpcy50dXRvcmlhbFJldmVyc2VUaW1lciA9IDEuNDU7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLnJldmVyc2VkO1xuICB9XG5cbiAgYXBwbHlUb3VjaEltcHVsc2Uobng6IG51bWJlciwgbnk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucmlwcGxlcy5wdXNoKHsgeDogbngsIHk6IG55LCBhZ2U6IDAsIG1heEFnZTogMC42NSB9KTtcbiAgICBjb25zdCByYWRpdXMgPSAwLjI0O1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgZHggPSBwLnggLSBueDtcbiAgICAgIGNvbnN0IGR5ID0gcC55IC0gbnk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgaWYgKGRpc3QgPiByYWRpdXMpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgZmFsbG9mZiA9IDEgLSBkaXN0IC8gcmFkaXVzO1xuXG4gICAgICAvLyBHZW50bHkgbnVkZ2UgcGFydGljbGUgdG93YXJkIGl0cyBvcmRlcmVkIHN0YXRlXG4gICAgICBpZiAodGhpcy5zdGFnZS5pZCA9PT0gJ2dhcycpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0WCA9IHAua2luZCA9PT0gJ2NvcmFsJyA/IDAuMjQgOiAwLjc2O1xuICAgICAgICBwLnZ4ICs9ICh0YXJnZXRYIC0gcC54KSAqIDEuNCAqIGZhbGxvZmY7XG4gICAgICAgIHAudnggKj0gMC44ODtcbiAgICAgICAgcC52eSAqPSAwLjg4O1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnN0YWdlLmlkID09PSAnaWNlJyB8fCB0aGlzLnN0YWdlLmlkID09PSAndHV0b3JpYWwnKSB7XG4gICAgICAgIHAudnggKz0gKHAuYW5jaG9yWCAtIHAueCkgKiAxLjYgKiBmYWxsb2ZmO1xuICAgICAgICBwLnZ5ICs9IChwLmFuY2hvclkgLSBwLnkpICogMS42ICogZmFsbG9mZjtcbiAgICAgICAgcC52eCAqPSAwLjg0O1xuICAgICAgICBwLnZ5ICo9IDAuODQ7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhZ2UuaWQgPT09ICdzdGFycycpIHtcbiAgICAgICAgcC52eCArPSAoMC41IC0gcC54KSAqIDEuNyAqIGZhbGxvZmY7XG4gICAgICAgIHAudnkgKz0gKDAuNSAtIHAueSkgKiAxLjcgKiBmYWxsb2ZmO1xuICAgICAgICBwLnZ4ICo9IDAuODY7XG4gICAgICAgIHAudnkgKj0gMC44NjtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihkdCwgMC4wNSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWREdDtcblxuICAgIC8vIFVwZGF0ZSByaXBwbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmlwcGxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5yaXBwbGVzW2ldLmFnZSArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5yaXBwbGVzW2ldLmFnZSA+PSB0aGlzLnJpcHBsZXNbaV0ubWF4QWdlKSB7XG4gICAgICAgIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSGFuZGxlIHR1dG9yaWFsIHN0ZXAgMSAtPiBzdGVwIDIgdHJhbnNpdGlvbiBhZnRlciBvYnNlcnZpbmcgcmV2ZXJzZSB0aW1lXG4gICAgaWYgKFxuICAgICAgIXRoaXMudGl0bGVEZW1vTW9kZSAmJlxuICAgICAgdGhpcy5zdGFnZS5pZCA9PT0gJ3R1dG9yaWFsJyAmJlxuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiZcbiAgICAgIHRoaXMuaGFzUmV2ZXJzZWRJblR1dG9yaWFsICYmXG4gICAgICB0aGlzLnR1dG9yaWFsUmV2ZXJzZVRpbWVyID4gMFxuICAgICkge1xuICAgICAgdGhpcy50dXRvcmlhbFJldmVyc2VUaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFJldmVyc2VUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsVG9Dcm93ZCgpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblR1dG9yaWFsU3RlcEFkdmFuY2U/LigyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBpc01pY3JvRGVtbyA9XG4gICAgICAhdGhpcy50aXRsZURlbW9Nb2RlICYmXG4gICAgICB0aGlzLnN0YWdlLmlkID09PSAndHV0b3JpYWwnICYmXG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMTtcblxuICAgIGNvbnN0IHNwZWVkRmFjdG9yID0gdGhpcy50aXRsZURlbW9Nb2RlXG4gICAgICA/IDAuNDVcbiAgICAgIDogMC4xNCArICh0aGlzLnNwZWVkQ29udHJvbCAvIDEwMCkgKiAwLjg2O1xuICAgIGNvbnN0IG9yZGVyRmFjdG9yID0gdGhpcy50aXRsZURlbW9Nb2RlID8gMC4zNSA6IHRoaXMub3JkZXJXZWlnaHQgLyAxMDA7XG4gICAgY29uc3QgZHJpZnQgPSBpc01pY3JvRGVtbyB8fCB0aGlzLnRpdGxlRGVtb01vZGVcbiAgICAgID8gMC4wMlxuICAgICAgOiB0aGlzLnN0YWdlLnRoZXJtYWxEcmlmdFN0cmVuZ3RoICogKDAuNDUgKyAwLjc1ICogKHRoaXMuc3BlZWRDb250cm9sIC8gMTAwKSk7XG5cbiAgICAvLyBVcGRhdGUgQmFsYW5jZSBTY2FsZSBGdWxjcnVtIHRpbHQgKC0xID0gT3JkZXIgd2lubmluZywgKzEgPSBUaGVybWFsIERyaWZ0IHdpbm5pbmcpXG4gICAgY29uc3Qgb3JkZXJQb3dlciA9IG9yZGVyRmFjdG9yICogMC44MiArICgxIC0gdGhpcy5zcGVlZENvbnRyb2wgLyAxMDApICogMC40ODtcbiAgICBjb25zdCBkcmlmdFBvd2VyID0gdGhpcy5zdGFnZS50aGVybWFsRHJpZnRTdHJlbmd0aCAqIDAuNjggKyAodGhpcy5zcGVlZENvbnRyb2wgLyAxMDApICogMC41NTtcbiAgICBjb25zdCB0YXJnZXRUaWx0ID0gaXNNaWNyb0RlbW9cbiAgICAgID8gMFxuICAgICAgOiBNYXRoLm1heCgtMSwgTWF0aC5taW4oMSwgKGRyaWZ0UG93ZXIgLSBvcmRlclBvd2VyKSAqIDEuOSkpO1xuICAgIHRoaXMuZnVsY3J1bVRpbHQgKz0gKHRhcmdldFRpbHQgLSB0aGlzLmZ1bGNydW1UaWx0KSAqIE1hdGgubWluKDEsIGNsYW1wZWREdCAqIDYpO1xuXG4gICAgLy8gUGh5c2ljcyB1cGRhdGUgcGVyIHBhcnRpY2xlXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICAvLyBTYXZlIHNob3J0IHRyYWlsXG4gICAgICBpZiAodGhpcy5lbGFwc2VkID4gMCkge1xuICAgICAgICBwLnRyYWlsLnB1c2goeyB4OiBwLngsIHk6IHAueSB9KTtcbiAgICAgICAgaWYgKHAudHJhaWwubGVuZ3RoID4gKGlzTWljcm9EZW1vID8gMTggOiA3KSkge1xuICAgICAgICAgIHAudHJhaWwuc2hpZnQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoIWlzTWljcm9EZW1vICYmICF0aGlzLnRpdGxlRGVtb01vZGUpIHtcbiAgICAgICAgLy8gQ29udGludW91cyB0aGVybWFsIGRyaWZ0IHJhbmRvbSBraWNrc1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBkcmlmdCAqIDAuNTg7XG4gICAgICAgIHAudnggKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogaml0dGVyICogY2xhbXBlZER0ICogMTg7XG4gICAgICAgIHAudnkgKz0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogaml0dGVyICogY2xhbXBlZER0ICogMTg7XG5cbiAgICAgICAgLy8gU3RhZ2Utc3BlY2lmaWMgb3JkZXJpbmcgZm9yY2VzIHZzIGRyaWZ0XG4gICAgICAgIGlmICh0aGlzLnN0YWdlLmlkID09PSAndHV0b3JpYWwnKSB7XG4gICAgICAgICAgY29uc3QgcHVsbCA9IG9yZGVyRmFjdG9yICogMi4yO1xuICAgICAgICAgIHAudnggKz0gKHAuYW5jaG9yWCAtIHAueCkgKiBwdWxsICogY2xhbXBlZER0O1xuICAgICAgICAgIHAudnkgKz0gKHAuYW5jaG9yWSAtIHAueSkgKiBwdWxsICogY2xhbXBlZER0O1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhZ2UuaWQgPT09ICdnYXMnKSB7XG4gICAgICAgICAgLy8gQ29yYWwgcHJlZmVycyBsZWZ0ICh4IDwgMC40NSksIE1pbnQgcHJlZmVycyByaWdodCAoeCA+IDAuNTUpXG4gICAgICAgICAgY29uc3QgaG9tZVggPSBwLmtpbmQgPT09ICdjb3JhbCcgPyAwLjI1IDogMC43NTtcbiAgICAgICAgICBjb25zdCBzb3J0UHVsbCA9IG9yZGVyRmFjdG9yICogMS40NTtcbiAgICAgICAgICBwLnZ4ICs9IChob21lWCAtIHAueCkgKiBzb3J0UHVsbCAqIGNsYW1wZWREdDtcbiAgICAgICAgICAvLyBHZW50bGUgZGlmZnVzaW9uIGRyaWZ0IGFjcm9zcyBjZW50ZXIgd2hlbiBzcGVlZCBpcyBoaWdoXG4gICAgICAgICAgY29uc3QgZGlmZlB1c2ggPSAoMC41IC0gcC54KSAqICgxIC0gb3JkZXJGYWN0b3IpICogMC4zNSAqIGNsYW1wZWREdDtcbiAgICAgICAgICBwLnZ4ICs9IGRpZmZQdXNoO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhZ2UuaWQgPT09ICdpY2UnKSB7XG4gICAgICAgICAgY29uc3QgbGF0dGljZVB1bGwgPSBvcmRlckZhY3RvciAqIDMuMTtcbiAgICAgICAgICBwLnZ4ICs9IChwLmFuY2hvclggLSBwLngpICogbGF0dGljZVB1bGwgKiBjbGFtcGVkRHQ7XG4gICAgICAgICAgcC52eSArPSAocC5hbmNob3JZIC0gcC55KSAqIGxhdHRpY2VQdWxsICogY2xhbXBlZER0O1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc3RhZ2UuaWQgPT09ICdzdGFycycpIHtcbiAgICAgICAgICBjb25zdCBkeCA9IDAuNSAtIHAueDtcbiAgICAgICAgICBjb25zdCBkeSA9IDAuNSAtIHAueTtcbiAgICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5tYXgoMC4wNCwgTWF0aC5oeXBvdChkeCwgZHkpKTtcbiAgICAgICAgICAvLyBDb3NtaWMgZXhwYW5zaW9uIHB1c2hlcyBvdXR3YXJkXG4gICAgICAgICAgY29uc3QgZXhwYW5kUHVzaCA9ICgwLjI4ICsgKHRoaXMuc3BlZWRDb250cm9sIC8gMTAwKSAqIDAuNTIpICogdGhpcy5zdGFnZS50aGVybWFsRHJpZnRTdHJlbmd0aDtcbiAgICAgICAgICBwLnZ4IC09IChkeCAvIGRpc3QpICogZXhwYW5kUHVzaCAqIGNsYW1wZWREdDtcbiAgICAgICAgICBwLnZ5IC09IChkeSAvIGRpc3QpICogZXhwYW5kUHVzaCAqIGNsYW1wZWREdDtcbiAgICAgICAgICAvLyBHcmF2aXR5IGZvY3VzIHB1bGxzIGlud2FyZCB0b3dhcmQgbG93LWVudHJvcHkgY29yZVxuICAgICAgICAgIGNvbnN0IGdyYXZQdWxsID0gb3JkZXJGYWN0b3IgKiAyLjU1O1xuICAgICAgICAgIHAudnggKz0gZHggKiBncmF2UHVsbCAqIGNsYW1wZWREdDtcbiAgICAgICAgICBwLnZ5ICs9IGR5ICogZ3JhdlB1bGwgKiBjbGFtcGVkRHQ7XG4gICAgICAgICAgLy8gR2VudGxlIG9yYml0YWwgc3dpcmwgc28gY29yZSBsb29rcyBsaWtlIGEgbGl2aW5nIHN0YXIgY2x1c3RlclxuICAgICAgICAgIHAudnggKz0gKC1keSAvIGRpc3QpICogb3JkZXJGYWN0b3IgKiAwLjE0ICogY2xhbXBlZER0O1xuICAgICAgICAgIHAudnkgKz0gKGR4IC8gZGlzdCkgKiBvcmRlckZhY3RvciAqIDAuMTQgKiBjbGFtcGVkRHQ7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTcGVlZCBkYW1waW5nIC8gdGhlcm1vc3RhdCB0b3dhcmQgc3BlZWRDb250cm9sIHRhcmdldFxuICAgICAgICBjb25zdCB0YXJnZXRTcGVlZCA9IDAuMDMgKyBzcGVlZEZhY3RvciAqIDAuNDI7XG4gICAgICAgIGNvbnN0IGN1clNwZWVkID0gTWF0aC5oeXBvdChwLnZ4LCBwLnZ5KTtcbiAgICAgICAgaWYgKGN1clNwZWVkID4gMC4wMDAxKSB7XG4gICAgICAgICAgY29uc3QgZGFtcFJhdGUgPSAyLjYgKyBvcmRlckZhY3RvciAqIDIuMjtcbiAgICAgICAgICBjb25zdCBkZXNpcmVkID0gY3VyU3BlZWQgKyAodGFyZ2V0U3BlZWQgLSBjdXJTcGVlZCkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiBkYW1wUmF0ZSk7XG4gICAgICAgICAgLy8gRXh0cmEgY2FsbSB3aGVuIG9yZGVyZWQgJiBuZWFyIGFuY2hvclxuICAgICAgICAgIGNvbnN0IGNhbG1TY2FsZSA9IG9yZGVyRmFjdG9yID4gMC41NSAmJiB0aGlzLnNwZWVkQ29udHJvbCA8IDQ1ID8gMC45NCA6IDEuMDtcbiAgICAgICAgICBjb25zdCBzY2FsZSA9IChkZXNpcmVkIC8gY3VyU3BlZWQpICogY2FsbVNjYWxlO1xuICAgICAgICAgIHAudnggKj0gc2NhbGU7XG4gICAgICAgICAgcC52eSAqPSBzY2FsZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJbnRlZ3JhdGUgcG9zaXRpb25cbiAgICAgIGNvbnN0IHByZXZYID0gcC54O1xuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcblxuICAgICAgLy8gU21hcnQgUGFydGl0aW9uIEdhdGUgaW4gU3RhZ2UgMSAoTWl4aW5nIEdhcylcbiAgICAgIGlmICghdGhpcy50aXRsZURlbW9Nb2RlICYmIHRoaXMuc3RhZ2UuaWQgPT09ICdnYXMnICYmIG9yZGVyRmFjdG9yID4gMC4yNSkge1xuICAgICAgICBjb25zdCBnYXRlU3RyZW5ndGggPSBvcmRlckZhY3RvcjtcbiAgICAgICAgLy8gQmxvY2sgQ29yYWwgZnJvbSBjcm9zc2luZyBsZWZ0IC0+IHJpZ2h0XG4gICAgICAgIGlmIChwLmtpbmQgPT09ICdjb3JhbCcgJiYgcHJldlggPD0gMC41ICYmIHAueCA+IDAuNSAtIHAucmFkaXVzKSB7XG4gICAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBnYXRlU3RyZW5ndGggKiAwLjk2KSB7XG4gICAgICAgICAgICBwLnggPSAwLjUgLSBwLnJhZGl1cztcbiAgICAgICAgICAgIHAudnggPSAtTWF0aC5hYnMocC52eCkgKiAwLjg1O1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICAvLyBCbG9jayBNaW50IGZyb20gY3Jvc3NpbmcgcmlnaHQgLT4gbGVmdFxuICAgICAgICBpZiAocC5raW5kID09PSAnbWludCcgJiYgcHJldlggPj0gMC41ICYmIHAueCA8IDAuNSArIHAucmFkaXVzKSB7XG4gICAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBnYXRlU3RyZW5ndGggKiAwLjk2KSB7XG4gICAgICAgICAgICBwLnggPSAwLjUgKyBwLnJhZGl1cztcbiAgICAgICAgICAgIHAudnggPSBNYXRoLmFicyhwLnZ4KSAqIDAuODU7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFdhbGwgYm91bmNlc1xuICAgICAgY29uc3QgcGFkID0gcC5yYWRpdXMgKyAwLjAyO1xuICAgICAgbGV0IGJvdW5jZWQgPSBmYWxzZTtcbiAgICAgIGlmIChwLnggPCBwYWQpIHtcbiAgICAgICAgcC54ID0gcGFkO1xuICAgICAgICBwLnZ4ID0gTWF0aC5hYnMocC52eCk7XG4gICAgICAgIGJvdW5jZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIGlmIChwLnggPiAxIC0gcGFkKSB7XG4gICAgICAgIHAueCA9IDEgLSBwYWQ7XG4gICAgICAgIHAudnggPSAtTWF0aC5hYnMocC52eCk7XG4gICAgICAgIGJvdW5jZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKHAueSA8IHBhZCkge1xuICAgICAgICBwLnkgPSBwYWQ7XG4gICAgICAgIHAudnkgPSBNYXRoLmFicyhwLnZ5KTtcbiAgICAgICAgYm91bmNlZCA9IHRydWU7XG4gICAgICB9IGVsc2UgaWYgKHAueSA+IDEgLSBwYWQpIHtcbiAgICAgICAgcC55ID0gMSAtIHBhZDtcbiAgICAgICAgcC52eSA9IC1NYXRoLmFicyhwLnZ5KTtcbiAgICAgICAgYm91bmNlZCA9IHRydWU7XG4gICAgICB9XG4gICAgICBpZiAoYm91bmNlZCAmJiAhdGhpcy50aXRsZURlbW9Nb2RlKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQm91bmNlPy4oTWF0aC5taW4oMSwgTWF0aC5oeXBvdChwLnZ4LCBwLnZ5KSAvIDAuNSkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEVsYXN0aWMgcGFydGljbGUtcGFydGljbGUgY29sbGlzaW9uc1xuICAgIGNvbnN0IG4gPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IG47IGorKykge1xuICAgICAgICBjb25zdCBiID0gdGhpcy5wYXJ0aWNsZXNbal07XG4gICAgICAgIGNvbnN0IGR4ID0gYi54IC0gYS54O1xuICAgICAgICBjb25zdCBkeSA9IGIueSAtIGEueTtcbiAgICAgICAgY29uc3QgbWluRGlzdCA9IGEucmFkaXVzICsgYi5yYWRpdXMgKyAwLjAwNDtcbiAgICAgICAgY29uc3QgZGlzdFNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICAgIGlmIChkaXN0U3EgPiAwLjAwMDAwMSAmJiBkaXN0U3EgPCBtaW5EaXN0ICogbWluRGlzdCkge1xuICAgICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLnNxcnQoZGlzdFNxKTtcbiAgICAgICAgICBjb25zdCBueCA9IGR4IC8gZGlzdDtcbiAgICAgICAgICBjb25zdCBueSA9IGR5IC8gZGlzdDtcbiAgICAgICAgICBjb25zdCBvdmVybGFwID0gKG1pbkRpc3QgLSBkaXN0KSAqIDAuNTtcbiAgICAgICAgICBhLnggLT0gbnggKiBvdmVybGFwO1xuICAgICAgICAgIGEueSAtPSBueSAqIG92ZXJsYXA7XG4gICAgICAgICAgYi54ICs9IG54ICogb3ZlcmxhcDtcbiAgICAgICAgICBiLnkgKz0gbnkgKiBvdmVybGFwO1xuXG4gICAgICAgICAgY29uc3QgcnZ4ID0gYi52eCAtIGEudng7XG4gICAgICAgICAgY29uc3QgcnZ5ID0gYi52eSAtIGEudnk7XG4gICAgICAgICAgY29uc3QgdmVsQWxvbmdOb3JtYWwgPSBydnggKiBueCArIHJ2eSAqIG55O1xuICAgICAgICAgIGlmICh2ZWxBbG9uZ05vcm1hbCA8IDApIHtcbiAgICAgICAgICAgIGNvbnN0IGltcHVsc2UgPSAtdmVsQWxvbmdOb3JtYWw7XG4gICAgICAgICAgICBhLnZ4IC09IGltcHVsc2UgKiBueDtcbiAgICAgICAgICAgIGEudnkgLT0gaW1wdWxzZSAqIG55O1xuICAgICAgICAgICAgYi52eCArPSBpbXB1bHNlICogbng7XG4gICAgICAgICAgICBiLnZ5ICs9IGltcHVsc2UgKiBueTtcbiAgICAgICAgICAgIGlmICghdGhpcy50aXRsZURlbW9Nb2RlICYmIE1hdGguYWJzKHZlbEFsb25nTm9ybWFsKSA+IDAuMDgpIHtcbiAgICAgICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Cb3VuY2U/LihNYXRoLm1pbigxLCBNYXRoLmFicyh2ZWxBbG9uZ05vcm1hbCkgLyAwLjUpKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTbW9vdGhseSB1cGRhdGUgRW50cm9weSBtZXRyaWNcbiAgICBjb25zdCByYXdFbnRyb3B5ID0gdGhpcy5jb21wdXRlRW50cm9weSgpO1xuICAgIHRoaXMuZW50cm9weSArPSAocmF3RW50cm9weSAtIHRoaXMuZW50cm9weSkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA1LjUpO1xuXG4gICAgLy8gUmVjb3JkIHN3ZWVwaW5nIGVudHJvcHkgY3VydmUgc2FtcGxlcyAofjE1IEh6KVxuICAgIHRoaXMuc2FtcGxlQWNjdW0gKz0gY2xhbXBlZER0O1xuICAgIGlmICh0aGlzLnNhbXBsZUFjY3VtID49IDAuMDY1KSB7XG4gICAgICB0aGlzLnNhbXBsZUFjY3VtID0gMDtcbiAgICAgIHRoaXMuZW50cm9weUhpc3RvcnkucHVzaCh7IHZhbHVlOiB0aGlzLmVudHJvcHksIHJldmVyc2VkOiB0aGlzLnJldmVyc2VkIH0pO1xuICAgICAgaWYgKHRoaXMuZW50cm9weUhpc3RvcnkubGVuZ3RoID4gMTQwKSB7XG4gICAgICAgIHRoaXMuZW50cm9weUhpc3Rvcnkuc2hpZnQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgU3RhYmlsaXR5IExvY2sgJiBDcnlzdGFsbGluZSBCbG9vbSAob25seSB3aGVuIHBsYXlpbmcgJiBub3QgaW4gdHV0b3JpYWwgc3RlcCAxLzIpXG4gICAgY29uc3QgY2FuU2NvcmUgPVxuICAgICAgIXRoaXMudGl0bGVEZW1vTW9kZSAmJlxuICAgICAgIXRoaXMuc3RhZ2VDbGVhcmVkICYmXG4gICAgICAodGhpcy5zdGFnZS5pZCAhPT0gJ3R1dG9yaWFsJyB8fCB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMyk7XG5cbiAgICBpZiAoY2FuU2NvcmUpIHtcbiAgICAgIGlmICh0aGlzLmVudHJvcHkgPD0gdGhpcy5zdGFnZS50YXJnZXRFbnRyb3B5KSB7XG4gICAgICAgIHRoaXMuc3RhYmlsaXR5ID0gTWF0aC5taW4oMSwgdGhpcy5zdGFiaWxpdHkgKyBjbGFtcGVkRHQgLyB0aGlzLnN0YWdlLmhvbGREdXJhdGlvbik7XG4gICAgICAgIGlmICghdGhpcy5ibG9vbVNvdW5kUGxheWVkICYmIHRoaXMuc3RhYmlsaXR5ID4gMC4yKSB7XG4gICAgICAgICAgdGhpcy5ibG9vbVNvdW5kUGxheWVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkJsb29tU3RhcnQ/LigpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLnN0YWJpbGl0eSA+PSAxICYmICF0aGlzLnN0YWdlQ2xlYXJlZCkge1xuICAgICAgICAgIHRoaXMuc3RhZ2VDbGVhcmVkID0gdHJ1ZTtcbiAgICAgICAgICBjb25zdCBib251cyA9IE1hdGgucm91bmQoMjUwICsgKHRoaXMuc3RhZ2UudGFyZ2V0RW50cm9weSAtIHRoaXMuZW50cm9weSkgKiA2KTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YWdlQ2xlYXI/Lih0aGlzLnN0YWdlLCBNYXRoLm1heCgyMDAsIGJvbnVzKSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhYmlsaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFiaWxpdHkgLSBjbGFtcGVkRHQgKiAwLjQ1KTtcbiAgICAgICAgaWYgKHRoaXMuc3RhYmlsaXR5IDw9IDAuMDIpIHtcbiAgICAgICAgICB0aGlzLmJsb29tU291bmRQbGF5ZWQgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyeXN0YWxsaW5lIGJsb29tIHZpc3VhbCBzbW9vdGhseSB0cmFja3Mgc3RhYmlsaXR5IChvciBnZW50bGUgZ2xvdyB3aGVuIGVudHJvcHkgaXMgbG93KVxuICAgIGNvbnN0IHRhcmdldEJsb29tID0gdGhpcy5zdGFnZUNsZWFyZWRcbiAgICAgID8gMVxuICAgICAgOiBjYW5TY29yZVxuICAgICAgPyBNYXRoLm1heCh0aGlzLnN0YWJpbGl0eSwgdGhpcy5lbnRyb3B5IDwgdGhpcy5zdGFnZS50YXJnZXRFbnRyb3B5ICsgOCA/IDAuMTggOiAwKVxuICAgICAgOiB0aGlzLnRpdGxlRGVtb01vZGVcbiAgICAgID8gMC4yMiArIDAuMTIgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjgpXG4gICAgICA6IDA7XG4gICAgdGhpcy5ibG9vbVByb2dyZXNzICs9ICh0YXJnZXRCbG9vbSAtIHRoaXMuYmxvb21Qcm9ncmVzcykgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA0KTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUVudHJvcHkoKTogbnVtYmVyIHtcbiAgICBpZiAodGhpcy5wYXJ0aWNsZXMubGVuZ3RoID09PSAwKSByZXR1cm4gNTA7XG4gICAgaWYgKHRoaXMudGl0bGVEZW1vTW9kZSkge1xuICAgICAgcmV0dXJuIDQ4ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC43KSAqIDE0O1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YWdlLmlkID09PSAndHV0b3JpYWwnICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICByZXR1cm4gMjY7XG4gICAgfVxuXG4gICAgY29uc3QgYXZnU3BlZWQgPVxuICAgICAgdGhpcy5wYXJ0aWNsZXMucmVkdWNlKChzdW0sIHApID0+IHN1bSArIE1hdGguaHlwb3QocC52eCwgcC52eSksIDApIC9cbiAgICAgIHRoaXMucGFydGljbGVzLmxlbmd0aDtcbiAgICBjb25zdCBraW5ldGljVGVybSA9IE1hdGgubWluKDEsIGF2Z1NwZWVkIC8gMC40NCk7XG5cbiAgICBpZiAodGhpcy5zdGFnZS5pZCA9PT0gJ2dhcycpIHtcbiAgICAgIGxldCBtaXNwbGFjZWQgPSAwO1xuICAgICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICAgIGlmIChwLmtpbmQgPT09ICdjb3JhbCcgJiYgcC54ID4gMC40OSkgbWlzcGxhY2VkKys7XG4gICAgICAgIGlmIChwLmtpbmQgPT09ICdtaW50JyAmJiBwLnggPCAwLjUxKSBtaXNwbGFjZWQrKztcbiAgICAgIH1cbiAgICAgIGNvbnN0IG1peFJhdGlvID0gbWlzcGxhY2VkIC8gKHRoaXMucGFydGljbGVzLmxlbmd0aCAqIDAuNSk7XG4gICAgICByZXR1cm4gTWF0aC5tYXgoOCwgTWF0aC5taW4oOTgsIChNYXRoLm1pbigxLCBtaXhSYXRpbykgKiAwLjcyICsga2luZXRpY1Rlcm0gKiAwLjI4KSAqIDk1KSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhZ2UuaWQgPT09ICdpY2UnIHx8IHRoaXMuc3RhZ2UuaWQgPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIGxldCB0b3RhbEVyciA9IDA7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgICAgdG90YWxFcnIgKz0gTWF0aC5oeXBvdChwLnggLSBwLmFuY2hvclgsIHAueSAtIHAuYW5jaG9yWSk7XG4gICAgICB9XG4gICAgICBjb25zdCBhdmdFcnIgPSB0b3RhbEVyciAvIHRoaXMucGFydGljbGVzLmxlbmd0aDtcbiAgICAgIGNvbnN0IHNwYXRpYWxUZXJtID0gTWF0aC5taW4oMSwgYXZnRXJyIC8gMC4yNCk7XG4gICAgICByZXR1cm4gTWF0aC5tYXgoOCwgTWF0aC5taW4oOTgsIChzcGF0aWFsVGVybSAqIDAuNjggKyBraW5ldGljVGVybSAqIDAuMzIpICogOTYpKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGFnZS5pZCA9PT0gJ3N0YXJzJykge1xuICAgICAgbGV0IHRvdGFsRGlzdCA9IDA7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgICAgdG90YWxEaXN0ICs9IE1hdGguaHlwb3QocC54IC0gMC41LCBwLnkgLSAwLjUpO1xuICAgICAgfVxuICAgICAgY29uc3QgYXZnRGlzdCA9IHRvdGFsRGlzdCAvIHRoaXMucGFydGljbGVzLmxlbmd0aDtcbiAgICAgIGNvbnN0IHJhZGlhbFRlcm0gPSBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCAoYXZnRGlzdCAtIDAuMDgpIC8gMC4zNCkpO1xuICAgICAgcmV0dXJuIE1hdGgubWF4KDgsIE1hdGgubWluKDk4LCAocmFkaWFsVGVybSAqIDAuNzIgKyBraW5ldGljVGVybSAqIDAuMjgpICogOTYpKTtcbiAgICB9XG5cbiAgICByZXR1cm4gNTA7XG4gIH1cblxuICBwcml2YXRlIHNwYXduUGFydGljbGVzRm9yU3RhZ2UoKTogdm9pZCB7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICBpZiAodGhpcy50aXRsZURlbW9Nb2RlKSB7XG4gICAgICBjb25zdCBraW5kczogUGFydGljbGVLaW5kW10gPSBbJ2NvcmFsJywgJ21pbnQnLCAnc2t5JywgJ2xhdmVuZGVyJ107XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgICAgY29uc3Qga2luZCA9IGtpbmRzW2kgJSBraW5kcy5sZW5ndGhdO1xuICAgICAgICBjb25zdCBhbmdsZSA9IChpIC8gMjQpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnB1c2goXG4gICAgICAgICAgdGhpcy5tYWtlUGFydGljbGUoXG4gICAgICAgICAgICBpLFxuICAgICAgICAgICAgMC4xNSArIE1hdGgucmFuZG9tKCkgKiAwLjcsXG4gICAgICAgICAgICAwLjE1ICsgTWF0aC5yYW5kb20oKSAqIDAuNyxcbiAgICAgICAgICAgIE1hdGguY29zKGFuZ2xlKSAqIDAuMTYsXG4gICAgICAgICAgICBNYXRoLnNpbihhbmdsZSkgKiAwLjE2LFxuICAgICAgICAgICAgMC4wMjIsXG4gICAgICAgICAgICBraW5kLFxuICAgICAgICAgICAgMC41ICsgTWF0aC5jb3MoYW5nbGUpICogMC4yMixcbiAgICAgICAgICAgIDAuNSArIE1hdGguc2luKGFuZ2xlKSAqIDAuMjIsXG4gICAgICAgICAgKSxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBpZDogU3RhZ2VJZCA9IHRoaXMuc3RhZ2UuaWQ7XG5cbiAgICBpZiAoaWQgPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIC8vIFN0ZXAgMTogMyBjbGVhbiByZXZlcnNpYmxlIHBhcnRpY2xlc1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaChcbiAgICAgICAgdGhpcy5tYWtlUGFydGljbGUoMCwgMC4yOCwgMC4zNiwgMC4yMiwgMC4xNCwgMC4wMzIsICdjb3JhbCcsIDAuMzYsIDAuNSksXG4gICAgICAgIHRoaXMubWFrZVBhcnRpY2xlKDEsIDAuNzIsIDAuNDIsIC0wLjIwLCAwLjE2LCAwLjAzMiwgJ21pbnQnLCAwLjUsIDAuNSksXG4gICAgICAgIHRoaXMubWFrZVBhcnRpY2xlKDIsIDAuNTAsIDAuNzQsIDAuMTIsIC0wLjI0LCAwLjAzMiwgJ2xhdmVuZGVyJywgMC42NCwgMC41KSxcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGlkID09PSAnZ2FzJykge1xuICAgICAgLy8gMTQgQ29yYWwgKyAxNCBNaW50LCBpbml0aWFsbHkgc2NyYW1ibGVkIGFjcm9zcyBib3RoIGhhbHZlc1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGtpbmQ6IFBhcnRpY2xlS2luZCA9IGkgPCAxNCA/ICdjb3JhbCcgOiAnbWludCc7XG4gICAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgICAgY29uc3Qgc3BkID0gMC4yNCArIE1hdGgucmFuZG9tKCkgKiAwLjE0O1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKFxuICAgICAgICAgIHRoaXMubWFrZVBhcnRpY2xlKFxuICAgICAgICAgICAgaSxcbiAgICAgICAgICAgIDAuMTIgKyBNYXRoLnJhbmRvbSgpICogMC43NixcbiAgICAgICAgICAgIDAuMTIgKyBNYXRoLnJhbmRvbSgpICogMC43NixcbiAgICAgICAgICAgIE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgICAgICBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICAgICAgMC4wMjEsXG4gICAgICAgICAgICBraW5kLFxuICAgICAgICAgICAga2luZCA9PT0gJ2NvcmFsJyA/IDAuMjUgOiAwLjc1LFxuICAgICAgICAgICAgMC41LFxuICAgICAgICAgICksXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGlkID09PSAnaWNlJykge1xuICAgICAgLy8gMjUgU2t5LUJsdWUgJiBNaW50IHdhdGVyIG1vbGVjdWxlcyB3aXRoIGhleGFnb25hbCBjcnlzdGFsIGFuY2hvcnNcbiAgICAgIGNvbnN0IGNvbHMgPSA1O1xuICAgICAgY29uc3Qgcm93cyA9IDU7XG4gICAgICBsZXQgaWR4ID0gMDtcbiAgICAgIGZvciAobGV0IHIgPSAwOyByIDwgcm93czsgcisrKSB7XG4gICAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgY29sczsgYysrKSB7XG4gICAgICAgICAgY29uc3Qgb2Zmc2V0WCA9IHIgJSAyID09PSAxID8gMC4wNTUgOiAwO1xuICAgICAgICAgIGNvbnN0IGF4ID0gMC4yMSArIGMgKiAwLjEzNSArIG9mZnNldFg7XG4gICAgICAgICAgY29uc3QgYXkgPSAwLjIwICsgciAqIDAuMTQ1O1xuICAgICAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgICAgICBjb25zdCBzcGQgPSAwLjI2ICsgTWF0aC5yYW5kb20oKSAqIDAuMTQ7XG4gICAgICAgICAgY29uc3Qga2luZDogUGFydGljbGVLaW5kID0gKHIgKyBjKSAlIDIgPT09IDAgPyAnc2t5JyA6ICdtaW50JztcbiAgICAgICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKFxuICAgICAgICAgICAgdGhpcy5tYWtlUGFydGljbGUoXG4gICAgICAgICAgICAgIGlkeCsrLFxuICAgICAgICAgICAgICAwLjEyICsgTWF0aC5yYW5kb20oKSAqIDAuNzYsXG4gICAgICAgICAgICAgIDAuMTIgKyBNYXRoLnJhbmRvbSgpICogMC43NixcbiAgICAgICAgICAgICAgTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgICAgICAgTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgICAgICAgMC4wMjEsXG4gICAgICAgICAgICAgIGtpbmQsXG4gICAgICAgICAgICAgIGF4LFxuICAgICAgICAgICAgICBheSxcbiAgICAgICAgICAgICksXG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChpZCA9PT0gJ3N0YXJzJykge1xuICAgICAgLy8gMzAgTGF2ZW5kZXIsIENvcmFsLCBhbmQgR29sZCBzdGVsbGFyIHBhY2tldHMgZGlzcGVyc2luZyBvdXR3YXJkXG4gICAgICBjb25zdCBraW5kczogUGFydGljbGVLaW5kW10gPSBbJ2xhdmVuZGVyJywgJ2NvcmFsJywgJ2dvbGQnXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzA7IGkrKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoaSAvIDMwKSAqIE1hdGguUEkgKiAyICsgTWF0aC5yYW5kb20oKSAqIDAuMjtcbiAgICAgICAgY29uc3QgcmFkID0gMC4yNCArIE1hdGgucmFuZG9tKCkgKiAwLjI7XG4gICAgICAgIGNvbnN0IHNwZCA9IDAuMjIgKyBNYXRoLnJhbmRvbSgpICogMC4xNjtcbiAgICAgICAgY29uc3Qga2luZCA9IGtpbmRzW2kgJSBraW5kcy5sZW5ndGhdO1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKFxuICAgICAgICAgIHRoaXMubWFrZVBhcnRpY2xlKFxuICAgICAgICAgICAgaSxcbiAgICAgICAgICAgIDAuNSArIE1hdGguY29zKGFuZykgKiByYWQsXG4gICAgICAgICAgICAwLjUgKyBNYXRoLnNpbihhbmcpICogcmFkLFxuICAgICAgICAgICAgTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgICAgIE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgICAgICAwLjAyLFxuICAgICAgICAgICAga2luZCxcbiAgICAgICAgICAgIDAuNSxcbiAgICAgICAgICAgIDAuNSxcbiAgICAgICAgICApLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25UdXRvcmlhbENyb3dkKCk6IHZvaWQge1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgY29uc3Qga2luZHM6IFBhcnRpY2xlS2luZFtdID0gWydjb3JhbCcsICdtaW50JywgJ3NreScsICdsYXZlbmRlciddO1xuICAgIGNvbnN0IGNvdW50ID0gMjA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCByaW5nID0gaSA8IDggPyAwLjExIDogMC4yMjtcbiAgICAgIGNvbnN0IGNvdW50SW5SaW5nID0gaSA8IDggPyA4IDogMTI7XG4gICAgICBjb25zdCBsb2NhbElkeCA9IGkgPCA4ID8gaSA6IGkgLSA4O1xuICAgICAgY29uc3QgYUFuZyA9IChsb2NhbElkeCAvIGNvdW50SW5SaW5nKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3QgYXggPSAwLjUgKyBNYXRoLmNvcyhhQW5nKSAqIHJpbmc7XG4gICAgICBjb25zdCBheSA9IDAuNSArIE1hdGguc2luKGFBbmcpICogcmluZztcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDAuMjQgKyBNYXRoLnJhbmRvbSgpICogMC4xMjtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goXG4gICAgICAgIHRoaXMubWFrZVBhcnRpY2xlKFxuICAgICAgICAgIGksXG4gICAgICAgICAgMC4xMiArIE1hdGgucmFuZG9tKCkgKiAwLjc2LFxuICAgICAgICAgIDAuMTIgKyBNYXRoLnJhbmRvbSgpICogMC43NixcbiAgICAgICAgICBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICAgIE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgICAgMC4wMjIsXG4gICAgICAgICAga2luZHNbaSAlIGtpbmRzLmxlbmd0aF0sXG4gICAgICAgICAgYXgsXG4gICAgICAgICAgYXksXG4gICAgICAgICksXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbWFrZVBhcnRpY2xlKFxuICAgIGlkOiBudW1iZXIsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB2eDogbnVtYmVyLFxuICAgIHZ5OiBudW1iZXIsXG4gICAgcmFkaXVzOiBudW1iZXIsXG4gICAga2luZDogUGFydGljbGVLaW5kLFxuICAgIGFuY2hvclg6IG51bWJlcixcbiAgICBhbmNob3JZOiBudW1iZXIsXG4gICk6IFBhcnRpY2xlIHtcbiAgICByZXR1cm4ge1xuICAgICAgaWQsXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ4LFxuICAgICAgdnksXG4gICAgICByYWRpdXMsXG4gICAgICBraW5kLFxuICAgICAgY29sb3I6IENPTE9SU1traW5kXSxcbiAgICAgIGFuY2hvclgsXG4gICAgICBhbmNob3JZLFxuICAgICAgdHJhaWw6IFtdLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHTE9TU0FSWSwgU1RBR0VTIH0gZnJvbSAnLi9zdGFnZXMnO1xuaW1wb3J0IHsgRW50cm9weVNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgTWVudG9yQ2FyZCwgU3RhZ2VDb25maWcsIFN0YWdlSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUhhbmRsZXJzIHtcbiAgb25TdGFydE5ldzogKCkgPT4gdm9pZDtcbiAgb25Db250aW51ZTogKCkgPT4gdm9pZDtcbiAgb25TcGVlZENoYW5nZTogKHZhbDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbk9yZGVyQ2hhbmdlOiAodmFsOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUmV2ZXJzZVRvZ2dsZTogKCkgPT4gdm9pZDtcbiAgb25TY3JhbWJsZTogKCkgPT4gdm9pZDtcbiAgb25NZW50b3JEaXNtaXNzOiAoY2FyZElkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uTmV4dFN0YWdlOiAoKSA9PiB2b2lkO1xuICBvblJlcGxheVN0YWdlOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFN0YWdlOiAoaW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSBlbFN0YWdlRG90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS1kb3QnKSE7XG4gIHByaXZhdGUgZWxTdGFnZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS10aXRsZScpITtcbiAgcHJpdmF0ZSBlbFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBlbENvbnRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbnRleHQnKSE7XG4gIHByaXZhdGUgZWxPYmplY3RpdmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW9iamVjdGl2ZScpITtcbiAgcHJpdmF0ZSBlbFN0YWJpbGl0eUZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhYmlsaXR5LWZpbGwnKSE7XG4gIHByaXZhdGUgZWxTdGFiaWxpdHlQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhYmlsaXR5LXBjdCcpITtcbiAgcHJpdmF0ZSBlbEVudHJvcHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWVudHJvcHknKSE7XG4gIHByaXZhdGUgZWxCYWxhbmNlU3RhdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhbGFuY2Utc3RhdGUnKSE7XG5cbiAgcHJpdmF0ZSBlbExhYmVsU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGFiZWwtc3BlZWQnKSE7XG4gIHByaXZhdGUgZWxMYWJlbE9yZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhYmVsLW9yZGVyJykhO1xuICBwcml2YXRlIGVsVmFsU3BlZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXNwZWVkJykhO1xuICBwcml2YXRlIGVsVmFsT3JkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW9yZGVyJykhO1xuICBwcml2YXRlIHNsaWRlclNwZWVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1zcGVlZCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgc2xpZGVyT3JkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLW9yZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXZlcnNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXZlcnNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YWdlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhZ2VzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBvdmVybGF5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS10aXRsZScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db250aW51ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29udGludWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG92ZXJsYXlNZW50b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS1tZW50b3InKSE7XG4gIHByaXZhdGUgZWxNZW50b3JUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLXRhZycpITtcbiAgcHJpdmF0ZSBlbE1lbnRvclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci10aXRsZScpITtcbiAgcHJpdmF0ZSBlbE1lbnRvckJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWVudG9yLWJvZHknKSE7XG4gIHByaXZhdGUgZWxNZW50b3JSZWFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lbnRvci1yZWFsd29ybGQnKSE7XG4gIHByaXZhdGUgYnRuTWVudG9yT2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1lbnRvci1vaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgb3ZlcmxheUNsZWFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktY2xlYXInKSE7XG4gIHByaXZhdGUgZWxDbGVhclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsZWFyLXRpdGxlJykhO1xuICBwcml2YXRlIGVsQ2xlYXJCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsZWFyLWJvZHknKSE7XG4gIHByaXZhdGUgZWxDbGVhclRha2Vhd2F5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsZWFyLXRha2Vhd2F5JykhO1xuICBwcml2YXRlIGJ0bkNsZWFyTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXItbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNsZWFyUmVwbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhci1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG92ZXJsYXlTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktc3VtbWFyeScpITtcbiAgcHJpdmF0ZSBlbFN1bW1hcnlTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXNjb3JlLWxpbmUnKSE7XG4gIHByaXZhdGUgZWxTdW1tYXJ5QmFkZ2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYmFkZ2VzJykhO1xuICBwcml2YXRlIGJ0blN1bW1hcnlSZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdW1tYXJ5U3RhZ2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LXN0YWdlcycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgb3ZlcmxheUdsb3NzYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZ2xvc3NhcnknKSE7XG4gIHByaXZhdGUgZWxHbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeUNsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgb3ZlcmxheVN0YWdlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXN0YWdlcycpITtcbiAgcHJpdmF0ZSBlbFN0YWdlR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS1zZWxlY3QtZ3JpZCcpITtcbiAgcHJpdmF0ZSBidG5TdGFnZXNDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhZ2VzLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBhY3RpdmVNZW50b3JJZCA9ICcnO1xuICBwcml2YXRlIGhhbmRsZXJzOiBVSUhhbmRsZXJzO1xuXG4gIGNvbnN0cnVjdG9yKGhhbmRsZXJzOiBVSUhhbmRsZXJzKSB7XG4gICAgdGhpcy5oYW5kbGVycyA9IGhhbmRsZXJzO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZXJzLm9uU3RhcnROZXcoKSk7XG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25Db250aW51ZSgpKTtcblxuICAgIHRoaXMuc2xpZGVyU3BlZWQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBOdW1iZXIodGhpcy5zbGlkZXJTcGVlZC52YWx1ZSk7XG4gICAgICB0aGlzLmVsVmFsU3BlZWQudGV4dENvbnRlbnQgPSBgJHt2YWx9JWA7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uU3BlZWRDaGFuZ2UodmFsKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2xpZGVyT3JkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICBjb25zdCB2YWwgPSBOdW1iZXIodGhpcy5zbGlkZXJPcmRlci52YWx1ZSk7XG4gICAgICB0aGlzLmVsVmFsT3JkZXIudGV4dENvbnRlbnQgPSBgJHt2YWx9JWA7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uT3JkZXJDaGFuZ2UodmFsKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmV2ZXJzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlcnMub25SZXZlcnNlVG9nZ2xlKCkpO1xuICAgIHRoaXMuYnRuUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZXJzLm9uU2NyYW1ibGUoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVycy5vblRvZ2dsZU11dGUoKSk7XG5cbiAgICB0aGlzLmJ0bk1lbnRvck9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgaWQgPSB0aGlzLmFjdGl2ZU1lbnRvcklkO1xuICAgICAgdGhpcy5oaWRlTWVudG9yKCk7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uTWVudG9yRGlzbWlzcyhpZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNsZWFyTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub3ZlcmxheUNsZWFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vbk5leHRTdGFnZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbGVhclJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub3ZlcmxheUNsZWFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vblJlcGxheVN0YWdlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN1bW1hcnlSZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vdmVybGF5U3VtbWFyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25TdGFydE5ldygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdW1tYXJ5U3RhZ2VzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vdmVybGF5U3VtbWFyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMub3ZlcmxheVN0YWdlcy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm92ZXJsYXlHbG9zc2FyeS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm92ZXJsYXlHbG9zc2FyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3RhZ2VzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vdmVybGF5U3RhZ2VzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuU3RhZ2VzQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm92ZXJsYXlTdGFnZXMuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5lbEdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSBHTE9TU0FSWS5tYXAoXG4gICAgICAoZykgPT4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnLXRlcm1cIj4ke2cudGVybX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZy1kZWZcIj4ke2cuZGVmaW5pdGlvbn08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgLFxuICAgICkuam9pbignJyk7XG4gIH1cblxuICByZWZyZXNoU3RhZ2VTZWxlY3QoY29tcGxldGVkOiBTdGFnZUlkW10sIGN1cnJlbnRJZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxTdGFnZUdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBzdCBvZiBTVEFHRVMpIHtcbiAgICAgIGNvbnN0IGRvbmUgPSBjb21wbGV0ZWQuaW5jbHVkZXMoc3QuaWQpO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdzdGFnZS1zZWxlY3QtYnRuJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInMtbmFtZVwiPiR7c3QuZnVsbFRpdGxlfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzLXN1YlwiPiR7c3QucmVhbFdvcmxkQmFkZ2V9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwicy1zdGF0dXNcIj4ke2RvbmUgPyAnXHUyNzEzIE1hc3RlcmVkJyA6IHN0LmluZGV4ID09PSBjdXJyZW50SWR4ID8gJ0FjdGl2ZScgOiAnRXhwbG9yZSd9PC9kaXY+XG4gICAgICBgO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLm92ZXJsYXlTdGFnZXMuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuaGFuZGxlcnMub25TZWxlY3RTdGFnZShzdC5pbmRleCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxTdGFnZUdyaWQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBzZXRDb250aW51ZVZpc2libGUodmlzaWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuQ29udGludWUuc3R5bGUuZGlzcGxheSA9IHZpc2libGUgPyAnaW5saW5lLWZsZXgnIDogJ25vbmUnO1xuICB9XG5cbiAgaGlkZVRpdGxlKCk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAnKT8uY2xhc3NMaXN0LnJlbW92ZSgndGl0bGUtYWN0aXZlJyk7XG4gICAgdGhpcy5vdmVybGF5VGl0bGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FwcCcpPy5jbGFzc0xpc3QuYWRkKCd0aXRsZS1hY3RpdmUnKTtcbiAgICB0aGlzLm92ZXJsYXlUaXRsZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dNZW50b3IoY2FyZDogTWVudG9yQ2FyZCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTWVudG9ySWQgPSBjYXJkLmlkO1xuICAgIHRoaXMuZWxNZW50b3JUYWcudGV4dENvbnRlbnQgPSBjYXJkLnRhZztcbiAgICB0aGlzLmVsTWVudG9yVGl0bGUudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIHRoaXMuZWxNZW50b3JCb2R5LnRleHRDb250ZW50ID0gY2FyZC5ib2R5O1xuICAgIHRoaXMuZWxNZW50b3JSZWFsLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7Y2FyZC5yZWFsV29ybGRMYWJlbH06PC9zdHJvbmc+ICR7Y2FyZC5yZWFsV29ybGRUZXh0fWA7XG4gICAgdGhpcy5vdmVybGF5TWVudG9yLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgaGlkZU1lbnRvcigpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJsYXlNZW50b3IuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5hY3RpdmVNZW50b3JJZCA9ICcnO1xuICB9XG5cbiAgaXNNZW50b3JPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAhdGhpcy5vdmVybGF5TWVudG9yLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gIH1cblxuICBpc0FueU1vZGFsT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gKFxuICAgICAgIXRoaXMub3ZlcmxheVRpdGxlLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLm92ZXJsYXlNZW50b3IuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMub3ZlcmxheUNsZWFyLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLm92ZXJsYXlTdW1tYXJ5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLm92ZXJsYXlHbG9zc2FyeS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8XG4gICAgICAhdGhpcy5vdmVybGF5U3RhZ2VzLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJylcbiAgICApO1xuICB9XG5cbiAgZGlzbWlzc0FjdGl2ZU1vZGFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5vdmVybGF5TWVudG9yLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIGNvbnN0IGlkID0gdGhpcy5hY3RpdmVNZW50b3JJZDtcbiAgICAgIHRoaXMuaGlkZU1lbnRvcigpO1xuICAgICAgdGhpcy5oYW5kbGVycy5vbk1lbnRvckRpc21pc3MoaWQpO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMub3ZlcmxheUdsb3NzYXJ5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMub3ZlcmxheUdsb3NzYXJ5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSBpZiAoIXRoaXMub3ZlcmxheVN0YWdlcy5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICB0aGlzLm92ZXJsYXlTdGFnZXMuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgc2hvd1N0YWdlQ2xlYXIoc3RhZ2U6IFN0YWdlQ29uZmlnLCBpc0ZpbmFsU3RhZ2U6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmVsQ2xlYXJUaXRsZS50ZXh0Q29udGVudCA9IHN0YWdlLmNsZWFyVGl0bGU7XG4gICAgdGhpcy5lbENsZWFyQm9keS50ZXh0Q29udGVudCA9IHN0YWdlLmNsZWFyQm9keTtcbiAgICB0aGlzLmVsQ2xlYXJUYWtlYXdheS5pbm5lckhUTUwgPSBgPHN0cm9uZz5QaHlzaWNzIFRha2Vhd2F5Ojwvc3Ryb25nPiAke3N0YWdlLmNsZWFyVGFrZWF3YXl9YDtcbiAgICB0aGlzLmJ0bkNsZWFyTmV4dC50ZXh0Q29udGVudCA9IGlzRmluYWxTdGFnZSA/IFwiVmlldyBQaGlsb3NvcGhlcidzIFN1bW1hcnlcIiA6ICdOZXh0IFN0YWdlIFx1MjE5Mic7XG4gICAgdGhpcy5vdmVybGF5Q2xlYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93UGhpbG9zb3BoZXJTdW1tYXJ5KHNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsU3VtbWFyeVNjb3JlLnRleHRDb250ZW50ID0gYE9yZGVyIE1hc3RlcnkgU2NvcmU6ICR7c2NvcmV9IFx1MjAxNCBZb3UgZXhwbG9yZWQgcmV2ZXJzaWJsZSBtaWNyby1jb2xsaXNpb25zLCBnYXMgZGlmZnVzaW9uLCBtZWx0aW5nIGljZSwgYW5kIHRoZSB1bHRyYS1vcmRlcmVkIEJpZyBCYW5nIWA7XG4gICAgdGhpcy5lbFN1bW1hcnlCYWRnZXMuaW5uZXJIVE1MID0gU1RBR0VTLm1hcChcbiAgICAgIChzKSA9PiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJkaXNjb3ZlcnktYmFkZ2VcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYi10aXRsZVwiPlx1MjcyNiAke3MuZGlzY292ZXJ5VGl0bGV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImItZGVzY1wiPiR7cy5kaXNjb3ZlcnlEZXNjfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGAsXG4gICAgKS5qb2luKCcnKTtcbiAgICB0aGlzLm92ZXJsYXlTdW1tYXJ5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgYXBwbHlTdGFnZUNocm9tZShzdGFnZTogU3RhZ2VDb25maWcsIHNpbTogRW50cm9weVNpbXVsYXRpb24pOiB2b2lkIHtcbiAgICB0aGlzLmVsU3RhZ2VEb3Quc3R5bGUuYmFja2dyb3VuZCA9IHN0YWdlLmRvdENvbG9yO1xuICAgIHRoaXMuZWxTdGFnZVRpdGxlLnRleHRDb250ZW50ID0gc3RhZ2Uuc2hvcnRUaXRsZTtcbiAgICB0aGlzLmVsQ29udGV4dC50ZXh0Q29udGVudCA9IHN0YWdlLnJlYWxXb3JsZEJhZGdlO1xuICAgIHRoaXMuZWxMYWJlbFNwZWVkLnRleHRDb250ZW50ID0gc3RhZ2Uuc3BlZWRMYWJlbDtcbiAgICB0aGlzLmVsTGFiZWxPcmRlci50ZXh0Q29udGVudCA9IHN0YWdlLm9yZGVyTGFiZWw7XG4gICAgdGhpcy5zeW5jU2xpZGVycyhzaW0pO1xuICB9XG5cbiAgc3luY1NsaWRlcnMoc2ltOiBFbnRyb3B5U2ltdWxhdGlvbik6IHZvaWQge1xuICAgIHRoaXMuc2xpZGVyU3BlZWQudmFsdWUgPSBTdHJpbmcoTWF0aC5yb3VuZChzaW0uc3BlZWRDb250cm9sKSk7XG4gICAgdGhpcy5lbFZhbFNwZWVkLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzaW0uc3BlZWRDb250cm9sKX0lYDtcbiAgICB0aGlzLnNsaWRlck9yZGVyLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoc2ltLm9yZGVyV2VpZ2h0KSk7XG4gICAgdGhpcy5lbFZhbE9yZGVyLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzaW0ub3JkZXJXZWlnaHQpfSVgO1xuICB9XG5cbiAgdXBkYXRlTGl2ZUh1ZChzaW06IEVudHJvcHlTaW11bGF0aW9uLCBzY29yZTogbnVtYmVyLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuZWxTY29yZS50ZXh0Q29udGVudCA9IGBTY29yZTogJHtzY29yZX1gO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCc7XG5cbiAgICBjb25zdCBzVmFsID0gTWF0aC5yb3VuZChzaW0uZW50cm9weSk7XG4gICAgY29uc3Qgb3JkZXJlZCA9IHNpbS5lbnRyb3B5IDw9IHNpbS5zdGFnZS50YXJnZXRFbnRyb3B5O1xuICAgIHRoaXMuZWxFbnRyb3B5LnRleHRDb250ZW50ID0gYFMgPSAke3NWYWx9JWA7XG4gICAgdGhpcy5lbEVudHJvcHkuY2xhc3NMaXN0LnRvZ2dsZSgnb3JkZXJlZCcsIG9yZGVyZWQpO1xuXG4gICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChzaW0uc3RhYmlsaXR5ICogMTAwKTtcbiAgICB0aGlzLmVsU3RhYmlsaXR5RmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICB0aGlzLmVsU3RhYmlsaXR5UGN0LnRleHRDb250ZW50ID0gYCR7cGN0fSVgO1xuXG4gICAgaWYgKHNpbS5mdWxjcnVtVGlsdCA8IC0wLjE1KSB7XG4gICAgICB0aGlzLmVsQmFsYW5jZVN0YXRlLnRleHRDb250ZW50ID0gJ09yZGVyIFdpbm5pbmcnO1xuICAgICAgdGhpcy5lbEJhbGFuY2VTdGF0ZS5zdHlsZS5jb2xvciA9ICcjNDY5RThEJztcbiAgICB9IGVsc2UgaWYgKHNpbS5mdWxjcnVtVGlsdCA+IDAuMTUpIHtcbiAgICAgIHRoaXMuZWxCYWxhbmNlU3RhdGUudGV4dENvbnRlbnQgPSAnRHJpZnQgUmlzaW5nJztcbiAgICAgIHRoaXMuZWxCYWxhbmNlU3RhdGUuc3R5bGUuY29sb3IgPSAnI0Q5NjQ2Mic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxCYWxhbmNlU3RhdGUudGV4dENvbnRlbnQgPSAnQmFsYW5jZWQnO1xuICAgICAgdGhpcy5lbEJhbGFuY2VTdGF0ZS5zdHlsZS5jb2xvciA9ICcjNTc2NTc0JztcbiAgICB9XG5cbiAgICB0aGlzLmJ0blJldmVyc2UuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlLXJldmVyc2UnLCBzaW0ucmV2ZXJzZWQpO1xuICAgIHRoaXMuYnRuUmV2ZXJzZS50ZXh0Q29udGVudCA9IHNpbS5yZXZlcnNlZCA/ICdcdTI3RjIgUmV2ZXJzZWQnIDogJ1x1MjdGMiBSZXZlcnNlIFRpbWUnO1xuXG4gICAgY29uc3QgaGlnaGxpZ2h0UmV2ZXJzZSA9XG4gICAgICAhc2ltLnRpdGxlRGVtb01vZGUgJiZcbiAgICAgIHNpbS5zdGFnZS5pZCA9PT0gJ3R1dG9yaWFsJyAmJlxuICAgICAgc2ltLnR1dG9yaWFsU3RlcCA9PT0gMSAmJlxuICAgICAgIXNpbS5oYXNSZXZlcnNlZEluVHV0b3JpYWw7XG4gICAgdGhpcy5idG5SZXZlcnNlLmNsYXNzTGlzdC50b2dnbGUoJ3B1bHNlLWhpbnQnLCBoaWdobGlnaHRSZXZlcnNlKTtcblxuICAgIGlmIChzaW0uc3RhZ2UuaWQgPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIGlmIChzaW0udHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICAgIHRoaXMuZWxPYmplY3RpdmUudGV4dENvbnRlbnQgPSBzaW0uaGFzUmV2ZXJzZWRJblR1dG9yaWFsXG4gICAgICAgICAgPyAnV2F0Y2ghIFRoZSAzIHBhcnRpY2xlcyByZXRyYWNlIHRoZWlyIGJvdW5jZSBuYXR1cmFsbHkgaW4gcmV2ZXJzZS4nXG4gICAgICAgICAgOiAnVGFwIFwiUmV2ZXJzZSBUaW1lXCIgdG8gc2VlIGhvdyB0aW55IHBoeXNpY3MgbG9va3MgaWRlbnRpY2FsIGJhY2t3YXJkLic7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVsT2JqZWN0aXZlLnRleHRDb250ZW50ID1cbiAgICAgICAgICAnTG93ZXIgVGhlcm1hbCBFbmVyZ3kgJiByYWlzZSBPcmRlciBXZWlnaHQgdG8gaG9sZCBTIGluc2lkZSB0aGUgbWludCB6b25lLic7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxPYmplY3RpdmUudGV4dENvbnRlbnQgPSBzaW0uc3RhZ2Uub2JqZWN0aXZlVGV4dDtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBFbnRyb3B5UmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IEVudHJvcHlTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IFNUQUdFUywgVFVUT1JJQUxfU1RFUDJfTUVOVE9SLCBUVVRPUklBTF9TVEVQM19NRU5UT1IgfSBmcm9tICcuL3N0YWdlcyc7XG5pbXBvcnQgeyBHYW1lU2F2ZURhdGEsIFNjcmVlbk1vZGUsIFN0YWdlQ29uZmlnLCBTdGFnZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogR2FtZVNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjb21wbGV0ZWRTdGFnZXM6IFtdLFxuICBiZXN0U2NvcmU6IDAsXG4gIGxhc3RTdGFnZUluZGV4OiAwLFxufTtcblxuY29uc3QgVkFMSURfU1RBR0VfSURTID0gbmV3IFNldDxTdGFnZUlkPihTVEFHRVMubWFwKChzKSA9PiBzLmlkKSk7XG5cbmNsYXNzIEFycm93T2ZFbnRyb3B5QXBwIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiAgcHJpdmF0ZSBzaW06IEVudHJvcHlTaW11bGF0aW9uO1xuICBwcml2YXRlIHJlbmRlcmVyOiBFbnRyb3B5UmVuZGVyZXI7XG4gIHByaXZhdGUgdWk6IGltcG9ydCgnLi91aScpLkdhbWVVSTtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHNhdmVEYXRhOiBHYW1lU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwb2ludGVyRG93biA9IGZhbHNlO1xuICBwcml2YXRlIHBvaW50ZXJQb3MgPSB7IHg6IDAuNSwgeTogMC41IH07XG4gIHByaXZhdGUgbGFzdEZyYW1lVGltZSA9IDA7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RHYW1lcGFkU3RlcCA9IDA7XG5cbiAgY29uc3RydWN0b3IoR2FtZVVJQ2xhc3M6IHR5cGVvZiBpbXBvcnQoJy4vdWknKS5HYW1lVUkpIHtcbiAgICBjb25zdCBzaW1DYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2ltLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIGNvbnN0IGdyYXBoQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dyYXBoLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIGNvbnN0IGZ1bGNydW1DYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZnVsY3J1bS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcblxuICAgIHRoaXMuc2ltID0gbmV3IEVudHJvcHlTaW11bGF0aW9uKHtcbiAgICAgIG9uQm91bmNlOiAoc3BkKSA9PiB0aGlzLmF1ZGlvLnBsYXlCb3VuY2Uoc3BkKSxcbiAgICAgIG9uQmxvb21TdGFydDogKCkgPT4gdGhpcy5hdWRpby5wbGF5Qmxvb20oKSxcbiAgICAgIG9uU3RhZ2VDbGVhcjogKHN0YWdlLCBib251cykgPT4gdGhpcy5oYW5kbGVTdGFnZUNsZWFyKHN0YWdlLCBib251cyksXG4gICAgICBvblR1dG9yaWFsU3RlcEFkdmFuY2U6IChzdGVwKSA9PiB7XG4gICAgICAgIGlmIChzdGVwID09PSAyKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5TWVudG9yKCk7XG4gICAgICAgICAgdGhpcy51aS5zaG93TWVudG9yKFRVVE9SSUFMX1NURVAyX01FTlRPUik7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IEVudHJvcHlSZW5kZXJlcihzaW1DYW52YXMsIGdyYXBoQ2FudmFzLCBmdWxjcnVtQ2FudmFzKTtcblxuICAgIHRoaXMudWkgPSBuZXcgR2FtZVVJQ2xhc3Moe1xuICAgICAgb25TdGFydE5ldzogKCkgPT4gdGhpcy5zdGFydEZyZXNoSm91cm5leSgpLFxuICAgICAgb25Db250aW51ZTogKCkgPT4gdGhpcy5jb250aW51ZUpvdXJuZXkoKSxcbiAgICAgIG9uU3BlZWRDaGFuZ2U6ICh2YWwpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNpbS5zcGVlZENvbnRyb2wgPSB2YWw7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB9LFxuICAgICAgb25PcmRlckNoYW5nZTogKHZhbCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2ltLm9yZGVyV2VpZ2h0ID0gdmFsO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgfSxcbiAgICAgIG9uUmV2ZXJzZVRvZ2dsZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2ltLnRvZ2dsZVJldmVyc2VUaW1lKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVJld2luZCgpO1xuICAgICAgfSxcbiAgICAgIG9uU2NyYW1ibGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNpbS5zY3JhbWJsZUN1cnJlbnRTdGFnZSgpO1xuICAgICAgICB0aGlzLnVpLnN5bmNTbGlkZXJzKHRoaXMuc2ltKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIH0sXG4gICAgICBvbk1lbnRvckRpc21pc3M6IChjYXJkSWQpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICBpZiAoY2FyZElkID09PSAndHV0b3JpYWxfZHJpZnQnKSB7XG4gICAgICAgICAgdGhpcy5zaW0uYWR2YW5jZVR1dG9yaWFsVG9GdWxjcnVtKCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5TWVudG9yKCk7XG4gICAgICAgICAgdGhpcy51aS5zaG93TWVudG9yKFRVVE9SSUFMX1NURVAzX01FTlRPUik7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBvbk5leHRTdGFnZTogKCkgPT4gdGhpcy5nb1RvTmV4dFN0YWdlKCksXG4gICAgICBvblJlcGxheVN0YWdlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2ltLnNjcmFtYmxlQ3VycmVudFN0YWdlKCk7XG4gICAgICAgIHRoaXMudWkuc3luY1NsaWRlcnModGhpcy5zaW0pO1xuICAgICAgfSxcbiAgICAgIG9uU2VsZWN0U3RhZ2U6IChpbmRleCkgPT4gdGhpcy5iZWdpblN0YWdlKGluZGV4LCB0cnVlKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51aS51cGRhdGVMaXZlSHVkKHRoaXMuc2ltLCB0aGlzLnNjb3JlLCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kQ2FudmFzUG9pbnRlcihzaW1DYW52YXMpO1xuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5iaW5kUmVzaXplKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLmluaXQoKS5jYXRjaCgoKSA9PiB7fSk7XG5cbiAgICAvLyBIeWRyYXRlIHBlcnNpc3RlbnQgc2F2ZSBzYWZlbHlcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8R2FtZVNhdmVEYXRhPj4oJ2VudHJvcHlfc2F2ZV92MScsIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIGNvbnN0IGNvbXBsZXRlZCA9IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZFN0YWdlcylcbiAgICAgICAgICA/IHJhdy5jb21wbGV0ZWRTdGFnZXMuZmlsdGVyKChpZCk6IGlkIGlzIFN0YWdlSWQgPT4gVkFMSURfU1RBR0VfSURTLmhhcyhpZCBhcyBTdGFnZUlkKSlcbiAgICAgICAgICA6IFtdO1xuICAgICAgICBjb25zdCBiZXN0U2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RTY29yZSkgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LmJlc3RTY29yZSkpIDogMDtcbiAgICAgICAgY29uc3QgbGFzdFN0YWdlSW5kZXggPVxuICAgICAgICAgIE51bWJlci5pc0Zpbml0ZShyYXcubGFzdFN0YWdlSW5kZXgpICYmXG4gICAgICAgICAgTnVtYmVyKHJhdy5sYXN0U3RhZ2VJbmRleCkgPj0gMCAmJlxuICAgICAgICAgIE51bWJlcihyYXcubGFzdFN0YWdlSW5kZXgpIDwgU1RBR0VTLmxlbmd0aFxuICAgICAgICAgICAgPyBOdW1iZXIocmF3Lmxhc3RTdGFnZUluZGV4KVxuICAgICAgICAgICAgOiAwO1xuICAgICAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgY29tcGxldGVkU3RhZ2VzOiBjb21wbGV0ZWQsXG4gICAgICAgICAgYmVzdFNjb3JlLFxuICAgICAgICAgIGxhc3RTdGFnZUluZGV4LFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5zYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgIH1cblxuICAgIHRoaXMudWkuc2V0Q29udGludWVWaXNpYmxlKFxuICAgICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRTdGFnZXMubGVuZ3RoID4gMCB8fCB0aGlzLnNhdmVEYXRhLmxhc3RTdGFnZUluZGV4ID4gMCxcbiAgICApO1xuICAgIHRoaXMudWkucmVmcmVzaFN0YWdlU2VsZWN0KHRoaXMuc2F2ZURhdGEuY29tcGxldGVkU3RhZ2VzLCB0aGlzLnNhdmVEYXRhLmxhc3RTdGFnZUluZGV4KTtcbiAgICB0aGlzLnVpLmFwcGx5U3RhZ2VDaHJvbWUodGhpcy5zaW0uc3RhZ2UsIHRoaXMuc2ltKTtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICBlbnRyb3B5X3NhdmVfdjE6IHtcbiAgICAgICAgICAuLi50aGlzLnNhdmVEYXRhLFxuICAgICAgICAgIGJlc3RTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgICAgIGxhc3RTdGFnZUluZGV4OiB0aGlzLnNpbS5zdGFnZS5pbmRleCxcbiAgICAgICAgfSxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCB9LFxuICAgICk7XG5cbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIHRoaXMubGFzdEZyYW1lVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKG5vdykgPT4gdGhpcy5sb29wKG5vdykpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydEZyZXNoSm91cm5leSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLmhpZGVUaXRsZSgpO1xuICAgIHRoaXMuYmVnaW5TdGFnZSgwLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgY29udGludWVKb3VybmV5KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudWkuaGlkZVRpdGxlKCk7XG4gICAgdGhpcy5iZWdpblN0YWdlKHRoaXMuc2F2ZURhdGEubGFzdFN0YWdlSW5kZXgsIHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBiZWdpblN0YWdlKGluZGV4OiBudW1iZXIsIHNob3dJbnRyb01lbnRvcjogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVJZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihTVEFHRVMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICBjb25zdCBzdGFnZSA9IFNUQUdFU1tzYWZlSWR4XTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLmhpZGVUaXRsZSgpO1xuICAgIHRoaXMuc2ltLmxvYWRTdGFnZShzdGFnZSwgZmFsc2UpO1xuICAgIHRoaXMudWkuYXBwbHlTdGFnZUNocm9tZShzdGFnZSwgdGhpcy5zaW0pO1xuICAgIHRoaXMudWkucmVmcmVzaFN0YWdlU2VsZWN0KHRoaXMuc2F2ZURhdGEuY29tcGxldGVkU3RhZ2VzLCBzYWZlSWR4KTtcbiAgICB0aGlzLnNhdmVEYXRhLmxhc3RTdGFnZUluZGV4ID0gc2FmZUlkeDtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG5cbiAgICBpZiAoc2hvd0ludHJvTWVudG9yKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlNZW50b3IoKTtcbiAgICAgIHRoaXMudWkuc2hvd01lbnRvcihzdGFnZS5pbnRyb01lbnRvcik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTdGFnZUNsZWFyKHN0YWdlOiBTdGFnZUNvbmZpZywgYm9udXNTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY29yZSArPSBib251c1Njb3JlO1xuICAgIGlmICghdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRTdGFnZXMuaW5jbHVkZXMoc3RhZ2UuaWQpKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZFN0YWdlcy5wdXNoKHN0YWdlLmlkKTtcbiAgICB9XG4gICAgdGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy51aS5yZWZyZXNoU3RhZ2VTZWxlY3QodGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRTdGFnZXMsIHN0YWdlLmluZGV4KTtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGVhcigpO1xuICAgIGNvbnN0IGlzRmluYWwgPSBzdGFnZS5pbmRleCA+PSBTVEFHRVMubGVuZ3RoIC0gMTtcbiAgICB0aGlzLnVpLnNob3dTdGFnZUNsZWFyKHN0YWdlLCBpc0ZpbmFsKTtcbiAgfVxuXG4gIHByaXZhdGUgZ29Ub05leHRTdGFnZSgpOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0SWR4ID0gdGhpcy5zaW0uc3RhZ2UuaW5kZXggKyAxO1xuICAgIGlmIChuZXh0SWR4ID49IFNUQUdFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMudWkuc2hvd1BoaWxvc29waGVyU3VtbWFyeSh0aGlzLnNjb3JlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5iZWdpblN0YWdlKG5leHRJZHgsIHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgc2F2ZVN0YXRlKCdlbnRyb3B5X3NhdmVfdjEnLCB0aGlzLnNhdmVEYXRhKS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRDYW52YXNQb2ludGVyKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGVQb2ludGVyID0gKGU6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgY29uc3QgY29vcmRzID0gdGhpcy5yZW5kZXJlci5nZXRDaGFtYmVyTm9ybWFsaXplZENvb3JkcyhlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAoIWNvb3JkcykgcmV0dXJuO1xuICAgICAgdGhpcy5wb2ludGVyUG9zID0gY29vcmRzO1xuICAgICAgdGhpcy5zaW0uYXBwbHlUb3VjaEltcHVsc2UoY29vcmRzLngsIGNvb3Jkcy55KTtcbiAgICB9O1xuXG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMucG9pbnRlckRvd24gPSB0cnVlO1xuICAgICAgY2FudmFzLnNldFBvaW50ZXJDYXB0dXJlPy4oZS5wb2ludGVySWQpO1xuICAgICAgaGFuZGxlUG9pbnRlcihlKTtcbiAgICB9KTtcblxuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMucG9pbnRlckRvd24pIHJldHVybjtcbiAgICAgIGhhbmRsZVBvaW50ZXIoZSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmRQb2ludGVyID0gKCkgPT4ge1xuICAgICAgdGhpcy5wb2ludGVyRG93biA9IGZhbHNlO1xuICAgIH07XG4gICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZFBvaW50ZXIpO1xuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kUG9pbnRlcik7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydEZyZXNoSm91cm5leSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnVpLmlzTWVudG9yT3BlbigpICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRXNjYXBlJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnVpLmRpc21pc3NBY3RpdmVNb2RhbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudWkuaXNBbnlNb2RhbE9wZW4oKSkgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zaW0udG9nZ2xlUmV2ZXJzZVRpbWUoKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5UmV3aW5kKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgdGhpcy5zaW0uc3BlZWRDb250cm9sID0gTWF0aC5tYXgoMTAsIHRoaXMuc2ltLnNwZWVkQ29udHJvbCAtIDQpO1xuICAgICAgICB0aGlzLnVpLnN5bmNTbGlkZXJzKHRoaXMuc2ltKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAnRCcpIHtcbiAgICAgICAgdGhpcy5zaW0uc3BlZWRDb250cm9sID0gTWF0aC5taW4oMTAwLCB0aGlzLnNpbS5zcGVlZENvbnRyb2wgKyA0KTtcbiAgICAgICAgdGhpcy51aS5zeW5jU2xpZGVycyh0aGlzLnNpbSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkgPT09ICd3JyB8fCBlLmtleSA9PT0gJ1cnKSB7XG4gICAgICAgIHRoaXMuc2ltLm9yZGVyV2VpZ2h0ID0gTWF0aC5taW4oMTAwLCB0aGlzLnNpbS5vcmRlcldlaWdodCArIDQpO1xuICAgICAgICB0aGlzLnVpLnN5bmNTbGlkZXJzKHRoaXMuc2ltKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nIHx8IGUua2V5ID09PSAncycgfHwgZS5rZXkgPT09ICdTJykge1xuICAgICAgICB0aGlzLnNpbS5vcmRlcldlaWdodCA9IE1hdGgubWF4KDAsIHRoaXMuc2ltLm9yZGVyV2VpZ2h0IC0gNCk7XG4gICAgICAgIHRoaXMudWkuc3luY1NsaWRlcnModGhpcy5zaW0pO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKG5vdzogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy51aS5pc0FueU1vZGFsT3BlbigpKSByZXR1cm47XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gcGFkcy5maW5kKChwKSA9PiBwICYmIHAuY29ubmVjdGVkKTtcbiAgICBpZiAoIXBhZCB8fCBub3cgLSB0aGlzLmxhc3RHYW1lcGFkU3RlcCA8IDkwKSByZXR1cm47XG5cbiAgICBjb25zdCBseCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgY29uc3QgbHkgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgIGxldCBjaGFuZ2VkID0gZmFsc2U7XG4gICAgaWYgKE1hdGguYWJzKGx4KSA+IDAuMjUpIHtcbiAgICAgIHRoaXMuc2ltLnNwZWVkQ29udHJvbCA9IE1hdGgubWF4KDEwLCBNYXRoLm1pbigxMDAsIHRoaXMuc2ltLnNwZWVkQ29udHJvbCArIGx4ICogNCkpO1xuICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgfVxuICAgIGlmIChNYXRoLmFicyhseSkgPiAwLjI1KSB7XG4gICAgICB0aGlzLnNpbS5vcmRlcldlaWdodCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgdGhpcy5zaW0ub3JkZXJXZWlnaHQgLSBseSAqIDQpKTtcbiAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAocGFkLmJ1dHRvbnNbMl0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuc2ltLnRvZ2dsZVJldmVyc2VUaW1lKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlSZXdpbmQoKTtcbiAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAoY2hhbmdlZCkge1xuICAgICAgdGhpcy5sYXN0R2FtZXBhZFN0ZXAgPSBub3c7XG4gICAgICB0aGlzLnVpLnN5bmNTbGlkZXJzKHRoaXMuc2ltKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3Qgb25SZXNpemUgPSAoKSA9PiB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ29yaWVudGF0aW9uY2hhbmdlJywgb25SZXNpemUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gUGF1c2UgcGFydGljbGUgZHJpZnQgd2hpbGUgYSBtb2RhbCBpcyBvcGVuIGR1cmluZyBnYW1lcGxheSwgYnV0IGtlZXAgdGl0bGUgZGVtbyBhbGl2ZVxuICAgIGNvbnN0IGZyb3plbkJ5TW9kYWwgPSB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMudWkuaXNBbnlNb2RhbE9wZW4oKTtcbiAgICBpZiAoIXRoaXMucGF1c2VkICYmICFmcm96ZW5CeU1vZGFsKSB7XG4gICAgICB0aGlzLnNpbS5zdGVwKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIodGhpcy5zaW0pO1xuICAgIHRoaXMudWkudXBkYXRlTGl2ZUh1ZCh0aGlzLnNpbSwgdGhpcy5zY29yZSwgdGhpcy5hdWRpby5pc011dGVkKCkpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCAobm93IC0gdGhpcy5sYXN0RnJhbWVUaW1lKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RGcmFtZVRpbWUgPSBub3c7XG4gICAgdGhpcy5wb2xsR2FtZXBhZChub3cpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgY29uc3Qgc3QgPSB3aW5kb3cuZ2FtZS5zdGF0ZTtcbiAgICBzdC5zY3JlZW4gPSB0aGlzLnNjcmVlbjtcbiAgICBzdC5zY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgc3QubGl2ZXMgPSAzO1xuICAgIHN0LnN0YWdlSWQgPSB0aGlzLnNpbS5zdGFnZS5pZDtcbiAgICBzdC5zdGFnZUluZGV4ID0gdGhpcy5zaW0uc3RhZ2UuaW5kZXg7XG4gICAgc3QudHV0b3JpYWxTdGVwID0gdGhpcy5zaW0udHV0b3JpYWxTdGVwO1xuICAgIHN0LmVudHJvcHkgPSBNYXRoLnJvdW5kKHRoaXMuc2ltLmVudHJvcHkgKiAxMCkgLyAxMDtcbiAgICBzdC50YXJnZXRFbnRyb3B5ID0gdGhpcy5zaW0uc3RhZ2UudGFyZ2V0RW50cm9weTtcbiAgICBzdC5zdGFiaWxpdHkgPSBNYXRoLnJvdW5kKHRoaXMuc2ltLnN0YWJpbGl0eSAqIDEwMCkgLyAxMDA7XG4gICAgc3QuYmxvb21Qcm9ncmVzcyA9IE1hdGgucm91bmQodGhpcy5zaW0uYmxvb21Qcm9ncmVzcyAqIDEwMCkgLyAxMDA7XG4gICAgc3QucmV2ZXJzZWQgPSB0aGlzLnNpbS5yZXZlcnNlZDtcbiAgICBzdC5zcGVlZENvbnRyb2wgPSB0aGlzLnNpbS5zcGVlZENvbnRyb2w7XG4gICAgc3Qub3JkZXJXZWlnaHQgPSB0aGlzLnNpbS5vcmRlcldlaWdodDtcbiAgICBzdC5tZW50b3JPcGVuID0gdGhpcy51aS5pc01lbnRvck9wZW4oKTtcbiAgICBzdC5wbGF5ZXIgPSB7IHg6IE1hdGgucm91bmQodGhpcy5wb2ludGVyUG9zLnggKiAxMDApLCB5OiBNYXRoLnJvdW5kKHRoaXMucG9pbnRlclBvcy55ICogMTAwKSB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgICBsaXZlczogMyxcbiAgICAgICAgc3RhZ2VJZDogdGhpcy5zaW0uc3RhZ2UuaWQsXG4gICAgICAgIHN0YWdlSW5kZXg6IHRoaXMuc2ltLnN0YWdlLmluZGV4LFxuICAgICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMuc2ltLnR1dG9yaWFsU3RlcCxcbiAgICAgICAgZW50cm9weTogdGhpcy5zaW0uZW50cm9weSxcbiAgICAgICAgdGFyZ2V0RW50cm9weTogdGhpcy5zaW0uc3RhZ2UudGFyZ2V0RW50cm9weSxcbiAgICAgICAgc3RhYmlsaXR5OiB0aGlzLnNpbS5zdGFiaWxpdHksXG4gICAgICAgIGJsb29tUHJvZ3Jlc3M6IHRoaXMuc2ltLmJsb29tUHJvZ3Jlc3MsXG4gICAgICAgIHJldmVyc2VkOiB0aGlzLnNpbS5yZXZlcnNlZCxcbiAgICAgICAgc3BlZWRDb250cm9sOiB0aGlzLnNpbS5zcGVlZENvbnRyb2wsXG4gICAgICAgIG9yZGVyV2VpZ2h0OiB0aGlzLnNpbS5vcmRlcldlaWdodCxcbiAgICAgICAgbWVudG9yT3BlbjogZmFsc2UsXG4gICAgICAgIHBsYXllcjogeyB4OiA1MCwgeTogNTAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKDEgLyA2MCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRTdGFnZTogKGluZGV4OiBudW1iZXIpID0+IHtcbiAgICAgICAgdGhpcy5iZWdpblN0YWdlKGluZGV4LCBmYWxzZSk7XG4gICAgICB9LFxuICAgICAgZGlzbWlzc01vZGFsOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudWkuZGlzbWlzc0FjdGl2ZU1vZGFsKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IGFwcCA9IG5ldyBBcnJvd09mRW50cm9weUFwcChHYW1lVUkpO1xuYXBwLmJvb3QoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUO0FBb0JBLFdBQVMsNkJBQ1AsTUFDQSxTQUNNO0FBQ04sUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2Ysd0JBQWtCLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDckMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsaUJBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBK0IsR0FBRztBQUNwRSxZQUFJLE1BQU0sT0FBVyxtQkFBa0IsR0FBRyxDQUFDO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLHNCQUNiLE1BQ0EsU0FDZTtBQUNmLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLFlBQU0sVUFBVSxRQUFRLEtBQUssSUFBSTtBQUFBLElBQ25DLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELFlBQU0sUUFBUTtBQUFBLFFBQ1osT0FBTyxRQUFRLElBQStCLEVBQzNDLE9BQU8sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUNqQyxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsTUFBTSxVQUFVLEdBQUcsQ0FBQyxDQUFDO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQU9PLFdBQVMsaUJBQ2QsVUFDQSxVQUEyQixDQUFDLEdBQ2hCO0FBQ1osVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsY0FBYyxDQUFDLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUN6RCxhQUFPLFFBQVEsV0FBVyxPQUFPLFdBQVc7QUFDMUMsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLFlBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGdCQUFNLHNCQUFzQixNQUFNLE9BQU87QUFDekMsaUJBQU87QUFBQSxRQUNUO0FBSUEscUNBQTZCLE1BQU0sT0FBTztBQUMxQyxlQUFPO0FBQUEsTUFDVCxHQUFHLE9BQU87QUFBQSxJQUNaO0FBRUEsUUFBSSxXQUFXO0FBQ2YsVUFBTSxNQUFNLE9BQU8sV0FBbUI7QUFDcEMsVUFBSSxTQUFVO0FBQ2QsVUFBSTtBQUNGLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxjQUFNLHNCQUFzQixNQUFNLE9BQU87QUFBQSxNQUMzQyxTQUFTLE9BQU87QUFDZCxnQkFBUSxNQUFNLHdCQUF3QixLQUFLO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sZUFBZSxFQUFDLFFBQVEsTUFBTSxPQUFNO0FBQzFDLFVBQU0sTUFBTyxXQUFxQztBQUNsRCxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsU0FBSztBQUFBLE1BQ0g7QUFBQSxNQUNBLE1BQU07QUFDSixZQUFJLEtBQUssb0JBQW9CLFNBQVUsTUFBSyxJQUFJLGtCQUFrQjtBQUFBLE1BQ3BFO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFDQSxTQUFLLGlCQUFpQixZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxZQUFZO0FBRTFFLFVBQU0sY0FBYyxRQUFRLGNBQWM7QUFDMUMsUUFBSSxRQUErQztBQUNuRCxRQUFJLE9BQU8sU0FBUyxXQUFXLEtBQUssY0FBYyxHQUFHO0FBQ25ELFlBQU0sWUFBWSxLQUFLLElBQUksS0FBTSxXQUFXO0FBQzVDLGNBQVEsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsU0FBUztBQUFBLElBQzNEO0FBRUEsV0FBTyxNQUFNO0FBQ1gsaUJBQVc7QUFDWCxZQUFNLE1BQU07QUFDWixVQUFJLFVBQVUsS0FBTSxlQUFjLEtBQUs7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7OztBQ3ZNQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxYk8sTUFBTSxZQUFOLE1BQWdCO0FBQUEsSUFDYjtBQUFBLElBQ0EsU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLFVBQVUsWUFBWTtBQUFBLFFBQ3pCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFNLE9BQXNCO0FBQzFCLFVBQUksS0FBSyxPQUFRO0FBQ2pCLFdBQUssU0FBUztBQUNkLFlBQU0sS0FBSyxRQUFRLEtBQUs7QUFBQSxRQUN0QixLQUFLO0FBQUEsUUFDTCxRQUFRO0FBQUEsUUFDUixPQUFPO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixRQUFRO0FBQUEsUUFDUixPQUFPO0FBQUEsTUFDVCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsb0JBQTBCO0FBQ3hCLFdBQUssUUFBUSxPQUFPO0FBQ3BCLFVBQUksQ0FBQyxLQUFLLFlBQVk7QUFDcEIsYUFBSyxhQUFhO0FBQ2xCLGFBQUssUUFBUSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDdkU7QUFBQSxJQUNGO0FBQUEsSUFFQSxXQUFXLFdBQXlCO0FBQ2xDLFlBQU0sT0FBTyxPQUFPLEtBQUssSUFBSSxHQUFHLFNBQVMsSUFBSTtBQUM3QyxXQUFLLFFBQVEsUUFBUSxVQUFVLEVBQUUsUUFBUSxNQUFNLE1BQU0sUUFBUSxNQUFNLFVBQVUsSUFBSSxDQUFDO0FBQUEsSUFDcEY7QUFBQSxJQUVBLFlBQWtCO0FBQ2hCLFdBQUssUUFBUSxRQUFRLFNBQVMsRUFBRSxRQUFRLE1BQU0sUUFBUSxNQUFNLFVBQVUsR0FBRyxDQUFDO0FBQUEsSUFDNUU7QUFBQSxJQUVBLFlBQWtCO0FBQ2hCLFdBQUssUUFBUSxRQUFRLFNBQVMsRUFBRSxRQUFRLE1BQU0sVUFBVSxJQUFJLENBQUM7QUFBQSxJQUMvRDtBQUFBLElBRUEsYUFBbUI7QUFDakIsV0FBSyxRQUFRLFFBQVEsVUFBVSxFQUFFLFFBQVEsTUFBTSxVQUFVLElBQUksQ0FBQztBQUFBLElBQ2hFO0FBQUEsSUFFQSxhQUFtQjtBQUNqQixXQUFLLFFBQVEsUUFBUSxVQUFVLEVBQUUsUUFBUSxNQUFNLFVBQVUsSUFBSSxDQUFDO0FBQUEsSUFDaEU7QUFBQSxJQUVBLFlBQWtCO0FBQ2hCLFdBQUssUUFBUSxRQUFRLFNBQVMsRUFBRSxRQUFRLE1BQU0sVUFBVSxJQUFJLENBQUM7QUFBQSxJQUMvRDtBQUFBLElBRUEsYUFBc0I7QUFDcEIsV0FBSyxRQUFRLE9BQU87QUFDcEIsWUFBTSxRQUFRLEtBQUssUUFBUSxXQUFXO0FBQ3RDLFVBQUksQ0FBQyxTQUFTLENBQUMsS0FBSyxZQUFZO0FBQzlCLGFBQUssa0JBQWtCO0FBQUEsTUFDekI7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRUEsVUFBbUI7QUFDakIsYUFBTyxLQUFLLFFBQVEsUUFBUTtBQUFBLElBQzlCO0FBQUEsRUFDRjs7O0FDekVPLE1BQU0sa0JBQU4sTUFBc0I7QUFBQSxJQUNuQjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQSxPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxXQUFXO0FBQUEsSUFDWCxXQUFXO0FBQUEsSUFFbkIsWUFDRSxXQUNBLGFBQ0EsZUFDQTtBQUNBLFdBQUssWUFBWTtBQUNqQixXQUFLLGNBQWM7QUFDbkIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxTQUFTLFVBQVUsV0FBVyxJQUFJO0FBQ3ZDLFdBQUssV0FBVyxZQUFZLFdBQVcsSUFBSTtBQUMzQyxXQUFLLGFBQWEsY0FBYyxXQUFXLElBQUk7QUFDL0MsV0FBSyxPQUFPO0FBQUEsSUFDZDtBQUFBLElBRUEsU0FBZTtBQUNiLFlBQU0sTUFBTSxLQUFLLElBQUksT0FBTyxvQkFBb0IsR0FBRyxDQUFDO0FBQ3BELFdBQUssV0FBVyxLQUFLLFdBQVcsS0FBSyxDQUFDLEdBQUcsTUFBTTtBQUM3QyxhQUFLLE9BQU87QUFDWixhQUFLLE9BQU87QUFBQSxNQUNkLENBQUM7QUFDRCxXQUFLLFdBQVcsS0FBSyxhQUFhLEtBQUssQ0FBQyxHQUFHLE1BQU07QUFDL0MsYUFBSyxTQUFTO0FBQ2QsYUFBSyxTQUFTO0FBQUEsTUFDaEIsQ0FBQztBQUNELFdBQUssV0FBVyxLQUFLLGVBQWUsS0FBSyxDQUFDLEdBQUcsTUFBTTtBQUNqRCxhQUFLLFdBQVc7QUFDaEIsYUFBSyxXQUFXO0FBQUEsTUFDbEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLFdBQ04sUUFDQSxLQUNBLFNBQ007QUFDTixZQUFNLE9BQU8sT0FBTyxzQkFBc0I7QUFDMUMsWUFBTSxJQUFJLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxLQUFLLEtBQUssQ0FBQztBQUM5QyxZQUFNLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxNQUFNLEtBQUssTUFBTSxDQUFDO0FBQzlDLFVBQUksT0FBTyxVQUFVLEtBQUssTUFBTSxJQUFJLEdBQUcsS0FBSyxPQUFPLFdBQVcsS0FBSyxNQUFNLElBQUksR0FBRyxHQUFHO0FBQ2pGLGVBQU8sUUFBUSxLQUFLLE1BQU0sSUFBSSxHQUFHO0FBQ2pDLGVBQU8sU0FBUyxLQUFLLE1BQU0sSUFBSSxHQUFHO0FBQUEsTUFDcEM7QUFDQSxZQUFNLE1BQU0sT0FBTyxXQUFXLElBQUk7QUFDbEMsV0FBSyxhQUFhLEtBQUssR0FBRyxHQUFHLEtBQUssR0FBRyxDQUFDO0FBQ3RDLGNBQVEsR0FBRyxDQUFDO0FBQUEsSUFDZDtBQUFBLElBRUEsT0FBTyxLQUE4QjtBQUNuQyxXQUFLLGNBQWMsR0FBRztBQUN0QixXQUFLLG1CQUFtQixHQUFHO0FBQzNCLFdBQUssY0FBYyxHQUFHO0FBQUEsSUFDeEI7QUFBQSxJQUVRLGNBQWMsS0FBOEI7QUFDbEQsWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLElBQUksS0FBSztBQUVmLFlBQU0sT0FBTztBQUNiLFlBQU0sU0FBUztBQUNmLFlBQU0sWUFBWTtBQUNsQixZQUFNLE9BQU8sS0FBSyxJQUFJLElBQUksSUFBSSxPQUFPLENBQUM7QUFDdEMsWUFBTSxPQUFPLEtBQUssSUFBSSxJQUFJLElBQUksU0FBUyxTQUFTO0FBRWhELFVBQUksVUFBVSxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBR3hCLFVBQUksWUFBWSxJQUFJLFdBQVcsWUFBWTtBQUMzQyxVQUFJLFNBQVMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUd2QixVQUFJLGNBQWMsSUFBSSxXQUFXLDJCQUEyQjtBQUM1RCxVQUFJLFlBQVk7QUFDaEIsWUFBTSxZQUFZO0FBQ2xCLGVBQVMsSUFBSSxHQUFHLEtBQUssV0FBVyxLQUFLO0FBQ25DLGNBQU0sS0FBSyxPQUFRLE9BQU8sWUFBYTtBQUN2QyxZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sSUFBSSxNQUFNO0FBQ3JCLFlBQUksT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUM1QixZQUFJLE9BQU87QUFBQSxNQUNiO0FBQ0EsZUFBUyxJQUFJLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDM0IsY0FBTSxLQUFLLFNBQVUsT0FBTyxJQUFLO0FBQ2pDLFlBQUksVUFBVTtBQUNkLFlBQUksT0FBTyxNQUFNLEVBQUU7QUFDbkIsWUFBSSxPQUFPLE9BQU8sTUFBTSxFQUFFO0FBQzFCLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFHQSxVQUFJLGNBQWMsSUFBSSxnQkFBZ0IsT0FBTyw4QkFBOEI7QUFDM0UsVUFBSSxZQUFZO0FBQ2hCLFVBQUksV0FBVyxNQUFNLFFBQVEsTUFBTSxJQUFJO0FBR3ZDLFVBQUksQ0FBQyxJQUFJLGlCQUFpQixJQUFJLE1BQU0sT0FBTyxPQUFPO0FBRWhELFlBQUksWUFBWTtBQUNoQixZQUFJLFNBQVMsTUFBTSxRQUFRLE9BQU8sS0FBSyxJQUFJO0FBQzNDLFlBQUksWUFBWTtBQUNoQixZQUFJLFNBQVMsT0FBTyxPQUFPLEtBQUssUUFBUSxPQUFPLEtBQUssSUFBSTtBQUd4RCxjQUFNLFFBQVEsT0FBTyxPQUFPO0FBQzVCLGNBQU0sWUFBWSxNQUFPLElBQUksY0FBYyxNQUFPO0FBQ2xELFlBQUksS0FBSztBQUNULFlBQUksY0FBYyxzQkFBc0IsVUFBVSxRQUFRLENBQUMsQ0FBQztBQUM1RCxZQUFJLFlBQVksSUFBSyxJQUFJLGNBQWMsTUFBTztBQUM5QyxZQUFJLFlBQVksQ0FBQyxHQUFHLENBQUMsQ0FBQztBQUN0QixZQUFJLFVBQVU7QUFDZCxZQUFJLE9BQU8sT0FBTyxTQUFTLENBQUM7QUFDNUIsWUFBSSxPQUFPLE9BQU8sU0FBUyxPQUFPLENBQUM7QUFDbkMsWUFBSSxPQUFPO0FBQ1gsWUFBSSxRQUFRO0FBRVosWUFBSSxPQUFPO0FBQ1gsWUFBSSxZQUFZO0FBQ2hCLFlBQUksWUFBWTtBQUNoQixZQUFJLFNBQVMsY0FBYyxPQUFPLElBQUksU0FBUyxFQUFFO0FBQ2pELFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxTQUFTLGFBQWEsT0FBTyxPQUFPLElBQUksU0FBUyxFQUFFO0FBQUEsTUFDekQsV0FBVyxDQUFDLElBQUksaUJBQWlCLElBQUksTUFBTSxPQUFPLE9BQU87QUFFdkQsWUFBSSxjQUFjLHdCQUF3QixPQUFRLElBQUksY0FBYyxNQUFPLE1BQU0sUUFBUSxDQUFDLENBQUM7QUFDM0YsWUFBSSxZQUFZO0FBQ2hCLG1CQUFXLEtBQUssSUFBSSxXQUFXO0FBQzdCLGdCQUFNLEtBQUssT0FBTyxFQUFFLFVBQVU7QUFDOUIsZ0JBQU0sS0FBSyxTQUFTLEVBQUUsVUFBVTtBQUNoQyxjQUFJLFVBQVU7QUFDZCxjQUFJLElBQUksSUFBSSxJQUFJLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNqQyxjQUFJLE9BQU87QUFBQSxRQUNiO0FBQUEsTUFDRixXQUFXLENBQUMsSUFBSSxpQkFBaUIsSUFBSSxNQUFNLE9BQU8sU0FBUztBQUV6RCxjQUFNLEtBQUssT0FBTyxPQUFPO0FBQ3pCLGNBQU0sS0FBSyxTQUFTLE9BQU87QUFDM0IsY0FBTSxPQUFPLEtBQUssSUFBSSxNQUFNLElBQUksSUFBSTtBQUNwQyxpQkFBUyxJQUFJLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDM0IsY0FBSSxVQUFVO0FBQ2QsY0FBSSxJQUFJLElBQUksSUFBSyxPQUFPLElBQUssR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQzlDLGNBQUksY0FBYyxNQUFNLElBQ3BCLHVCQUF1QixPQUFRLElBQUksY0FBYyxNQUFPLE1BQU0sUUFBUSxDQUFDLENBQUMsTUFDeEU7QUFDSixjQUFJLFlBQVksTUFBTSxJQUFJLE1BQU07QUFDaEMsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUFBLE1BQ0Y7QUFHQSxVQUFJLElBQUksZ0JBQWdCLE1BQU07QUFDNUIsYUFBSyx1QkFBdUIsS0FBSyxLQUFLLE1BQU0sUUFBUSxNQUFNLElBQUk7QUFBQSxNQUNoRTtBQUdBLGlCQUFXLEtBQUssSUFBSSxTQUFTO0FBQzNCLGNBQU0sV0FBVyxFQUFFLE1BQU0sRUFBRTtBQUMzQixjQUFNLEtBQUssT0FBTyxFQUFFLElBQUk7QUFDeEIsY0FBTSxLQUFLLFNBQVMsRUFBRSxJQUFJO0FBQzFCLGNBQU0sTUFBTSxLQUFLLFdBQVcsS0FBSyxJQUFJLE1BQU0sSUFBSSxJQUFJO0FBQ25ELFlBQUksVUFBVTtBQUNkLFlBQUksSUFBSSxJQUFJLElBQUksS0FBSyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ25DLFlBQUksY0FBYyx3QkFBd0IsSUFBSSxZQUFZLElBQUk7QUFDOUQsWUFBSSxZQUFZO0FBQ2hCLFlBQUksT0FBTztBQUFBLE1BQ2I7QUFHQSxZQUFNLFNBQVMsS0FBSyxJQUFJLE1BQU0sSUFBSTtBQUNsQyxZQUFNLGNBQWMsQ0FBQyxJQUFJLGlCQUFpQixJQUFJLE1BQU0sT0FBTyxjQUFjLElBQUksaUJBQWlCO0FBRTlGLGlCQUFXLEtBQUssSUFBSSxXQUFXO0FBQzdCLGNBQU0sS0FBSyxPQUFPLEVBQUUsSUFBSTtBQUN4QixjQUFNLEtBQUssU0FBUyxFQUFFLElBQUk7QUFDMUIsY0FBTSxLQUFLLEtBQUssSUFBSSxLQUFLLEVBQUUsU0FBUyxNQUFNO0FBRzFDLFlBQUksRUFBRSxNQUFNLFNBQVMsR0FBRztBQUN0QixjQUFJLFVBQVU7QUFDZCxtQkFBUyxJQUFJLEdBQUcsSUFBSSxFQUFFLE1BQU0sUUFBUSxLQUFLO0FBQ3ZDLGtCQUFNLEtBQUssT0FBTyxFQUFFLE1BQU0sQ0FBQyxFQUFFLElBQUk7QUFDakMsa0JBQU0sS0FBSyxTQUFTLEVBQUUsTUFBTSxDQUFDLEVBQUUsSUFBSTtBQUNuQyxnQkFBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLElBQUksRUFBRTtBQUFBLGdCQUN6QixLQUFJLE9BQU8sSUFBSSxFQUFFO0FBQUEsVUFDeEI7QUFDQSxjQUFJLGNBQWMsRUFBRTtBQUNwQixjQUFJLGNBQWMsY0FBYyxPQUFPO0FBQ3ZDLGNBQUksWUFBWSxjQUFjLElBQUk7QUFDbEMsY0FBSSxVQUFVO0FBQ2QsY0FBSSxPQUFPO0FBQ1gsY0FBSSxjQUFjO0FBQUEsUUFDcEI7QUFHQSxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksSUFBSSxJQUFJLEtBQUssTUFBTSxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3pDLFlBQUksWUFBWSxFQUFFO0FBQ2xCLFlBQUksY0FBYztBQUNsQixZQUFJLEtBQUs7QUFDVCxZQUFJLGNBQWM7QUFHbEIsWUFBSSxVQUFVO0FBQ2QsWUFBSSxJQUFJLElBQUksSUFBSSxJQUFJLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDbEMsWUFBSSxZQUFZLEVBQUU7QUFDbEIsWUFBSSxLQUFLO0FBQ1QsWUFBSSxjQUFjO0FBQ2xCLFlBQUksWUFBWTtBQUNoQixZQUFJLE9BQU87QUFHWCxZQUFJLFVBQVU7QUFDZCxZQUFJLElBQUksS0FBSyxLQUFLLE1BQU0sS0FBSyxLQUFLLE1BQU0sS0FBSyxNQUFNLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFDakUsWUFBSSxZQUFZO0FBQ2hCLFlBQUksS0FBSztBQUdULFlBQUksYUFBYTtBQUNmLGdCQUFNLEtBQUssRUFBRSxLQUFLO0FBQ2xCLGdCQUFNLEtBQUssRUFBRSxLQUFLO0FBQ2xCLGNBQUksVUFBVTtBQUNkLGNBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsY0FBSSxPQUFPLEtBQUssSUFBSSxLQUFLLEVBQUU7QUFDM0IsY0FBSSxjQUFjO0FBQ2xCLGNBQUksWUFBWTtBQUNoQixjQUFJLE9BQU87QUFBQSxRQUNiO0FBQUEsTUFDRjtBQUdBLFVBQUksSUFBSSxZQUFZLENBQUMsSUFBSSxlQUFlO0FBQ3RDLFlBQUksS0FBSztBQUNULFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVk7QUFDaEIsWUFBSSxTQUFTLHdCQUFtQixPQUFPLE9BQU8sS0FBSyxTQUFTLEVBQUU7QUFDOUQsWUFBSSxRQUFRO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVRLHVCQUNOLEtBQ0EsS0FDQSxNQUNBLFFBQ0EsTUFDQSxNQUNNO0FBQ04sWUFBTSxJQUFJLElBQUk7QUFDZCxZQUFNLEtBQUssT0FBTyxPQUFPO0FBQ3pCLFlBQU0sS0FBSyxTQUFTLE9BQU87QUFDM0IsWUFBTSxPQUFPLEtBQUssSUFBSSxNQUFNLElBQUksSUFBSSxRQUFRLE9BQU8sT0FBTztBQUUxRCxVQUFJLEtBQUs7QUFFVCxZQUFNLFFBQVE7QUFDZCxlQUFTLElBQUksR0FBRyxLQUFLLE9BQU8sS0FBSztBQUMvQixjQUFNLE1BQU8sT0FBTyxRQUFTO0FBQzdCLGNBQU0sTUFBTSxJQUFJLFVBQVUsUUFBUSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQ3JELFlBQUksVUFBVTtBQUNkLGlCQUFTLElBQUksR0FBRyxLQUFLLEdBQUcsS0FBSztBQUMzQixnQkFBTSxNQUFNLE1BQU8sSUFBSSxLQUFLLEtBQU07QUFDbEMsZ0JBQU0sS0FBSyxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUk7QUFDaEMsZ0JBQU0sS0FBSyxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUk7QUFDaEMsY0FBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLElBQUksRUFBRTtBQUFBLGNBQ3pCLEtBQUksT0FBTyxJQUFJLEVBQUU7QUFBQSxRQUN4QjtBQUNBLFlBQUksVUFBVTtBQUNkLFlBQUksWUFBWSx3QkFBd0IsUUFBUSxHQUFHLFFBQVEsQ0FBQyxDQUFDO0FBQzdELFlBQUksS0FBSztBQUNULFlBQUksY0FBYyxNQUFNLFFBQ3BCLHVCQUF1QixPQUFPLEdBQUcsUUFBUSxDQUFDLENBQUMsTUFDM0Msd0JBQXdCLE9BQU8sR0FBRyxRQUFRLENBQUMsQ0FBQztBQUNoRCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxPQUFPO0FBR1gsaUJBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGdCQUFNLE1BQU0sTUFBTyxJQUFJLEtBQUssS0FBTTtBQUNsQyxjQUFJLFVBQVU7QUFDZCxjQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLGNBQUksT0FBTyxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUksS0FBSyxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUksR0FBRztBQUM3RCxjQUFJLGNBQWMsdUJBQXVCLE9BQU8sR0FBRyxRQUFRLENBQUMsQ0FBQztBQUM3RCxjQUFJLFlBQVk7QUFDaEIsY0FBSSxPQUFPO0FBQUEsUUFDYjtBQUFBLE1BQ0Y7QUFHQSxZQUFNLFVBQVU7QUFDaEIsVUFBSSxZQUFZO0FBQ2hCLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxVQUFVLFFBQVEsS0FBSztBQUM3QyxjQUFNLElBQUksSUFBSSxVQUFVLENBQUM7QUFDekIsaUJBQVMsSUFBSSxJQUFJLEdBQUcsSUFBSSxJQUFJLFVBQVUsUUFBUSxLQUFLO0FBQ2pELGdCQUFNLEtBQUssSUFBSSxVQUFVLENBQUM7QUFDMUIsZ0JBQU0sSUFBSSxLQUFLLE1BQU0sRUFBRSxJQUFJLEdBQUcsR0FBRyxFQUFFLElBQUksR0FBRyxDQUFDO0FBQzNDLGNBQUksSUFBSSxTQUFTO0FBQ2Ysa0JBQU0sU0FBUyxJQUFJLElBQUksV0FBVyxPQUFPO0FBQ3pDLGdCQUFJLGNBQWMsdUJBQXVCLE1BQU0sUUFBUSxDQUFDLENBQUM7QUFDekQsZ0JBQUksVUFBVTtBQUNkLGdCQUFJLE9BQU8sT0FBTyxFQUFFLElBQUksTUFBTSxTQUFTLEVBQUUsSUFBSSxJQUFJO0FBQ2pELGdCQUFJLE9BQU8sT0FBTyxHQUFHLElBQUksTUFBTSxTQUFTLEdBQUcsSUFBSSxJQUFJO0FBQ25ELGdCQUFJLE9BQU87QUFBQSxVQUNiO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFFBQVE7QUFBQSxJQUNkO0FBQUEsSUFFUSxtQkFBbUIsS0FBOEI7QUFDdkQsWUFBTSxNQUFNLEtBQUs7QUFDakIsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLElBQUksS0FBSztBQUNmLFlBQU0sT0FBTztBQUNiLFlBQU0sT0FBTztBQUNiLFlBQU0sT0FBTztBQUNiLFlBQU0sT0FBTztBQUNiLFlBQU0sS0FBSyxLQUFLLElBQUksSUFBSSxJQUFJLE9BQU8sSUFBSTtBQUN2QyxZQUFNLEtBQUssS0FBSyxJQUFJLElBQUksSUFBSSxPQUFPLElBQUk7QUFFdkMsVUFBSSxVQUFVLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDeEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksU0FBUyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBR3ZCLFlBQU0sYUFBYSxJQUFJLE1BQU0sZ0JBQWdCO0FBQzdDLFlBQU0sVUFBVSxPQUFPLE1BQU0sSUFBSTtBQUNqQyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLE1BQU0sU0FBUyxJQUFJLE9BQU8sS0FBSyxPQUFPO0FBR25ELFVBQUksS0FBSztBQUNULFVBQUksWUFBWSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3RCLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLE1BQU0sT0FBTztBQUN4QixVQUFJLE9BQU8sT0FBTyxJQUFJLE9BQU87QUFDN0IsVUFBSSxPQUFPO0FBQ1gsVUFBSSxRQUFRO0FBR1osVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZO0FBQ2hCLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsT0FBTyxPQUFPLEdBQUcsT0FBTyxDQUFDO0FBQ3RDLFVBQUksU0FBUyxNQUFNLE9BQU8sR0FBRyxPQUFPLEtBQUssTUFBTSxDQUFDO0FBQ2hELFVBQUksU0FBUyxLQUFLLE9BQU8sR0FBRyxPQUFPLEtBQUssQ0FBQztBQUd6QyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxZQUFZO0FBQ2hCLFVBQUksU0FBUyxvQkFBb0IsT0FBTyxHQUFHLE9BQU8sS0FBSyxDQUFDO0FBR3hELFVBQUksWUFBWSxJQUFJLFdBQVcsWUFBWTtBQUMzQyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLElBQUksV0FBVyx5QkFBb0Isd0JBQW1CLE9BQU8sSUFBSSxJQUFJLENBQUM7QUFHbkYsWUFBTSxPQUFPLElBQUk7QUFDakIsVUFBSSxLQUFLLFNBQVMsRUFBRztBQUVyQixZQUFNLE9BQU8sQ0FBQyxRQUFnQixPQUFRLE9BQU8sS0FBSyxTQUFTLEtBQU07QUFDakUsWUFBTSxPQUFPLENBQUMsUUFBZ0IsT0FBTyxNQUFNLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssR0FBRyxDQUFDLElBQUk7QUFHakYsWUFBTSxPQUFPLElBQUkscUJBQXFCLEdBQUcsTUFBTSxHQUFHLE9BQU8sRUFBRTtBQUMzRCxXQUFLLGFBQWEsR0FBRywyQkFBMkI7QUFDaEQsV0FBSyxhQUFhLE1BQU0sMkJBQTJCO0FBQ25ELFdBQUssYUFBYSxHQUFHLDJCQUEyQjtBQUVoRCxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sS0FBSyxDQUFDLEdBQUcsT0FBTyxFQUFFO0FBQzdCLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxRQUFRLEtBQUs7QUFDcEMsWUFBSSxPQUFPLEtBQUssQ0FBQyxHQUFHLEtBQUssS0FBSyxDQUFDLEVBQUUsS0FBSyxDQUFDO0FBQUEsTUFDekM7QUFDQSxVQUFJLE9BQU8sS0FBSyxLQUFLLFNBQVMsQ0FBQyxHQUFHLE9BQU8sRUFBRTtBQUMzQyxVQUFJLFVBQVU7QUFDZCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxLQUFLO0FBR1QsVUFBSSxVQUFVO0FBQ2QsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLFFBQVEsS0FBSztBQUNwQyxjQUFNLElBQUksS0FBSyxDQUFDO0FBQ2hCLGNBQU0sSUFBSSxLQUFLLEtBQUssQ0FBQyxFQUFFLEtBQUs7QUFDNUIsWUFBSSxNQUFNLEVBQUcsS0FBSSxPQUFPLEdBQUcsQ0FBQztBQUFBLFlBQ3ZCLEtBQUksT0FBTyxHQUFHLENBQUM7QUFBQSxNQUN0QjtBQUNBLFlBQU0sVUFBVSxJQUFJLFdBQVcsSUFBSSxNQUFNO0FBQ3pDLFVBQUksY0FBYyxJQUFJLFdBQVcsWUFBWSxVQUFVLFlBQVk7QUFDbkUsVUFBSSxZQUFZO0FBQ2hCLFVBQUksV0FBVztBQUNmLFVBQUksT0FBTztBQUdYLFlBQU0sUUFBUSxLQUFLLEtBQUssU0FBUyxDQUFDO0FBQ2xDLFlBQU0sUUFBUSxLQUFLLEtBQUssS0FBSyxTQUFTLENBQUMsRUFBRSxLQUFLO0FBQzlDLFVBQUksVUFBVTtBQUNkLFVBQUksSUFBSSxPQUFPLE9BQU8sR0FBRyxHQUFHLEtBQUssS0FBSyxDQUFDO0FBQ3ZDLFVBQUksWUFBWSxVQUFVLFlBQVk7QUFDdEMsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFBQSxJQUNiO0FBQUEsSUFFUSxjQUFjLEtBQThCO0FBQ2xELFlBQU0sTUFBTSxLQUFLO0FBQ2pCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsWUFBTSxJQUFJLEtBQUs7QUFFZixVQUFJLFVBQVUsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUV4QixZQUFNLEtBQUssSUFBSTtBQUNmLFlBQU0sU0FBUyxJQUFJO0FBQ25CLFlBQU0sV0FBVyxLQUFLLElBQUksSUFBSSxNQUFNLEdBQUc7QUFDdkMsWUFBTSxRQUFRLElBQUksY0FBYztBQUdoQyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxTQUFTLEtBQUssSUFBSSxJQUFJLElBQUksSUFBSSxDQUFDO0FBR25DLFVBQUksVUFBVTtBQUNkLFVBQUksT0FBTyxJQUFJLFNBQVMsQ0FBQztBQUN6QixVQUFJLE9BQU8sS0FBSyxJQUFJLElBQUksRUFBRTtBQUMxQixVQUFJLE9BQU8sS0FBSyxJQUFJLElBQUksRUFBRTtBQUMxQixVQUFJLFVBQVU7QUFDZCxVQUFJLFlBQVk7QUFDaEIsVUFBSSxLQUFLO0FBR1QsWUFBTSxLQUFLLEtBQUssS0FBSyxJQUFJLEtBQUssSUFBSTtBQUNsQyxZQUFNLEtBQUssU0FBUyxLQUFLLElBQUksS0FBSyxJQUFJO0FBQ3RDLFlBQU0sS0FBSyxLQUFLLEtBQUssSUFBSSxLQUFLLElBQUk7QUFDbEMsWUFBTSxLQUFLLFNBQVMsS0FBSyxJQUFJLEtBQUssSUFBSTtBQUV0QyxVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU8sSUFBSSxFQUFFO0FBQ2pCLFVBQUksT0FBTyxJQUFJLEVBQUU7QUFDakIsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLFVBQVU7QUFDZCxVQUFJLE9BQU87QUFHWCxVQUFJLFVBQVU7QUFDZCxVQUFJLElBQUksSUFBSSxRQUFRLEdBQUcsR0FBRyxLQUFLLEtBQUssQ0FBQztBQUNyQyxVQUFJLFlBQVk7QUFDaEIsVUFBSSxLQUFLO0FBQ1QsVUFBSSxjQUFjO0FBQ2xCLFVBQUksWUFBWTtBQUNoQixVQUFJLE9BQU87QUFHWCxXQUFLLGFBQWEsS0FBSyxJQUFJLElBQUksV0FBVyxTQUFTLElBQUksY0FBYyxHQUFHO0FBRXhFLFlBQU0sY0FBYyxLQUFLLElBQUksR0FBRyxJQUFJLE1BQU0sdUJBQXVCLE1BQU8sSUFBSSxlQUFlLE1BQU8sR0FBRztBQUNyRyxXQUFLLGFBQWEsS0FBSyxJQUFJLElBQUksV0FBVyxTQUFTLFdBQVc7QUFBQSxJQUNoRTtBQUFBLElBRVEsYUFDTixLQUNBLEdBQ0EsR0FDQSxPQUNBLE9BQ0EsWUFDTTtBQUNOLFlBQU0sT0FBTztBQUNiLFlBQU0sU0FBUyxJQUFJLGFBQWE7QUFHaEMsVUFBSSxZQUFZO0FBQ2hCLFVBQUksVUFBVTtBQUNkLFVBQUksVUFBVSxJQUFJLElBQUksSUFBSSxTQUFTLEdBQUcsSUFBSSxRQUFRLENBQUM7QUFDbkQsVUFBSSxLQUFLO0FBR1QsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPLElBQUksT0FBTyxLQUFLLElBQUksQ0FBQztBQUNoQyxVQUFJLE9BQU8sSUFBSSxPQUFPLEtBQUssSUFBSSxDQUFDO0FBQ2hDLFVBQUksY0FBYztBQUNsQixVQUFJLFlBQVk7QUFDaEIsVUFBSSxVQUFVO0FBQ2QsVUFBSSxPQUFPO0FBR1gsVUFBSSxPQUFPO0FBQ1gsVUFBSSxZQUFZO0FBQ2hCLFVBQUksWUFBWTtBQUNoQixVQUFJLFNBQVMsT0FBTyxHQUFHLElBQUksRUFBRTtBQUFBLElBQy9CO0FBQUEsSUFFQSwyQkFBMkIsU0FBaUIsU0FBa0Q7QUFDNUYsWUFBTSxPQUFPLEtBQUssVUFBVSxzQkFBc0I7QUFDbEQsWUFBTSxLQUFLLFVBQVUsS0FBSztBQUMxQixZQUFNLEtBQUssVUFBVSxLQUFLO0FBQzFCLFlBQU0sT0FBTztBQUNiLFlBQU0sU0FBUztBQUNmLFlBQU0sWUFBWTtBQUNsQixZQUFNLE9BQU8sS0FBSyxJQUFJLElBQUksS0FBSyxRQUFRLE9BQU8sQ0FBQztBQUMvQyxZQUFNLE9BQU8sS0FBSyxJQUFJLElBQUksS0FBSyxTQUFTLFNBQVMsU0FBUztBQUMxRCxZQUFNLE1BQU0sS0FBSyxRQUFRO0FBQ3pCLFlBQU0sTUFBTSxLQUFLLFVBQVU7QUFDM0IsVUFBSSxLQUFLLEtBQUssS0FBSyxLQUFLLEtBQUssS0FBSyxLQUFLLEVBQUcsUUFBTztBQUNqRCxhQUFPLEVBQUUsR0FBRyxJQUFJLEdBQUcsR0FBRztBQUFBLElBQ3hCO0FBQUEsRUFDRjs7O0FDN2dCTyxNQUFNLHdCQUFvQztBQUFBLElBQy9DLElBQUk7QUFBQSxJQUNKLEtBQUs7QUFBQSxJQUNMLE9BQU87QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLGdCQUFnQjtBQUFBLElBQ2hCLGVBQWU7QUFBQSxFQUNqQjtBQUVPLE1BQU0sd0JBQW9DO0FBQUEsSUFDL0MsSUFBSTtBQUFBLElBQ0osS0FBSztBQUFBLElBQ0wsT0FBTztBQUFBLElBQ1AsTUFBTTtBQUFBLElBQ04sZ0JBQWdCO0FBQUEsSUFDaEIsZUFBZTtBQUFBLEVBQ2pCO0FBRU8sTUFBTSxTQUF3QjtBQUFBLElBQ25DO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixnQkFBZ0I7QUFBQSxNQUNoQixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixzQkFBc0I7QUFBQSxNQUN0QixjQUFjO0FBQUEsTUFDZCxjQUFjO0FBQUEsTUFDZCxjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsUUFDWCxJQUFJO0FBQUEsUUFDSixLQUFLO0FBQUEsUUFDTCxPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixnQkFBZ0I7QUFBQSxRQUNoQixlQUFlO0FBQUEsTUFDakI7QUFBQSxNQUNBLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxNQUNmLGdCQUFnQjtBQUFBLE1BQ2hCLGVBQWU7QUFBQSxJQUNqQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLGdCQUFnQjtBQUFBLE1BQ2hCLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLGVBQWU7QUFBQSxNQUNmLHNCQUFzQjtBQUFBLE1BQ3RCLGNBQWM7QUFBQSxNQUNkLGNBQWM7QUFBQSxNQUNkLGNBQWM7QUFBQSxNQUNkLGFBQWE7QUFBQSxRQUNYLElBQUk7QUFBQSxRQUNKLEtBQUs7QUFBQSxRQUNMLE9BQU87QUFBQSxRQUNQLE1BQU07QUFBQSxRQUNOLGdCQUFnQjtBQUFBLFFBQ2hCLGVBQWU7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsZUFBZTtBQUFBLE1BQ2YsZ0JBQWdCO0FBQUEsTUFDaEIsZUFBZTtBQUFBLElBQ2pCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsZ0JBQWdCO0FBQUEsTUFDaEIsZUFBZTtBQUFBLE1BQ2YsWUFBWTtBQUFBLE1BQ1osWUFBWTtBQUFBLE1BQ1osZUFBZTtBQUFBLE1BQ2Ysc0JBQXNCO0FBQUEsTUFDdEIsY0FBYztBQUFBLE1BQ2QsY0FBYztBQUFBLE1BQ2QsY0FBYztBQUFBLE1BQ2QsYUFBYTtBQUFBLFFBQ1gsSUFBSTtBQUFBLFFBQ0osS0FBSztBQUFBLFFBQ0wsT0FBTztBQUFBLFFBQ1AsTUFBTTtBQUFBLFFBQ04sZ0JBQWdCO0FBQUEsUUFDaEIsZUFBZTtBQUFBLE1BQ2pCO0FBQUEsTUFDQSxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsTUFDZixnQkFBZ0I7QUFBQSxNQUNoQixlQUFlO0FBQUEsSUFDakI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixnQkFBZ0I7QUFBQSxNQUNoQixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixzQkFBc0I7QUFBQSxNQUN0QixjQUFjO0FBQUEsTUFDZCxjQUFjO0FBQUEsTUFDZCxjQUFjO0FBQUEsTUFDZCxhQUFhO0FBQUEsUUFDWCxJQUFJO0FBQUEsUUFDSixLQUFLO0FBQUEsUUFDTCxPQUFPO0FBQUEsUUFDUCxNQUFNO0FBQUEsUUFDTixnQkFBZ0I7QUFBQSxRQUNoQixlQUFlO0FBQUEsTUFDakI7QUFBQSxNQUNBLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLGVBQWU7QUFBQSxNQUNmLGdCQUFnQjtBQUFBLE1BQ2hCLGVBQWU7QUFBQSxJQUNqQjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLFdBQTJCO0FBQUEsSUFDdEM7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsTUFBTTtBQUFBLE1BQ04sWUFBWTtBQUFBLElBQ2Q7QUFBQSxFQUNGOzs7QUN0SkEsTUFBTSxTQUF1QztBQUFBLElBQzNDLE9BQU87QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLEtBQUs7QUFBQSxJQUNMLFVBQVU7QUFBQSxJQUNWLE1BQU07QUFBQSxFQUNSO0FBU08sTUFBTSxvQkFBTixNQUF3QjtBQUFBLElBQzdCLFlBQXdCLENBQUM7QUFBQSxJQUN6QixVQUF5QixDQUFDO0FBQUEsSUFDMUIsaUJBQWtDLENBQUM7QUFBQSxJQUNuQyxRQUFxQixPQUFPLENBQUM7QUFBQSxJQUM3QixlQUFlO0FBQUE7QUFBQSxJQUNmLHVCQUF1QjtBQUFBLElBQ3ZCLHdCQUF3QjtBQUFBLElBRXhCLGVBQWU7QUFBQTtBQUFBLElBQ2YsY0FBYztBQUFBO0FBQUEsSUFDZCxXQUFXO0FBQUEsSUFDWCxVQUFVO0FBQUEsSUFDVixZQUFZO0FBQUE7QUFBQSxJQUNaLGdCQUFnQjtBQUFBO0FBQUEsSUFDaEIsY0FBYztBQUFBO0FBQUEsSUFDZCxlQUFlO0FBQUEsSUFDZixVQUFVO0FBQUEsSUFDVixnQkFBZ0I7QUFBQSxJQUVSLGNBQWM7QUFBQSxJQUNkLG1CQUFtQjtBQUFBLElBQ25CO0FBQUEsSUFFUixZQUFZLFlBQTBCLENBQUMsR0FBRztBQUN4QyxXQUFLLFlBQVk7QUFDakIsV0FBSyxVQUFVLE9BQU8sQ0FBQyxHQUFHLElBQUk7QUFBQSxJQUNoQztBQUFBLElBRUEsVUFBVSxPQUFvQixjQUFjLE9BQWE7QUFDdkQsV0FBSyxRQUFRO0FBQ2IsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssWUFBWTtBQUNqQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFdBQVc7QUFDaEIsV0FBSyxVQUFVO0FBQ2YsV0FBSyxVQUFVLENBQUM7QUFDaEIsV0FBSyxlQUFlLE1BQU07QUFDMUIsV0FBSyxjQUFjLE1BQU07QUFDekIsV0FBSyxlQUFlLE1BQU0sT0FBTyxhQUFhLElBQUk7QUFDbEQsV0FBSyx1QkFBdUI7QUFDNUIsV0FBSyx3QkFBd0I7QUFFN0IsV0FBSyx1QkFBdUI7QUFDNUIsV0FBSyxVQUFVLEtBQUssZUFBZTtBQUNuQyxXQUFLLGlCQUFpQixDQUFDO0FBQ3ZCLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGFBQUssZUFBZSxLQUFLLEVBQUUsT0FBTyxLQUFLLFNBQVMsVUFBVSxNQUFNLENBQUM7QUFBQSxNQUNuRTtBQUFBLElBQ0Y7QUFBQSxJQUVBLHlCQUErQjtBQUM3QixVQUFJLEtBQUssTUFBTSxPQUFPLFdBQVk7QUFDbEMsV0FBSyxlQUFlO0FBQ3BCLFdBQUssV0FBVztBQUNoQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFVBQVUsS0FBSyxlQUFlO0FBQUEsSUFDckM7QUFBQSxJQUVBLDJCQUFpQztBQUMvQixVQUFJLEtBQUssTUFBTSxPQUFPLFdBQVk7QUFDbEMsV0FBSyxlQUFlO0FBQUEsSUFDdEI7QUFBQSxJQUVBLHVCQUE2QjtBQUMzQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxZQUFZO0FBQ2pCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssV0FBVztBQUNoQixXQUFLLGVBQWUsS0FBSyxNQUFNO0FBQy9CLFdBQUssY0FBYyxLQUFLLE1BQU07QUFDOUIsVUFBSSxLQUFLLE1BQU0sT0FBTyxjQUFjLEtBQUssZ0JBQWdCLEdBQUc7QUFDMUQsYUFBSyxtQkFBbUI7QUFBQSxNQUMxQixPQUFPO0FBQ0wsYUFBSyx1QkFBdUI7QUFBQSxNQUM5QjtBQUNBLFdBQUssVUFBVSxLQUFLLGVBQWU7QUFBQSxJQUNyQztBQUFBLElBRUEsb0JBQTZCO0FBQzNCLFdBQUssV0FBVyxDQUFDLEtBQUs7QUFDdEIsaUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFDOUIsVUFBRSxLQUFLLENBQUMsRUFBRTtBQUNWLFVBQUUsS0FBSyxDQUFDLEVBQUU7QUFBQSxNQUNaO0FBQ0EsVUFDRSxDQUFDLEtBQUssaUJBQ04sS0FBSyxNQUFNLE9BQU8sY0FDbEIsS0FBSyxpQkFBaUIsS0FDdEIsQ0FBQyxLQUFLLHVCQUNOO0FBQ0EsYUFBSyx3QkFBd0I7QUFDN0IsYUFBSyx1QkFBdUI7QUFBQSxNQUM5QjtBQUNBLGFBQU8sS0FBSztBQUFBLElBQ2Q7QUFBQSxJQUVBLGtCQUFrQixJQUFZLElBQWtCO0FBQzlDLFdBQUssUUFBUSxLQUFLLEVBQUUsR0FBRyxJQUFJLEdBQUcsSUFBSSxLQUFLLEdBQUcsUUFBUSxLQUFLLENBQUM7QUFDeEQsWUFBTSxTQUFTO0FBQ2YsaUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFDOUIsY0FBTSxLQUFLLEVBQUUsSUFBSTtBQUNqQixjQUFNLEtBQUssRUFBRSxJQUFJO0FBQ2pCLGNBQU0sT0FBTyxLQUFLLE1BQU0sSUFBSSxFQUFFO0FBQzlCLFlBQUksT0FBTyxPQUFRO0FBQ25CLGNBQU0sVUFBVSxJQUFJLE9BQU87QUFHM0IsWUFBSSxLQUFLLE1BQU0sT0FBTyxPQUFPO0FBQzNCLGdCQUFNLFVBQVUsRUFBRSxTQUFTLFVBQVUsT0FBTztBQUM1QyxZQUFFLE9BQU8sVUFBVSxFQUFFLEtBQUssTUFBTTtBQUNoQyxZQUFFLE1BQU07QUFDUixZQUFFLE1BQU07QUFBQSxRQUNWLFdBQVcsS0FBSyxNQUFNLE9BQU8sU0FBUyxLQUFLLE1BQU0sT0FBTyxZQUFZO0FBQ2xFLFlBQUUsT0FBTyxFQUFFLFVBQVUsRUFBRSxLQUFLLE1BQU07QUFDbEMsWUFBRSxPQUFPLEVBQUUsVUFBVSxFQUFFLEtBQUssTUFBTTtBQUNsQyxZQUFFLE1BQU07QUFDUixZQUFFLE1BQU07QUFBQSxRQUNWLFdBQVcsS0FBSyxNQUFNLE9BQU8sU0FBUztBQUNwQyxZQUFFLE9BQU8sTUFBTSxFQUFFLEtBQUssTUFBTTtBQUM1QixZQUFFLE9BQU8sTUFBTSxFQUFFLEtBQUssTUFBTTtBQUM1QixZQUFFLE1BQU07QUFDUixZQUFFLE1BQU07QUFBQSxRQUNWO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVBLEtBQUssSUFBa0I7QUFDckIsWUFBTSxZQUFZLEtBQUssSUFBSSxJQUFJLElBQUk7QUFDbkMsV0FBSyxXQUFXO0FBR2hCLGVBQVMsSUFBSSxLQUFLLFFBQVEsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ2pELGFBQUssUUFBUSxDQUFDLEVBQUUsT0FBTztBQUN2QixZQUFJLEtBQUssUUFBUSxDQUFDLEVBQUUsT0FBTyxLQUFLLFFBQVEsQ0FBQyxFQUFFLFFBQVE7QUFDakQsZUFBSyxRQUFRLE9BQU8sR0FBRyxDQUFDO0FBQUEsUUFDMUI7QUFBQSxNQUNGO0FBR0EsVUFDRSxDQUFDLEtBQUssaUJBQ04sS0FBSyxNQUFNLE9BQU8sY0FDbEIsS0FBSyxpQkFBaUIsS0FDdEIsS0FBSyx5QkFDTCxLQUFLLHVCQUF1QixHQUM1QjtBQUNBLGFBQUssd0JBQXdCO0FBQzdCLFlBQUksS0FBSyx3QkFBd0IsR0FBRztBQUNsQyxlQUFLLHVCQUF1QjtBQUM1QixlQUFLLFVBQVUsd0JBQXdCLENBQUM7QUFBQSxRQUMxQztBQUFBLE1BQ0Y7QUFFQSxZQUFNLGNBQ0osQ0FBQyxLQUFLLGlCQUNOLEtBQUssTUFBTSxPQUFPLGNBQ2xCLEtBQUssaUJBQWlCO0FBRXhCLFlBQU0sY0FBYyxLQUFLLGdCQUNyQixPQUNBLE9BQVEsS0FBSyxlQUFlLE1BQU87QUFDdkMsWUFBTSxjQUFjLEtBQUssZ0JBQWdCLE9BQU8sS0FBSyxjQUFjO0FBQ25FLFlBQU0sUUFBUSxlQUFlLEtBQUssZ0JBQzlCLE9BQ0EsS0FBSyxNQUFNLHdCQUF3QixPQUFPLFFBQVEsS0FBSyxlQUFlO0FBRzFFLFlBQU0sYUFBYSxjQUFjLFFBQVEsSUFBSSxLQUFLLGVBQWUsT0FBTztBQUN4RSxZQUFNLGFBQWEsS0FBSyxNQUFNLHVCQUF1QixPQUFRLEtBQUssZUFBZSxNQUFPO0FBQ3hGLFlBQU0sYUFBYSxjQUNmLElBQ0EsS0FBSyxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksYUFBYSxjQUFjLEdBQUcsQ0FBQztBQUM3RCxXQUFLLGdCQUFnQixhQUFhLEtBQUssZUFBZSxLQUFLLElBQUksR0FBRyxZQUFZLENBQUM7QUFHL0UsaUJBQVcsS0FBSyxLQUFLLFdBQVc7QUFFOUIsWUFBSSxLQUFLLFVBQVUsR0FBRztBQUNwQixZQUFFLE1BQU0sS0FBSyxFQUFFLEdBQUcsRUFBRSxHQUFHLEdBQUcsRUFBRSxFQUFFLENBQUM7QUFDL0IsY0FBSSxFQUFFLE1BQU0sVUFBVSxjQUFjLEtBQUssSUFBSTtBQUMzQyxjQUFFLE1BQU0sTUFBTTtBQUFBLFVBQ2hCO0FBQUEsUUFDRjtBQUVBLFlBQUksQ0FBQyxlQUFlLENBQUMsS0FBSyxlQUFlO0FBRXZDLGdCQUFNLFNBQVMsUUFBUTtBQUN2QixZQUFFLE9BQU8sS0FBSyxPQUFPLElBQUksT0FBTyxTQUFTLFlBQVk7QUFDckQsWUFBRSxPQUFPLEtBQUssT0FBTyxJQUFJLE9BQU8sU0FBUyxZQUFZO0FBR3JELGNBQUksS0FBSyxNQUFNLE9BQU8sWUFBWTtBQUNoQyxrQkFBTSxPQUFPLGNBQWM7QUFDM0IsY0FBRSxPQUFPLEVBQUUsVUFBVSxFQUFFLEtBQUssT0FBTztBQUNuQyxjQUFFLE9BQU8sRUFBRSxVQUFVLEVBQUUsS0FBSyxPQUFPO0FBQUEsVUFDckMsV0FBVyxLQUFLLE1BQU0sT0FBTyxPQUFPO0FBRWxDLGtCQUFNLFFBQVEsRUFBRSxTQUFTLFVBQVUsT0FBTztBQUMxQyxrQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBRSxPQUFPLFFBQVEsRUFBRSxLQUFLLFdBQVc7QUFFbkMsa0JBQU0sWUFBWSxNQUFNLEVBQUUsTUFBTSxJQUFJLGVBQWUsT0FBTztBQUMxRCxjQUFFLE1BQU07QUFBQSxVQUNWLFdBQVcsS0FBSyxNQUFNLE9BQU8sT0FBTztBQUNsQyxrQkFBTSxjQUFjLGNBQWM7QUFDbEMsY0FBRSxPQUFPLEVBQUUsVUFBVSxFQUFFLEtBQUssY0FBYztBQUMxQyxjQUFFLE9BQU8sRUFBRSxVQUFVLEVBQUUsS0FBSyxjQUFjO0FBQUEsVUFDNUMsV0FBVyxLQUFLLE1BQU0sT0FBTyxTQUFTO0FBQ3BDLGtCQUFNLEtBQUssTUFBTSxFQUFFO0FBQ25CLGtCQUFNLEtBQUssTUFBTSxFQUFFO0FBQ25CLGtCQUFNLE9BQU8sS0FBSyxJQUFJLE1BQU0sS0FBSyxNQUFNLElBQUksRUFBRSxDQUFDO0FBRTlDLGtCQUFNLGNBQWMsT0FBUSxLQUFLLGVBQWUsTUFBTyxRQUFRLEtBQUssTUFBTTtBQUMxRSxjQUFFLE1BQU8sS0FBSyxPQUFRLGFBQWE7QUFDbkMsY0FBRSxNQUFPLEtBQUssT0FBUSxhQUFhO0FBRW5DLGtCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFFLE1BQU0sS0FBSyxXQUFXO0FBQ3hCLGNBQUUsTUFBTSxLQUFLLFdBQVc7QUFFeEIsY0FBRSxNQUFPLENBQUMsS0FBSyxPQUFRLGNBQWMsT0FBTztBQUM1QyxjQUFFLE1BQU8sS0FBSyxPQUFRLGNBQWMsT0FBTztBQUFBLFVBQzdDO0FBR0EsZ0JBQU0sY0FBYyxPQUFPLGNBQWM7QUFDekMsZ0JBQU0sV0FBVyxLQUFLLE1BQU0sRUFBRSxJQUFJLEVBQUUsRUFBRTtBQUN0QyxjQUFJLFdBQVcsTUFBUTtBQUNyQixrQkFBTSxXQUFXLE1BQU0sY0FBYztBQUNyQyxrQkFBTSxVQUFVLFlBQVksY0FBYyxZQUFZLEtBQUssSUFBSSxHQUFHLFlBQVksUUFBUTtBQUV0RixrQkFBTSxZQUFZLGNBQWMsUUFBUSxLQUFLLGVBQWUsS0FBSyxPQUFPO0FBQ3hFLGtCQUFNLFFBQVMsVUFBVSxXQUFZO0FBQ3JDLGNBQUUsTUFBTTtBQUNSLGNBQUUsTUFBTTtBQUFBLFVBQ1Y7QUFBQSxRQUNGO0FBR0EsY0FBTSxRQUFRLEVBQUU7QUFDaEIsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFHZCxZQUFJLENBQUMsS0FBSyxpQkFBaUIsS0FBSyxNQUFNLE9BQU8sU0FBUyxjQUFjLE1BQU07QUFDeEUsZ0JBQU0sZUFBZTtBQUVyQixjQUFJLEVBQUUsU0FBUyxXQUFXLFNBQVMsT0FBTyxFQUFFLElBQUksTUFBTSxFQUFFLFFBQVE7QUFDOUQsZ0JBQUksS0FBSyxPQUFPLElBQUksZUFBZSxNQUFNO0FBQ3ZDLGdCQUFFLElBQUksTUFBTSxFQUFFO0FBQ2QsZ0JBQUUsS0FBSyxDQUFDLEtBQUssSUFBSSxFQUFFLEVBQUUsSUFBSTtBQUFBLFlBQzNCO0FBQUEsVUFDRjtBQUVBLGNBQUksRUFBRSxTQUFTLFVBQVUsU0FBUyxPQUFPLEVBQUUsSUFBSSxNQUFNLEVBQUUsUUFBUTtBQUM3RCxnQkFBSSxLQUFLLE9BQU8sSUFBSSxlQUFlLE1BQU07QUFDdkMsZ0JBQUUsSUFBSSxNQUFNLEVBQUU7QUFDZCxnQkFBRSxLQUFLLEtBQUssSUFBSSxFQUFFLEVBQUUsSUFBSTtBQUFBLFlBQzFCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFHQSxjQUFNLE1BQU0sRUFBRSxTQUFTO0FBQ3ZCLFlBQUksVUFBVTtBQUNkLFlBQUksRUFBRSxJQUFJLEtBQUs7QUFDYixZQUFFLElBQUk7QUFDTixZQUFFLEtBQUssS0FBSyxJQUFJLEVBQUUsRUFBRTtBQUNwQixvQkFBVTtBQUFBLFFBQ1osV0FBVyxFQUFFLElBQUksSUFBSSxLQUFLO0FBQ3hCLFlBQUUsSUFBSSxJQUFJO0FBQ1YsWUFBRSxLQUFLLENBQUMsS0FBSyxJQUFJLEVBQUUsRUFBRTtBQUNyQixvQkFBVTtBQUFBLFFBQ1o7QUFDQSxZQUFJLEVBQUUsSUFBSSxLQUFLO0FBQ2IsWUFBRSxJQUFJO0FBQ04sWUFBRSxLQUFLLEtBQUssSUFBSSxFQUFFLEVBQUU7QUFDcEIsb0JBQVU7QUFBQSxRQUNaLFdBQVcsRUFBRSxJQUFJLElBQUksS0FBSztBQUN4QixZQUFFLElBQUksSUFBSTtBQUNWLFlBQUUsS0FBSyxDQUFDLEtBQUssSUFBSSxFQUFFLEVBQUU7QUFDckIsb0JBQVU7QUFBQSxRQUNaO0FBQ0EsWUFBSSxXQUFXLENBQUMsS0FBSyxlQUFlO0FBQ2xDLGVBQUssVUFBVSxXQUFXLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxFQUFFLElBQUksRUFBRSxFQUFFLElBQUksR0FBRyxDQUFDO0FBQUEsUUFDckU7QUFBQSxNQUNGO0FBR0EsWUFBTSxJQUFJLEtBQUssVUFBVTtBQUN6QixlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLElBQUksS0FBSyxVQUFVLENBQUM7QUFDMUIsaUJBQVMsSUFBSSxJQUFJLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDOUIsZ0JBQU0sSUFBSSxLQUFLLFVBQVUsQ0FBQztBQUMxQixnQkFBTSxLQUFLLEVBQUUsSUFBSSxFQUFFO0FBQ25CLGdCQUFNLEtBQUssRUFBRSxJQUFJLEVBQUU7QUFDbkIsZ0JBQU0sVUFBVSxFQUFFLFNBQVMsRUFBRSxTQUFTO0FBQ3RDLGdCQUFNLFNBQVMsS0FBSyxLQUFLLEtBQUs7QUFDOUIsY0FBSSxTQUFTLFFBQVksU0FBUyxVQUFVLFNBQVM7QUFDbkQsa0JBQU0sT0FBTyxLQUFLLEtBQUssTUFBTTtBQUM3QixrQkFBTSxLQUFLLEtBQUs7QUFDaEIsa0JBQU0sS0FBSyxLQUFLO0FBQ2hCLGtCQUFNLFdBQVcsVUFBVSxRQUFRO0FBQ25DLGNBQUUsS0FBSyxLQUFLO0FBQ1osY0FBRSxLQUFLLEtBQUs7QUFDWixjQUFFLEtBQUssS0FBSztBQUNaLGNBQUUsS0FBSyxLQUFLO0FBRVosa0JBQU0sTUFBTSxFQUFFLEtBQUssRUFBRTtBQUNyQixrQkFBTSxNQUFNLEVBQUUsS0FBSyxFQUFFO0FBQ3JCLGtCQUFNLGlCQUFpQixNQUFNLEtBQUssTUFBTTtBQUN4QyxnQkFBSSxpQkFBaUIsR0FBRztBQUN0QixvQkFBTSxVQUFVLENBQUM7QUFDakIsZ0JBQUUsTUFBTSxVQUFVO0FBQ2xCLGdCQUFFLE1BQU0sVUFBVTtBQUNsQixnQkFBRSxNQUFNLFVBQVU7QUFDbEIsZ0JBQUUsTUFBTSxVQUFVO0FBQ2xCLGtCQUFJLENBQUMsS0FBSyxpQkFBaUIsS0FBSyxJQUFJLGNBQWMsSUFBSSxNQUFNO0FBQzFELHFCQUFLLFVBQVUsV0FBVyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksY0FBYyxJQUFJLEdBQUcsQ0FBQztBQUFBLGNBQ3ZFO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFlBQU0sYUFBYSxLQUFLLGVBQWU7QUFDdkMsV0FBSyxZQUFZLGFBQWEsS0FBSyxXQUFXLEtBQUssSUFBSSxHQUFHLFlBQVksR0FBRztBQUd6RSxXQUFLLGVBQWU7QUFDcEIsVUFBSSxLQUFLLGVBQWUsT0FBTztBQUM3QixhQUFLLGNBQWM7QUFDbkIsYUFBSyxlQUFlLEtBQUssRUFBRSxPQUFPLEtBQUssU0FBUyxVQUFVLEtBQUssU0FBUyxDQUFDO0FBQ3pFLFlBQUksS0FBSyxlQUFlLFNBQVMsS0FBSztBQUNwQyxlQUFLLGVBQWUsTUFBTTtBQUFBLFFBQzVCO0FBQUEsTUFDRjtBQUdBLFlBQU0sV0FDSixDQUFDLEtBQUssaUJBQ04sQ0FBQyxLQUFLLGlCQUNMLEtBQUssTUFBTSxPQUFPLGNBQWMsS0FBSyxpQkFBaUI7QUFFekQsVUFBSSxVQUFVO0FBQ1osWUFBSSxLQUFLLFdBQVcsS0FBSyxNQUFNLGVBQWU7QUFDNUMsZUFBSyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssWUFBWSxZQUFZLEtBQUssTUFBTSxZQUFZO0FBQ2pGLGNBQUksQ0FBQyxLQUFLLG9CQUFvQixLQUFLLFlBQVksS0FBSztBQUNsRCxpQkFBSyxtQkFBbUI7QUFDeEIsaUJBQUssVUFBVSxlQUFlO0FBQUEsVUFDaEM7QUFDQSxjQUFJLEtBQUssYUFBYSxLQUFLLENBQUMsS0FBSyxjQUFjO0FBQzdDLGlCQUFLLGVBQWU7QUFDcEIsa0JBQU0sUUFBUSxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sZ0JBQWdCLEtBQUssV0FBVyxDQUFDO0FBQzVFLGlCQUFLLFVBQVUsZUFBZSxLQUFLLE9BQU8sS0FBSyxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsVUFDaEU7QUFBQSxRQUNGLE9BQU87QUFDTCxlQUFLLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxZQUFZLFlBQVksSUFBSTtBQUM5RCxjQUFJLEtBQUssYUFBYSxNQUFNO0FBQzFCLGlCQUFLLG1CQUFtQjtBQUFBLFVBQzFCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxZQUFNLGNBQWMsS0FBSyxlQUNyQixJQUNBLFdBQ0EsS0FBSyxJQUFJLEtBQUssV0FBVyxLQUFLLFVBQVUsS0FBSyxNQUFNLGdCQUFnQixJQUFJLE9BQU8sQ0FBQyxJQUMvRSxLQUFLLGdCQUNMLE9BQU8sT0FBTyxLQUFLLElBQUksS0FBSyxVQUFVLEdBQUcsSUFDekM7QUFDSixXQUFLLGtCQUFrQixjQUFjLEtBQUssaUJBQWlCLEtBQUssSUFBSSxHQUFHLFlBQVksQ0FBQztBQUFBLElBQ3RGO0FBQUEsSUFFUSxpQkFBeUI7QUFDL0IsVUFBSSxLQUFLLFVBQVUsV0FBVyxFQUFHLFFBQU87QUFDeEMsVUFBSSxLQUFLLGVBQWU7QUFDdEIsZUFBTyxLQUFLLEtBQUssSUFBSSxLQUFLLFVBQVUsR0FBRyxJQUFJO0FBQUEsTUFDN0M7QUFFQSxVQUFJLEtBQUssTUFBTSxPQUFPLGNBQWMsS0FBSyxpQkFBaUIsR0FBRztBQUMzRCxlQUFPO0FBQUEsTUFDVDtBQUVBLFlBQU0sV0FDSixLQUFLLFVBQVUsT0FBTyxDQUFDLEtBQUssTUFBTSxNQUFNLEtBQUssTUFBTSxFQUFFLElBQUksRUFBRSxFQUFFLEdBQUcsQ0FBQyxJQUNqRSxLQUFLLFVBQVU7QUFDakIsWUFBTSxjQUFjLEtBQUssSUFBSSxHQUFHLFdBQVcsSUFBSTtBQUUvQyxVQUFJLEtBQUssTUFBTSxPQUFPLE9BQU87QUFDM0IsWUFBSSxZQUFZO0FBQ2hCLG1CQUFXLEtBQUssS0FBSyxXQUFXO0FBQzlCLGNBQUksRUFBRSxTQUFTLFdBQVcsRUFBRSxJQUFJLEtBQU07QUFDdEMsY0FBSSxFQUFFLFNBQVMsVUFBVSxFQUFFLElBQUksS0FBTTtBQUFBLFFBQ3ZDO0FBQ0EsY0FBTSxXQUFXLGFBQWEsS0FBSyxVQUFVLFNBQVM7QUFDdEQsZUFBTyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksR0FBRyxRQUFRLElBQUksT0FBTyxjQUFjLFFBQVEsRUFBRSxDQUFDO0FBQUEsTUFDM0Y7QUFFQSxVQUFJLEtBQUssTUFBTSxPQUFPLFNBQVMsS0FBSyxNQUFNLE9BQU8sWUFBWTtBQUMzRCxZQUFJLFdBQVc7QUFDZixtQkFBVyxLQUFLLEtBQUssV0FBVztBQUM5QixzQkFBWSxLQUFLLE1BQU0sRUFBRSxJQUFJLEVBQUUsU0FBUyxFQUFFLElBQUksRUFBRSxPQUFPO0FBQUEsUUFDekQ7QUFDQSxjQUFNLFNBQVMsV0FBVyxLQUFLLFVBQVU7QUFDekMsY0FBTSxjQUFjLEtBQUssSUFBSSxHQUFHLFNBQVMsSUFBSTtBQUM3QyxlQUFPLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLGNBQWMsT0FBTyxjQUFjLFFBQVEsRUFBRSxDQUFDO0FBQUEsTUFDakY7QUFFQSxVQUFJLEtBQUssTUFBTSxPQUFPLFNBQVM7QUFDN0IsWUFBSSxZQUFZO0FBQ2hCLG1CQUFXLEtBQUssS0FBSyxXQUFXO0FBQzlCLHVCQUFhLEtBQUssTUFBTSxFQUFFLElBQUksS0FBSyxFQUFFLElBQUksR0FBRztBQUFBLFFBQzlDO0FBQ0EsY0FBTSxVQUFVLFlBQVksS0FBSyxVQUFVO0FBQzNDLGNBQU0sYUFBYSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksSUFBSSxVQUFVLFFBQVEsSUFBSSxDQUFDO0FBQ25FLGVBQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEtBQUssYUFBYSxPQUFPLGNBQWMsUUFBUSxFQUFFLENBQUM7QUFBQSxNQUNoRjtBQUVBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSx5QkFBK0I7QUFDckMsV0FBSyxZQUFZLENBQUM7QUFDbEIsVUFBSSxLQUFLLGVBQWU7QUFDdEIsY0FBTSxRQUF3QixDQUFDLFNBQVMsUUFBUSxPQUFPLFVBQVU7QUFDakUsaUJBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGdCQUFNLE9BQU8sTUFBTSxJQUFJLE1BQU0sTUFBTTtBQUNuQyxnQkFBTSxRQUFTLElBQUksS0FBTSxLQUFLLEtBQUs7QUFDbkMsZUFBSyxVQUFVO0FBQUEsWUFDYixLQUFLO0FBQUEsY0FDSDtBQUFBLGNBQ0EsT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLGNBQ3ZCLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxjQUN2QixLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsY0FDbEIsS0FBSyxJQUFJLEtBQUssSUFBSTtBQUFBLGNBQ2xCO0FBQUEsY0FDQTtBQUFBLGNBQ0EsTUFBTSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsY0FDeEIsTUFBTSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsWUFDMUI7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUNBO0FBQUEsTUFDRjtBQUVBLFlBQU0sS0FBYyxLQUFLLE1BQU07QUFFL0IsVUFBSSxPQUFPLFlBQVk7QUFFckIsYUFBSyxVQUFVO0FBQUEsVUFDYixLQUFLLGFBQWEsR0FBRyxNQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sU0FBUyxNQUFNLEdBQUc7QUFBQSxVQUN0RSxLQUFLLGFBQWEsR0FBRyxNQUFNLE1BQU0sTUFBTyxNQUFNLE9BQU8sUUFBUSxLQUFLLEdBQUc7QUFBQSxVQUNyRSxLQUFLLGFBQWEsR0FBRyxLQUFNLE1BQU0sTUFBTSxPQUFPLE9BQU8sWUFBWSxNQUFNLEdBQUc7QUFBQSxRQUM1RTtBQUNBO0FBQUEsTUFDRjtBQUVBLFVBQUksT0FBTyxPQUFPO0FBRWhCLGlCQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixnQkFBTSxPQUFxQixJQUFJLEtBQUssVUFBVTtBQUM5QyxnQkFBTSxNQUFNLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUN0QyxnQkFBTSxNQUFNLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFDbkMsZUFBSyxVQUFVO0FBQUEsWUFDYixLQUFLO0FBQUEsY0FDSDtBQUFBLGNBQ0EsT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLGNBQ3ZCLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxjQUN2QixLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsY0FDaEIsS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUFBLGNBQ2hCO0FBQUEsY0FDQTtBQUFBLGNBQ0EsU0FBUyxVQUFVLE9BQU87QUFBQSxjQUMxQjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUNBO0FBQUEsTUFDRjtBQUVBLFVBQUksT0FBTyxPQUFPO0FBRWhCLGNBQU0sT0FBTztBQUNiLGNBQU0sT0FBTztBQUNiLFlBQUksTUFBTTtBQUNWLGlCQUFTLElBQUksR0FBRyxJQUFJLE1BQU0sS0FBSztBQUM3QixtQkFBUyxJQUFJLEdBQUcsSUFBSSxNQUFNLEtBQUs7QUFDN0Isa0JBQU0sVUFBVSxJQUFJLE1BQU0sSUFBSSxRQUFRO0FBQ3RDLGtCQUFNLEtBQUssT0FBTyxJQUFJLFFBQVE7QUFDOUIsa0JBQU0sS0FBSyxNQUFPLElBQUk7QUFDdEIsa0JBQU0sTUFBTSxLQUFLLE9BQU8sSUFBSSxLQUFLLEtBQUs7QUFDdEMsa0JBQU0sTUFBTSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQ25DLGtCQUFNLFFBQXNCLElBQUksS0FBSyxNQUFNLElBQUksUUFBUTtBQUN2RCxpQkFBSyxVQUFVO0FBQUEsY0FDYixLQUFLO0FBQUEsZ0JBQ0g7QUFBQSxnQkFDQSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsZ0JBQ3ZCLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxnQkFDdkIsS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUFBLGdCQUNoQixLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsZ0JBQ2hCO0FBQUEsZ0JBQ0E7QUFBQSxnQkFDQTtBQUFBLGdCQUNBO0FBQUEsY0FDRjtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUNBO0FBQUEsTUFDRjtBQUVBLFVBQUksT0FBTyxTQUFTO0FBRWxCLGNBQU0sUUFBd0IsQ0FBQyxZQUFZLFNBQVMsTUFBTTtBQUMxRCxpQkFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUs7QUFDM0IsZ0JBQU0sTUFBTyxJQUFJLEtBQU0sS0FBSyxLQUFLLElBQUksS0FBSyxPQUFPLElBQUk7QUFDckQsZ0JBQU0sTUFBTSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQ25DLGdCQUFNLE1BQU0sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUNuQyxnQkFBTSxPQUFPLE1BQU0sSUFBSSxNQUFNLE1BQU07QUFDbkMsZUFBSyxVQUFVO0FBQUEsWUFDYixLQUFLO0FBQUEsY0FDSDtBQUFBLGNBQ0EsTUFBTSxLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsY0FDdEIsTUFBTSxLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsY0FDdEIsS0FBSyxJQUFJLEdBQUcsSUFBSTtBQUFBLGNBQ2hCLEtBQUssSUFBSSxHQUFHLElBQUk7QUFBQSxjQUNoQjtBQUFBLGNBQ0E7QUFBQSxjQUNBO0FBQUEsY0FDQTtBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsV0FBSyxZQUFZLENBQUM7QUFDbEIsWUFBTSxRQUF3QixDQUFDLFNBQVMsUUFBUSxPQUFPLFVBQVU7QUFDakUsWUFBTSxRQUFRO0FBQ2QsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBTSxPQUFPLElBQUksSUFBSSxPQUFPO0FBQzVCLGNBQU0sY0FBYyxJQUFJLElBQUksSUFBSTtBQUNoQyxjQUFNLFdBQVcsSUFBSSxJQUFJLElBQUksSUFBSTtBQUNqQyxjQUFNLE9BQVEsV0FBVyxjQUFlLEtBQUssS0FBSztBQUNsRCxjQUFNLEtBQUssTUFBTSxLQUFLLElBQUksSUFBSSxJQUFJO0FBQ2xDLGNBQU0sS0FBSyxNQUFNLEtBQUssSUFBSSxJQUFJLElBQUk7QUFDbEMsY0FBTSxNQUFNLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUN0QyxjQUFNLE1BQU0sT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUNuQyxhQUFLLFVBQVU7QUFBQSxVQUNiLEtBQUs7QUFBQSxZQUNIO0FBQUEsWUFDQSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsWUFDdkIsT0FBTyxLQUFLLE9BQU8sSUFBSTtBQUFBLFlBQ3ZCLEtBQUssSUFBSSxHQUFHLElBQUk7QUFBQSxZQUNoQixLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsWUFDaEI7QUFBQSxZQUNBLE1BQU0sSUFBSSxNQUFNLE1BQU07QUFBQSxZQUN0QjtBQUFBLFlBQ0E7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSxhQUNOLElBQ0EsR0FDQSxHQUNBLElBQ0EsSUFDQSxRQUNBLE1BQ0EsU0FDQSxTQUNVO0FBQ1YsYUFBTztBQUFBLFFBQ0w7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBLE9BQU8sT0FBTyxJQUFJO0FBQUEsUUFDbEI7QUFBQSxRQUNBO0FBQUEsUUFDQSxPQUFPLENBQUM7QUFBQSxNQUNWO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQzVsQk8sTUFBTSxTQUFOLE1BQWE7QUFBQSxJQUNWLGFBQWEsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUNwRCxlQUFlLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUN4RCxVQUFVLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDN0MsWUFBWSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2pELGNBQWMsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUNyRCxrQkFBa0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQzFELGlCQUFpQixTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3hELFlBQVksU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNqRCxpQkFBaUIsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLElBRTVELGVBQWUsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNwRCxlQUFlLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDcEQsYUFBYSxTQUFTLGVBQWUsV0FBVztBQUFBLElBQ2hELGFBQWEsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUNoRCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBQzVDLGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFFaEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFFcEQsZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN4RCxjQUFjLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDbEQsZ0JBQWdCLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDdEQsZUFBZSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ3BELGVBQWUsU0FBUyxlQUFlLGtCQUFrQjtBQUFBLElBQ3pELGNBQWMsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUVyRCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsZUFBZSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ3BELGNBQWMsU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNsRCxrQkFBa0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQzFELGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3ZELGlCQUFpQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFFM0QsaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFBQSxJQUMxRCxpQkFBaUIsU0FBUyxlQUFlLG9CQUFvQjtBQUFBLElBQzdELGtCQUFrQixTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDMUQsb0JBQW9CLFNBQVMsZUFBZSxxQkFBcUI7QUFBQSxJQUNqRSxtQkFBbUIsU0FBUyxlQUFlLG9CQUFvQjtBQUFBLElBRS9ELGtCQUFrQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFDNUQsaUJBQWlCLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDeEQsbUJBQW1CLFNBQVMsZUFBZSxvQkFBb0I7QUFBQSxJQUUvRCxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3hELGNBQWMsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLElBQ3pELGlCQUFpQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFFM0QsaUJBQWlCO0FBQUEsSUFDakI7QUFBQSxJQUVSLFlBQVksVUFBc0I7QUFDaEMsV0FBSyxXQUFXO0FBQ2hCLFdBQUssV0FBVztBQUNoQixXQUFLLGlCQUFpQjtBQUFBLElBQ3hCO0FBQUEsSUFFUSxhQUFtQjtBQUN6QixXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLFNBQVMsV0FBVyxDQUFDO0FBQ3hFLFdBQUssWUFBWSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssU0FBUyxXQUFXLENBQUM7QUFFM0UsV0FBSyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDL0MsY0FBTSxNQUFNLE9BQU8sS0FBSyxZQUFZLEtBQUs7QUFDekMsYUFBSyxXQUFXLGNBQWMsR0FBRyxHQUFHO0FBQ3BDLGFBQUssU0FBUyxjQUFjLEdBQUc7QUFBQSxNQUNqQyxDQUFDO0FBRUQsV0FBSyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDL0MsY0FBTSxNQUFNLE9BQU8sS0FBSyxZQUFZLEtBQUs7QUFDekMsYUFBSyxXQUFXLGNBQWMsR0FBRyxHQUFHO0FBQ3BDLGFBQUssU0FBUyxjQUFjLEdBQUc7QUFBQSxNQUNqQyxDQUFDO0FBRUQsV0FBSyxXQUFXLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxTQUFTLGdCQUFnQixDQUFDO0FBQy9FLFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssU0FBUyxXQUFXLENBQUM7QUFDeEUsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxTQUFTLGFBQWEsQ0FBQztBQUV6RSxXQUFLLFlBQVksaUJBQWlCLFNBQVMsTUFBTTtBQUMvQyxjQUFNLEtBQUssS0FBSztBQUNoQixhQUFLLFdBQVc7QUFDaEIsYUFBSyxTQUFTLGdCQUFnQixFQUFFO0FBQUEsTUFDbEMsQ0FBQztBQUVELFdBQUssYUFBYSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2hELGFBQUssYUFBYSxVQUFVLElBQUksUUFBUTtBQUN4QyxhQUFLLFNBQVMsWUFBWTtBQUFBLE1BQzVCLENBQUM7QUFFRCxXQUFLLGVBQWUsaUJBQWlCLFNBQVMsTUFBTTtBQUNsRCxhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxTQUFTLGNBQWM7QUFBQSxNQUM5QixDQUFDO0FBRUQsV0FBSyxrQkFBa0IsaUJBQWlCLFNBQVMsTUFBTTtBQUNyRCxhQUFLLGVBQWUsVUFBVSxJQUFJLFFBQVE7QUFDMUMsYUFBSyxTQUFTLFdBQVc7QUFBQSxNQUMzQixDQUFDO0FBRUQsV0FBSyxpQkFBaUIsaUJBQWlCLFNBQVMsTUFBTTtBQUNwRCxhQUFLLGVBQWUsVUFBVSxJQUFJLFFBQVE7QUFDMUMsYUFBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQUEsTUFDOUMsQ0FBQztBQUVELFdBQUssWUFBWSxpQkFBaUIsU0FBUyxNQUFNO0FBQy9DLGFBQUssZ0JBQWdCLFVBQVUsT0FBTyxRQUFRO0FBQUEsTUFDaEQsQ0FBQztBQUNELFdBQUssaUJBQWlCLGlCQUFpQixTQUFTLE1BQU07QUFDcEQsYUFBSyxnQkFBZ0IsVUFBVSxJQUFJLFFBQVE7QUFBQSxNQUM3QyxDQUFDO0FBRUQsV0FBSyxVQUFVLGlCQUFpQixTQUFTLE1BQU07QUFDN0MsYUFBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQUEsTUFDOUMsQ0FBQztBQUNELFdBQUssZUFBZSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xELGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUFBLE1BQzNDLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsV0FBSyxlQUFlLFlBQVksU0FBUztBQUFBLFFBQ3ZDLENBQUMsTUFBTTtBQUFBO0FBQUEsZ0NBRW1CLEVBQUUsSUFBSTtBQUFBLCtCQUNQLEVBQUUsVUFBVTtBQUFBO0FBQUE7QUFBQSxNQUd2QyxFQUFFLEtBQUssRUFBRTtBQUFBLElBQ1g7QUFBQSxJQUVBLG1CQUFtQixXQUFzQixZQUEwQjtBQUNqRSxXQUFLLFlBQVksWUFBWTtBQUM3QixpQkFBVyxNQUFNLFFBQVE7QUFDdkIsY0FBTSxPQUFPLFVBQVUsU0FBUyxHQUFHLEVBQUU7QUFDckMsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLFlBQVk7QUFBQTtBQUFBLGdDQUVVLEdBQUcsU0FBUztBQUFBLCtCQUNiLEdBQUcsY0FBYztBQUFBO0FBQUEsZ0NBRWhCLE9BQU8sb0JBQWUsR0FBRyxVQUFVLGFBQWEsV0FBVyxTQUFTO0FBQUE7QUFFOUYsWUFBSSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xDLGVBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUN6QyxlQUFLLFNBQVMsY0FBYyxHQUFHLEtBQUs7QUFBQSxRQUN0QyxDQUFDO0FBQ0QsYUFBSyxZQUFZLFlBQVksR0FBRztBQUFBLE1BQ2xDO0FBQUEsSUFDRjtBQUFBLElBRUEsbUJBQW1CLFNBQXdCO0FBQ3pDLFdBQUssWUFBWSxNQUFNLFVBQVUsVUFBVSxnQkFBZ0I7QUFBQSxJQUM3RDtBQUFBLElBRUEsWUFBa0I7QUFDaEIsZUFBUyxlQUFlLEtBQUssR0FBRyxVQUFVLE9BQU8sY0FBYztBQUMvRCxXQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFBQSxJQUMxQztBQUFBLElBRUEsWUFBa0I7QUFDaEIsZUFBUyxlQUFlLEtBQUssR0FBRyxVQUFVLElBQUksY0FBYztBQUM1RCxXQUFLLGFBQWEsVUFBVSxPQUFPLFFBQVE7QUFBQSxJQUM3QztBQUFBLElBRUEsV0FBVyxNQUF3QjtBQUNqQyxXQUFLLGlCQUFpQixLQUFLO0FBQzNCLFdBQUssWUFBWSxjQUFjLEtBQUs7QUFDcEMsV0FBSyxjQUFjLGNBQWMsS0FBSztBQUN0QyxXQUFLLGFBQWEsY0FBYyxLQUFLO0FBQ3JDLFdBQUssYUFBYSxZQUFZLFdBQVcsS0FBSyxjQUFjLGNBQWMsS0FBSyxhQUFhO0FBQzVGLFdBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUFBLElBQzlDO0FBQUEsSUFFQSxhQUFtQjtBQUNqQixXQUFLLGNBQWMsVUFBVSxJQUFJLFFBQVE7QUFDekMsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRUEsZUFBd0I7QUFDdEIsYUFBTyxDQUFDLEtBQUssY0FBYyxVQUFVLFNBQVMsUUFBUTtBQUFBLElBQ3hEO0FBQUEsSUFFQSxpQkFBMEI7QUFDeEIsYUFDRSxDQUFDLEtBQUssYUFBYSxVQUFVLFNBQVMsUUFBUSxLQUM5QyxDQUFDLEtBQUssY0FBYyxVQUFVLFNBQVMsUUFBUSxLQUMvQyxDQUFDLEtBQUssYUFBYSxVQUFVLFNBQVMsUUFBUSxLQUM5QyxDQUFDLEtBQUssZUFBZSxVQUFVLFNBQVMsUUFBUSxLQUNoRCxDQUFDLEtBQUssZ0JBQWdCLFVBQVUsU0FBUyxRQUFRLEtBQ2pELENBQUMsS0FBSyxjQUFjLFVBQVUsU0FBUyxRQUFRO0FBQUEsSUFFbkQ7QUFBQSxJQUVBLHFCQUEyQjtBQUN6QixVQUFJLENBQUMsS0FBSyxjQUFjLFVBQVUsU0FBUyxRQUFRLEdBQUc7QUFDcEQsY0FBTSxLQUFLLEtBQUs7QUFDaEIsYUFBSyxXQUFXO0FBQ2hCLGFBQUssU0FBUyxnQkFBZ0IsRUFBRTtBQUFBLE1BQ2xDLFdBQVcsQ0FBQyxLQUFLLGdCQUFnQixVQUFVLFNBQVMsUUFBUSxHQUFHO0FBQzdELGFBQUssZ0JBQWdCLFVBQVUsSUFBSSxRQUFRO0FBQUEsTUFDN0MsV0FBVyxDQUFDLEtBQUssY0FBYyxVQUFVLFNBQVMsUUFBUSxHQUFHO0FBQzNELGFBQUssY0FBYyxVQUFVLElBQUksUUFBUTtBQUFBLE1BQzNDO0FBQUEsSUFDRjtBQUFBLElBRUEsZUFBZSxPQUFvQixjQUE2QjtBQUM5RCxXQUFLLGFBQWEsY0FBYyxNQUFNO0FBQ3RDLFdBQUssWUFBWSxjQUFjLE1BQU07QUFDckMsV0FBSyxnQkFBZ0IsWUFBWSxzQ0FBc0MsTUFBTSxhQUFhO0FBQzFGLFdBQUssYUFBYSxjQUFjLGVBQWUsK0JBQStCO0FBQzlFLFdBQUssYUFBYSxVQUFVLE9BQU8sUUFBUTtBQUFBLElBQzdDO0FBQUEsSUFFQSx1QkFBdUIsT0FBcUI7QUFDMUMsV0FBSyxlQUFlLGNBQWMsd0JBQXdCLEtBQUs7QUFDL0QsV0FBSyxnQkFBZ0IsWUFBWSxPQUFPO0FBQUEsUUFDdEMsQ0FBQyxNQUFNO0FBQUE7QUFBQSx3Q0FFc0IsRUFBRSxjQUFjO0FBQUEsZ0NBQ25CLEVBQUUsYUFBYTtBQUFBO0FBQUE7QUFBQSxNQUczQyxFQUFFLEtBQUssRUFBRTtBQUNULFdBQUssZUFBZSxVQUFVLE9BQU8sUUFBUTtBQUFBLElBQy9DO0FBQUEsSUFFQSxpQkFBaUIsT0FBb0IsS0FBOEI7QUFDakUsV0FBSyxXQUFXLE1BQU0sYUFBYSxNQUFNO0FBQ3pDLFdBQUssYUFBYSxjQUFjLE1BQU07QUFDdEMsV0FBSyxVQUFVLGNBQWMsTUFBTTtBQUNuQyxXQUFLLGFBQWEsY0FBYyxNQUFNO0FBQ3RDLFdBQUssYUFBYSxjQUFjLE1BQU07QUFDdEMsV0FBSyxZQUFZLEdBQUc7QUFBQSxJQUN0QjtBQUFBLElBRUEsWUFBWSxLQUE4QjtBQUN4QyxXQUFLLFlBQVksUUFBUSxPQUFPLEtBQUssTUFBTSxJQUFJLFlBQVksQ0FBQztBQUM1RCxXQUFLLFdBQVcsY0FBYyxHQUFHLEtBQUssTUFBTSxJQUFJLFlBQVksQ0FBQztBQUM3RCxXQUFLLFlBQVksUUFBUSxPQUFPLEtBQUssTUFBTSxJQUFJLFdBQVcsQ0FBQztBQUMzRCxXQUFLLFdBQVcsY0FBYyxHQUFHLEtBQUssTUFBTSxJQUFJLFdBQVcsQ0FBQztBQUFBLElBQzlEO0FBQUEsSUFFQSxjQUFjLEtBQXdCLE9BQWUsT0FBc0I7QUFDekUsV0FBSyxRQUFRLGNBQWMsVUFBVSxLQUFLO0FBQzFDLFdBQUssUUFBUSxjQUFjLFFBQVEsVUFBVTtBQUU3QyxZQUFNLE9BQU8sS0FBSyxNQUFNLElBQUksT0FBTztBQUNuQyxZQUFNLFVBQVUsSUFBSSxXQUFXLElBQUksTUFBTTtBQUN6QyxXQUFLLFVBQVUsY0FBYyxPQUFPLElBQUk7QUFDeEMsV0FBSyxVQUFVLFVBQVUsT0FBTyxXQUFXLE9BQU87QUFFbEQsWUFBTSxNQUFNLEtBQUssTUFBTSxJQUFJLFlBQVksR0FBRztBQUMxQyxXQUFLLGdCQUFnQixNQUFNLFFBQVEsR0FBRyxHQUFHO0FBQ3pDLFdBQUssZUFBZSxjQUFjLEdBQUcsR0FBRztBQUV4QyxVQUFJLElBQUksY0FBYyxPQUFPO0FBQzNCLGFBQUssZUFBZSxjQUFjO0FBQ2xDLGFBQUssZUFBZSxNQUFNLFFBQVE7QUFBQSxNQUNwQyxXQUFXLElBQUksY0FBYyxNQUFNO0FBQ2pDLGFBQUssZUFBZSxjQUFjO0FBQ2xDLGFBQUssZUFBZSxNQUFNLFFBQVE7QUFBQSxNQUNwQyxPQUFPO0FBQ0wsYUFBSyxlQUFlLGNBQWM7QUFDbEMsYUFBSyxlQUFlLE1BQU0sUUFBUTtBQUFBLE1BQ3BDO0FBRUEsV0FBSyxXQUFXLFVBQVUsT0FBTyxrQkFBa0IsSUFBSSxRQUFRO0FBQy9ELFdBQUssV0FBVyxjQUFjLElBQUksV0FBVyxvQkFBZTtBQUU1RCxZQUFNLG1CQUNKLENBQUMsSUFBSSxpQkFDTCxJQUFJLE1BQU0sT0FBTyxjQUNqQixJQUFJLGlCQUFpQixLQUNyQixDQUFDLElBQUk7QUFDUCxXQUFLLFdBQVcsVUFBVSxPQUFPLGNBQWMsZ0JBQWdCO0FBRS9ELFVBQUksSUFBSSxNQUFNLE9BQU8sWUFBWTtBQUMvQixZQUFJLElBQUksaUJBQWlCLEdBQUc7QUFDMUIsZUFBSyxZQUFZLGNBQWMsSUFBSSx3QkFDL0Isc0VBQ0E7QUFBQSxRQUNOLE9BQU87QUFDTCxlQUFLLFlBQVksY0FDZjtBQUFBLFFBQ0o7QUFBQSxNQUNGLE9BQU87QUFDTCxhQUFLLFlBQVksY0FBYyxJQUFJLE1BQU07QUFBQSxNQUMzQztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUNwVEEsTUFBTSxlQUE2QjtBQUFBLElBQ2pDLGVBQWU7QUFBQSxJQUNmLGlCQUFpQixDQUFDO0FBQUEsSUFDbEIsV0FBVztBQUFBLElBQ1gsZ0JBQWdCO0FBQUEsRUFDbEI7QUFFQSxNQUFNLGtCQUFrQixJQUFJLElBQWEsT0FBTyxJQUFJLENBQUMsTUFBTSxFQUFFLEVBQUUsQ0FBQztBQUVoRSxNQUFNLG9CQUFOLE1BQXdCO0FBQUEsSUFDZCxRQUFRLElBQUksVUFBVTtBQUFBLElBQ3RCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBLFNBQXFCO0FBQUEsSUFDckIsUUFBUTtBQUFBLElBQ1IsV0FBeUIsZ0JBQWdCLFlBQVk7QUFBQSxJQUNyRCxTQUFTO0FBQUEsSUFDVCxjQUFjO0FBQUEsSUFDZCxhQUFhLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLElBQzlCLGdCQUFnQjtBQUFBLElBQ2hCLFFBQVE7QUFBQSxJQUNSLGtCQUFrQjtBQUFBLElBRTFCLFlBQVksYUFBMkM7QUFDckQsWUFBTSxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQ3RELFlBQU0sY0FBYyxTQUFTLGVBQWUsY0FBYztBQUMxRCxZQUFNLGdCQUFnQixTQUFTLGVBQWUsZ0JBQWdCO0FBRTlELFdBQUssTUFBTSxJQUFJLGtCQUFrQjtBQUFBLFFBQy9CLFVBQVUsQ0FBQyxRQUFRLEtBQUssTUFBTSxXQUFXLEdBQUc7QUFBQSxRQUM1QyxjQUFjLE1BQU0sS0FBSyxNQUFNLFVBQVU7QUFBQSxRQUN6QyxjQUFjLENBQUMsT0FBTyxVQUFVLEtBQUssaUJBQWlCLE9BQU8sS0FBSztBQUFBLFFBQ2xFLHVCQUF1QixDQUFDLFNBQVM7QUFDL0IsY0FBSSxTQUFTLEdBQUc7QUFDZCxpQkFBSyxNQUFNLFdBQVc7QUFDdEIsaUJBQUssR0FBRyxXQUFXLHFCQUFxQjtBQUFBLFVBQzFDO0FBQUEsUUFDRjtBQUFBLE1BQ0YsQ0FBQztBQUVELFdBQUssV0FBVyxJQUFJLGdCQUFnQixXQUFXLGFBQWEsYUFBYTtBQUV6RSxXQUFLLEtBQUssSUFBSSxZQUFZO0FBQUEsUUFDeEIsWUFBWSxNQUFNLEtBQUssa0JBQWtCO0FBQUEsUUFDekMsWUFBWSxNQUFNLEtBQUssZ0JBQWdCO0FBQUEsUUFDdkMsZUFBZSxDQUFDLFFBQVE7QUFDdEIsZUFBSyxNQUFNLGtCQUFrQjtBQUM3QixlQUFLLElBQUksZUFBZTtBQUN4QixlQUFLLE1BQU0sVUFBVTtBQUFBLFFBQ3ZCO0FBQUEsUUFDQSxlQUFlLENBQUMsUUFBUTtBQUN0QixlQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGVBQUssSUFBSSxjQUFjO0FBQ3ZCLGVBQUssTUFBTSxVQUFVO0FBQUEsUUFDdkI7QUFBQSxRQUNBLGlCQUFpQixNQUFNO0FBQ3JCLGVBQUssTUFBTSxrQkFBa0I7QUFDN0IsZUFBSyxJQUFJLGtCQUFrQjtBQUMzQixlQUFLLE1BQU0sV0FBVztBQUFBLFFBQ3hCO0FBQUEsUUFDQSxZQUFZLE1BQU07QUFDaEIsZUFBSyxNQUFNLGtCQUFrQjtBQUM3QixlQUFLLElBQUkscUJBQXFCO0FBQzlCLGVBQUssR0FBRyxZQUFZLEtBQUssR0FBRztBQUM1QixlQUFLLE1BQU0sVUFBVTtBQUFBLFFBQ3ZCO0FBQUEsUUFDQSxpQkFBaUIsQ0FBQyxXQUFXO0FBQzNCLGVBQUssTUFBTSxrQkFBa0I7QUFDN0IsZUFBSyxNQUFNLFVBQVU7QUFDckIsY0FBSSxXQUFXLGtCQUFrQjtBQUMvQixpQkFBSyxJQUFJLHlCQUF5QjtBQUNsQyxpQkFBSyxNQUFNLFdBQVc7QUFDdEIsaUJBQUssR0FBRyxXQUFXLHFCQUFxQjtBQUFBLFVBQzFDO0FBQUEsUUFDRjtBQUFBLFFBQ0EsYUFBYSxNQUFNLEtBQUssY0FBYztBQUFBLFFBQ3RDLGVBQWUsTUFBTTtBQUNuQixlQUFLLElBQUkscUJBQXFCO0FBQzlCLGVBQUssR0FBRyxZQUFZLEtBQUssR0FBRztBQUFBLFFBQzlCO0FBQUEsUUFDQSxlQUFlLENBQUMsVUFBVSxLQUFLLFdBQVcsT0FBTyxJQUFJO0FBQUEsUUFDckQsY0FBYyxNQUFNO0FBQ2xCLGVBQUssTUFBTSxXQUFXO0FBQ3RCLGVBQUssR0FBRyxjQUFjLEtBQUssS0FBSyxLQUFLLE9BQU8sS0FBSyxNQUFNLFFBQVEsQ0FBQztBQUFBLFFBQ2xFO0FBQUEsTUFDRixDQUFDO0FBRUQsV0FBSyxrQkFBa0IsU0FBUztBQUNoQyxXQUFLLGFBQWE7QUFDbEIsV0FBSyxXQUFXO0FBQ2hCLFdBQUsscUJBQXFCO0FBQUEsSUFDNUI7QUFBQSxJQUVBLE1BQU0sT0FBc0I7QUFDMUIsVUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsY0FBTSxTQUFTLE1BQU07QUFBQSxNQUN2QjtBQUNBLFdBQUssTUFBTSxLQUFLLEVBQUUsTUFBTSxNQUFNO0FBQUEsTUFBQyxDQUFDO0FBR2hDLFVBQUk7QUFDRixjQUFNLE1BQU0sTUFBTSxVQUFpQyxtQkFBbUIsWUFBWTtBQUNsRixZQUFJLE9BQU8sT0FBTyxRQUFRLFVBQVU7QUFDbEMsZ0JBQU0sWUFBWSxNQUFNLFFBQVEsSUFBSSxlQUFlLElBQy9DLElBQUksZ0JBQWdCLE9BQU8sQ0FBQyxPQUFzQixnQkFBZ0IsSUFBSSxFQUFhLENBQUMsSUFDcEYsQ0FBQztBQUNMLGdCQUFNLFlBQVksT0FBTyxTQUFTLElBQUksU0FBUyxJQUFJLEtBQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxTQUFTLENBQUMsSUFBSTtBQUN4RixnQkFBTSxpQkFDSixPQUFPLFNBQVMsSUFBSSxjQUFjLEtBQ2xDLE9BQU8sSUFBSSxjQUFjLEtBQUssS0FDOUIsT0FBTyxJQUFJLGNBQWMsSUFBSSxPQUFPLFNBQ2hDLE9BQU8sSUFBSSxjQUFjLElBQ3pCO0FBQ04sZUFBSyxXQUFXO0FBQUEsWUFDZCxlQUFlO0FBQUEsWUFDZixpQkFBaUI7QUFBQSxZQUNqQjtBQUFBLFlBQ0E7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0YsUUFBUTtBQUNOLGFBQUssV0FBVyxnQkFBZ0IsWUFBWTtBQUFBLE1BQzlDO0FBRUEsV0FBSyxHQUFHO0FBQUEsUUFDTixLQUFLLFNBQVMsZ0JBQWdCLFNBQVMsS0FBSyxLQUFLLFNBQVMsaUJBQWlCO0FBQUEsTUFDN0U7QUFDQSxXQUFLLEdBQUcsbUJBQW1CLEtBQUssU0FBUyxpQkFBaUIsS0FBSyxTQUFTLGNBQWM7QUFDdEYsV0FBSyxHQUFHLGlCQUFpQixLQUFLLElBQUksT0FBTyxLQUFLLEdBQUc7QUFFakQ7QUFBQSxRQUNFLE9BQU87QUFBQSxVQUNMLGlCQUFpQjtBQUFBLFlBQ2YsR0FBRyxLQUFLO0FBQUEsWUFDUixXQUFXLEtBQUssSUFBSSxLQUFLLFNBQVMsV0FBVyxLQUFLLEtBQUs7QUFBQSxZQUN2RCxnQkFBZ0IsS0FBSyxJQUFJLE1BQU07QUFBQSxVQUNqQztBQUFBLFFBQ0Y7QUFBQSxRQUNBLEVBQUUsWUFBWSxLQUFNO0FBQUEsTUFDdEI7QUFFQSxXQUFLLFNBQVMsT0FBTztBQUNyQixXQUFLLGdCQUFnQixZQUFZLElBQUk7QUFDckMsV0FBSyxRQUFRLHNCQUFzQixDQUFDLFFBQVEsS0FBSyxLQUFLLEdBQUcsQ0FBQztBQUFBLElBQzVEO0FBQUEsSUFFUSxvQkFBMEI7QUFDaEMsV0FBSyxNQUFNLGtCQUFrQjtBQUM3QixXQUFLLE1BQU0sVUFBVTtBQUNyQixXQUFLLFFBQVE7QUFDYixXQUFLLFNBQVM7QUFDZCxXQUFLLEdBQUcsVUFBVTtBQUNsQixXQUFLLFdBQVcsR0FBRyxJQUFJO0FBQUEsSUFDekI7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixXQUFLLE1BQU0sa0JBQWtCO0FBQzdCLFdBQUssTUFBTSxVQUFVO0FBQ3JCLFdBQUssU0FBUztBQUNkLFdBQUssR0FBRyxVQUFVO0FBQ2xCLFdBQUssV0FBVyxLQUFLLFNBQVMsZ0JBQWdCLElBQUk7QUFBQSxJQUNwRDtBQUFBLElBRVEsV0FBVyxPQUFlLGlCQUFnQztBQUNoRSxZQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQU8sU0FBUyxHQUFHLEtBQUssQ0FBQztBQUM5RCxZQUFNLFFBQVEsT0FBTyxPQUFPO0FBQzVCLFdBQUssU0FBUztBQUNkLFdBQUssR0FBRyxVQUFVO0FBQ2xCLFdBQUssSUFBSSxVQUFVLE9BQU8sS0FBSztBQUMvQixXQUFLLEdBQUcsaUJBQWlCLE9BQU8sS0FBSyxHQUFHO0FBQ3hDLFdBQUssR0FBRyxtQkFBbUIsS0FBSyxTQUFTLGlCQUFpQixPQUFPO0FBQ2pFLFdBQUssU0FBUyxpQkFBaUI7QUFDL0IsV0FBSyxZQUFZO0FBRWpCLFVBQUksaUJBQWlCO0FBQ25CLGFBQUssTUFBTSxXQUFXO0FBQ3RCLGFBQUssR0FBRyxXQUFXLE1BQU0sV0FBVztBQUFBLE1BQ3RDO0FBQUEsSUFDRjtBQUFBLElBRVEsaUJBQWlCLE9BQW9CLFlBQTBCO0FBQ3JFLFdBQUssU0FBUztBQUNkLFVBQUksQ0FBQyxLQUFLLFNBQVMsZ0JBQWdCLFNBQVMsTUFBTSxFQUFFLEdBQUc7QUFDckQsYUFBSyxTQUFTLGdCQUFnQixLQUFLLE1BQU0sRUFBRTtBQUFBLE1BQzdDO0FBQ0EsV0FBSyxTQUFTLFlBQVksS0FBSyxJQUFJLEtBQUssU0FBUyxXQUFXLEtBQUssS0FBSztBQUN0RSxXQUFLLEdBQUcsbUJBQW1CLEtBQUssU0FBUyxpQkFBaUIsTUFBTSxLQUFLO0FBQ3JFLFdBQUssWUFBWTtBQUVqQixXQUFLLE1BQU0sVUFBVTtBQUNyQixZQUFNLFVBQVUsTUFBTSxTQUFTLE9BQU8sU0FBUztBQUMvQyxXQUFLLEdBQUcsZUFBZSxPQUFPLE9BQU87QUFBQSxJQUN2QztBQUFBLElBRVEsZ0JBQXNCO0FBQzVCLFlBQU0sVUFBVSxLQUFLLElBQUksTUFBTSxRQUFRO0FBQ3ZDLFVBQUksV0FBVyxPQUFPLFFBQVE7QUFDNUIsYUFBSyxTQUFTO0FBQ2QsYUFBSyxHQUFHLHVCQUF1QixLQUFLLEtBQUs7QUFBQSxNQUMzQyxPQUFPO0FBQ0wsYUFBSyxXQUFXLFNBQVMsSUFBSTtBQUFBLE1BQy9CO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBb0I7QUFDMUIsZ0JBQVUsbUJBQW1CLEtBQUssUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLE1BQUMsQ0FBQztBQUFBLElBQzVEO0FBQUEsSUFFUSxrQkFBa0IsUUFBaUM7QUFDekQsWUFBTSxnQkFBZ0IsQ0FBQyxNQUFvQjtBQUN6QyxjQUFNLFNBQVMsS0FBSyxTQUFTLDJCQUEyQixFQUFFLFNBQVMsRUFBRSxPQUFPO0FBQzVFLFlBQUksQ0FBQyxPQUFRO0FBQ2IsYUFBSyxhQUFhO0FBQ2xCLGFBQUssSUFBSSxrQkFBa0IsT0FBTyxHQUFHLE9BQU8sQ0FBQztBQUFBLE1BQy9DO0FBRUEsYUFBTyxpQkFBaUIsZUFBZSxDQUFDLE1BQU07QUFDNUMsYUFBSyxNQUFNLGtCQUFrQjtBQUM3QixhQUFLLGNBQWM7QUFDbkIsZUFBTyxvQkFBb0IsRUFBRSxTQUFTO0FBQ3RDLHNCQUFjLENBQUM7QUFBQSxNQUNqQixDQUFDO0FBRUQsYUFBTyxpQkFBaUIsZUFBZSxDQUFDLE1BQU07QUFDNUMsWUFBSSxDQUFDLEtBQUssWUFBYTtBQUN2QixzQkFBYyxDQUFDO0FBQUEsTUFDakIsQ0FBQztBQUVELFlBQU0sYUFBYSxNQUFNO0FBQ3ZCLGFBQUssY0FBYztBQUFBLE1BQ3JCO0FBQ0EsYUFBTyxpQkFBaUIsYUFBYSxVQUFVO0FBQy9DLGFBQU8saUJBQWlCLGlCQUFpQixVQUFVO0FBQUEsSUFDckQ7QUFBQSxJQUVRLGVBQXFCO0FBQzNCLGFBQU8saUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3hDLFlBQUksS0FBSyxXQUFXLFlBQVksRUFBRSxRQUFRLFdBQVcsRUFBRSxRQUFRLE1BQU07QUFDbkUsWUFBRSxlQUFlO0FBQ2pCLGVBQUssa0JBQWtCO0FBQ3ZCO0FBQUEsUUFDRjtBQUVBLFlBQUksS0FBSyxHQUFHLGFBQWEsTUFBTSxFQUFFLFFBQVEsV0FBVyxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsV0FBVztBQUN4RixZQUFFLGVBQWU7QUFDakIsZUFBSyxHQUFHLG1CQUFtQjtBQUMzQjtBQUFBLFFBQ0Y7QUFFQSxZQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssR0FBRyxlQUFlLEVBQUc7QUFFM0QsWUFBSSxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsS0FBSztBQUNsQyxlQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGVBQUssSUFBSSxrQkFBa0I7QUFDM0IsZUFBSyxNQUFNLFdBQVc7QUFBQSxRQUN4QixXQUFXLEVBQUUsUUFBUSxlQUFlLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ2xFLGVBQUssSUFBSSxlQUFlLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxlQUFlLENBQUM7QUFDOUQsZUFBSyxHQUFHLFlBQVksS0FBSyxHQUFHO0FBQUEsUUFDOUIsV0FBVyxFQUFFLFFBQVEsZ0JBQWdCLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ25FLGVBQUssSUFBSSxlQUFlLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxlQUFlLENBQUM7QUFDL0QsZUFBSyxHQUFHLFlBQVksS0FBSyxHQUFHO0FBQUEsUUFDOUIsV0FBVyxFQUFFLFFBQVEsYUFBYSxFQUFFLFFBQVEsT0FBTyxFQUFFLFFBQVEsS0FBSztBQUNoRSxlQUFLLElBQUksY0FBYyxLQUFLLElBQUksS0FBSyxLQUFLLElBQUksY0FBYyxDQUFDO0FBQzdELGVBQUssR0FBRyxZQUFZLEtBQUssR0FBRztBQUFBLFFBQzlCLFdBQVcsRUFBRSxRQUFRLGVBQWUsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDbEUsZUFBSyxJQUFJLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLGNBQWMsQ0FBQztBQUMzRCxlQUFLLEdBQUcsWUFBWSxLQUFLLEdBQUc7QUFBQSxRQUM5QixXQUFXLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ3pDLGVBQUssTUFBTSxXQUFXO0FBQUEsUUFDeEI7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxZQUFZLEtBQW1CO0FBQ3JDLFVBQUksS0FBSyxXQUFXLGFBQWEsS0FBSyxHQUFHLGVBQWUsRUFBRztBQUMzRCxZQUFNLE9BQU8sVUFBVSxjQUFjO0FBQ3JDLFVBQUksQ0FBQyxLQUFNO0FBQ1gsWUFBTSxNQUFNLEtBQUssS0FBSyxDQUFDLE1BQU0sS0FBSyxFQUFFLFNBQVM7QUFDN0MsVUFBSSxDQUFDLE9BQU8sTUFBTSxLQUFLLGtCQUFrQixHQUFJO0FBRTdDLFlBQU0sS0FBSyxJQUFJLEtBQUssQ0FBQyxLQUFLO0FBQzFCLFlBQU0sS0FBSyxJQUFJLEtBQUssQ0FBQyxLQUFLO0FBQzFCLFVBQUksVUFBVTtBQUNkLFVBQUksS0FBSyxJQUFJLEVBQUUsSUFBSSxNQUFNO0FBQ3ZCLGFBQUssSUFBSSxlQUFlLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxlQUFlLEtBQUssQ0FBQyxDQUFDO0FBQ2xGLGtCQUFVO0FBQUEsTUFDWjtBQUNBLFVBQUksS0FBSyxJQUFJLEVBQUUsSUFBSSxNQUFNO0FBQ3ZCLGFBQUssSUFBSSxjQUFjLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLEtBQUssSUFBSSxjQUFjLEtBQUssQ0FBQyxDQUFDO0FBQy9FLGtCQUFVO0FBQUEsTUFDWjtBQUNBLFVBQUksSUFBSSxRQUFRLENBQUMsR0FBRyxTQUFTO0FBQzNCLGFBQUssSUFBSSxrQkFBa0I7QUFDM0IsYUFBSyxNQUFNLFdBQVc7QUFDdEIsa0JBQVU7QUFBQSxNQUNaO0FBQ0EsVUFBSSxTQUFTO0FBQ1gsYUFBSyxrQkFBa0I7QUFDdkIsYUFBSyxHQUFHLFlBQVksS0FBSyxHQUFHO0FBQUEsTUFDOUI7QUFBQSxJQUNGO0FBQUEsSUFFUSxhQUFtQjtBQUN6QixZQUFNLFdBQVcsTUFBTSxLQUFLLFNBQVMsT0FBTztBQUM1QyxhQUFPLGlCQUFpQixVQUFVLFFBQVE7QUFDMUMsYUFBTyxpQkFBaUIscUJBQXFCLFFBQVE7QUFBQSxJQUN2RDtBQUFBLElBRVEsZUFBZSxJQUFrQjtBQUV2QyxZQUFNLGdCQUFnQixLQUFLLFdBQVcsYUFBYSxLQUFLLEdBQUcsZUFBZTtBQUMxRSxVQUFJLENBQUMsS0FBSyxVQUFVLENBQUMsZUFBZTtBQUNsQyxhQUFLLElBQUksS0FBSyxFQUFFO0FBQUEsTUFDbEI7QUFDQSxXQUFLLFNBQVMsT0FBTyxLQUFLLEdBQUc7QUFDN0IsV0FBSyxHQUFHLGNBQWMsS0FBSyxLQUFLLEtBQUssT0FBTyxLQUFLLE1BQU0sUUFBUSxDQUFDO0FBQ2hFLFdBQUssZ0JBQWdCO0FBQUEsSUFDdkI7QUFBQSxJQUVRLEtBQUssS0FBbUI7QUFDOUIsWUFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLEtBQUssSUFBSSxPQUFRLE1BQU0sS0FBSyxpQkFBaUIsR0FBSSxDQUFDO0FBQzVFLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssWUFBWSxHQUFHO0FBQ3BCLFdBQUssZUFBZSxFQUFFO0FBQ3RCLFdBQUssUUFBUSxzQkFBc0IsQ0FBQyxNQUFNLEtBQUssS0FBSyxDQUFDLENBQUM7QUFBQSxJQUN4RDtBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFVBQUksQ0FBQyxPQUFPLEtBQU07QUFDbEIsWUFBTSxLQUFLLE9BQU8sS0FBSztBQUN2QixTQUFHLFNBQVMsS0FBSztBQUNqQixTQUFHLFFBQVEsS0FBSztBQUNoQixTQUFHLFFBQVE7QUFDWCxTQUFHLFVBQVUsS0FBSyxJQUFJLE1BQU07QUFDNUIsU0FBRyxhQUFhLEtBQUssSUFBSSxNQUFNO0FBQy9CLFNBQUcsZUFBZSxLQUFLLElBQUk7QUFDM0IsU0FBRyxVQUFVLEtBQUssTUFBTSxLQUFLLElBQUksVUFBVSxFQUFFLElBQUk7QUFDakQsU0FBRyxnQkFBZ0IsS0FBSyxJQUFJLE1BQU07QUFDbEMsU0FBRyxZQUFZLEtBQUssTUFBTSxLQUFLLElBQUksWUFBWSxHQUFHLElBQUk7QUFDdEQsU0FBRyxnQkFBZ0IsS0FBSyxNQUFNLEtBQUssSUFBSSxnQkFBZ0IsR0FBRyxJQUFJO0FBQzlELFNBQUcsV0FBVyxLQUFLLElBQUk7QUFDdkIsU0FBRyxlQUFlLEtBQUssSUFBSTtBQUMzQixTQUFHLGNBQWMsS0FBSyxJQUFJO0FBQzFCLFNBQUcsYUFBYSxLQUFLLEdBQUcsYUFBYTtBQUNyQyxTQUFHLFNBQVMsRUFBRSxHQUFHLEtBQUssTUFBTSxLQUFLLFdBQVcsSUFBSSxHQUFHLEdBQUcsR0FBRyxLQUFLLE1BQU0sS0FBSyxXQUFXLElBQUksR0FBRyxFQUFFO0FBQUEsSUFDL0Y7QUFBQSxJQUVRLHVCQUE2QjtBQUNuQyxhQUFPLE9BQU87QUFBQSxRQUNaLE9BQU87QUFBQSxVQUNMLFFBQVEsS0FBSztBQUFBLFVBQ2IsT0FBTyxLQUFLO0FBQUEsVUFDWixPQUFPO0FBQUEsVUFDUCxTQUFTLEtBQUssSUFBSSxNQUFNO0FBQUEsVUFDeEIsWUFBWSxLQUFLLElBQUksTUFBTTtBQUFBLFVBQzNCLGNBQWMsS0FBSyxJQUFJO0FBQUEsVUFDdkIsU0FBUyxLQUFLLElBQUk7QUFBQSxVQUNsQixlQUFlLEtBQUssSUFBSSxNQUFNO0FBQUEsVUFDOUIsV0FBVyxLQUFLLElBQUk7QUFBQSxVQUNwQixlQUFlLEtBQUssSUFBSTtBQUFBLFVBQ3hCLFVBQVUsS0FBSyxJQUFJO0FBQUEsVUFDbkIsY0FBYyxLQUFLLElBQUk7QUFBQSxVQUN2QixhQUFhLEtBQUssSUFBSTtBQUFBLFVBQ3RCLFlBQVk7QUFBQSxVQUNaLFFBQVEsRUFBRSxHQUFHLElBQUksR0FBRyxHQUFHO0FBQUEsUUFDekI7QUFBQSxRQUNBLEtBQUssQ0FBQyxZQUFvQjtBQUN4QixnQkFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQUssZUFBZSxJQUFJLEVBQUU7QUFBQSxVQUM1QjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLE9BQU8sTUFBTTtBQUNYLGVBQUssU0FBUztBQUFBLFFBQ2hCO0FBQUEsUUFDQSxRQUFRLE1BQU07QUFDWixlQUFLLFNBQVM7QUFBQSxRQUNoQjtBQUFBLFFBQ0EsWUFBWSxDQUFDLFVBQWtCO0FBQzdCLGVBQUssV0FBVyxPQUFPLEtBQUs7QUFBQSxRQUM5QjtBQUFBLFFBQ0EsY0FBYyxNQUFNO0FBQ2xCLGVBQUssR0FBRyxtQkFBbUI7QUFBQSxRQUM3QjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUlBLE1BQU0sTUFBTSxJQUFJLGtCQUFrQixNQUFNO0FBQ3hDLE1BQUksS0FBSzsiLAogICJuYW1lcyI6IFtdCn0K
