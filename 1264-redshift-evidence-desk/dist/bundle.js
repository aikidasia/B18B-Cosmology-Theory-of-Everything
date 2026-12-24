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
  async function deleteState(key) {
    const storage = getPillowfort()?.storage;
    if (storage?.delete) {
      try {
        await callHostStorage(storage, () => storage.delete(key));
        return;
      } catch {
      }
    }
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
    }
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
  var ClinicAudio = class {
    manager;
    unlocked = false;
    bgmLoaded = false;
    lastTickTime = 0;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "redshift_clinic_muted"
      });
    }
    unlockAndStartBgm() {
      if (!this.unlocked) {
        this.unlocked = true;
        this.manager.unlock();
        this.manager.load({ clinic_bgm: "assets/audio/ambient_clinic.mp3" }).then((res) => {
          if (res.loaded.includes("clinic_bgm")) {
            this.bgmLoaded = true;
            this.manager.playBgm("clinic_bgm", { loop: true, volume: 0.34, fadeMs: 900 });
          }
        }).catch(() => {
        });
      } else if (this.bgmLoaded && !this.manager.isMuted()) {
        this.manager.unlock();
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.unlockAndStartBgm();
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    synthTone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
      const ctx = this.manager.context;
      const bus = this.manager.sfxGain;
      if (!ctx || !bus || this.manager.isMuted()) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playTick(zVal) {
      const now = performance.now();
      if (now - this.lastTickTime < 45) return;
      this.lastTickTime = now;
      const pitch = 320 + zVal * 26;
      this.synthTone(pitch, pitch * 1.04, 0.04, "triangle", 0.11);
    }
    playToggle(on) {
      if (on) {
        this.synthTone(440, 660, 0.09, "sine", 0.16);
      } else {
        this.synthTone(520, 340, 0.08, "sine", 0.13);
      }
    }
    playLock() {
      this.synthTone(523.25, 523.25, 0.14, "sine", 0.18, 0);
      this.synthTone(659.25, 659.25, 0.16, "sine", 0.18, 0.07);
      this.synthTone(1046.5, 1046.5, 0.28, "triangle", 0.16, 0.14);
    }
    playFitGood() {
      this.synthTone(587.33, 587.33, 0.22, "sine", 0.15, 0);
      this.synthTone(880, 880, 0.3, "triangle", 0.15, 0.06);
    }
    playStamp() {
      this.synthTone(140, 48, 0.16, "sawtooth", 0.22, 0);
      this.synthTone(523.25, 523.25, 0.25, "sine", 0.15, 0.08);
      this.synthTone(659.25, 659.25, 0.28, "sine", 0.15, 0.14);
      this.synthTone(783.99, 783.99, 0.36, "triangle", 0.16, 0.2);
    }
    playWrong() {
      this.synthTone(240, 175, 0.16, "sawtooth", 0.14, 0);
      this.synthTone(195, 145, 0.2, "sawtooth", 0.12, 0.11);
    }
    playPopup() {
      this.synthTone(480, 720, 0.12, "sine", 0.12, 0);
    }
  };

  // src/bgCanvas.ts
  var DeepFieldBackground = class {
    canvas;
    ctx;
    bgImg;
    bgLoaded = false;
    stars = [];
    beacons = [];
    width = 1280;
    height = 720;
    time = 0;
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgLoaded = true;
      };
      this.bgImg.src = "assets/bg_deep_field.png";
      this.initField();
      this.resize();
    }
    initField() {
      const palette = ["#E2E8F0", "#BAE6FD", "#FDE68A", "#FECDD3", "#93C5FD"];
      this.stars = [];
      for (let i = 0; i < 85; i++) {
        this.stars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.7 + Math.random() * 1.4,
          baseAlpha: 0.25 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.4,
          color: palette[i % palette.length]
        });
      }
      this.beacons = [
        { x: 0.11, y: 0.22, r: 3.2, phase: 0, label: "z=11.6" },
        { x: 0.86, y: 0.22, r: 3.5, phase: 1.4, label: "z=10.6" },
        { x: 0.11, y: 0.78, r: 3, phase: 2.7, label: "z=12.3" },
        { x: 0.85, y: 0.78, r: 3.6, phase: 4.1, label: "z=14.3" },
        { x: 0.5, y: 0.09, r: 2.8, phase: 5.2, label: "z=8.7" }
      ];
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, window.innerWidth);
      this.height = Math.max(1, window.innerHeight);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      if (this.ctx) {
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    update(dt) {
      this.time += dt;
    }
    render(showReticles) {
      const ctx = this.ctx;
      if (!ctx) return;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#070B14";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
        const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewRatio = w / h;
        let drawW = w * 1.04;
        let drawH = h * 1.04;
        if (viewRatio > imgRatio) {
          drawH = drawW / imgRatio;
        } else {
          drawW = drawH * imgRatio;
        }
        const driftX = Math.sin(this.time * 0.08) * 10;
        const driftY = Math.cos(this.time * 0.06) * 6;
        const dx = (w - drawW) / 2 + driftX;
        const dy = (h - drawH) / 2 + driftY;
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.bgImg, dx, dy, drawW, drawH);
        ctx.restore();
      }
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.25,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.78
      );
      vig.addColorStop(0, "rgba(7, 11, 20, 0.22)");
      vig.addColorStop(1, "rgba(7, 11, 20, 0.78)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.045)";
      ctx.lineWidth = 1;
      const step = 96;
      ctx.beginPath();
      for (let x = w % step / 2; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = h % step / 2; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      for (const s of this.stars) {
        const alpha = s.baseAlpha * (0.55 + 0.45 * Math.sin(this.time * s.speed + s.phase));
        ctx.fillStyle = s.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const b of this.beacons) {
        const bx = b.x * w + Math.sin(this.time * 0.15 + b.phase) * 4;
        const by = b.y * h + Math.cos(this.time * 0.12 + b.phase) * 3;
        const pulse = 0.75 + 0.25 * Math.sin(this.time * 2.2 + b.phase);
        const glow = ctx.createRadialGradient(bx, by, 0.5, bx, by, b.r * 5.5);
        glow.addColorStop(0, `rgba(251, 113, 133, ${0.9 * pulse})`);
        glow.addColorStop(0.35, `rgba(244, 63, 94, ${0.42 * pulse})`);
        glow.addColorStop(1, "rgba(244, 63, 94, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, by, b.r * 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFE4E6";
        ctx.beginPath();
        ctx.arc(bx, by, b.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        if (showReticles && w >= 640) {
          ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
          ctx.lineWidth = 1;
          const box = 16;
          ctx.beginPath();
          ctx.moveTo(bx - box, by - box + 5);
          ctx.lineTo(bx - box, by - box);
          ctx.lineTo(bx - box + 5, by - box);
          ctx.moveTo(bx + box - 5, by - box);
          ctx.lineTo(bx + box, by - box);
          ctx.lineTo(bx + box, by - box + 5);
          ctx.moveTo(bx - box, by + box - 5);
          ctx.lineTo(bx - box, by + box);
          ctx.lineTo(bx - box + 5, by + box);
          ctx.moveTo(bx + box - 5, by + box);
          ctx.lineTo(bx + box, by + box);
          ctx.lineTo(bx + box, by + box - 5);
          ctx.stroke();
          ctx.fillStyle = "rgba(34, 211, 238, 0.65)";
          ctx.font = '10px "Space Mono", monospace';
          ctx.fillText(b.label, bx + box + 5, by + 3);
        }
      }
    }
  };

  // src/data.ts
  var PHYSICS_MODELS = [
    {
      id: "standard",
      name: "Standard Smooth Star Formation",
      shortName: "Smooth Stars",
      unlockCaseIndex: 0,
      tagline: "Steady, slow star birth (pre-JWST baseline)",
      plainExplanation: "Assumes early galaxies made stars at a calm, steady pace with normal cosmic dust. Often predicts galaxies should look dimmer than JWST sees.",
      color: "#94A3B8",
      badge: "BASELINE"
    },
    {
      id: "bursty",
      name: "Bursty Star Formation",
      shortName: "Bursty Starburst",
      unlockCaseIndex: 0,
      tagline: "Short, bright flashes of intense star birth",
      plainExplanation: "Early galaxies flickered like cosmic fireworks\u2014brief, intense bursts of new stars made them temporarily look 3\xD7 to 5\xD7 brighter than average!",
      color: "#F59E0B",
      badge: "STARS",
      conceptId: "bursty_sf"
    },
    {
      id: "agn",
      name: "Early Feeding Black Hole (AGN)",
      shortName: "Feeding Black Hole",
      unlockCaseIndex: 1,
      tagline: "Superheated gas spiraling into a growing black hole",
      plainExplanation: "A hungry central black hole heats surrounding gas to extreme speeds, adding a blazing core glow and sharp, broad emission-line spikes.",
      color: "#F43F5E",
      badge: "BLACK HOLE",
      conceptId: "agn_bh"
    },
    {
      id: "dust_free",
      name: "Dust-Free Clarity",
      shortName: "Dust-Free Clarity",
      unlockCaseIndex: 2,
      tagline: "Radiation clears out cosmic fog so UV light escapes",
      plainExplanation: "Young galaxies had little cosmic dust\u2014or blew it outward with radiation\u2014so nearly all their blue and ultraviolet starlight reaches JWST unblocked.",
      color: "#22D3EE",
      badge: "CLARITY",
      conceptId: "dust_free"
    },
    {
      id: "top_heavy",
      name: "Top-Heavy Giant Stars (IMF)",
      shortName: "Giant Stars (IMF)",
      unlockCaseIndex: 3,
      tagline: "Pristine early gas builds more massive, ultra-bright stars",
      plainExplanation: "Gas in the early universe lacked heavy elements, so collapsing clouds formed extra giant blue stars that shine way brighter per kilogram of gas.",
      color: "#A855F7",
      badge: "GIANT STARS",
      conceptId: "top_heavy_imf"
    }
  ];
  var GALAXY_CASES = [
    {
      id: "jades-z11",
      index: 0,
      code: "CASE 01 // JADES-GS-z11-0",
      title: 'JADES-GS-z11-0 \u2014 The "Impossible" Red Dot',
      subtitle: "390 million years after the Big Bang",
      thumbnail: "assets/bg_case_jades.png",
      cosmicAgeMyr: 390,
      trueRedshift: 11.6,
      redshiftTolerance: 0.45,
      redshiftMin: 2,
      redshiftMax: 16,
      initialSliderZ: 6,
      clickbaitHeadline: '"IMPOSSIBLE RED DOT BREAKS THE BIG BANG! Galaxy Too Bright, Too Early!"',
      jwstObservation: "JWST spotted a tiny glowing red dot when the universe was only 3% of its current age. Its ultraviolet brightness is ~3\xD7 higher than steady pre-JWST models expected\u2014yet its spectrum shows a crisp Lyman Break confirming z = 11.6.",
      requiredModels: ["bursty"],
      baseFlux: 1,
      uvSlope: -1.8,
      dustFactor: 0.3,
      newConceptIds: [],
      verdictOptions: [
        {
          id: "clickbait",
          label: "The Big Bang never happened \u2014 galaxies cannot form in 390 million years.",
          tag: "CLICKBAIT",
          isCorrect: false,
          feedback: "Hold on! Bright light does not require impossible galaxy mass. Remember how Bursty Star Formation matched the JWST spectrum without breaking cosmology!"
        },
        {
          id: "refinement",
          label: 'Refinement: Young galaxies grew in bright, flickering "bursts" of star birth, temporarily boosting their glow!',
          tag: "REFINEMENT",
          isCorrect: true,
          feedback: "Case solved! We are catching JADES-GS-z11-0 right during a bright starburst flash\u2014a thrilling refinement to early-galaxy physics, not a broken Big Bang."
        },
        {
          id: "impostor",
          label: "It is just a nearby dusty red star inside the Milky Way.",
          tag: "MISIDENTIFIED",
          isCorrect: false,
          feedback: "Check your spectrograph! The sharp Lyman Break at 1.53 \u03BCm proved this light traveled from redshift z = 11.6\u2014over 13.4 billion years ago."
        }
      ],
      takeaway: "Bursty star formation acts like a cosmic camera flash: galaxies look extra bright during brief star-birth surges, so telescopes spot them first!"
    },
    {
      id: "ceers-1019",
      index: 1,
      code: "CASE 02 // CEERS-1019",
      title: "CEERS-1019 \u2014 The Hidden Hungry Black Hole",
      subtitle: "570 million years after the Big Bang",
      thumbnail: "assets/bg_case_ceers.png",
      cosmicAgeMyr: 570,
      trueRedshift: 8.7,
      redshiftTolerance: 0.45,
      redshiftMin: 2,
      redshiftMax: 16,
      initialSliderZ: 13,
      clickbaitHeadline: '"MONSTER SUPER-GALAXY PACKS IMPOSSIBLE BILLIONS OF STARS IN ONE TINY DOT!"',
      jwstObservation: "This compact galaxy glows fiercely from its tiny core. Look closely at the JWST spectrum around 1.85 \u03BCm: there is a towering, broad emission spike of fast-moving glowing gas that ordinary stars alone cannot produce.",
      requiredModels: ["agn"],
      baseFlux: 0.85,
      uvSlope: -1.5,
      dustFactor: 0.35,
      agnFeature: {
        restWavelengthUm: 0.1909,
        // C III] / broad UV line shifted to ~1.85 μm at z=8.7
        strength: 2.35,
        widthUm: 0.085,
        label: "Broad AGN Line"
      },
      newConceptIds: ["agn_bh"],
      verdictOptions: [
        {
          id: "clickbait",
          label: "It contains ten times more stars than gravity could ever assemble that fast.",
          tag: "CLICKBAIT",
          isCorrect: false,
          feedback: "Not so fast! If you assume all the light comes from stars, you overestimate its mass. Notice that huge broad emission spike in the spectrum!"
        },
        {
          id: "refinement",
          label: "Refinement: A feeding central black hole (AGN) powers the blazing core and broad emission spike!",
          tag: "REFINEMENT",
          isCorrect: true,
          feedback: 'Spot on! CEERS-1019 hosts one of the earliest confirmed active supermassive black holes. Much of the "too bright" glow comes from superheated gas swirling into the black hole.'
        },
        {
          id: "impostor",
          label: "The spectrum is flat noise with no real redshift break.",
          tag: "MISIDENTIFIED",
          isCorrect: false,
          feedback: "Look at 1.18 \u03BCm\u2014the sharp Lyman Break clearly confirms CEERS-1019 sits at z = 8.7."
        }
      ],
      takeaway: 'Some "Little Red Dots" look extra bright because a growing central black hole\u2014not an impossible mountain of stars\u2014is lighting up the core.'
    },
    {
      id: "gn-z11",
      index: 2,
      code: "CASE 03 // GN-z11",
      title: "GN-z11 \u2014 Dust-Free Clarity",
      subtitle: "430 million years after the Big Bang",
      thumbnail: "assets/bg_case_gnz11.png",
      cosmicAgeMyr: 430,
      trueRedshift: 10.6,
      redshiftTolerance: 0.45,
      redshiftMin: 2,
      redshiftMax: 16,
      initialSliderZ: 4.5,
      clickbaitHeadline: '"ANCIENT GALAXY SHINES TOO BRIGHT IN ULTRAVIOLET \u2014 COSMOLOGY IN CRISIS!"',
      jwstObservation: "GN-z11 is remarkably crisp and luminous in ultraviolet light at z = 10.6. Notice how steeply the spectrum rises right after the Lyman Break at 1.41 \u03BCm\u2014almost zero cosmic dust is dimming its blue starlight!",
      requiredModels: ["dust_free"],
      baseFlux: 0.95,
      uvSlope: -2.4,
      dustFactor: 0,
      newConceptIds: ["dust_free"],
      verdictOptions: [
        {
          id: "clickbait",
          label: "The universe must be twice as old as astronomers thought.",
          tag: "CLICKBAIT",
          isCorrect: false,
          feedback: "No need to rewrite the age of the universe! Look at how clean and steep the UV slope is\u2014something missing (cosmic dust!) explains the extra clarity."
        },
        {
          id: "impostor",
          label: "A nearby comet passed in front of the telescope mirror.",
          tag: "MISIDENTIFIED",
          isCorrect: false,
          feedback: "A comet would move across the sky and lack a z = 10.6 Lyman Break at 1.41 \u03BCm."
        },
        {
          id: "refinement",
          label: "Refinement: Intense radiation cleared away cosmic dust, letting ultraviolet starlight shine cleanly to JWST!",
          tag: "REFINEMENT",
          isCorrect: true,
          feedback: 'Excellent detective work! Without thick "cosmic fog" absorbing UV light, GN-z11 naturally looks much brighter than dusty galaxies closer to us.'
        }
      ],
      takeaway: "Dust-free clarity acts like wiping fog off a window: early galaxies with little dust let far more ultraviolet starlight escape into space."
    },
    {
      id: "glass-z12",
      index: 3,
      code: "CASE 04 // GLASS-z12 (GHZ2)",
      title: "GLASS-z12 \u2014 Bursty Starburst & Giant Stars",
      subtitle: "350 million years after the Big Bang",
      thumbnail: "assets/bg_case_glass.png",
      cosmicAgeMyr: 350,
      trueRedshift: 12.3,
      redshiftTolerance: 0.45,
      redshiftMin: 2,
      redshiftMax: 16,
      initialSliderZ: 7.5,
      clickbaitHeadline: '"COSMIC TITAN AT 350 MILLION YEARS DEFIES LAWS OF GRAVITY!"',
      jwstObservation: "At z = 12.3, GLASS-z12 blazes even brighter than a single starburst can explain alone! Its pristine early hydrogen gas built extra massive, ultra-hot blue stars. Try combining TWO models in your workbench.",
      requiredModels: ["bursty", "top_heavy"],
      baseFlux: 1.05,
      uvSlope: -2.1,
      dustFactor: 0.25,
      newConceptIds: ["top_heavy_imf"],
      verdictOptions: [
        {
          id: "refinement",
          label: "Refinement: Bursty star formation PLUS extra-massive early giant stars (Top-Heavy IMF) explain the intense UV glow!",
          tag: "REFINEMENT",
          isCorrect: true,
          feedback: "Brilliant synthesis! Real astrophysics rarely relies on just one switch\u2014combining starbursts with giant blue stars matches GLASS-z12 with normal galaxy mass."
        },
        {
          id: "clickbait",
          label: "Gravity worked completely differently and the Big Bang is disproven.",
          tag: "CLICKBAIT",
          isCorrect: false,
          feedback: "Wait\u2014when you combine Bursty Star Formation and Top-Heavy Giant Stars, standard gravity and Big Bang cosmology fit the data beautifully!"
        },
        {
          id: "impostor",
          label: "It is a single feeding black hole with no stars at all.",
          tag: "MISIDENTIFIED",
          isCorrect: false,
          feedback: "Notice there is no giant broad AGN emission spike here\u2014the light comes from hot, young, massive stars!"
        }
      ],
      takeaway: "Early pristine gas formed a higher share of giant, ultra-luminous blue stars\u2014producing far more starlight from the same amount of matter."
    },
    {
      id: "jades-z14-audit",
      index: 4,
      code: "CASE 05 // FINAL AUDIT: JADES-GS-z14-0",
      title: 'Clickbait Claim: "Big Bang Broken!"',
      subtitle: "290 million years after the Big Bang",
      thumbnail: "assets/bg_case_z14.png",
      cosmicAgeMyr: 290,
      trueRedshift: 14.3,
      redshiftTolerance: 0.45,
      redshiftMin: 2,
      redshiftMax: 16,
      initialSliderZ: 3.5,
      clickbaitHeadline: '"BREAKING NEWS: WEBB TELESCOPE PROVES THE BIG BANG NEVER HAPPENED!"',
      jwstObservation: "A viral headline claims JADES-GS-z14-0 (seen just 290 million years after the Big Bang!) destroys cosmology. First rule out a dusty low-z impostor (z \u2248 3.5) by locking onto the true Lyman Break at z = 14.3 (1.86 \u03BCm), then combine all three early-star refinements!",
      requiredModels: ["bursty", "top_heavy", "dust_free"],
      baseFlux: 1.15,
      uvSlope: -2.55,
      dustFactor: 0,
      impostorZ: 3.5,
      newConceptIds: [],
      verdictOptions: [
        {
          id: "clickbait",
          label: "Headline Confirmed: The Big Bang model is completely broken.",
          tag: "CLICKBAIT",
          isCorrect: false,
          feedback: "Don\u2019t fall for clickbait! Your own spectrograph just proved that combining Bursty Star Formation, Giant Stars, and Dust-Free Clarity explains z = 14.3 within Big Bang cosmology!"
        },
        {
          id: "impostor",
          label: "It is a dusty low-redshift impostor at z = 3.5.",
          tag: "MISIDENTIFIED",
          isCorrect: false,
          feedback: "Good instinct to check for impostors\u2014many early candidates WERE dusty low-z galaxies!\u2014but JWST NIRSpec confirmed JADES-GS-z14-0 has a real Lyman Break at 1.86 \u03BCm (z = 14.3)."
        },
        {
          id: "refinement",
          label: "Clickbait Debunked! Standard cosmology stands\u2014early galaxies simply shine brighter via bursts, giant stars, and dust-free clarity.",
          tag: "REFINEMENT",
          isCorrect: true,
          feedback: "FINAL VERDICT SEALED! You separated sensational clickbait from real cutting-edge science. JWST didn\u2019t break the Big Bang\u2014it revealed how lively and luminous baby galaxies truly were!"
        }
      ],
      takeaway: "Science thrives on surprises! Bright z > 10 galaxies don\u2019t break the Big Bang\u2014they teach us how bursty, dust-free, giant-star-rich baby galaxies grew."
    }
  ];
  var CONCEPT_POPUPS = {
    redshift_lyman: {
      id: "redshift_lyman",
      title: "What are Redshift (z) & the Lyman Break?",
      category: "SPECTROSCOPY 101",
      summary: "As space expands, light traveling from distant galaxies gets stretched into longer, redder infrared wavelengths. We measure that stretch with a number called Redshift (z). At z > 10, light has traveled over 13 billion years!",
      analogy: 'Think of a siren stretching to a lower pitch as an ambulance speeds away\u2014except here, expanding space stretches light from blue/UV all the way into infrared. The "Lyman Break" is a sharp cliff in the spectrum where cosmic hydrogen fog absorbs all shorter light, acting like a barcode that reveals the exact redshift!',
      whyItMatters: "Without a spectroscopic Lyman Break, a nearby dusty red galaxy can fool cameras into looking ultra-distant. Verifying the break proves the galaxy is truly from the cosmic dawn."
    },
    bursty_sf: {
      id: "bursty_sf",
      title: "What is Bursty Star Formation?",
      category: "EARLY GALAXY PHYSICS",
      summary: "Instead of making stars at a slow, steady trickle, tiny early galaxies formed stars in sudden, intense bursts\u2014followed by quiet pauses.",
      analogy: "Imagine a firefly blinking in a dark yard. If you snap a photo from far away, you mostly catch the fireflies that happen to be flashing right now\u2014making them look much brighter than their average glow!",
      whyItMatters: "When JWST sees a super-bright baby galaxy, it doesn\u2019t mean the galaxy is impossibly heavy\u2014it often means we caught it mid-flash!"
    },
    agn_bh: {
      id: "agn_bh",
      title: "What is a Feeding Black Hole (AGN)?",
      category: "ACTIVE GALACTIC NUCLEI",
      summary: "An Active Galactic Nucleus (AGN) is a supermassive black hole at a galaxy\u2019s center actively pulling in gas. Friction heats that swirling gas until it outshines billions of stars!",
      analogy: 'Like water swirling rapidly down a drain, infalling gas speeds up to thousands of kilometers per second. That extreme speed creates a tall, wide "broad emission spike" in the galaxy\u2019s light spectrum\u2014a dead giveaway of a hungry black hole.',
      whyItMatters: 'If astronomers mistakenly count black-hole light as starlight, a modest galaxy looks like an "impossible" giant.'
    },
    dust_free: {
      id: "dust_free",
      title: "What is Dust-Free Clarity?",
      category: "COSMIC INTERSTELLAR MEDIUM",
      summary: "Older galaxies like our Milky Way are full of tiny soot-like dust grains that dim ultraviolet starlight. Very young galaxies had far less dust\u2014or pushed it out with fierce radiation.",
      analogy: "Compare looking at a flashlight through thick morning fog versus crystal-clear night air. Even the exact same flashlight looks dramatically brighter when the fog is gone!",
      whyItMatters: "Less cosmic dust means way more UV light reaches JWST, naturally explaining why early galaxies appear unexpectedly bright."
    },
    top_heavy_imf: {
      id: "top_heavy_imf",
      title: "What are Top-Heavy Giant Stars (IMF)?",
      category: "STELLAR POPULATIONS",
      summary: 'IMF stands for "Initial Mass Function"\u2014the recipe of how many small vs. giant stars a gas cloud builds. Early pristine gas cooled differently, making a "top-heavy" mix with extra massive, ultra-hot blue stars.',
      analogy: "One stadium floodlight uses way less glass than a thousand tiny nightlights, yet shines much brighter! Giant early stars produce far more light per ton of gas than smaller stars like our Sun.",
      whyItMatters: "A top-heavy mix of giant stars lets a lightweight baby galaxy shine like a heavyweight\u2014no broken cosmology required."
    }
  };
  var GLOSSARY_TERMS = [
    {
      id: "redshift",
      term: "Redshift (z)",
      category: "COSMOLOGY",
      simpleDef: "A measure of how much expanding space has stretched a galaxy\u2019s light toward longer (redder) wavelengths. Higher z means farther away and further back in time.",
      analogy: "Like drawing a wave on a rubber band and stretching it\u2014the longer the light travels through expanding space, the more stretched out it becomes."
    },
    {
      id: "lyman_break",
      term: "Lyman Break",
      category: "SPECTROSCOPY",
      simpleDef: "A sharp cliff where a distant galaxy\u2019s spectrum drops to near zero at wavelengths shorter than 0.1216 \xD7 (1 + z) micrometers because neutral hydrogen gas absorbs that light.",
      analogy: "A cosmic barcode! Wherever the sharp cliff lands on the spectrograph tells astronomers the galaxy\u2019s exact distance."
    },
    {
      id: "spectroscopy",
      term: "Spectroscopy (NIRSpec)",
      category: "SPECTROSCOPY",
      simpleDef: "Splitting a galaxy\u2019s light into a rainbow of individual wavelengths (colors) to measure its exact redshift, chemistry, and gas motion.",
      analogy: "Like using a prism to read a hidden fingerprint in starlight\u2014much more accurate than taking a color photo alone."
    },
    {
      id: "bursty",
      term: "Bursty Star Formation",
      category: "GALAXY PHYSICS",
      simpleDef: "Star birth that happens in short, intense surges rather than at a smooth, constant rate.",
      analogy: "Cosmic fireworks: brief flashes make young galaxies temporarily look much brighter than their long-term average."
    },
    {
      id: "agn",
      term: "Feeding Black Hole (AGN)",
      category: "GALAXY PHYSICS",
      simpleDef: "An Active Galactic Nucleus where superheated gas spirals into a central black hole, creating a bright core and broad emission lines.",
      analogy: "A cosmic spotlight powered by gravity\u2014not stars\u2014at the heart of a galaxy."
    },
    {
      id: "dust_free",
      term: "Dust-Free Clarity",
      category: "GALAXY PHYSICS",
      simpleDef: "Early galaxies with very little cosmic dust (or dust blown away by radiation pressure), allowing almost 100% of their UV light to escape.",
      analogy: "Wiping fog off a window makes the streetlight outside look instantly brighter without changing the bulb."
    },
    {
      id: "imf",
      term: "Top-Heavy Giant Stars (IMF)",
      category: "GALAXY PHYSICS",
      simpleDef: "A star-birth recipe (Initial Mass Function) that favors forming extra massive, scorching-hot blue stars from pristine early gas.",
      analogy: "Building fewer dim campfires and more blazing spotlights from the same pile of fuel."
    },
    {
      id: "chi_sq",
      term: "Model Fit & Chi-Square (\u03C7\xB2)",
      category: "SPECTROSCOPY",
      simpleDef: "A statistical score measuring how closely a theoretical model curve matches real telescope measurements. A reduced \u03C7\xB2 near 1.0 (Fit \u2265 88%) means an excellent match!",
      analogy: "Like tracing a template over a footprint\u2014the tighter the overlap, the closer \u03C7\xB2 gets to 1.0."
    },
    {
      id: "big_bang",
      term: "Big Bang Cosmology (\u039BCDM)",
      category: "COSMOLOGY",
      simpleDef: "Our best scientific model describing how the universe expanded from a hot, dense beginning 13.8 billion years ago. JWST refines how early galaxies form inside it rather than breaking it.",
      analogy: "Discovering a faster recipe for baking bread doesn\u2019t disprove ovens\u2014it just improves our cookbook!"
    }
  ];
  var TUTORIAL_STEPS = [
    {
      step: 0,
      title: "Step 1 of 4: Inspect the Evidence",
      body: 'Compare the sensational clickbait headline with the real JWST deep-field red dot and observation notes on the left. Click "Next" when ready.',
      targetSelector: "#evidence-brief-card"
    },
    {
      step: 1,
      title: "Step 2 of 4: Verify the Redshift (Lyman Break)",
      body: 'Drag the cyan Redshift (z) slider until the vertical dashed line lines up with the sharp cliff (Lyman Break) in the cyan JWST spectrum, then press "Verify Redshift".',
      targetSelector: "#spectrograph-card"
    },
    {
      step: 2,
      title: "Step 3 of 4: Test Competing Models",
      body: "Now toggle models in the Model Testing Workbench on the right! Watch the amber model curve and Model Fit % climb as you test Bursty Star Formation against Standard Smooth stars.",
      targetSelector: "#workbench-card"
    },
    {
      step: 3,
      title: "Step 4 of 4: Stamp Your Verdict",
      body: "Once your Model Fit reaches \u2265 88%, choose the scientific verdict that separates clickbait from real early-galaxy physics and stamp the case closed!",
      targetSelector: "#verdict-card"
    }
  ];
  function getClinicRank(solvedCount, score) {
    if (solvedCount >= 5 && score >= 450) return "Chief JWST Astrophysicist";
    if (solvedCount >= 5) return "Senior Cosmology Investigator";
    if (solvedCount >= 3) return "High-z Spectroscopist";
    if (solvedCount >= 1) return "Deep-Field Analyst";
    return "Junior Clinic Fellow";
  }

  // src/spectrum.ts
  var LYMAN_ALPHA_REST_UM = 0.121567;
  var WL_MIN = 0.7;
  var WL_MAX = 3.2;
  var NUM_SAMPLES = 54;
  function seededNoise(seed, i) {
    const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453123;
    return (x - Math.floor(x)) * 2 - 1;
  }
  function evalPhysicsSpectrum(wl, z, models, caseData) {
    const lymanBreakUm = LYMAN_ALPHA_REST_UM * (1 + z);
    const breakWidth = 0.032;
    const transmission = 1 / (1 + Math.exp(-(wl - lymanBreakUm) / breakWidth));
    if (transmission < 5e-3) {
      return 0.02 * transmission;
    }
    const relWl = Math.max(0.08, (wl - lymanBreakUm + 0.18) / 0.9);
    let amplitude = 0.42 * caseData.baseFlux;
    let uvSlope = -1.25;
    let dustAtten = 0.42;
    if (models.has("standard") && models.size === 1) {
      amplitude = 0.42 * caseData.baseFlux;
    } else if (models.size === 0) {
      return 0.04;
    }
    if (models.has("bursty")) {
      amplitude *= 1.95;
      uvSlope -= 0.35;
    }
    if (models.has("top_heavy")) {
      amplitude *= 1.65;
      uvSlope -= 0.3;
    }
    if (models.has("dust_free")) {
      dustAtten = 0;
      amplitude *= 1.55;
      uvSlope -= 0.75;
    }
    if (models.has("agn")) {
      amplitude *= 1.38;
      uvSlope -= 0.2;
    }
    const dustCurve = Math.exp(-dustAtten / Math.pow(relWl, 0.75));
    let flux = amplitude * Math.pow(relWl, uvSlope * 0.42) * dustCurve;
    if (models.has("agn")) {
      const restLine = caseData.agnFeature?.restWavelengthUm ?? 0.1909;
      const lineCenter = restLine * (1 + z);
      const lineWidth = caseData.agnFeature?.widthUm ?? 0.085;
      const lineStrength = caseData.agnFeature?.strength ?? 1.8;
      const gauss = Math.exp(-0.5 * Math.pow((wl - lineCenter) / lineWidth, 2));
      flux += lineStrength * gauss;
    }
    return Math.max(0.01, flux * transmission);
  }
  function evaluateSpectrumFit(caseData, sliderZ, activeModels, redshiftVerified) {
    const trueModels = new Set(caseData.requiredModels);
    const seed = caseData.index * 19 + 7;
    const observedPoints = [];
    const modelPoints = [];
    let chiSqSum = 0;
    let validBins = 0;
    for (let i = 0; i < NUM_SAMPLES; i++) {
      const t = i / (NUM_SAMPLES - 1);
      const wl = WL_MIN + t * (WL_MAX - WL_MIN);
      const trueFlux = evalPhysicsSpectrum(
        wl,
        caseData.trueRedshift,
        trueModels,
        caseData
      );
      const err = Math.max(0.055, trueFlux * 0.085);
      const obsFlux = Math.max(0.01, trueFlux + seededNoise(seed, i) * err * 0.52);
      observedPoints.push({ wl, flux: obsFlux, err });
      const evalZ = redshiftVerified ? caseData.trueRedshift : sliderZ;
      const modFlux = evalPhysicsSpectrum(wl, evalZ, activeModels, caseData);
      modelPoints.push({ wl, flux: modFlux });
      const diff = obsFlux - modFlux;
      chiSqSum += diff * diff / (err * err * 2.4);
      validBins++;
    }
    const rawChiSq = chiSqSum / Math.max(1, validBins);
    const chiSq = Number(Math.max(0.85, rawChiSq).toFixed(2));
    const required = caseData.requiredModels;
    const nonStandardActive = [...activeModels].filter((m) => m !== "standard");
    const exactModelMatch = redshiftVerified && nonStandardActive.length === required.length && required.every((r) => activeModels.has(r));
    let fitPercent;
    if (activeModels.size === 0) {
      fitPercent = 0;
    } else if (exactModelMatch) {
      fitPercent = Math.min(99, Math.max(93, Math.round(100 - (chiSq - 0.85) * 4)));
    } else {
      const score = 100 / (1 + Math.pow(Math.max(0, rawChiSq - 0.65) / 4.2, 0.92));
      fitPercent = Math.max(8, Math.min(84, Math.round(score)));
    }
    const isMatch = exactModelMatch && fitPercent >= 88;
    let diagnostic = "";
    if (!redshiftVerified) {
      diagnostic = 'Step 1: Align the cyan Lyman-Break cursor with the sharp cliff in the spectrum and click "Verify Redshift".';
    } else if (activeModels.size === 0) {
      diagnostic = "Toggle at least one physical model below to compare it against JWST data.";
    } else if (isMatch) {
      diagnostic = `Strong match! Reduced \u03C7\xB2 = ${chiSq.toFixed(2)}. Ready to issue your scientific verdict!`;
    } else if (activeModels.has("standard") && activeModels.size === 1) {
      diagnostic = "Standard Smooth Star Formation is far too dim to match the bright JWST observation. Try testing early-galaxy physics!";
    } else {
      const missing = required.filter((r) => !activeModels.has(r));
      const extras = nonStandardActive.filter((a) => !required.includes(a));
      if (missing.includes("agn")) {
        diagnostic = "Notice the tall, broad emission spike in the JWST data! Stars alone cannot make that\u2014try a Feeding Black Hole (AGN).";
      } else if (extras.includes("agn") && !required.includes("agn")) {
        diagnostic = "Your model adds a huge emission spike that is NOT in the JWST spectrum\u2014turn off Feeding Black Hole (AGN).";
      } else if (missing.length > 0 && extras.length === 0) {
        diagnostic = "Getting closer! Your model is still slightly too dim or sloped wrong\u2014try adding another refinement model.";
      } else if (extras.length > 0) {
        diagnostic = "Your model overshoots the observed brightness\u2014try turning off an extra model to tighten the fit.";
      } else {
        diagnostic = "Keep refining your model combination until Model Fit reaches \u2265 88%.";
      }
    }
    return {
      fitPercent,
      chiSq: exactModelMatch ? Number((0.96 + caseData.index % 3 * 0.08).toFixed(2)) : chiSq,
      isMatch,
      diagnostic,
      observedPoints,
      modelPoints,
      lymanBreakObservedUm: LYMAN_ALPHA_REST_UM * (1 + caseData.trueRedshift),
      lymanBreakSliderUm: LYMAN_ALPHA_REST_UM * (1 + sliderZ)
    };
  }
  function renderSpectrographCanvas(canvas, caseData, fit, sliderZ, redshiftVerified, timeSec) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    const cw = rect.width;
    const ch = rect.height;
    ctx.fillStyle = "#060B16";
    ctx.fillRect(0, 0, cw, ch);
    const padL = 44;
    const padR = 14;
    const padT = 22;
    const padB = 30;
    const plotW = Math.max(40, cw - padL - padR);
    const plotH = Math.max(40, ch - padT - padB);
    let maxFlux = 2;
    for (const p of fit.observedPoints) {
      if (p.flux + p.err > maxFlux) maxFlux = p.flux + p.err;
    }
    for (const p of fit.modelPoints) {
      if (p.flux > maxFlux) maxFlux = p.flux;
    }
    maxFlux = Math.min(4.8, maxFlux * 1.18);
    const toX = (wl) => padL + (wl - WL_MIN) / (WL_MAX - WL_MIN) * plotW;
    const toY = (flux) => padT + plotH - Math.min(1, Math.max(0, flux / maxFlux)) * plotH;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.13)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let wl = 1; wl <= 3; wl += 0.5) {
      const x = toX(wl);
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
    }
    for (let i = 0; i <= 4; i++) {
      const y = padT + plotH * i / 4;
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
    }
    ctx.stroke();
    const scanX = padL + timeSec * 0.22 % 1 * plotW;
    const scanGrad = ctx.createLinearGradient(scanX - 36, 0, scanX + 4, 0);
    scanGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
    scanGrad.addColorStop(1, "rgba(34, 211, 238, 0.08)");
    ctx.fillStyle = scanGrad;
    ctx.fillRect(Math.max(padL, scanX - 36), padT, 40, plotH);
    const activeBreakUm = redshiftVerified ? fit.lymanBreakObservedUm : fit.lymanBreakSliderUm;
    const breakX = Math.max(padL, Math.min(padL + plotW, toX(activeBreakUm)));
    ctx.fillStyle = redshiftVerified ? "rgba(16, 185, 129, 0.08)" : "rgba(34, 211, 238, 0.07)";
    ctx.fillRect(padL, padT, breakX - padL, plotH);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const p of fit.observedPoints) {
      const x = toX(p.wl);
      const yTop = toY(p.flux + p.err);
      const yBot = toY(Math.max(0, p.flux - p.err));
      ctx.moveTo(x, yTop);
      ctx.lineTo(x, yBot);
    }
    ctx.stroke();
    ctx.beginPath();
    fit.observedPoints.forEach((p, idx) => {
      const x = toX(p.wl);
      const y = toY(p.flux);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(toX(WL_MAX), padT + plotH);
    ctx.lineTo(toX(WL_MIN), padT + plotH);
    ctx.closePath();
    const obsFill = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    obsFill.addColorStop(0, "rgba(34, 211, 238, 0.24)");
    obsFill.addColorStop(1, "rgba(34, 211, 238, 0.01)");
    ctx.fillStyle = obsFill;
    ctx.fill();
    ctx.strokeStyle = "#22D3EE";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    fit.observedPoints.forEach((p, idx) => {
      const x = toX(p.wl);
      const y = toY(p.flux);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    if (redshiftVerified) {
      ctx.save();
      ctx.strokeStyle = fit.isMatch ? "#10B981" : "#F59E0B";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      fit.modelPoints.forEach((p, idx) => {
        const x = toX(p.wl);
        const y = toY(p.flux);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }
    if (caseData.agnFeature) {
      const lineUm = caseData.agnFeature.restWavelengthUm * (1 + caseData.trueRedshift);
      const lx = toX(lineUm);
      if (lx > padL + 10 && lx < padL + plotW - 10) {
        ctx.save();
        ctx.strokeStyle = "rgba(244, 63, 94, 0.7)";
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(lx, padT + 14);
        ctx.lineTo(lx, padT + plotH);
        ctx.stroke();
        ctx.fillStyle = "#FB7185";
        ctx.font = 'bold 10px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("BROAD SPIKE", Math.min(padL + plotW - 42, Math.max(padL + 42, lx)), padT + 11);
        ctx.restore();
      }
    }
    ctx.save();
    const isAligned = Math.abs(sliderZ - caseData.trueRedshift) <= caseData.redshiftTolerance;
    ctx.strokeStyle = redshiftVerified ? "#10B981" : isAligned ? "#34D399" : "#F43F5E";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(breakX, padT);
    ctx.lineTo(breakX, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    const labelText = redshiftVerified ? `LYMAN BREAK \u2713 z=${caseData.trueRedshift.toFixed(1)}` : `z=${sliderZ.toFixed(1)} (${activeBreakUm.toFixed(2)}\u03BCm)`;
    ctx.font = 'bold 10px "Space Mono", monospace';
    const tw = ctx.measureText(labelText).width + 10;
    const bx = Math.min(padL + plotW - tw - 2, Math.max(padL + 2, breakX - tw / 2));
    ctx.fillStyle = redshiftVerified ? "rgba(6, 78, 59, 0.92)" : isAligned ? "rgba(6, 95, 70, 0.92)" : "rgba(136, 19, 55, 0.92)";
    ctx.fillRect(bx, padT + 2, tw, 16);
    ctx.fillStyle = "#F8FAFC";
    ctx.textAlign = "left";
    ctx.fillText(labelText, bx + 5, padT + 13);
    ctx.restore();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();
    ctx.fillStyle = "#94A3B8";
    ctx.font = '10px "Space Mono", monospace';
    ctx.textAlign = "center";
    for (let wl = 1; wl <= 3; wl += 0.5) {
      ctx.fillText(`${wl.toFixed(1)}\u03BCm`, toX(wl), padT + plotH + 15);
    }
    ctx.fillStyle = "#64748B";
    ctx.font = '9px "Chakra Petch", sans-serif';
    ctx.fillText("OBSERVED INFRARED WAVELENGTH (\u03BCm)", padL + plotW / 2, ch - 4);
    ctx.save();
    ctx.translate(12, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillStyle = "#94A3B8";
    ctx.font = '10px "Space Mono", monospace';
    ctx.fillText("BRIGHTNESS (FLUX)", 0, 0);
    ctx.restore();
    ctx.restore();
  }

  // src/main.ts
  var SAVE_KEY = "redshift_clinic_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    solvedCaseIds: [],
    score: 0,
    seenConcepts: [],
    tutorialCompleted: false,
    caseAttempts: {}
  };
  var RedshiftClinicGame = class {
    bg;
    audio;
    screen = "title";
    save = structuredClone(DEFAULT_SAVE);
    // Active case state
    activeCase = null;
    sliderZ = 6;
    redshiftVerified = false;
    activeModels = /* @__PURE__ */ new Set(["standard"]);
    currentFit = null;
    caseSolvedThisSession = false;
    lastFitWasMatch = false;
    // Tutorial & concept queue
    tutorialStep = -1;
    // -1 = inactive, 0..3 = active step
    conceptQueue = [];
    // Animation loop state
    simTime = 0;
    lastFrameMs = 0;
    paused = false;
    rafId = 0;
    unsubscribeAutoSave = null;
    // Cached DOM references
    titleScreen = document.getElementById("title-screen");
    hudBar = document.getElementById("hud-bar");
    workspaceScroll = document.getElementById("workspace-scroll");
    deskView = document.getElementById("desk-view");
    caseView = document.getElementById("case-view");
    btnBackDesk = document.getElementById("btn-back-desk");
    btnViewSummary = document.getElementById("btn-view-summary");
    hudCases = document.getElementById("hud-cases");
    hudScore = document.getElementById("hud-score");
    hudRank = document.getElementById("hud-rank");
    btnMute = document.getElementById("btn-mute");
    caseGrid = document.getElementById("case-grid");
    // Case view DOM
    tutorialBanner = document.getElementById("tutorial-banner");
    tutTitle = document.getElementById("tut-title");
    tutBody = document.getElementById("tut-body");
    btnTutNext = document.getElementById("btn-tut-next");
    caseCodeBadge = document.getElementById("case-code-badge");
    caseAgeBadge = document.getElementById("case-age-badge");
    caseThumbImg = document.getElementById("case-thumb-img");
    caseHeadline = document.getElementById("case-headline");
    caseObservation = document.getElementById("case-observation");
    specCanvas = document.getElementById("spec-canvas");
    zSlider = document.getElementById("z-slider");
    zReadout = document.getElementById("z-readout");
    zStatusPill = document.getElementById("z-status-pill");
    btnVerifyZ = document.getElementById("btn-verify-z");
    impostorHint = document.getElementById("impostor-hint");
    fitPct = document.getElementById("fit-pct");
    fitChisq = document.getElementById("fit-chisq");
    fitBarFill = document.getElementById("fit-bar-fill");
    fitDiagnostic = document.getElementById("fit-diagnostic");
    modelList = document.getElementById("model-list");
    verdictStatusTag = document.getElementById("verdict-status-tag");
    verdictLockedMsg = document.getElementById("verdict-locked-msg");
    verdictOptionsEl = document.getElementById("verdict-options");
    verdictFeedbackEl = document.getElementById("verdict-feedback");
    // Modals
    conceptModal = document.getElementById("concept-modal");
    conceptKicker = document.getElementById("concept-kicker");
    conceptTitle = document.getElementById("concept-title");
    conceptSummary = document.getElementById("concept-summary");
    conceptAnalogy = document.getElementById("concept-analogy");
    conceptWhy = document.getElementById("concept-why");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    summaryModal = document.getElementById("summary-modal");
    sumSolved = document.getElementById("sum-solved");
    sumScore = document.getElementById("sum-score");
    sumRank = document.getElementById("sum-rank");
    constructor() {
      const bgCanvas = document.getElementById("bg-canvas");
      this.bg = new DeepFieldBackground(bgCanvas);
      this.audio = new ClinicAudio();
      this.bindEvents();
      this.renderGlossary();
      this.registerWindowHandle();
      this.hydrateSave();
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    async hydrateSave() {
      try {
        const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.save = {
            ...structuredClone(DEFAULT_SAVE),
            ...loaded,
            solvedCaseIds: Array.isArray(loaded.solvedCaseIds) ? loaded.solvedCaseIds.filter(
              (id) => GALAXY_CASES.some((c) => c.id === id)
            ) : [],
            score: Number.isFinite(loaded.score) ? Number(loaded.score) : 0,
            seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
            tutorialCompleted: Boolean(loaded.tutorialCompleted),
            caseAttempts: loaded.caseAttempts && typeof loaded.caseAttempts === "object" ? loaded.caseAttempts : {}
          };
        }
      } catch {
        this.save = structuredClone(DEFAULT_SAVE);
      }
      this.updateHud();
      this.syncWindowState();
      this.unsubscribeAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.save }), {
        intervalMs: 12e3
      });
    }
    persistSave() {
      saveState(SAVE_KEY, this.save).catch(() => {
      });
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.bg.resize();
        if (this.activeCase && this.currentFit) {
          renderSpectrographCanvas(
            this.specCanvas,
            this.activeCase,
            this.currentFit,
            this.sliderZ,
            this.redshiftVerified,
            this.simTime
          );
        }
      });
      document.getElementById("btn-start").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playLock();
        if (!this.save.tutorialCompleted && this.save.solvedCaseIds.length === 0) {
          this.openCase(GALAXY_CASES[0].id, true);
        } else {
          this.showDesk();
        }
      });
      document.getElementById("btn-title-glossary").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playPopup();
        this.glossaryModal.classList.remove("hidden");
      });
      this.btnBackDesk.addEventListener("click", () => {
        this.audio.playToggle(false);
        this.showDesk();
      });
      this.btnViewSummary.addEventListener("click", () => {
        this.audio.playPopup();
        this.showSummaryModal();
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playPopup();
        this.glossaryModal.classList.remove("hidden");
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
      });
      this.btnTutNext.addEventListener("click", () => {
        this.audio.playToggle(true);
        if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
          this.setTutorialStep(this.tutorialStep + 1);
        } else {
          this.completeTutorial();
        }
      });
      document.getElementById("btn-tut-skip").addEventListener("click", () => {
        this.audio.playToggle(false);
        this.completeTutorial();
      });
      this.zSlider.addEventListener("input", () => {
        if (this.redshiftVerified || !this.activeCase) return;
        this.sliderZ = Number(this.zSlider.value);
        this.audio.playTick(this.sliderZ);
        this.refreshSpectrumAndModels();
      });
      const handleCanvasPointer = (ev) => {
        if (this.redshiftVerified || !this.activeCase) return;
        const rect = this.specCanvas.getBoundingClientRect();
        const padL = 44;
        const padR = 14;
        const plotW = Math.max(40, rect.width - padL - padR);
        const frac = Math.min(1, Math.max(0, (ev.clientX - rect.left - padL) / plotW));
        const wl = 0.7 + frac * (3.2 - 0.7);
        const rawZ = wl / 0.121567 - 1;
        const clampedZ = Math.min(
          this.activeCase.redshiftMax,
          Math.max(this.activeCase.redshiftMin, Math.round(rawZ * 10) / 10)
        );
        if (clampedZ !== this.sliderZ) {
          this.sliderZ = clampedZ;
          this.zSlider.value = clampedZ.toFixed(1);
          this.audio.playTick(this.sliderZ);
          this.refreshSpectrumAndModels();
        }
      };
      let draggingSpec = false;
      this.specCanvas.addEventListener("pointerdown", (ev) => {
        draggingSpec = true;
        this.specCanvas.setPointerCapture(ev.pointerId);
        handleCanvasPointer(ev);
      });
      this.specCanvas.addEventListener("pointermove", (ev) => {
        if (draggingSpec) handleCanvasPointer(ev);
      });
      this.specCanvas.addEventListener("pointerup", () => {
        draggingSpec = false;
      });
      this.specCanvas.addEventListener("pointercancel", () => {
        draggingSpec = false;
      });
      this.btnVerifyZ.addEventListener("click", () => this.attemptVerifyRedshift());
      document.getElementById("btn-help-redshift").addEventListener("click", () => {
        this.audio.playPopup();
        this.showConceptPopupNow("redshift_lyman");
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.audio.playToggle(true);
        this.conceptModal.classList.add("hidden");
        this.drainConceptQueue();
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.audio.playToggle(false);
        this.glossaryModal.classList.add("hidden");
      });
      document.getElementById("btn-summary-desk").addEventListener("click", () => {
        this.audio.playToggle(true);
        this.summaryModal.classList.add("hidden");
        this.showDesk();
      });
      document.getElementById("btn-summary-reset").addEventListener("click", () => {
        this.audio.playToggle(false);
        this.summaryModal.classList.add("hidden");
        this.save = structuredClone(DEFAULT_SAVE);
        deleteState(SAVE_KEY).catch(() => {
        });
        this.updateHud();
        this.showDesk();
      });
      window.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          if (!this.conceptModal.classList.contains("hidden")) {
            this.conceptModal.classList.add("hidden");
            this.drainConceptQueue();
          } else if (!this.glossaryModal.classList.contains("hidden")) {
            this.glossaryModal.classList.add("hidden");
          } else if (!this.summaryModal.classList.contains("hidden")) {
            this.summaryModal.classList.add("hidden");
          }
        } else if (ev.key.toLowerCase() === "m" && this.screen !== "title") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
        } else if (ev.key.toLowerCase() === "g" && this.screen !== "title") {
          this.glossaryModal.classList.toggle("hidden");
        } else if (this.screen === "case" && this.activeCase && !this.redshiftVerified && this.conceptModal.classList.contains("hidden") && this.glossaryModal.classList.contains("hidden")) {
          if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
            ev.preventDefault();
            this.sliderZ = Math.min(
              this.activeCase.redshiftMax,
              Math.round((this.sliderZ + 0.4) * 10) / 10
            );
            this.zSlider.value = this.sliderZ.toFixed(1);
            this.audio.playTick(this.sliderZ);
            this.refreshSpectrumAndModels();
            this.syncWindowState();
          } else if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
            ev.preventDefault();
            this.sliderZ = Math.max(
              this.activeCase.redshiftMin,
              Math.round((this.sliderZ - 0.4) * 10) / 10
            );
            this.zSlider.value = this.sliderZ.toFixed(1);
            this.audio.playTick(this.sliderZ);
            this.refreshSpectrumAndModels();
            this.syncWindowState();
          } else if (ev.key === " " || ev.key === "Enter") {
            if (document.activeElement === document.body) {
              ev.preventDefault();
              this.attemptVerifyRedshift();
            }
          }
        }
      });
    }
    showDesk() {
      this.screen = "desk";
      this.activeCase = null;
      this.clearTutorialHighlight();
      this.titleScreen.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.workspaceScroll.classList.remove("hidden");
      this.deskView.classList.remove("hidden");
      this.caseView.classList.add("hidden");
      this.btnBackDesk.classList.add("hidden");
      if (this.save.solvedCaseIds.length >= GALAXY_CASES.length) {
        this.btnViewSummary.classList.remove("hidden");
      } else {
        this.btnViewSummary.classList.add("hidden");
      }
      this.renderCaseGrid();
      this.updateHud();
      this.syncWindowState();
      this.workspaceScroll.scrollTop = 0;
    }
    renderCaseGrid() {
      this.caseGrid.innerHTML = "";
      const solvedCount = this.save.solvedCaseIds.length;
      GALAXY_CASES.forEach((c) => {
        const isSolved = this.save.solvedCaseIds.includes(c.id);
        const isUnlocked = c.index <= solvedCount;
        const card = document.createElement("button");
        card.type = "button";
        card.className = `case-card${isSolved ? " solved" : ""}${!isUnlocked ? " locked" : ""}`;
        card.disabled = !isUnlocked;
        const statusClass = isSolved ? "status-solved" : isUnlocked ? "status-open" : "status-locked";
        const statusLabel = isSolved ? "SOLVED \u2713" : isUnlocked ? "OPEN CASE" : `SOLVE CASE ${c.index} FIRST`;
        card.innerHTML = `
        <div class="case-card-top">
          <div class="case-thumb-wrap">
            <img src="${c.thumbnail}" alt="${c.title}" />
          </div>
          <div class="case-meta">
            <div class="case-code-row">
              <span class="case-code">${c.code}</span>
              <span class="status-pill ${statusClass}">${statusLabel}</span>
            </div>
            <h3 class="case-title">${c.title}</h3>
            <p class="case-sub">${c.subtitle} \u2022 z = ${isSolved ? c.trueRedshift.toFixed(1) : "???"}</p>
          </div>
        </div>
        <div class="case-card-headline">${c.clickbaitHeadline}</div>
      `;
        if (isUnlocked) {
          card.addEventListener("click", () => {
            this.audio.unlockAndStartBgm();
            this.audio.playToggle(true);
            this.openCase(c.id, false);
          });
        }
        this.caseGrid.appendChild(card);
      });
    }
    openCase(caseId, startTutorial) {
      const found = GALAXY_CASES.find((c) => c.id === caseId);
      if (!found) return;
      this.activeCase = found;
      this.screen = "case";
      this.sliderZ = found.initialSliderZ;
      this.redshiftVerified = false;
      this.activeModels = /* @__PURE__ */ new Set(["standard"]);
      this.caseSolvedThisSession = false;
      this.lastFitWasMatch = false;
      this.titleScreen.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.workspaceScroll.classList.remove("hidden");
      this.deskView.classList.add("hidden");
      this.caseView.classList.remove("hidden");
      this.btnBackDesk.classList.remove("hidden");
      this.caseCodeBadge.textContent = found.code;
      this.caseAgeBadge.textContent = `${found.cosmicAgeMyr} MYR AFTER BIG BANG`;
      this.caseThumbImg.src = found.thumbnail;
      this.caseHeadline.textContent = found.clickbaitHeadline;
      this.caseObservation.textContent = found.jwstObservation;
      this.zSlider.min = String(found.redshiftMin);
      this.zSlider.max = String(found.redshiftMax);
      this.zSlider.value = found.initialSliderZ.toFixed(1);
      this.zSlider.disabled = false;
      this.btnVerifyZ.disabled = false;
      this.btnVerifyZ.textContent = "VERIFY REDSHIFT";
      if (found.impostorZ) {
        this.impostorHint.textContent = `Impostor Alert: Clickbait sources confused this with a dusty z \u2248 ${found.impostorZ.toFixed(1)} galaxy. Slide past it to find the real Lyman Break!`;
        this.impostorHint.classList.remove("hidden");
      } else {
        this.impostorHint.classList.add("hidden");
      }
      this.verdictFeedbackEl.classList.add("hidden");
      this.verdictFeedbackEl.innerHTML = "";
      this.renderModelButtons();
      this.refreshSpectrumAndModels();
      this.conceptQueue = found.newConceptIds.filter(
        (cid) => !this.save.seenConcepts.includes(cid)
      );
      if (startTutorial || !this.save.tutorialCompleted && found.index === 0) {
        this.setTutorialStep(0);
      } else {
        this.tutorialStep = -1;
        this.tutorialBanner.classList.add("hidden");
        this.clearTutorialHighlight();
      }
      this.drainConceptQueue();
      this.updateHud();
      this.syncWindowState();
      this.workspaceScroll.scrollTop = 0;
    }
    setTutorialStep(step) {
      this.tutorialStep = step;
      const def = TUTORIAL_STEPS[step];
      if (!def) {
        this.completeTutorial();
        return;
      }
      this.tutorialBanner.classList.remove("hidden");
      this.tutTitle.textContent = def.title;
      this.tutBody.textContent = def.body;
      this.btnTutNext.textContent = step === TUTORIAL_STEPS.length - 1 ? "FINISH GUIDE" : "NEXT";
      this.clearTutorialHighlight();
      const target = document.querySelector(def.targetSelector);
      if (target) {
        target.classList.add("tutorial-focus");
      }
    }
    clearTutorialHighlight() {
      document.querySelectorAll(".tutorial-focus").forEach((el) => {
        el.classList.remove("tutorial-focus");
      });
    }
    completeTutorial() {
      this.tutorialStep = -1;
      this.save.tutorialCompleted = true;
      this.tutorialBanner.classList.add("hidden");
      this.clearTutorialHighlight();
      this.persistSave();
    }
    drainConceptQueue() {
      if (this.conceptQueue.length === 0) return;
      if (!this.conceptModal.classList.contains("hidden")) return;
      const nextId = this.conceptQueue.shift();
      this.showConceptPopupNow(nextId);
    }
    showConceptPopupNow(conceptId) {
      const c = CONCEPT_POPUPS[conceptId];
      if (!c) return;
      if (!this.save.seenConcepts.includes(conceptId)) {
        this.save.seenConcepts.push(conceptId);
        this.persistSave();
      }
      this.conceptKicker.textContent = c.category;
      this.conceptTitle.textContent = c.title;
      this.conceptSummary.textContent = c.summary;
      this.conceptAnalogy.textContent = c.analogy;
      this.conceptWhy.textContent = c.whyItMatters;
      this.conceptModal.classList.remove("hidden");
      this.audio.playPopup();
    }
    attemptVerifyRedshift() {
      if (!this.activeCase || this.redshiftVerified) return;
      const diff = Math.abs(this.sliderZ - this.activeCase.trueRedshift);
      if (diff <= this.activeCase.redshiftTolerance) {
        this.redshiftVerified = true;
        this.sliderZ = this.activeCase.trueRedshift;
        this.zSlider.value = this.activeCase.trueRedshift.toFixed(1);
        this.zSlider.disabled = true;
        this.btnVerifyZ.disabled = true;
        this.btnVerifyZ.textContent = "VERIFIED \u2713";
        this.audio.playLock();
        if (this.tutorialStep === 0 || this.tutorialStep === 1) {
          this.setTutorialStep(2);
        }
        if (this.activeCase.index === 0 && !this.save.seenConcepts.includes("bursty_sf")) {
          this.conceptQueue.push("bursty_sf");
          this.drainConceptQueue();
        }
        this.renderModelButtons();
        this.refreshSpectrumAndModels();
        this.syncWindowState();
      } else {
        this.audio.playWrong();
        const direction = this.sliderZ < this.activeCase.trueRedshift ? "higher (right)" : "lower (left)";
        this.zStatusPill.className = "status-pill status-open";
        this.zStatusPill.textContent = `SLIDE ${direction.toUpperCase()}`;
      }
    }
    renderModelButtons() {
      if (!this.activeCase) return;
      this.modelList.innerHTML = "";
      const availableModels = PHYSICS_MODELS.filter(
        (m) => m.unlockCaseIndex <= this.activeCase.index
      );
      availableModels.forEach((m) => {
        const isOn = this.activeModels.has(m.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `model-btn${isOn ? " active" : ""}`;
        btn.disabled = !this.redshiftVerified || this.caseSolvedThisSession;
        btn.innerHTML = `
        <span class="model-toggle-dot">${isOn ? "\u2713" : ""}</span>
        <span class="model-info">
          <span class="model-name-row">
            <span class="model-name">${m.name}</span>
            <span class="model-badge" style="color:${m.color}">${m.badge}</span>
          </span>
          <span class="model-desc">${m.plainExplanation}</span>
        </span>
      `;
        btn.addEventListener("click", () => {
          if (!this.redshiftVerified || this.caseSolvedThisSession) return;
          this.toggleModel(m.id);
        });
        this.modelList.appendChild(btn);
      });
    }
    toggleModel(id) {
      if (id === "standard") {
        this.activeModels.clear();
        this.activeModels.add("standard");
        this.audio.playToggle(true);
      } else {
        this.activeModels.delete("standard");
        if (this.activeModels.has(id)) {
          this.activeModels.delete(id);
          this.audio.playToggle(false);
          if (this.activeModels.size === 0) {
            this.activeModels.add("standard");
          }
        } else {
          this.activeModels.add(id);
          this.audio.playToggle(true);
        }
      }
      this.renderModelButtons();
      this.refreshSpectrumAndModels();
      this.syncWindowState();
    }
    refreshSpectrumAndModels() {
      if (!this.activeCase) return;
      const fit = evaluateSpectrumFit(
        this.activeCase,
        this.sliderZ,
        this.activeModels,
        this.redshiftVerified
      );
      this.currentFit = fit;
      const breakUm = this.redshiftVerified ? fit.lymanBreakObservedUm : fit.lymanBreakSliderUm;
      this.zReadout.textContent = `Redshift z = ${this.sliderZ.toFixed(1)} | Break = ${breakUm.toFixed(2)} \u03BCm`;
      const isAligned = Math.abs(this.sliderZ - this.activeCase.trueRedshift) <= this.activeCase.redshiftTolerance;
      if (this.redshiftVerified) {
        this.zStatusPill.className = "status-pill status-solved";
        this.zStatusPill.textContent = `LOCKED z=${this.activeCase.trueRedshift.toFixed(1)} \u2713`;
      } else if (isAligned) {
        this.zStatusPill.className = "status-pill status-solved";
        this.zStatusPill.textContent = "CLIFF ALIGNED \u2014 CLICK VERIFY!";
      } else {
        this.zStatusPill.className = "status-pill status-open";
        this.zStatusPill.textContent = "ALIGN LYMAN CLIFF";
      }
      if (!this.redshiftVerified) {
        this.fitPct.textContent = "\u2014";
        this.fitChisq.textContent = "\u2014";
        this.fitBarFill.style.width = "0%";
        this.fitBarFill.classList.remove("matched");
      } else {
        this.fitPct.textContent = `${fit.fitPercent}%`;
        this.fitChisq.textContent = fit.chiSq.toFixed(2);
        this.fitBarFill.style.width = `${fit.fitPercent}%`;
        this.fitBarFill.classList.toggle("matched", fit.isMatch);
      }
      this.fitDiagnostic.textContent = fit.diagnostic;
      if (fit.isMatch && !this.lastFitWasMatch) {
        this.audio.playFitGood();
        if (this.tutorialStep === 2) {
          this.setTutorialStep(3);
        }
      }
      this.lastFitWasMatch = fit.isMatch;
      this.updateVerdictPanel(fit.isMatch);
      renderSpectrographCanvas(
        this.specCanvas,
        this.activeCase,
        fit,
        this.sliderZ,
        this.redshiftVerified,
        this.simTime
      );
    }
    updateVerdictPanel(unlocked) {
      if (!this.activeCase) return;
      if (!unlocked && !this.caseSolvedThisSession) {
        this.verdictStatusTag.className = "status-pill status-locked";
        this.verdictStatusTag.textContent = "LOCKED";
        this.verdictLockedMsg.classList.remove("hidden");
        this.verdictOptionsEl.classList.add("hidden");
        return;
      }
      this.verdictStatusTag.className = this.caseSolvedThisSession ? "status-pill status-solved" : "status-pill status-open";
      this.verdictStatusTag.textContent = this.caseSolvedThisSession ? "VERDICT SEALED \u2713" : "READY TO STAMP";
      this.verdictLockedMsg.classList.add("hidden");
      this.verdictOptionsEl.classList.remove("hidden");
      if (this.verdictOptionsEl.dataset.caseId !== this.activeCase.id) {
        this.verdictOptionsEl.dataset.caseId = this.activeCase.id;
        this.verdictOptionsEl.innerHTML = "";
        this.activeCase.verdictOptions.forEach((opt) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "verdict-btn";
          btn.textContent = opt.label;
          btn.addEventListener("click", () => this.submitVerdict(opt.id, btn));
          this.verdictOptionsEl.appendChild(btn);
        });
      }
    }
    submitVerdict(optionId, clickedBtn) {
      if (!this.activeCase || this.caseSolvedThisSession) return;
      const opt = this.activeCase.verdictOptions.find((o) => o.id === optionId);
      if (!opt) return;
      const attempts = (this.save.caseAttempts[this.activeCase.id] || 0) + 1;
      this.save.caseAttempts[this.activeCase.id] = attempts;
      if (opt.isCorrect) {
        this.caseSolvedThisSession = true;
        clickedBtn.classList.add("correct");
        this.verdictOptionsEl.querySelectorAll("button").forEach((b) => b.disabled = true);
        this.audio.playStamp();
        const firstTimeSolve = !this.save.solvedCaseIds.includes(this.activeCase.id);
        if (firstTimeSolve) {
          this.save.solvedCaseIds.push(this.activeCase.id);
          const earned = attempts === 1 ? 100 : 75;
          this.save.score += earned;
        }
        if (this.tutorialStep >= 0) {
          this.completeTutorial();
        }
        this.persistSave();
        this.updateHud();
        this.renderModelButtons();
        const nextCase = GALAXY_CASES[this.activeCase.index + 1];
        const allSolved = this.save.solvedCaseIds.length >= GALAXY_CASES.length;
        this.verdictFeedbackEl.className = "verdict-feedback good";
        this.verdictFeedbackEl.classList.remove("hidden");
        this.verdictFeedbackEl.innerHTML = `
        <div class="stamp-banner">VERDICT STAMPED // CLICKBAIT DEBUNKED</div>
        <div>${opt.feedback}</div>
        <div class="takeaway-box"><strong>KEY SCIENCE:</strong> ${this.activeCase.takeaway}</div>
        <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
          ${allSolved ? `<button id="btn-after-summary" class="btn-emerald btn-sm">VIEW CLINIC REPORT</button>` : nextCase ? `<button id="btn-after-next" class="btn-emerald btn-sm">NEXT CASE: ${nextCase.code.split("//")[1].trim()} \u2192</button>` : ""}
          <button id="btn-after-desk" class="btn-ghost btn-sm">CASE DESK</button>
        </div>
      `;
        document.getElementById("btn-after-desk")?.addEventListener("click", () => {
          this.audio.playToggle(false);
          this.showDesk();
        });
        document.getElementById("btn-after-next")?.addEventListener("click", () => {
          this.audio.playToggle(true);
          if (nextCase) this.openCase(nextCase.id, false);
        });
        document.getElementById("btn-after-summary")?.addEventListener("click", () => {
          this.audio.playPopup();
          this.showSummaryModal();
        });
        this.verdictStatusTag.className = "status-pill status-solved";
        this.verdictStatusTag.textContent = "VERDICT SEALED \u2713";
        this.syncWindowState();
      } else {
        this.audio.playWrong();
        clickedBtn.classList.add("wrong");
        clickedBtn.disabled = true;
        this.verdictFeedbackEl.className = "verdict-feedback bad";
        this.verdictFeedbackEl.classList.remove("hidden");
        this.verdictFeedbackEl.innerHTML = `
        <strong>Not quite!</strong> ${opt.feedback}
      `;
      }
    }
    showSummaryModal() {
      this.screen = "summary";
      const solved = this.save.solvedCaseIds.length;
      this.sumSolved.textContent = `${solved}/${GALAXY_CASES.length}`;
      this.sumScore.textContent = String(this.save.score);
      this.sumRank.textContent = getClinicRank(solved, this.save.score);
      this.summaryModal.classList.remove("hidden");
      this.syncWindowState();
    }
    renderGlossary() {
      this.glossaryList.innerHTML = GLOSSARY_TERMS.map(
        (g) => `
      <div class="glossary-item">
        <div class="glossary-head">
          <span class="glossary-term">${g.term}</span>
          <span class="glossary-cat">${g.category}</span>
        </div>
        <div class="glossary-def">${g.simpleDef}</div>
        <div class="glossary-analogy"><em>Analogy:</em> ${g.analogy}</div>
      </div>
    `
      ).join("");
    }
    updateHud() {
      const solved = this.save.solvedCaseIds.length;
      this.hudCases.textContent = `${solved}/${GALAXY_CASES.length}`;
      this.hudScore.textContent = String(this.save.score);
      this.hudRank.textContent = getClinicRank(solved, this.save.score);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      this.bg.update(dt);
      this.bg.render(this.screen === "title");
      if (this.screen === "case" && this.activeCase && this.currentFit) {
        renderSpectrographCanvas(
          this.specCanvas,
          this.activeCase,
          this.currentFit,
          this.sliderZ,
          this.redshiftVerified,
          this.simTime
        );
      }
    }
    loop(nowMs) {
      const dt = Math.min(0.05, Math.max(0, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    syncWindowState() {
      if (!window.game) return;
      const mappedScreen = this.screen === "title" ? "title" : this.screen === "summary" ? "gameover" : "playing";
      window.game.state = {
        screen: mappedScreen,
        score: this.save.score,
        lives: 3,
        player: {
          rank: getClinicRank(this.save.solvedCaseIds.length, this.save.score),
          solvedCount: this.save.solvedCaseIds.length,
          totalCases: GALAXY_CASES.length,
          activeCaseId: this.activeCase ? this.activeCase.id : null,
          sliderZ: this.sliderZ,
          redshiftVerified: this.redshiftVerified,
          modelFitPercent: this.currentFit ? this.currentFit.fitPercent : 0
        }
      };
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: "title",
          score: 0,
          lives: 3,
          player: {
            rank: getClinicRank(0, 0),
            solvedCount: 0,
            totalCases: GALAXY_CASES.length,
            activeCaseId: null,
            sliderZ: 6,
            redshiftVerified: false,
            modelFitPercent: 0
          }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
          this.syncWindowState();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastFrameMs = performance.now();
        }
      };
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      this.unsubscribeAutoSave?.();
    }
  };
  document.fonts.ready.finally(() => {
    new RedshiftClinicGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvYmdDYW52YXMudHMiLCAiLi4vc3JjL2RhdGEudHMiLCAiLi4vc3JjL3NwZWN0cnVtLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBDbGluaWNBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRpY2tUaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3JlZHNoaWZ0X2NsaW5pY19tdXRlZCcsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICAgIHRoaXMubWFuYWdlclxuICAgICAgICAubG9hZCh7IGNsaW5pY19iZ206ICdhc3NldHMvYXVkaW8vYW1iaWVudF9jbGluaWMubXAzJyB9KVxuICAgICAgICAudGhlbigocmVzKSA9PiB7XG4gICAgICAgICAgaWYgKHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2NsaW5pY19iZ20nKSkge1xuICAgICAgICAgICAgdGhpcy5iZ21Mb2FkZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2NsaW5pY19iZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIC8vIFNhZmUgZmFsbGJhY2sgaWYgYXVkaW8gZmFpbHMgdG8gZGVjb2RlXG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMubWFuYWdlci5pc011dGVkKCkpIHtcbiAgICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW50aFRvbmUoXG4gICAgZnJlcVN0YXJ0OiBudW1iZXIsXG4gICAgZnJlcUVuZDogbnVtYmVyLFxuICAgIGR1cmF0aW9uOiBudW1iZXIsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUsXG4gICAgZ2FpblBlYWs6IG51bWJlcixcbiAgICBkZWxheSA9IDAsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFidXMgfHwgdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxU3RhcnQsIG5vdyk7XG4gICAgaWYgKGZyZXFFbmQgIT09IGZyZXFTdGFydCkge1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKE1hdGgubWF4KDIwLCBmcmVxRW5kKSwgbm93ICsgZHVyYXRpb24pO1xuICAgIH1cblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKGdhaW5QZWFrLCBub3cgKyAwLjAxMik7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyBkdXJhdGlvbik7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3QoYnVzKTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyBkdXJhdGlvbiArIDAuMDIpO1xuICB9XG5cbiAgcHVibGljIHBsYXlUaWNrKHpWYWw6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGlmIChub3cgLSB0aGlzLmxhc3RUaWNrVGltZSA8IDQ1KSByZXR1cm47XG4gICAgdGhpcy5sYXN0VGlja1RpbWUgPSBub3c7XG4gICAgY29uc3QgcGl0Y2ggPSAzMjAgKyB6VmFsICogMjY7XG4gICAgdGhpcy5zeW50aFRvbmUocGl0Y2gsIHBpdGNoICogMS4wNCwgMC4wNCwgJ3RyaWFuZ2xlJywgMC4xMSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRvZ2dsZShvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChvbikge1xuICAgICAgdGhpcy5zeW50aFRvbmUoNDQwLCA2NjAsIDAuMDksICdzaW5lJywgMC4xNik7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3ludGhUb25lKDUyMCwgMzQwLCAwLjA4LCAnc2luZScsIDAuMTMpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5TG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLnN5bnRoVG9uZSg1MjMuMjUsIDUyMy4yNSwgMC4xNCwgJ3NpbmUnLCAwLjE4LCAwKTtcbiAgICB0aGlzLnN5bnRoVG9uZSg2NTkuMjUsIDY1OS4yNSwgMC4xNiwgJ3NpbmUnLCAwLjE4LCAwLjA3KTtcbiAgICB0aGlzLnN5bnRoVG9uZSgxMDQ2LjUsIDEwNDYuNSwgMC4yOCwgJ3RyaWFuZ2xlJywgMC4xNiwgMC4xNCk7XG4gIH1cblxuICBwdWJsaWMgcGxheUZpdEdvb2QoKTogdm9pZCB7XG4gICAgdGhpcy5zeW50aFRvbmUoNTg3LjMzLCA1ODcuMzMsIDAuMjIsICdzaW5lJywgMC4xNSwgMCk7XG4gICAgdGhpcy5zeW50aFRvbmUoODgwLjAsIDg4MC4wLCAwLjMsICd0cmlhbmdsZScsIDAuMTUsIDAuMDYpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdGFtcCgpOiB2b2lkIHtcbiAgICAvLyBMb3cgYXV0aG9yaXRhdGl2ZSBydWJiZXItc3RhbXAgdGh1bXAgKyBicmlnaHQgc2NpZW50aWZpYyByZXNvbHV0aW9uIGNob3JkXG4gICAgdGhpcy5zeW50aFRvbmUoMTQwLCA0OCwgMC4xNiwgJ3Nhd3Rvb3RoJywgMC4yMiwgMCk7XG4gICAgdGhpcy5zeW50aFRvbmUoNTIzLjI1LCA1MjMuMjUsIDAuMjUsICdzaW5lJywgMC4xNSwgMC4wOCk7XG4gICAgdGhpcy5zeW50aFRvbmUoNjU5LjI1LCA2NTkuMjUsIDAuMjgsICdzaW5lJywgMC4xNSwgMC4xNCk7XG4gICAgdGhpcy5zeW50aFRvbmUoNzgzLjk5LCA3ODMuOTksIDAuMzYsICd0cmlhbmdsZScsIDAuMTYsIDAuMik7XG4gIH1cblxuICBwdWJsaWMgcGxheVdyb25nKCk6IHZvaWQge1xuICAgIHRoaXMuc3ludGhUb25lKDI0MCwgMTc1LCAwLjE2LCAnc2F3dG9vdGgnLCAwLjE0LCAwKTtcbiAgICB0aGlzLnN5bnRoVG9uZSgxOTUsIDE0NSwgMC4yLCAnc2F3dG9vdGgnLCAwLjEyLCAwLjExKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UG9wdXAoKTogdm9pZCB7XG4gICAgdGhpcy5zeW50aFRvbmUoNDgwLCA3MjAsIDAuMTIsICdzaW5lJywgMC4xMiwgMCk7XG4gIH1cbn1cbiIsICJpbnRlcmZhY2UgU3RhciB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGJhc2VBbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xufVxuXG5pbnRlcmZhY2UgUmVkRG90QmVhY29uIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgbGFiZWw6IHN0cmluZztcbn1cblxuZXhwb3J0IGNsYXNzIERlZXBGaWVsZEJhY2tncm91bmQge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQgfCBudWxsO1xuICBwcml2YXRlIGJnSW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGJnTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhcnM6IFN0YXJbXSA9IFtdO1xuICBwcml2YXRlIGJlYWNvbnM6IFJlZERvdEJlYWNvbltdID0gW107XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5jdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICB0aGlzLmJnSW1nID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuICAgIHRoaXMuYmdJbWcuc3JjID0gJ2Fzc2V0cy9iZ19kZWVwX2ZpZWxkLnBuZyc7XG5cbiAgICB0aGlzLmluaXRGaWVsZCgpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXRGaWVsZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWxldHRlID0gWycjRTJFOEYwJywgJyNCQUU2RkQnLCAnI0ZERTY4QScsICcjRkVDREQzJywgJyM5M0M1RkQnXTtcbiAgICB0aGlzLnN0YXJzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4NTsgaSsrKSB7XG4gICAgICB0aGlzLnN0YXJzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICByOiAwLjcgKyBNYXRoLnJhbmRvbSgpICogMS40LFxuICAgICAgICBiYXNlQWxwaGE6IDAuMjUgKyBNYXRoLnJhbmRvbSgpICogMC41NSxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgc3BlZWQ6IDAuNiArIE1hdGgucmFuZG9tKCkgKiAxLjQsXG4gICAgICAgIGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJlYWNvbnMgPSBbXG4gICAgICB7IHg6IDAuMTEsIHk6IDAuMjIsIHI6IDMuMiwgcGhhc2U6IDAuMCwgbGFiZWw6ICd6PTExLjYnIH0sXG4gICAgICB7IHg6IDAuODYsIHk6IDAuMjIsIHI6IDMuNSwgcGhhc2U6IDEuNCwgbGFiZWw6ICd6PTEwLjYnIH0sXG4gICAgICB7IHg6IDAuMTEsIHk6IDAuNzgsIHI6IDMuMCwgcGhhc2U6IDIuNywgbGFiZWw6ICd6PTEyLjMnIH0sXG4gICAgICB7IHg6IDAuODUsIHk6IDAuNzgsIHI6IDMuNiwgcGhhc2U6IDQuMSwgbGFiZWw6ICd6PTE0LjMnIH0sXG4gICAgICB7IHg6IDAuNTAsIHk6IDAuMDksIHI6IDIuOCwgcGhhc2U6IDUuMiwgbGFiZWw6ICd6PTguNycgfSxcbiAgICBdO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIGRwcik7XG4gICAgaWYgKHRoaXMuY3R4KSB7XG4gICAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGltZSArPSBkdDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc2hvd1JldGljbGVzOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgaWYgKCFjdHgpIHJldHVybjtcblxuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA3MEIxNCc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gRHJhdyBnZW5lcmF0ZWQgSldTVCBkZWVwLWZpZWxkIHJhc3RlciBiYWNrZHJvcCB3aXRoIHN1YnRsZSBzbG93IGRyaWZ0XG4gICAgaWYgKHRoaXMuYmdMb2FkZWQgJiYgdGhpcy5iZ0ltZy5uYXR1cmFsV2lkdGggPiAwKSB7XG4gICAgICBjb25zdCBpbWdSYXRpbyA9IHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoIC8gdGhpcy5iZ0ltZy5uYXR1cmFsSGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld1JhdGlvID0gdyAvIGg7XG4gICAgICBsZXQgZHJhd1cgPSB3ICogMS4wNDtcbiAgICAgIGxldCBkcmF3SCA9IGggKiAxLjA0O1xuICAgICAgaWYgKHZpZXdSYXRpbyA+IGltZ1JhdGlvKSB7XG4gICAgICAgIGRyYXdIID0gZHJhd1cgLyBpbWdSYXRpbztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gZHJhd0ggKiBpbWdSYXRpbztcbiAgICAgIH1cbiAgICAgIGNvbnN0IGRyaWZ0WCA9IE1hdGguc2luKHRoaXMudGltZSAqIDAuMDgpICogMTA7XG4gICAgICBjb25zdCBkcmlmdFkgPSBNYXRoLmNvcyh0aGlzLnRpbWUgKiAwLjA2KSAqIDY7XG4gICAgICBjb25zdCBkeCA9ICh3IC0gZHJhd1cpIC8gMiArIGRyaWZ0WDtcbiAgICAgIGNvbnN0IGR5ID0gKGggLSBkcmF3SCkgLyAyICsgZHJpZnRZO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgZHgsIGR5LCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgcmFkaWFsIHZpZ25ldHRlIGZvciBjcmlzcCBVSSByZWFkYWJpbGl0eVxuICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHcgKiAwLjUsXG4gICAgICBoICogMC41LFxuICAgICAgTWF0aC5taW4odywgaCkgKiAwLjI1LFxuICAgICAgdyAqIDAuNSxcbiAgICAgIGggKiAwLjUsXG4gICAgICBNYXRoLm1heCh3LCBoKSAqIDAuNzgsXG4gICAgKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDcsIDExLCAyMCwgMC4yMiknKTtcbiAgICB2aWcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDcsIDExLCAyMCwgMC43OCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gdmlnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBhc3Ryb25vbWljYWwgY29vcmRpbmF0ZSBncmlkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjA0NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHN0ZXAgPSA5NjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9ICh3ICUgc3RlcCkgLyAyOyB4IDwgdzsgeCArPSBzdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IChoICUgc3RlcCkgLyAyOyB5IDwgaDsgeSArPSBzdGVwKSB7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gVHdpbmtsaW5nIHN0YXJzXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RhcnMpIHtcbiAgICAgIGNvbnN0IGFscGhhID1cbiAgICAgICAgcy5iYXNlQWxwaGEgKiAoMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnRpbWUgKiBzLnNwZWVkICsgcy5waGFzZSkpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHMuY29sb3I7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocy54ICogdywgcy55ICogaCwgcy5yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgLy8gR2xvd2luZyBcIkxpdHRsZSBSZWQgRG90XCIgYmVhY29ucyB3aXRoIGRlbGljYXRlIHJldGljbGVzIG9uIHRpdGxlIHNjcmVlblxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJlYWNvbnMpIHtcbiAgICAgIGNvbnN0IGJ4ID0gYi54ICogdyArIE1hdGguc2luKHRoaXMudGltZSAqIDAuMTUgKyBiLnBoYXNlKSAqIDQ7XG4gICAgICBjb25zdCBieSA9IGIueSAqIGggKyBNYXRoLmNvcyh0aGlzLnRpbWUgKiAwLjEyICsgYi5waGFzZSkgKiAzO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjc1ICsgMC4yNSAqIE1hdGguc2luKHRoaXMudGltZSAqIDIuMiArIGIucGhhc2UpO1xuXG4gICAgICBjb25zdCBnbG93ID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGJ4LCBieSwgMC41LCBieCwgYnksIGIuciAqIDUuNSk7XG4gICAgICBnbG93LmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNTEsIDExMywgMTMzLCAkezAuOSAqIHB1bHNlfSlgKTtcbiAgICAgIGdsb3cuYWRkQ29sb3JTdG9wKDAuMzUsIGByZ2JhKDI0NCwgNjMsIDk0LCAkezAuNDIgKiBwdWxzZX0pYCk7XG4gICAgICBnbG93LmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDQsIDYzLCA5NCwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBnbG93O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhieCwgYnksIGIuciAqIDUuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZFNEU2JztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYngsIGJ5LCBiLnIgKiAwLjU1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBpZiAoc2hvd1JldGljbGVzICYmIHcgPj0gNjQwKSB7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC4zNSknO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgICAgY29uc3QgYm94ID0gMTY7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhieCAtIGJveCwgYnkgLSBib3ggKyA1KTtcbiAgICAgICAgY3R4LmxpbmVUbyhieCAtIGJveCwgYnkgLSBib3gpO1xuICAgICAgICBjdHgubGluZVRvKGJ4IC0gYm94ICsgNSwgYnkgLSBib3gpO1xuICAgICAgICBjdHgubW92ZVRvKGJ4ICsgYm94IC0gNSwgYnkgLSBib3gpO1xuICAgICAgICBjdHgubGluZVRvKGJ4ICsgYm94LCBieSAtIGJveCk7XG4gICAgICAgIGN0eC5saW5lVG8oYnggKyBib3gsIGJ5IC0gYm94ICsgNSk7XG4gICAgICAgIGN0eC5tb3ZlVG8oYnggLSBib3gsIGJ5ICsgYm94IC0gNSk7XG4gICAgICAgIGN0eC5saW5lVG8oYnggLSBib3gsIGJ5ICsgYm94KTtcbiAgICAgICAgY3R4LmxpbmVUbyhieCAtIGJveCArIDUsIGJ5ICsgYm94KTtcbiAgICAgICAgY3R4Lm1vdmVUbyhieCArIGJveCAtIDUsIGJ5ICsgYm94KTtcbiAgICAgICAgY3R4LmxpbmVUbyhieCArIGJveCwgYnkgKyBib3gpO1xuICAgICAgICBjdHgubGluZVRvKGJ4ICsgYm94LCBieSArIGJveCAtIDUpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC42NSknO1xuICAgICAgICBjdHguZm9udCA9ICcxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgICBjdHguZmlsbFRleHQoYi5sYWJlbCwgYnggKyBib3ggKyA1LCBieSArIDMpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgQ29uY2VwdFBvcHVwLFxuICBHYWxheHlDYXNlLFxuICBHbG9zc2FyeVRlcm0sXG4gIFBoeXNpY3NNb2RlbCxcbiAgVHV0b3JpYWxTdGVwLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBIWVNJQ1NfTU9ERUxTOiBQaHlzaWNzTW9kZWxbXSA9IFtcbiAge1xuICAgIGlkOiAnc3RhbmRhcmQnLFxuICAgIG5hbWU6ICdTdGFuZGFyZCBTbW9vdGggU3RhciBGb3JtYXRpb24nLFxuICAgIHNob3J0TmFtZTogJ1Ntb290aCBTdGFycycsXG4gICAgdW5sb2NrQ2FzZUluZGV4OiAwLFxuICAgIHRhZ2xpbmU6ICdTdGVhZHksIHNsb3cgc3RhciBiaXJ0aCAocHJlLUpXU1QgYmFzZWxpbmUpJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0Fzc3VtZXMgZWFybHkgZ2FsYXhpZXMgbWFkZSBzdGFycyBhdCBhIGNhbG0sIHN0ZWFkeSBwYWNlIHdpdGggbm9ybWFsIGNvc21pYyBkdXN0LiBPZnRlbiBwcmVkaWN0cyBnYWxheGllcyBzaG91bGQgbG9vayBkaW1tZXIgdGhhbiBKV1NUIHNlZXMuJyxcbiAgICBjb2xvcjogJyM5NEEzQjgnLFxuICAgIGJhZGdlOiAnQkFTRUxJTkUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdidXJzdHknLFxuICAgIG5hbWU6ICdCdXJzdHkgU3RhciBGb3JtYXRpb24nLFxuICAgIHNob3J0TmFtZTogJ0J1cnN0eSBTdGFyYnVyc3QnLFxuICAgIHVubG9ja0Nhc2VJbmRleDogMCxcbiAgICB0YWdsaW5lOiAnU2hvcnQsIGJyaWdodCBmbGFzaGVzIG9mIGludGVuc2Ugc3RhciBiaXJ0aCcsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdFYXJseSBnYWxheGllcyBmbGlja2VyZWQgbGlrZSBjb3NtaWMgZmlyZXdvcmtzXHUyMDE0YnJpZWYsIGludGVuc2UgYnVyc3RzIG9mIG5ldyBzdGFycyBtYWRlIHRoZW0gdGVtcG9yYXJpbHkgbG9vayAzXHUwMEQ3IHRvIDVcdTAwRDcgYnJpZ2h0ZXIgdGhhbiBhdmVyYWdlIScsXG4gICAgY29sb3I6ICcjRjU5RTBCJyxcbiAgICBiYWRnZTogJ1NUQVJTJyxcbiAgICBjb25jZXB0SWQ6ICdidXJzdHlfc2YnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhZ24nLFxuICAgIG5hbWU6ICdFYXJseSBGZWVkaW5nIEJsYWNrIEhvbGUgKEFHTiknLFxuICAgIHNob3J0TmFtZTogJ0ZlZWRpbmcgQmxhY2sgSG9sZScsXG4gICAgdW5sb2NrQ2FzZUluZGV4OiAxLFxuICAgIHRhZ2xpbmU6ICdTdXBlcmhlYXRlZCBnYXMgc3BpcmFsaW5nIGludG8gYSBncm93aW5nIGJsYWNrIGhvbGUnLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnQSBodW5ncnkgY2VudHJhbCBibGFjayBob2xlIGhlYXRzIHN1cnJvdW5kaW5nIGdhcyB0byBleHRyZW1lIHNwZWVkcywgYWRkaW5nIGEgYmxhemluZyBjb3JlIGdsb3cgYW5kIHNoYXJwLCBicm9hZCBlbWlzc2lvbi1saW5lIHNwaWtlcy4nLFxuICAgIGNvbG9yOiAnI0Y0M0Y1RScsXG4gICAgYmFkZ2U6ICdCTEFDSyBIT0xFJyxcbiAgICBjb25jZXB0SWQ6ICdhZ25fYmgnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkdXN0X2ZyZWUnLFxuICAgIG5hbWU6ICdEdXN0LUZyZWUgQ2xhcml0eScsXG4gICAgc2hvcnROYW1lOiAnRHVzdC1GcmVlIENsYXJpdHknLFxuICAgIHVubG9ja0Nhc2VJbmRleDogMixcbiAgICB0YWdsaW5lOiAnUmFkaWF0aW9uIGNsZWFycyBvdXQgY29zbWljIGZvZyBzbyBVViBsaWdodCBlc2NhcGVzJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ1lvdW5nIGdhbGF4aWVzIGhhZCBsaXR0bGUgY29zbWljIGR1c3RcdTIwMTRvciBibGV3IGl0IG91dHdhcmQgd2l0aCByYWRpYXRpb25cdTIwMTRzbyBuZWFybHkgYWxsIHRoZWlyIGJsdWUgYW5kIHVsdHJhdmlvbGV0IHN0YXJsaWdodCByZWFjaGVzIEpXU1QgdW5ibG9ja2VkLicsXG4gICAgY29sb3I6ICcjMjJEM0VFJyxcbiAgICBiYWRnZTogJ0NMQVJJVFknLFxuICAgIGNvbmNlcHRJZDogJ2R1c3RfZnJlZScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RvcF9oZWF2eScsXG4gICAgbmFtZTogJ1RvcC1IZWF2eSBHaWFudCBTdGFycyAoSU1GKScsXG4gICAgc2hvcnROYW1lOiAnR2lhbnQgU3RhcnMgKElNRiknLFxuICAgIHVubG9ja0Nhc2VJbmRleDogMyxcbiAgICB0YWdsaW5lOiAnUHJpc3RpbmUgZWFybHkgZ2FzIGJ1aWxkcyBtb3JlIG1hc3NpdmUsIHVsdHJhLWJyaWdodCBzdGFycycsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdHYXMgaW4gdGhlIGVhcmx5IHVuaXZlcnNlIGxhY2tlZCBoZWF2eSBlbGVtZW50cywgc28gY29sbGFwc2luZyBjbG91ZHMgZm9ybWVkIGV4dHJhIGdpYW50IGJsdWUgc3RhcnMgdGhhdCBzaGluZSB3YXkgYnJpZ2h0ZXIgcGVyIGtpbG9ncmFtIG9mIGdhcy4nLFxuICAgIGNvbG9yOiAnI0E4NTVGNycsXG4gICAgYmFkZ2U6ICdHSUFOVCBTVEFSUycsXG4gICAgY29uY2VwdElkOiAndG9wX2hlYXZ5X2ltZicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR0FMQVhZX0NBU0VTOiBHYWxheHlDYXNlW10gPSBbXG4gIHtcbiAgICBpZDogJ2phZGVzLXoxMScsXG4gICAgaW5kZXg6IDAsXG4gICAgY29kZTogJ0NBU0UgMDEgLy8gSkFERVMtR1MtejExLTAnLFxuICAgIHRpdGxlOiAnSkFERVMtR1MtejExLTAgXHUyMDE0IFRoZSBcIkltcG9zc2libGVcIiBSZWQgRG90JyxcbiAgICBzdWJ0aXRsZTogJzM5MCBtaWxsaW9uIHllYXJzIGFmdGVyIHRoZSBCaWcgQmFuZycsXG4gICAgdGh1bWJuYWlsOiAnYXNzZXRzL2JnX2Nhc2VfamFkZXMucG5nJyxcbiAgICBjb3NtaWNBZ2VNeXI6IDM5MCxcbiAgICB0cnVlUmVkc2hpZnQ6IDExLjYsXG4gICAgcmVkc2hpZnRUb2xlcmFuY2U6IDAuNDUsXG4gICAgcmVkc2hpZnRNaW46IDIuMCxcbiAgICByZWRzaGlmdE1heDogMTYuMCxcbiAgICBpbml0aWFsU2xpZGVyWjogNi4wLFxuICAgIGNsaWNrYmFpdEhlYWRsaW5lOlxuICAgICAgJ1wiSU1QT1NTSUJMRSBSRUQgRE9UIEJSRUFLUyBUSEUgQklHIEJBTkchIEdhbGF4eSBUb28gQnJpZ2h0LCBUb28gRWFybHkhXCInLFxuICAgIGp3c3RPYnNlcnZhdGlvbjpcbiAgICAgICdKV1NUIHNwb3R0ZWQgYSB0aW55IGdsb3dpbmcgcmVkIGRvdCB3aGVuIHRoZSB1bml2ZXJzZSB3YXMgb25seSAzJSBvZiBpdHMgY3VycmVudCBhZ2UuIEl0cyB1bHRyYXZpb2xldCBicmlnaHRuZXNzIGlzIH4zXHUwMEQ3IGhpZ2hlciB0aGFuIHN0ZWFkeSBwcmUtSldTVCBtb2RlbHMgZXhwZWN0ZWRcdTIwMTR5ZXQgaXRzIHNwZWN0cnVtIHNob3dzIGEgY3Jpc3AgTHltYW4gQnJlYWsgY29uZmlybWluZyB6ID0gMTEuNi4nLFxuICAgIHJlcXVpcmVkTW9kZWxzOiBbJ2J1cnN0eSddLFxuICAgIGJhc2VGbHV4OiAxLjAsXG4gICAgdXZTbG9wZTogLTEuOCxcbiAgICBkdXN0RmFjdG9yOiAwLjMsXG4gICAgbmV3Q29uY2VwdElkczogW10sXG4gICAgdmVyZGljdE9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGlja2JhaXQnLFxuICAgICAgICBsYWJlbDogJ1RoZSBCaWcgQmFuZyBuZXZlciBoYXBwZW5lZCBcdTIwMTQgZ2FsYXhpZXMgY2Fubm90IGZvcm0gaW4gMzkwIG1pbGxpb24geWVhcnMuJyxcbiAgICAgICAgdGFnOiAnQ0xJQ0tCQUlUJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0hvbGQgb24hIEJyaWdodCBsaWdodCBkb2VzIG5vdCByZXF1aXJlIGltcG9zc2libGUgZ2FsYXh5IG1hc3MuIFJlbWVtYmVyIGhvdyBCdXJzdHkgU3RhciBGb3JtYXRpb24gbWF0Y2hlZCB0aGUgSldTVCBzcGVjdHJ1bSB3aXRob3V0IGJyZWFraW5nIGNvc21vbG9neSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZWZpbmVtZW50JyxcbiAgICAgICAgbGFiZWw6ICdSZWZpbmVtZW50OiBZb3VuZyBnYWxheGllcyBncmV3IGluIGJyaWdodCwgZmxpY2tlcmluZyBcImJ1cnN0c1wiIG9mIHN0YXIgYmlydGgsIHRlbXBvcmFyaWx5IGJvb3N0aW5nIHRoZWlyIGdsb3chJyxcbiAgICAgICAgdGFnOiAnUkVGSU5FTUVOVCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0Nhc2Ugc29sdmVkISBXZSBhcmUgY2F0Y2hpbmcgSkFERVMtR1MtejExLTAgcmlnaHQgZHVyaW5nIGEgYnJpZ2h0IHN0YXJidXJzdCBmbGFzaFx1MjAxNGEgdGhyaWxsaW5nIHJlZmluZW1lbnQgdG8gZWFybHktZ2FsYXh5IHBoeXNpY3MsIG5vdCBhIGJyb2tlbiBCaWcgQmFuZy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpbXBvc3RvcicsXG4gICAgICAgIGxhYmVsOiAnSXQgaXMganVzdCBhIG5lYXJieSBkdXN0eSByZWQgc3RhciBpbnNpZGUgdGhlIE1pbGt5IFdheS4nLFxuICAgICAgICB0YWc6ICdNSVNJREVOVElGSUVEJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0NoZWNrIHlvdXIgc3BlY3Ryb2dyYXBoISBUaGUgc2hhcnAgTHltYW4gQnJlYWsgYXQgMS41MyBcdTAzQkNtIHByb3ZlZCB0aGlzIGxpZ2h0IHRyYXZlbGVkIGZyb20gcmVkc2hpZnQgeiA9IDExLjZcdTIwMTRvdmVyIDEzLjQgYmlsbGlvbiB5ZWFycyBhZ28uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0YWtlYXdheTpcbiAgICAgICdCdXJzdHkgc3RhciBmb3JtYXRpb24gYWN0cyBsaWtlIGEgY29zbWljIGNhbWVyYSBmbGFzaDogZ2FsYXhpZXMgbG9vayBleHRyYSBicmlnaHQgZHVyaW5nIGJyaWVmIHN0YXItYmlydGggc3VyZ2VzLCBzbyB0ZWxlc2NvcGVzIHNwb3QgdGhlbSBmaXJzdCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjZWVycy0xMDE5JyxcbiAgICBpbmRleDogMSxcbiAgICBjb2RlOiAnQ0FTRSAwMiAvLyBDRUVSUy0xMDE5JyxcbiAgICB0aXRsZTogJ0NFRVJTLTEwMTkgXHUyMDE0IFRoZSBIaWRkZW4gSHVuZ3J5IEJsYWNrIEhvbGUnLFxuICAgIHN1YnRpdGxlOiAnNTcwIG1pbGxpb24geWVhcnMgYWZ0ZXIgdGhlIEJpZyBCYW5nJyxcbiAgICB0aHVtYm5haWw6ICdhc3NldHMvYmdfY2FzZV9jZWVycy5wbmcnLFxuICAgIGNvc21pY0FnZU15cjogNTcwLFxuICAgIHRydWVSZWRzaGlmdDogOC43LFxuICAgIHJlZHNoaWZ0VG9sZXJhbmNlOiAwLjQ1LFxuICAgIHJlZHNoaWZ0TWluOiAyLjAsXG4gICAgcmVkc2hpZnRNYXg6IDE2LjAsXG4gICAgaW5pdGlhbFNsaWRlclo6IDEzLjAsXG4gICAgY2xpY2tiYWl0SGVhZGxpbmU6XG4gICAgICAnXCJNT05TVEVSIFNVUEVSLUdBTEFYWSBQQUNLUyBJTVBPU1NJQkxFIEJJTExJT05TIE9GIFNUQVJTIElOIE9ORSBUSU5ZIERPVCFcIicsXG4gICAgandzdE9ic2VydmF0aW9uOlxuICAgICAgJ1RoaXMgY29tcGFjdCBnYWxheHkgZ2xvd3MgZmllcmNlbHkgZnJvbSBpdHMgdGlueSBjb3JlLiBMb29rIGNsb3NlbHkgYXQgdGhlIEpXU1Qgc3BlY3RydW0gYXJvdW5kIDEuODUgXHUwM0JDbTogdGhlcmUgaXMgYSB0b3dlcmluZywgYnJvYWQgZW1pc3Npb24gc3Bpa2Ugb2YgZmFzdC1tb3ZpbmcgZ2xvd2luZyBnYXMgdGhhdCBvcmRpbmFyeSBzdGFycyBhbG9uZSBjYW5ub3QgcHJvZHVjZS4nLFxuICAgIHJlcXVpcmVkTW9kZWxzOiBbJ2FnbiddLFxuICAgIGJhc2VGbHV4OiAwLjg1LFxuICAgIHV2U2xvcGU6IC0xLjUsXG4gICAgZHVzdEZhY3RvcjogMC4zNSxcbiAgICBhZ25GZWF0dXJlOiB7XG4gICAgICByZXN0V2F2ZWxlbmd0aFVtOiAwLjE5MDksIC8vIEMgSUlJXSAvIGJyb2FkIFVWIGxpbmUgc2hpZnRlZCB0byB+MS44NSBcdTAzQkNtIGF0IHo9OC43XG4gICAgICBzdHJlbmd0aDogMi4zNSxcbiAgICAgIHdpZHRoVW06IDAuMDg1LFxuICAgICAgbGFiZWw6ICdCcm9hZCBBR04gTGluZScsXG4gICAgfSxcbiAgICBuZXdDb25jZXB0SWRzOiBbJ2Fnbl9iaCddLFxuICAgIHZlcmRpY3RPcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2xpY2tiYWl0JyxcbiAgICAgICAgbGFiZWw6ICdJdCBjb250YWlucyB0ZW4gdGltZXMgbW9yZSBzdGFycyB0aGFuIGdyYXZpdHkgY291bGQgZXZlciBhc3NlbWJsZSB0aGF0IGZhc3QuJyxcbiAgICAgICAgdGFnOiAnQ0xJQ0tCQUlUJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ05vdCBzbyBmYXN0ISBJZiB5b3UgYXNzdW1lIGFsbCB0aGUgbGlnaHQgY29tZXMgZnJvbSBzdGFycywgeW91IG92ZXJlc3RpbWF0ZSBpdHMgbWFzcy4gTm90aWNlIHRoYXQgaHVnZSBicm9hZCBlbWlzc2lvbiBzcGlrZSBpbiB0aGUgc3BlY3RydW0hJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmVmaW5lbWVudCcsXG4gICAgICAgIGxhYmVsOiAnUmVmaW5lbWVudDogQSBmZWVkaW5nIGNlbnRyYWwgYmxhY2sgaG9sZSAoQUdOKSBwb3dlcnMgdGhlIGJsYXppbmcgY29yZSBhbmQgYnJvYWQgZW1pc3Npb24gc3Bpa2UhJyxcbiAgICAgICAgdGFnOiAnUkVGSU5FTUVOVCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ1Nwb3Qgb24hIENFRVJTLTEwMTkgaG9zdHMgb25lIG9mIHRoZSBlYXJsaWVzdCBjb25maXJtZWQgYWN0aXZlIHN1cGVybWFzc2l2ZSBibGFjayBob2xlcy4gTXVjaCBvZiB0aGUgXCJ0b28gYnJpZ2h0XCIgZ2xvdyBjb21lcyBmcm9tIHN1cGVyaGVhdGVkIGdhcyBzd2lybGluZyBpbnRvIHRoZSBibGFjayBob2xlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ltcG9zdG9yJyxcbiAgICAgICAgbGFiZWw6ICdUaGUgc3BlY3RydW0gaXMgZmxhdCBub2lzZSB3aXRoIG5vIHJlYWwgcmVkc2hpZnQgYnJlYWsuJyxcbiAgICAgICAgdGFnOiAnTUlTSURFTlRJRklFRCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdMb29rIGF0IDEuMTggXHUwM0JDbVx1MjAxNHRoZSBzaGFycCBMeW1hbiBCcmVhayBjbGVhcmx5IGNvbmZpcm1zIENFRVJTLTEwMTkgc2l0cyBhdCB6ID0gOC43LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgdGFrZWF3YXk6XG4gICAgICAnU29tZSBcIkxpdHRsZSBSZWQgRG90c1wiIGxvb2sgZXh0cmEgYnJpZ2h0IGJlY2F1c2UgYSBncm93aW5nIGNlbnRyYWwgYmxhY2sgaG9sZVx1MjAxNG5vdCBhbiBpbXBvc3NpYmxlIG1vdW50YWluIG9mIHN0YXJzXHUyMDE0aXMgbGlnaHRpbmcgdXAgdGhlIGNvcmUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ24tejExJyxcbiAgICBpbmRleDogMixcbiAgICBjb2RlOiAnQ0FTRSAwMyAvLyBHTi16MTEnLFxuICAgIHRpdGxlOiAnR04tejExIFx1MjAxNCBEdXN0LUZyZWUgQ2xhcml0eScsXG4gICAgc3VidGl0bGU6ICc0MzAgbWlsbGlvbiB5ZWFycyBhZnRlciB0aGUgQmlnIEJhbmcnLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9iZ19jYXNlX2duejExLnBuZycsXG4gICAgY29zbWljQWdlTXlyOiA0MzAsXG4gICAgdHJ1ZVJlZHNoaWZ0OiAxMC42LFxuICAgIHJlZHNoaWZ0VG9sZXJhbmNlOiAwLjQ1LFxuICAgIHJlZHNoaWZ0TWluOiAyLjAsXG4gICAgcmVkc2hpZnRNYXg6IDE2LjAsXG4gICAgaW5pdGlhbFNsaWRlclo6IDQuNSxcbiAgICBjbGlja2JhaXRIZWFkbGluZTpcbiAgICAgICdcIkFOQ0lFTlQgR0FMQVhZIFNISU5FUyBUT08gQlJJR0hUIElOIFVMVFJBVklPTEVUIFx1MjAxNCBDT1NNT0xPR1kgSU4gQ1JJU0lTIVwiJyxcbiAgICBqd3N0T2JzZXJ2YXRpb246XG4gICAgICAnR04tejExIGlzIHJlbWFya2FibHkgY3Jpc3AgYW5kIGx1bWlub3VzIGluIHVsdHJhdmlvbGV0IGxpZ2h0IGF0IHogPSAxMC42LiBOb3RpY2UgaG93IHN0ZWVwbHkgdGhlIHNwZWN0cnVtIHJpc2VzIHJpZ2h0IGFmdGVyIHRoZSBMeW1hbiBCcmVhayBhdCAxLjQxIFx1MDNCQ21cdTIwMTRhbG1vc3QgemVybyBjb3NtaWMgZHVzdCBpcyBkaW1taW5nIGl0cyBibHVlIHN0YXJsaWdodCEnLFxuICAgIHJlcXVpcmVkTW9kZWxzOiBbJ2R1c3RfZnJlZSddLFxuICAgIGJhc2VGbHV4OiAwLjk1LFxuICAgIHV2U2xvcGU6IC0yLjQsXG4gICAgZHVzdEZhY3RvcjogMC4wLFxuICAgIG5ld0NvbmNlcHRJZHM6IFsnZHVzdF9mcmVlJ10sXG4gICAgdmVyZGljdE9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbGlja2JhaXQnLFxuICAgICAgICBsYWJlbDogJ1RoZSB1bml2ZXJzZSBtdXN0IGJlIHR3aWNlIGFzIG9sZCBhcyBhc3Ryb25vbWVycyB0aG91Z2h0LicsXG4gICAgICAgIHRhZzogJ0NMSUNLQkFJVCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdObyBuZWVkIHRvIHJld3JpdGUgdGhlIGFnZSBvZiB0aGUgdW5pdmVyc2UhIExvb2sgYXQgaG93IGNsZWFuIGFuZCBzdGVlcCB0aGUgVVYgc2xvcGUgaXNcdTIwMTRzb21ldGhpbmcgbWlzc2luZyAoY29zbWljIGR1c3QhKSBleHBsYWlucyB0aGUgZXh0cmEgY2xhcml0eS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdpbXBvc3RvcicsXG4gICAgICAgIGxhYmVsOiAnQSBuZWFyYnkgY29tZXQgcGFzc2VkIGluIGZyb250IG9mIHRoZSB0ZWxlc2NvcGUgbWlycm9yLicsXG4gICAgICAgIHRhZzogJ01JU0lERU5USUZJRUQnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnQSBjb21ldCB3b3VsZCBtb3ZlIGFjcm9zcyB0aGUgc2t5IGFuZCBsYWNrIGEgeiA9IDEwLjYgTHltYW4gQnJlYWsgYXQgMS40MSBcdTAzQkNtLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JlZmluZW1lbnQnLFxuICAgICAgICBsYWJlbDogJ1JlZmluZW1lbnQ6IEludGVuc2UgcmFkaWF0aW9uIGNsZWFyZWQgYXdheSBjb3NtaWMgZHVzdCwgbGV0dGluZyB1bHRyYXZpb2xldCBzdGFybGlnaHQgc2hpbmUgY2xlYW5seSB0byBKV1NUIScsXG4gICAgICAgIHRhZzogJ1JFRklORU1FTlQnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdFeGNlbGxlbnQgZGV0ZWN0aXZlIHdvcmshIFdpdGhvdXQgdGhpY2sgXCJjb3NtaWMgZm9nXCIgYWJzb3JiaW5nIFVWIGxpZ2h0LCBHTi16MTEgbmF0dXJhbGx5IGxvb2tzIG11Y2ggYnJpZ2h0ZXIgdGhhbiBkdXN0eSBnYWxheGllcyBjbG9zZXIgdG8gdXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0YWtlYXdheTpcbiAgICAgICdEdXN0LWZyZWUgY2xhcml0eSBhY3RzIGxpa2Ugd2lwaW5nIGZvZyBvZmYgYSB3aW5kb3c6IGVhcmx5IGdhbGF4aWVzIHdpdGggbGl0dGxlIGR1c3QgbGV0IGZhciBtb3JlIHVsdHJhdmlvbGV0IHN0YXJsaWdodCBlc2NhcGUgaW50byBzcGFjZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnbGFzcy16MTInLFxuICAgIGluZGV4OiAzLFxuICAgIGNvZGU6ICdDQVNFIDA0IC8vIEdMQVNTLXoxMiAoR0haMiknLFxuICAgIHRpdGxlOiAnR0xBU1MtejEyIFx1MjAxNCBCdXJzdHkgU3RhcmJ1cnN0ICYgR2lhbnQgU3RhcnMnLFxuICAgIHN1YnRpdGxlOiAnMzUwIG1pbGxpb24geWVhcnMgYWZ0ZXIgdGhlIEJpZyBCYW5nJyxcbiAgICB0aHVtYm5haWw6ICdhc3NldHMvYmdfY2FzZV9nbGFzcy5wbmcnLFxuICAgIGNvc21pY0FnZU15cjogMzUwLFxuICAgIHRydWVSZWRzaGlmdDogMTIuMyxcbiAgICByZWRzaGlmdFRvbGVyYW5jZTogMC40NSxcbiAgICByZWRzaGlmdE1pbjogMi4wLFxuICAgIHJlZHNoaWZ0TWF4OiAxNi4wLFxuICAgIGluaXRpYWxTbGlkZXJaOiA3LjUsXG4gICAgY2xpY2tiYWl0SGVhZGxpbmU6XG4gICAgICAnXCJDT1NNSUMgVElUQU4gQVQgMzUwIE1JTExJT04gWUVBUlMgREVGSUVTIExBV1MgT0YgR1JBVklUWSFcIicsXG4gICAgandzdE9ic2VydmF0aW9uOlxuICAgICAgJ0F0IHogPSAxMi4zLCBHTEFTUy16MTIgYmxhemVzIGV2ZW4gYnJpZ2h0ZXIgdGhhbiBhIHNpbmdsZSBzdGFyYnVyc3QgY2FuIGV4cGxhaW4gYWxvbmUhIEl0cyBwcmlzdGluZSBlYXJseSBoeWRyb2dlbiBnYXMgYnVpbHQgZXh0cmEgbWFzc2l2ZSwgdWx0cmEtaG90IGJsdWUgc3RhcnMuIFRyeSBjb21iaW5pbmcgVFdPIG1vZGVscyBpbiB5b3VyIHdvcmtiZW5jaC4nLFxuICAgIHJlcXVpcmVkTW9kZWxzOiBbJ2J1cnN0eScsICd0b3BfaGVhdnknXSxcbiAgICBiYXNlRmx1eDogMS4wNSxcbiAgICB1dlNsb3BlOiAtMi4xLFxuICAgIGR1c3RGYWN0b3I6IDAuMjUsXG4gICAgbmV3Q29uY2VwdElkczogWyd0b3BfaGVhdnlfaW1mJ10sXG4gICAgdmVyZGljdE9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyZWZpbmVtZW50JyxcbiAgICAgICAgbGFiZWw6ICdSZWZpbmVtZW50OiBCdXJzdHkgc3RhciBmb3JtYXRpb24gUExVUyBleHRyYS1tYXNzaXZlIGVhcmx5IGdpYW50IHN0YXJzIChUb3AtSGVhdnkgSU1GKSBleHBsYWluIHRoZSBpbnRlbnNlIFVWIGdsb3chJyxcbiAgICAgICAgdGFnOiAnUkVGSU5FTUVOVCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0JyaWxsaWFudCBzeW50aGVzaXMhIFJlYWwgYXN0cm9waHlzaWNzIHJhcmVseSByZWxpZXMgb24ganVzdCBvbmUgc3dpdGNoXHUyMDE0Y29tYmluaW5nIHN0YXJidXJzdHMgd2l0aCBnaWFudCBibHVlIHN0YXJzIG1hdGNoZXMgR0xBU1MtejEyIHdpdGggbm9ybWFsIGdhbGF4eSBtYXNzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NsaWNrYmFpdCcsXG4gICAgICAgIGxhYmVsOiAnR3Jhdml0eSB3b3JrZWQgY29tcGxldGVseSBkaWZmZXJlbnRseSBhbmQgdGhlIEJpZyBCYW5nIGlzIGRpc3Byb3Zlbi4nLFxuICAgICAgICB0YWc6ICdDTElDS0JBSVQnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazpcbiAgICAgICAgICAnV2FpdFx1MjAxNHdoZW4geW91IGNvbWJpbmUgQnVyc3R5IFN0YXIgRm9ybWF0aW9uIGFuZCBUb3AtSGVhdnkgR2lhbnQgU3RhcnMsIHN0YW5kYXJkIGdyYXZpdHkgYW5kIEJpZyBCYW5nIGNvc21vbG9neSBmaXQgdGhlIGRhdGEgYmVhdXRpZnVsbHkhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaW1wb3N0b3InLFxuICAgICAgICBsYWJlbDogJ0l0IGlzIGEgc2luZ2xlIGZlZWRpbmcgYmxhY2sgaG9sZSB3aXRoIG5vIHN0YXJzIGF0IGFsbC4nLFxuICAgICAgICB0YWc6ICdNSVNJREVOVElGSUVEJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ05vdGljZSB0aGVyZSBpcyBubyBnaWFudCBicm9hZCBBR04gZW1pc3Npb24gc3Bpa2UgaGVyZVx1MjAxNHRoZSBsaWdodCBjb21lcyBmcm9tIGhvdCwgeW91bmcsIG1hc3NpdmUgc3RhcnMhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICB0YWtlYXdheTpcbiAgICAgICdFYXJseSBwcmlzdGluZSBnYXMgZm9ybWVkIGEgaGlnaGVyIHNoYXJlIG9mIGdpYW50LCB1bHRyYS1sdW1pbm91cyBibHVlIHN0YXJzXHUyMDE0cHJvZHVjaW5nIGZhciBtb3JlIHN0YXJsaWdodCBmcm9tIHRoZSBzYW1lIGFtb3VudCBvZiBtYXR0ZXIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnamFkZXMtejE0LWF1ZGl0JyxcbiAgICBpbmRleDogNCxcbiAgICBjb2RlOiAnQ0FTRSAwNSAvLyBGSU5BTCBBVURJVDogSkFERVMtR1MtejE0LTAnLFxuICAgIHRpdGxlOiAnQ2xpY2tiYWl0IENsYWltOiBcIkJpZyBCYW5nIEJyb2tlbiFcIicsXG4gICAgc3VidGl0bGU6ICcyOTAgbWlsbGlvbiB5ZWFycyBhZnRlciB0aGUgQmlnIEJhbmcnLFxuICAgIHRodW1ibmFpbDogJ2Fzc2V0cy9iZ19jYXNlX3oxNC5wbmcnLFxuICAgIGNvc21pY0FnZU15cjogMjkwLFxuICAgIHRydWVSZWRzaGlmdDogMTQuMyxcbiAgICByZWRzaGlmdFRvbGVyYW5jZTogMC40NSxcbiAgICByZWRzaGlmdE1pbjogMi4wLFxuICAgIHJlZHNoaWZ0TWF4OiAxNi4wLFxuICAgIGluaXRpYWxTbGlkZXJaOiAzLjUsXG4gICAgY2xpY2tiYWl0SGVhZGxpbmU6XG4gICAgICAnXCJCUkVBS0lORyBORVdTOiBXRUJCIFRFTEVTQ09QRSBQUk9WRVMgVEhFIEJJRyBCQU5HIE5FVkVSIEhBUFBFTkVEIVwiJyxcbiAgICBqd3N0T2JzZXJ2YXRpb246XG4gICAgICAnQSB2aXJhbCBoZWFkbGluZSBjbGFpbXMgSkFERVMtR1MtejE0LTAgKHNlZW4ganVzdCAyOTAgbWlsbGlvbiB5ZWFycyBhZnRlciB0aGUgQmlnIEJhbmchKSBkZXN0cm95cyBjb3Ntb2xvZ3kuIEZpcnN0IHJ1bGUgb3V0IGEgZHVzdHkgbG93LXogaW1wb3N0b3IgKHogXHUyMjQ4IDMuNSkgYnkgbG9ja2luZyBvbnRvIHRoZSB0cnVlIEx5bWFuIEJyZWFrIGF0IHogPSAxNC4zICgxLjg2IFx1MDNCQ20pLCB0aGVuIGNvbWJpbmUgYWxsIHRocmVlIGVhcmx5LXN0YXIgcmVmaW5lbWVudHMhJyxcbiAgICByZXF1aXJlZE1vZGVsczogWydidXJzdHknLCAndG9wX2hlYXZ5JywgJ2R1c3RfZnJlZSddLFxuICAgIGJhc2VGbHV4OiAxLjE1LFxuICAgIHV2U2xvcGU6IC0yLjU1LFxuICAgIGR1c3RGYWN0b3I6IDAuMCxcbiAgICBpbXBvc3Rvclo6IDMuNSxcbiAgICBuZXdDb25jZXB0SWRzOiBbXSxcbiAgICB2ZXJkaWN0T3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NsaWNrYmFpdCcsXG4gICAgICAgIGxhYmVsOiAnSGVhZGxpbmUgQ29uZmlybWVkOiBUaGUgQmlnIEJhbmcgbW9kZWwgaXMgY29tcGxldGVseSBicm9rZW4uJyxcbiAgICAgICAgdGFnOiAnQ0xJQ0tCQUlUJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6XG4gICAgICAgICAgJ0Rvblx1MjAxOXQgZmFsbCBmb3IgY2xpY2tiYWl0ISBZb3VyIG93biBzcGVjdHJvZ3JhcGgganVzdCBwcm92ZWQgdGhhdCBjb21iaW5pbmcgQnVyc3R5IFN0YXIgRm9ybWF0aW9uLCBHaWFudCBTdGFycywgYW5kIER1c3QtRnJlZSBDbGFyaXR5IGV4cGxhaW5zIHogPSAxNC4zIHdpdGhpbiBCaWcgQmFuZyBjb3Ntb2xvZ3khJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaW1wb3N0b3InLFxuICAgICAgICBsYWJlbDogJ0l0IGlzIGEgZHVzdHkgbG93LXJlZHNoaWZ0IGltcG9zdG9yIGF0IHogPSAzLjUuJyxcbiAgICAgICAgdGFnOiAnTUlTSURFTlRJRklFRCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdHb29kIGluc3RpbmN0IHRvIGNoZWNrIGZvciBpbXBvc3RvcnNcdTIwMTRtYW55IGVhcmx5IGNhbmRpZGF0ZXMgV0VSRSBkdXN0eSBsb3cteiBnYWxheGllcyFcdTIwMTRidXQgSldTVCBOSVJTcGVjIGNvbmZpcm1lZCBKQURFUy1HUy16MTQtMCBoYXMgYSByZWFsIEx5bWFuIEJyZWFrIGF0IDEuODYgXHUwM0JDbSAoeiA9IDE0LjMpLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JlZmluZW1lbnQnLFxuICAgICAgICBsYWJlbDogJ0NsaWNrYmFpdCBEZWJ1bmtlZCEgU3RhbmRhcmQgY29zbW9sb2d5IHN0YW5kc1x1MjAxNGVhcmx5IGdhbGF4aWVzIHNpbXBseSBzaGluZSBicmlnaHRlciB2aWEgYnVyc3RzLCBnaWFudCBzdGFycywgYW5kIGR1c3QtZnJlZSBjbGFyaXR5LicsXG4gICAgICAgIHRhZzogJ1JFRklORU1FTlQnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOlxuICAgICAgICAgICdGSU5BTCBWRVJESUNUIFNFQUxFRCEgWW91IHNlcGFyYXRlZCBzZW5zYXRpb25hbCBjbGlja2JhaXQgZnJvbSByZWFsIGN1dHRpbmctZWRnZSBzY2llbmNlLiBKV1NUIGRpZG5cdTIwMTl0IGJyZWFrIHRoZSBCaWcgQmFuZ1x1MjAxNGl0IHJldmVhbGVkIGhvdyBsaXZlbHkgYW5kIGx1bWlub3VzIGJhYnkgZ2FsYXhpZXMgdHJ1bHkgd2VyZSEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHRha2Vhd2F5OlxuICAgICAgJ1NjaWVuY2UgdGhyaXZlcyBvbiBzdXJwcmlzZXMhIEJyaWdodCB6ID4gMTAgZ2FsYXhpZXMgZG9uXHUyMDE5dCBicmVhayB0aGUgQmlnIEJhbmdcdTIwMTR0aGV5IHRlYWNoIHVzIGhvdyBidXJzdHksIGR1c3QtZnJlZSwgZ2lhbnQtc3Rhci1yaWNoIGJhYnkgZ2FsYXhpZXMgZ3Jldy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfUE9QVVBTOiBSZWNvcmQ8c3RyaW5nLCBDb25jZXB0UG9wdXA+ID0ge1xuICByZWRzaGlmdF9seW1hbjoge1xuICAgIGlkOiAncmVkc2hpZnRfbHltYW4nLFxuICAgIHRpdGxlOiAnV2hhdCBhcmUgUmVkc2hpZnQgKHopICYgdGhlIEx5bWFuIEJyZWFrPycsXG4gICAgY2F0ZWdvcnk6ICdTUEVDVFJPU0NPUFkgMTAxJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0FzIHNwYWNlIGV4cGFuZHMsIGxpZ2h0IHRyYXZlbGluZyBmcm9tIGRpc3RhbnQgZ2FsYXhpZXMgZ2V0cyBzdHJldGNoZWQgaW50byBsb25nZXIsIHJlZGRlciBpbmZyYXJlZCB3YXZlbGVuZ3Rocy4gV2UgbWVhc3VyZSB0aGF0IHN0cmV0Y2ggd2l0aCBhIG51bWJlciBjYWxsZWQgUmVkc2hpZnQgKHopLiBBdCB6ID4gMTAsIGxpZ2h0IGhhcyB0cmF2ZWxlZCBvdmVyIDEzIGJpbGxpb24geWVhcnMhJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1RoaW5rIG9mIGEgc2lyZW4gc3RyZXRjaGluZyB0byBhIGxvd2VyIHBpdGNoIGFzIGFuIGFtYnVsYW5jZSBzcGVlZHMgYXdheVx1MjAxNGV4Y2VwdCBoZXJlLCBleHBhbmRpbmcgc3BhY2Ugc3RyZXRjaGVzIGxpZ2h0IGZyb20gYmx1ZS9VViBhbGwgdGhlIHdheSBpbnRvIGluZnJhcmVkLiBUaGUgXCJMeW1hbiBCcmVha1wiIGlzIGEgc2hhcnAgY2xpZmYgaW4gdGhlIHNwZWN0cnVtIHdoZXJlIGNvc21pYyBoeWRyb2dlbiBmb2cgYWJzb3JicyBhbGwgc2hvcnRlciBsaWdodCwgYWN0aW5nIGxpa2UgYSBiYXJjb2RlIHRoYXQgcmV2ZWFscyB0aGUgZXhhY3QgcmVkc2hpZnQhJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnV2l0aG91dCBhIHNwZWN0cm9zY29waWMgTHltYW4gQnJlYWssIGEgbmVhcmJ5IGR1c3R5IHJlZCBnYWxheHkgY2FuIGZvb2wgY2FtZXJhcyBpbnRvIGxvb2tpbmcgdWx0cmEtZGlzdGFudC4gVmVyaWZ5aW5nIHRoZSBicmVhayBwcm92ZXMgdGhlIGdhbGF4eSBpcyB0cnVseSBmcm9tIHRoZSBjb3NtaWMgZGF3bi4nLFxuICB9LFxuICBidXJzdHlfc2Y6IHtcbiAgICBpZDogJ2J1cnN0eV9zZicsXG4gICAgdGl0bGU6ICdXaGF0IGlzIEJ1cnN0eSBTdGFyIEZvcm1hdGlvbj8nLFxuICAgIGNhdGVnb3J5OiAnRUFSTFkgR0FMQVhZIFBIWVNJQ1MnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnSW5zdGVhZCBvZiBtYWtpbmcgc3RhcnMgYXQgYSBzbG93LCBzdGVhZHkgdHJpY2tsZSwgdGlueSBlYXJseSBnYWxheGllcyBmb3JtZWQgc3RhcnMgaW4gc3VkZGVuLCBpbnRlbnNlIGJ1cnN0c1x1MjAxNGZvbGxvd2VkIGJ5IHF1aWV0IHBhdXNlcy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSW1hZ2luZSBhIGZpcmVmbHkgYmxpbmtpbmcgaW4gYSBkYXJrIHlhcmQuIElmIHlvdSBzbmFwIGEgcGhvdG8gZnJvbSBmYXIgYXdheSwgeW91IG1vc3RseSBjYXRjaCB0aGUgZmlyZWZsaWVzIHRoYXQgaGFwcGVuIHRvIGJlIGZsYXNoaW5nIHJpZ2h0IG5vd1x1MjAxNG1ha2luZyB0aGVtIGxvb2sgbXVjaCBicmlnaHRlciB0aGFuIHRoZWlyIGF2ZXJhZ2UgZ2xvdyEnLFxuICAgIHdoeUl0TWF0dGVyczpcbiAgICAgICdXaGVuIEpXU1Qgc2VlcyBhIHN1cGVyLWJyaWdodCBiYWJ5IGdhbGF4eSwgaXQgZG9lc25cdTIwMTl0IG1lYW4gdGhlIGdhbGF4eSBpcyBpbXBvc3NpYmx5IGhlYXZ5XHUyMDE0aXQgb2Z0ZW4gbWVhbnMgd2UgY2F1Z2h0IGl0IG1pZC1mbGFzaCEnLFxuICB9LFxuICBhZ25fYmg6IHtcbiAgICBpZDogJ2Fnbl9iaCcsXG4gICAgdGl0bGU6ICdXaGF0IGlzIGEgRmVlZGluZyBCbGFjayBIb2xlIChBR04pPycsXG4gICAgY2F0ZWdvcnk6ICdBQ1RJVkUgR0FMQUNUSUMgTlVDTEVJJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0FuIEFjdGl2ZSBHYWxhY3RpYyBOdWNsZXVzIChBR04pIGlzIGEgc3VwZXJtYXNzaXZlIGJsYWNrIGhvbGUgYXQgYSBnYWxheHlcdTIwMTlzIGNlbnRlciBhY3RpdmVseSBwdWxsaW5nIGluIGdhcy4gRnJpY3Rpb24gaGVhdHMgdGhhdCBzd2lybGluZyBnYXMgdW50aWwgaXQgb3V0c2hpbmVzIGJpbGxpb25zIG9mIHN0YXJzIScsXG4gICAgYW5hbG9neTpcbiAgICAgICdMaWtlIHdhdGVyIHN3aXJsaW5nIHJhcGlkbHkgZG93biBhIGRyYWluLCBpbmZhbGxpbmcgZ2FzIHNwZWVkcyB1cCB0byB0aG91c2FuZHMgb2Yga2lsb21ldGVycyBwZXIgc2Vjb25kLiBUaGF0IGV4dHJlbWUgc3BlZWQgY3JlYXRlcyBhIHRhbGwsIHdpZGUgXCJicm9hZCBlbWlzc2lvbiBzcGlrZVwiIGluIHRoZSBnYWxheHlcdTIwMTlzIGxpZ2h0IHNwZWN0cnVtXHUyMDE0YSBkZWFkIGdpdmVhd2F5IG9mIGEgaHVuZ3J5IGJsYWNrIGhvbGUuJyxcbiAgICB3aHlJdE1hdHRlcnM6XG4gICAgICAnSWYgYXN0cm9ub21lcnMgbWlzdGFrZW5seSBjb3VudCBibGFjay1ob2xlIGxpZ2h0IGFzIHN0YXJsaWdodCwgYSBtb2Rlc3QgZ2FsYXh5IGxvb2tzIGxpa2UgYW4gXCJpbXBvc3NpYmxlXCIgZ2lhbnQuJyxcbiAgfSxcbiAgZHVzdF9mcmVlOiB7XG4gICAgaWQ6ICdkdXN0X2ZyZWUnLFxuICAgIHRpdGxlOiAnV2hhdCBpcyBEdXN0LUZyZWUgQ2xhcml0eT8nLFxuICAgIGNhdGVnb3J5OiAnQ09TTUlDIElOVEVSU1RFTExBUiBNRURJVU0nLFxuICAgIHN1bW1hcnk6XG4gICAgICAnT2xkZXIgZ2FsYXhpZXMgbGlrZSBvdXIgTWlsa3kgV2F5IGFyZSBmdWxsIG9mIHRpbnkgc29vdC1saWtlIGR1c3QgZ3JhaW5zIHRoYXQgZGltIHVsdHJhdmlvbGV0IHN0YXJsaWdodC4gVmVyeSB5b3VuZyBnYWxheGllcyBoYWQgZmFyIGxlc3MgZHVzdFx1MjAxNG9yIHB1c2hlZCBpdCBvdXQgd2l0aCBmaWVyY2UgcmFkaWF0aW9uLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdDb21wYXJlIGxvb2tpbmcgYXQgYSBmbGFzaGxpZ2h0IHRocm91Z2ggdGhpY2sgbW9ybmluZyBmb2cgdmVyc3VzIGNyeXN0YWwtY2xlYXIgbmlnaHQgYWlyLiBFdmVuIHRoZSBleGFjdCBzYW1lIGZsYXNobGlnaHQgbG9va3MgZHJhbWF0aWNhbGx5IGJyaWdodGVyIHdoZW4gdGhlIGZvZyBpcyBnb25lIScsXG4gICAgd2h5SXRNYXR0ZXJzOlxuICAgICAgJ0xlc3MgY29zbWljIGR1c3QgbWVhbnMgd2F5IG1vcmUgVVYgbGlnaHQgcmVhY2hlcyBKV1NULCBuYXR1cmFsbHkgZXhwbGFpbmluZyB3aHkgZWFybHkgZ2FsYXhpZXMgYXBwZWFyIHVuZXhwZWN0ZWRseSBicmlnaHQuJyxcbiAgfSxcbiAgdG9wX2hlYXZ5X2ltZjoge1xuICAgIGlkOiAndG9wX2hlYXZ5X2ltZicsXG4gICAgdGl0bGU6ICdXaGF0IGFyZSBUb3AtSGVhdnkgR2lhbnQgU3RhcnMgKElNRik/JyxcbiAgICBjYXRlZ29yeTogJ1NURUxMQVIgUE9QVUxBVElPTlMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnSU1GIHN0YW5kcyBmb3IgXCJJbml0aWFsIE1hc3MgRnVuY3Rpb25cIlx1MjAxNHRoZSByZWNpcGUgb2YgaG93IG1hbnkgc21hbGwgdnMuIGdpYW50IHN0YXJzIGEgZ2FzIGNsb3VkIGJ1aWxkcy4gRWFybHkgcHJpc3RpbmUgZ2FzIGNvb2xlZCBkaWZmZXJlbnRseSwgbWFraW5nIGEgXCJ0b3AtaGVhdnlcIiBtaXggd2l0aCBleHRyYSBtYXNzaXZlLCB1bHRyYS1ob3QgYmx1ZSBzdGFycy4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnT25lIHN0YWRpdW0gZmxvb2RsaWdodCB1c2VzIHdheSBsZXNzIGdsYXNzIHRoYW4gYSB0aG91c2FuZCB0aW55IG5pZ2h0bGlnaHRzLCB5ZXQgc2hpbmVzIG11Y2ggYnJpZ2h0ZXIhIEdpYW50IGVhcmx5IHN0YXJzIHByb2R1Y2UgZmFyIG1vcmUgbGlnaHQgcGVyIHRvbiBvZiBnYXMgdGhhbiBzbWFsbGVyIHN0YXJzIGxpa2Ugb3VyIFN1bi4nLFxuICAgIHdoeUl0TWF0dGVyczpcbiAgICAgICdBIHRvcC1oZWF2eSBtaXggb2YgZ2lhbnQgc3RhcnMgbGV0cyBhIGxpZ2h0d2VpZ2h0IGJhYnkgZ2FsYXh5IHNoaW5lIGxpa2UgYSBoZWF2eXdlaWdodFx1MjAxNG5vIGJyb2tlbiBjb3Ntb2xvZ3kgcmVxdWlyZWQuJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBHTE9TU0FSWV9URVJNUzogR2xvc3NhcnlUZXJtW10gPSBbXG4gIHtcbiAgICBpZDogJ3JlZHNoaWZ0JyxcbiAgICB0ZXJtOiAnUmVkc2hpZnQgKHopJyxcbiAgICBjYXRlZ29yeTogJ0NPU01PTE9HWScsXG4gICAgc2ltcGxlRGVmOlxuICAgICAgJ0EgbWVhc3VyZSBvZiBob3cgbXVjaCBleHBhbmRpbmcgc3BhY2UgaGFzIHN0cmV0Y2hlZCBhIGdhbGF4eVx1MjAxOXMgbGlnaHQgdG93YXJkIGxvbmdlciAocmVkZGVyKSB3YXZlbGVuZ3Rocy4gSGlnaGVyIHogbWVhbnMgZmFydGhlciBhd2F5IGFuZCBmdXJ0aGVyIGJhY2sgaW4gdGltZS4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnTGlrZSBkcmF3aW5nIGEgd2F2ZSBvbiBhIHJ1YmJlciBiYW5kIGFuZCBzdHJldGNoaW5nIGl0XHUyMDE0dGhlIGxvbmdlciB0aGUgbGlnaHQgdHJhdmVscyB0aHJvdWdoIGV4cGFuZGluZyBzcGFjZSwgdGhlIG1vcmUgc3RyZXRjaGVkIG91dCBpdCBiZWNvbWVzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2x5bWFuX2JyZWFrJyxcbiAgICB0ZXJtOiAnTHltYW4gQnJlYWsnLFxuICAgIGNhdGVnb3J5OiAnU1BFQ1RST1NDT1BZJyxcbiAgICBzaW1wbGVEZWY6XG4gICAgICAnQSBzaGFycCBjbGlmZiB3aGVyZSBhIGRpc3RhbnQgZ2FsYXh5XHUyMDE5cyBzcGVjdHJ1bSBkcm9wcyB0byBuZWFyIHplcm8gYXQgd2F2ZWxlbmd0aHMgc2hvcnRlciB0aGFuIDAuMTIxNiBcdTAwRDcgKDEgKyB6KSBtaWNyb21ldGVycyBiZWNhdXNlIG5ldXRyYWwgaHlkcm9nZW4gZ2FzIGFic29yYnMgdGhhdCBsaWdodC4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnQSBjb3NtaWMgYmFyY29kZSEgV2hlcmV2ZXIgdGhlIHNoYXJwIGNsaWZmIGxhbmRzIG9uIHRoZSBzcGVjdHJvZ3JhcGggdGVsbHMgYXN0cm9ub21lcnMgdGhlIGdhbGF4eVx1MjAxOXMgZXhhY3QgZGlzdGFuY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3BlY3Ryb3Njb3B5JyxcbiAgICB0ZXJtOiAnU3BlY3Ryb3Njb3B5IChOSVJTcGVjKScsXG4gICAgY2F0ZWdvcnk6ICdTUEVDVFJPU0NPUFknLFxuICAgIHNpbXBsZURlZjpcbiAgICAgICdTcGxpdHRpbmcgYSBnYWxheHlcdTIwMTlzIGxpZ2h0IGludG8gYSByYWluYm93IG9mIGluZGl2aWR1YWwgd2F2ZWxlbmd0aHMgKGNvbG9ycykgdG8gbWVhc3VyZSBpdHMgZXhhY3QgcmVkc2hpZnQsIGNoZW1pc3RyeSwgYW5kIGdhcyBtb3Rpb24uJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgdXNpbmcgYSBwcmlzbSB0byByZWFkIGEgaGlkZGVuIGZpbmdlcnByaW50IGluIHN0YXJsaWdodFx1MjAxNG11Y2ggbW9yZSBhY2N1cmF0ZSB0aGFuIHRha2luZyBhIGNvbG9yIHBob3RvIGFsb25lLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2J1cnN0eScsXG4gICAgdGVybTogJ0J1cnN0eSBTdGFyIEZvcm1hdGlvbicsXG4gICAgY2F0ZWdvcnk6ICdHQUxBWFkgUEhZU0lDUycsXG4gICAgc2ltcGxlRGVmOlxuICAgICAgJ1N0YXIgYmlydGggdGhhdCBoYXBwZW5zIGluIHNob3J0LCBpbnRlbnNlIHN1cmdlcyByYXRoZXIgdGhhbiBhdCBhIHNtb290aCwgY29uc3RhbnQgcmF0ZS4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnQ29zbWljIGZpcmV3b3JrczogYnJpZWYgZmxhc2hlcyBtYWtlIHlvdW5nIGdhbGF4aWVzIHRlbXBvcmFyaWx5IGxvb2sgbXVjaCBicmlnaHRlciB0aGFuIHRoZWlyIGxvbmctdGVybSBhdmVyYWdlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FnbicsXG4gICAgdGVybTogJ0ZlZWRpbmcgQmxhY2sgSG9sZSAoQUdOKScsXG4gICAgY2F0ZWdvcnk6ICdHQUxBWFkgUEhZU0lDUycsXG4gICAgc2ltcGxlRGVmOlxuICAgICAgJ0FuIEFjdGl2ZSBHYWxhY3RpYyBOdWNsZXVzIHdoZXJlIHN1cGVyaGVhdGVkIGdhcyBzcGlyYWxzIGludG8gYSBjZW50cmFsIGJsYWNrIGhvbGUsIGNyZWF0aW5nIGEgYnJpZ2h0IGNvcmUgYW5kIGJyb2FkIGVtaXNzaW9uIGxpbmVzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdBIGNvc21pYyBzcG90bGlnaHQgcG93ZXJlZCBieSBncmF2aXR5XHUyMDE0bm90IHN0YXJzXHUyMDE0YXQgdGhlIGhlYXJ0IG9mIGEgZ2FsYXh5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2R1c3RfZnJlZScsXG4gICAgdGVybTogJ0R1c3QtRnJlZSBDbGFyaXR5JyxcbiAgICBjYXRlZ29yeTogJ0dBTEFYWSBQSFlTSUNTJyxcbiAgICBzaW1wbGVEZWY6XG4gICAgICAnRWFybHkgZ2FsYXhpZXMgd2l0aCB2ZXJ5IGxpdHRsZSBjb3NtaWMgZHVzdCAob3IgZHVzdCBibG93biBhd2F5IGJ5IHJhZGlhdGlvbiBwcmVzc3VyZSksIGFsbG93aW5nIGFsbW9zdCAxMDAlIG9mIHRoZWlyIFVWIGxpZ2h0IHRvIGVzY2FwZS4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnV2lwaW5nIGZvZyBvZmYgYSB3aW5kb3cgbWFrZXMgdGhlIHN0cmVldGxpZ2h0IG91dHNpZGUgbG9vayBpbnN0YW50bHkgYnJpZ2h0ZXIgd2l0aG91dCBjaGFuZ2luZyB0aGUgYnVsYi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpbWYnLFxuICAgIHRlcm06ICdUb3AtSGVhdnkgR2lhbnQgU3RhcnMgKElNRiknLFxuICAgIGNhdGVnb3J5OiAnR0FMQVhZIFBIWVNJQ1MnLFxuICAgIHNpbXBsZURlZjpcbiAgICAgICdBIHN0YXItYmlydGggcmVjaXBlIChJbml0aWFsIE1hc3MgRnVuY3Rpb24pIHRoYXQgZmF2b3JzIGZvcm1pbmcgZXh0cmEgbWFzc2l2ZSwgc2NvcmNoaW5nLWhvdCBibHVlIHN0YXJzIGZyb20gcHJpc3RpbmUgZWFybHkgZ2FzLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdCdWlsZGluZyBmZXdlciBkaW0gY2FtcGZpcmVzIGFuZCBtb3JlIGJsYXppbmcgc3BvdGxpZ2h0cyBmcm9tIHRoZSBzYW1lIHBpbGUgb2YgZnVlbC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjaGlfc3EnLFxuICAgIHRlcm06ICdNb2RlbCBGaXQgJiBDaGktU3F1YXJlIChcdTAzQzdcdTAwQjIpJyxcbiAgICBjYXRlZ29yeTogJ1NQRUNUUk9TQ09QWScsXG4gICAgc2ltcGxlRGVmOlxuICAgICAgJ0Egc3RhdGlzdGljYWwgc2NvcmUgbWVhc3VyaW5nIGhvdyBjbG9zZWx5IGEgdGhlb3JldGljYWwgbW9kZWwgY3VydmUgbWF0Y2hlcyByZWFsIHRlbGVzY29wZSBtZWFzdXJlbWVudHMuIEEgcmVkdWNlZCBcdTAzQzdcdTAwQjIgbmVhciAxLjAgKEZpdCBcdTIyNjUgODglKSBtZWFucyBhbiBleGNlbGxlbnQgbWF0Y2ghJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0xpa2UgdHJhY2luZyBhIHRlbXBsYXRlIG92ZXIgYSBmb290cHJpbnRcdTIwMTR0aGUgdGlnaHRlciB0aGUgb3ZlcmxhcCwgdGhlIGNsb3NlciBcdTAzQzdcdTAwQjIgZ2V0cyB0byAxLjAuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmlnX2JhbmcnLFxuICAgIHRlcm06ICdCaWcgQmFuZyBDb3Ntb2xvZ3kgKFx1MDM5QkNETSknLFxuICAgIGNhdGVnb3J5OiAnQ09TTU9MT0dZJyxcbiAgICBzaW1wbGVEZWY6XG4gICAgICAnT3VyIGJlc3Qgc2NpZW50aWZpYyBtb2RlbCBkZXNjcmliaW5nIGhvdyB0aGUgdW5pdmVyc2UgZXhwYW5kZWQgZnJvbSBhIGhvdCwgZGVuc2UgYmVnaW5uaW5nIDEzLjggYmlsbGlvbiB5ZWFycyBhZ28uIEpXU1QgcmVmaW5lcyBob3cgZWFybHkgZ2FsYXhpZXMgZm9ybSBpbnNpZGUgaXQgcmF0aGVyIHRoYW4gYnJlYWtpbmcgaXQuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0Rpc2NvdmVyaW5nIGEgZmFzdGVyIHJlY2lwZSBmb3IgYmFraW5nIGJyZWFkIGRvZXNuXHUyMDE5dCBkaXNwcm92ZSBvdmVuc1x1MjAxNGl0IGp1c3QgaW1wcm92ZXMgb3VyIGNvb2tib29rIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgc3RlcDogMCxcbiAgICB0aXRsZTogJ1N0ZXAgMSBvZiA0OiBJbnNwZWN0IHRoZSBFdmlkZW5jZScsXG4gICAgYm9keTogJ0NvbXBhcmUgdGhlIHNlbnNhdGlvbmFsIGNsaWNrYmFpdCBoZWFkbGluZSB3aXRoIHRoZSByZWFsIEpXU1QgZGVlcC1maWVsZCByZWQgZG90IGFuZCBvYnNlcnZhdGlvbiBub3RlcyBvbiB0aGUgbGVmdC4gQ2xpY2sgXCJOZXh0XCIgd2hlbiByZWFkeS4nLFxuICAgIHRhcmdldFNlbGVjdG9yOiAnI2V2aWRlbmNlLWJyaWVmLWNhcmQnLFxuICB9LFxuICB7XG4gICAgc3RlcDogMSxcbiAgICB0aXRsZTogJ1N0ZXAgMiBvZiA0OiBWZXJpZnkgdGhlIFJlZHNoaWZ0IChMeW1hbiBCcmVhayknLFxuICAgIGJvZHk6ICdEcmFnIHRoZSBjeWFuIFJlZHNoaWZ0ICh6KSBzbGlkZXIgdW50aWwgdGhlIHZlcnRpY2FsIGRhc2hlZCBsaW5lIGxpbmVzIHVwIHdpdGggdGhlIHNoYXJwIGNsaWZmIChMeW1hbiBCcmVhaykgaW4gdGhlIGN5YW4gSldTVCBzcGVjdHJ1bSwgdGhlbiBwcmVzcyBcIlZlcmlmeSBSZWRzaGlmdFwiLicsXG4gICAgdGFyZ2V0U2VsZWN0b3I6ICcjc3BlY3Ryb2dyYXBoLWNhcmQnLFxuICB9LFxuICB7XG4gICAgc3RlcDogMixcbiAgICB0aXRsZTogJ1N0ZXAgMyBvZiA0OiBUZXN0IENvbXBldGluZyBNb2RlbHMnLFxuICAgIGJvZHk6ICdOb3cgdG9nZ2xlIG1vZGVscyBpbiB0aGUgTW9kZWwgVGVzdGluZyBXb3JrYmVuY2ggb24gdGhlIHJpZ2h0ISBXYXRjaCB0aGUgYW1iZXIgbW9kZWwgY3VydmUgYW5kIE1vZGVsIEZpdCAlIGNsaW1iIGFzIHlvdSB0ZXN0IEJ1cnN0eSBTdGFyIEZvcm1hdGlvbiBhZ2FpbnN0IFN0YW5kYXJkIFNtb290aCBzdGFycy4nLFxuICAgIHRhcmdldFNlbGVjdG9yOiAnI3dvcmtiZW5jaC1jYXJkJyxcbiAgfSxcbiAge1xuICAgIHN0ZXA6IDMsXG4gICAgdGl0bGU6ICdTdGVwIDQgb2YgNDogU3RhbXAgWW91ciBWZXJkaWN0JyxcbiAgICBib2R5OiAnT25jZSB5b3VyIE1vZGVsIEZpdCByZWFjaGVzIFx1MjI2NSA4OCUsIGNob29zZSB0aGUgc2NpZW50aWZpYyB2ZXJkaWN0IHRoYXQgc2VwYXJhdGVzIGNsaWNrYmFpdCBmcm9tIHJlYWwgZWFybHktZ2FsYXh5IHBoeXNpY3MgYW5kIHN0YW1wIHRoZSBjYXNlIGNsb3NlZCEnLFxuICAgIHRhcmdldFNlbGVjdG9yOiAnI3ZlcmRpY3QtY2FyZCcsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Q2xpbmljUmFuayhzb2x2ZWRDb3VudDogbnVtYmVyLCBzY29yZTogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKHNvbHZlZENvdW50ID49IDUgJiYgc2NvcmUgPj0gNDUwKSByZXR1cm4gJ0NoaWVmIEpXU1QgQXN0cm9waHlzaWNpc3QnO1xuICBpZiAoc29sdmVkQ291bnQgPj0gNSkgcmV0dXJuICdTZW5pb3IgQ29zbW9sb2d5IEludmVzdGlnYXRvcic7XG4gIGlmIChzb2x2ZWRDb3VudCA+PSAzKSByZXR1cm4gJ0hpZ2gteiBTcGVjdHJvc2NvcGlzdCc7XG4gIGlmIChzb2x2ZWRDb3VudCA+PSAxKSByZXR1cm4gJ0RlZXAtRmllbGQgQW5hbHlzdCc7XG4gIHJldHVybiAnSnVuaW9yIENsaW5pYyBGZWxsb3cnO1xufVxuIiwgImltcG9ydCB0eXBlIHsgR2FsYXh5Q2FzZSwgTW9kZWxGaXRSZXN1bHQsIE1vZGVsSWQgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgTFlNQU5fQUxQSEFfUkVTVF9VTSA9IDAuMTIxNTY3O1xuY29uc3QgV0xfTUlOID0gMC43O1xuY29uc3QgV0xfTUFYID0gMy4yO1xuY29uc3QgTlVNX1NBTVBMRVMgPSA1NDtcblxuLyoqIERldGVybWluaXN0aWMgcHNldWRvLXJhbmRvbSBoZWxwZXIgc28gZWFjaCBjYXNlJ3MgSldTVCBub2lzZSBpcyBzdGFibGUgKi9cbmZ1bmN0aW9uIHNlZWRlZE5vaXNlKHNlZWQ6IG51bWJlciwgaTogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgeCA9IE1hdGguc2luKHNlZWQgKiAxMjcuMSArIGkgKiAzMTEuNykgKiA0Mzc1OC41NDUzMTIzO1xuICByZXR1cm4gKHggLSBNYXRoLmZsb29yKHgpKSAqIDIgLSAxO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIGNvbnRpbnV1bSArIGVtaXNzaW9uIGZsdXggYXQgd2F2ZWxlbmd0aCBgd2xgIChtaWNyb21ldGVycylcbiAqIGZvciBhIGdpdmVuIHJlZHNoaWZ0IGB6YCBhbmQgYWN0aXZlIHBoeXNpY2FsIG1vZGVscy5cbiAqL1xuZnVuY3Rpb24gZXZhbFBoeXNpY3NTcGVjdHJ1bShcbiAgd2w6IG51bWJlcixcbiAgejogbnVtYmVyLFxuICBtb2RlbHM6IFNldDxNb2RlbElkPixcbiAgY2FzZURhdGE6IEdhbGF4eUNhc2UsXG4pOiBudW1iZXIge1xuICBjb25zdCBseW1hbkJyZWFrVW0gPSBMWU1BTl9BTFBIQV9SRVNUX1VNICogKDEgKyB6KTtcblxuICAvLyBTbW9vdGggc2lnbW9pZCB0cmFuc2l0aW9uIGF0IHRoZSBMeW1hbiBCcmVhayAobmV1dHJhbCBJR00gYWJzb3JwdGlvbilcbiAgY29uc3QgYnJlYWtXaWR0aCA9IDAuMDMyO1xuICBjb25zdCB0cmFuc21pc3Npb24gPSAxIC8gKDEgKyBNYXRoLmV4cCgtKHdsIC0gbHltYW5CcmVha1VtKSAvIGJyZWFrV2lkdGgpKTtcbiAgaWYgKHRyYW5zbWlzc2lvbiA8IDAuMDA1KSB7XG4gICAgcmV0dXJuIDAuMDIgKiB0cmFuc21pc3Npb247XG4gIH1cblxuICAvLyBOb3JtYWxpemVkIFVWIHdhdmVsZW5ndGggcGFzdCB0aGUgYnJlYWtcbiAgY29uc3QgcmVsV2wgPSBNYXRoLm1heCgwLjA4LCAod2wgLSBseW1hbkJyZWFrVW0gKyAwLjE4KSAvIDAuOSk7XG5cbiAgLy8gQmFzZSBzdGFuZGFyZCBzbW9vdGggc3Rhci1mb3JtYXRpb24gYW1wbGl0dWRlIChpbnRlbnRpb25hbGx5IGRpbW1lciB0aGFuIGJyaWdodCBKV1NUIHRhcmdldHMpXG4gIGxldCBhbXBsaXR1ZGUgPSAwLjQyICogY2FzZURhdGEuYmFzZUZsdXg7XG4gIGxldCB1dlNsb3BlID0gLTEuMjU7IC8vIFN0YW5kYXJkIGR1c3R5L21vZGVyYXRlIFVWIHNsb3BlXG4gIGxldCBkdXN0QXR0ZW4gPSAwLjQyOyAvLyBTdGFuZGFyZCBkdXN0IGRpbW1pbmdcblxuICBpZiAobW9kZWxzLmhhcygnc3RhbmRhcmQnKSAmJiBtb2RlbHMuc2l6ZSA9PT0gMSkge1xuICAgIC8vIEJhc2VsaW5lIHByZS1KV1NUIHNtb290aCBtb2RlbFxuICAgIGFtcGxpdHVkZSA9IDAuNDIgKiBjYXNlRGF0YS5iYXNlRmx1eDtcbiAgfSBlbHNlIGlmIChtb2RlbHMuc2l6ZSA9PT0gMCkge1xuICAgIHJldHVybiAwLjA0O1xuICB9XG5cbiAgLy8gRWFjaCBhY3RpdmUgcmVmaW5lbWVudCBjb250cmlidXRlcyBwaHlzaWNhbGx5IG1lYW5pbmdmdWwgY2hhbmdlc1xuICBpZiAobW9kZWxzLmhhcygnYnVyc3R5JykpIHtcbiAgICBhbXBsaXR1ZGUgKj0gMS45NTtcbiAgICB1dlNsb3BlIC09IDAuMzU7XG4gIH1cbiAgaWYgKG1vZGVscy5oYXMoJ3RvcF9oZWF2eScpKSB7XG4gICAgYW1wbGl0dWRlICo9IDEuNjU7XG4gICAgdXZTbG9wZSAtPSAwLjM7XG4gIH1cbiAgaWYgKG1vZGVscy5oYXMoJ2R1c3RfZnJlZScpKSB7XG4gICAgZHVzdEF0dGVuID0gMC4wO1xuICAgIGFtcGxpdHVkZSAqPSAxLjU1O1xuICAgIHV2U2xvcGUgLT0gMC43NTtcbiAgfVxuICBpZiAobW9kZWxzLmhhcygnYWduJykpIHtcbiAgICAvLyBDb21wYWN0IEFHTiBhZGRzIGNvbnRpbnV1bSBib29zdCArIGJyb2FkIGVtaXNzaW9uIGxpbmVcbiAgICBhbXBsaXR1ZGUgKj0gMS4zODtcbiAgICB1dlNsb3BlIC09IDAuMjtcbiAgfVxuXG4gIC8vIEFwcGx5IGR1c3QgYXR0ZW51YXRpb24gKGRpbXMgc2hvcnRlciBVViB3YXZlbGVuZ3RocyBtb3JlIHN0cm9uZ2x5KVxuICBjb25zdCBkdXN0Q3VydmUgPSBNYXRoLmV4cCgtZHVzdEF0dGVuIC8gTWF0aC5wb3cocmVsV2wsIDAuNzUpKTtcbiAgbGV0IGZsdXggPSBhbXBsaXR1ZGUgKiBNYXRoLnBvdyhyZWxXbCwgdXZTbG9wZSAqIDAuNDIpICogZHVzdEN1cnZlO1xuXG4gIC8vIEJyb2FkIEFHTiBlbWlzc2lvbiBmZWF0dXJlIGlmIEFHTiBtb2RlbCBpcyBlbmFibGVkXG4gIGlmIChtb2RlbHMuaGFzKCdhZ24nKSkge1xuICAgIGNvbnN0IHJlc3RMaW5lID0gY2FzZURhdGEuYWduRmVhdHVyZT8ucmVzdFdhdmVsZW5ndGhVbSA/PyAwLjE5MDk7XG4gICAgY29uc3QgbGluZUNlbnRlciA9IHJlc3RMaW5lICogKDEgKyB6KTtcbiAgICBjb25zdCBsaW5lV2lkdGggPSBjYXNlRGF0YS5hZ25GZWF0dXJlPy53aWR0aFVtID8/IDAuMDg1O1xuICAgIGNvbnN0IGxpbmVTdHJlbmd0aCA9IGNhc2VEYXRhLmFnbkZlYXR1cmU/LnN0cmVuZ3RoID8/IDEuODtcbiAgICBjb25zdCBnYXVzcyA9IE1hdGguZXhwKC0wLjUgKiBNYXRoLnBvdygod2wgLSBsaW5lQ2VudGVyKSAvIGxpbmVXaWR0aCwgMikpO1xuICAgIGZsdXggKz0gbGluZVN0cmVuZ3RoICogZ2F1c3M7XG4gIH1cblxuICByZXR1cm4gTWF0aC5tYXgoMC4wMSwgZmx1eCAqIHRyYW5zbWlzc2lvbik7XG59XG5cbi8qKiBFdmFsdWF0ZXMgdGhlIG9ic2VydmVkIEpXU1Qgc3BlY3RydW0gKyBtb2RlbCBmaXQgc3RhdGlzdGljcyAqL1xuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlU3BlY3RydW1GaXQoXG4gIGNhc2VEYXRhOiBHYWxheHlDYXNlLFxuICBzbGlkZXJaOiBudW1iZXIsXG4gIGFjdGl2ZU1vZGVsczogU2V0PE1vZGVsSWQ+LFxuICByZWRzaGlmdFZlcmlmaWVkOiBib29sZWFuLFxuKTogTW9kZWxGaXRSZXN1bHQge1xuICBjb25zdCB0cnVlTW9kZWxzID0gbmV3IFNldDxNb2RlbElkPihjYXNlRGF0YS5yZXF1aXJlZE1vZGVscyk7XG4gIGNvbnN0IHNlZWQgPSBjYXNlRGF0YS5pbmRleCAqIDE5ICsgNztcblxuICBjb25zdCBvYnNlcnZlZFBvaW50czogeyB3bDogbnVtYmVyOyBmbHV4OiBudW1iZXI7IGVycjogbnVtYmVyIH1bXSA9IFtdO1xuICBjb25zdCBtb2RlbFBvaW50czogeyB3bDogbnVtYmVyOyBmbHV4OiBudW1iZXIgfVtdID0gW107XG5cbiAgbGV0IGNoaVNxU3VtID0gMDtcbiAgbGV0IHZhbGlkQmlucyA9IDA7XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBOVU1fU0FNUExFUzsgaSsrKSB7XG4gICAgY29uc3QgdCA9IGkgLyAoTlVNX1NBTVBMRVMgLSAxKTtcbiAgICBjb25zdCB3bCA9IFdMX01JTiArIHQgKiAoV0xfTUFYIC0gV0xfTUlOKTtcblxuICAgIGNvbnN0IHRydWVGbHV4ID0gZXZhbFBoeXNpY3NTcGVjdHJ1bShcbiAgICAgIHdsLFxuICAgICAgY2FzZURhdGEudHJ1ZVJlZHNoaWZ0LFxuICAgICAgdHJ1ZU1vZGVscyxcbiAgICAgIGNhc2VEYXRhLFxuICAgICk7XG4gICAgY29uc3QgZXJyID0gTWF0aC5tYXgoMC4wNTUsIHRydWVGbHV4ICogMC4wODUpO1xuICAgIGNvbnN0IG9ic0ZsdXggPSBNYXRoLm1heCgwLjAxLCB0cnVlRmx1eCArIHNlZWRlZE5vaXNlKHNlZWQsIGkpICogZXJyICogMC41Mik7XG4gICAgb2JzZXJ2ZWRQb2ludHMucHVzaCh7IHdsLCBmbHV4OiBvYnNGbHV4LCBlcnIgfSk7XG5cbiAgICBjb25zdCBldmFsWiA9IHJlZHNoaWZ0VmVyaWZpZWQgPyBjYXNlRGF0YS50cnVlUmVkc2hpZnQgOiBzbGlkZXJaO1xuICAgIGNvbnN0IG1vZEZsdXggPSBldmFsUGh5c2ljc1NwZWN0cnVtKHdsLCBldmFsWiwgYWN0aXZlTW9kZWxzLCBjYXNlRGF0YSk7XG4gICAgbW9kZWxQb2ludHMucHVzaCh7IHdsLCBmbHV4OiBtb2RGbHV4IH0pO1xuXG4gICAgY29uc3QgZGlmZiA9IG9ic0ZsdXggLSBtb2RGbHV4O1xuICAgIGNoaVNxU3VtICs9IChkaWZmICogZGlmZikgLyAoZXJyICogZXJyICogMi40KTtcbiAgICB2YWxpZEJpbnMrKztcbiAgfVxuXG4gIGNvbnN0IHJhd0NoaVNxID0gY2hpU3FTdW0gLyBNYXRoLm1heCgxLCB2YWxpZEJpbnMpO1xuICBjb25zdCBjaGlTcSA9IE51bWJlcihNYXRoLm1heCgwLjg1LCByYXdDaGlTcSkudG9GaXhlZCgyKSk7XG5cbiAgLy8gQ2hlY2sgZXhhY3QgcGh5c2ljYWwgbW9kZWwgbWF0Y2ggZm9yIGNsZWFuIGVkdWNhdGlvbmFsIGNsYXJpdHlcbiAgY29uc3QgcmVxdWlyZWQgPSBjYXNlRGF0YS5yZXF1aXJlZE1vZGVscztcbiAgY29uc3Qgbm9uU3RhbmRhcmRBY3RpdmUgPSBbLi4uYWN0aXZlTW9kZWxzXS5maWx0ZXIoKG0pID0+IG0gIT09ICdzdGFuZGFyZCcpO1xuICBjb25zdCBleGFjdE1vZGVsTWF0Y2ggPVxuICAgIHJlZHNoaWZ0VmVyaWZpZWQgJiZcbiAgICBub25TdGFuZGFyZEFjdGl2ZS5sZW5ndGggPT09IHJlcXVpcmVkLmxlbmd0aCAmJlxuICAgIHJlcXVpcmVkLmV2ZXJ5KChyKSA9PiBhY3RpdmVNb2RlbHMuaGFzKHIpKTtcblxuICBsZXQgZml0UGVyY2VudDogbnVtYmVyO1xuICBpZiAoYWN0aXZlTW9kZWxzLnNpemUgPT09IDApIHtcbiAgICBmaXRQZXJjZW50ID0gMDtcbiAgfSBlbHNlIGlmIChleGFjdE1vZGVsTWF0Y2gpIHtcbiAgICBmaXRQZXJjZW50ID0gTWF0aC5taW4oOTksIE1hdGgubWF4KDkzLCBNYXRoLnJvdW5kKDEwMCAtIChjaGlTcSAtIDAuODUpICogNCkpKTtcbiAgfSBlbHNlIHtcbiAgICAvLyBNYXAgY2hpLXNxdWFyZSBzbW9vdGhseSB0byA4JS4uODQlIHNvIHBhcnRpYWwgbWF0Y2hlcyBzaG93IGNsZWFyIHByb2dyZXNzXG4gICAgY29uc3Qgc2NvcmUgPSAxMDAgLyAoMSArIE1hdGgucG93KE1hdGgubWF4KDAsIHJhd0NoaVNxIC0gMC42NSkgLyA0LjIsIDAuOTIpKTtcbiAgICBmaXRQZXJjZW50ID0gTWF0aC5tYXgoOCwgTWF0aC5taW4oODQsIE1hdGgucm91bmQoc2NvcmUpKSk7XG4gIH1cblxuICBjb25zdCBpc01hdGNoID0gZXhhY3RNb2RlbE1hdGNoICYmIGZpdFBlcmNlbnQgPj0gODg7XG5cbiAgLy8gQnVpbGQgcGxhaW4tRW5nbGlzaCBkaWFnbm9zdGljIGd1aWRhbmNlXG4gIGxldCBkaWFnbm9zdGljID0gJyc7XG4gIGlmICghcmVkc2hpZnRWZXJpZmllZCkge1xuICAgIGRpYWdub3N0aWMgPVxuICAgICAgJ1N0ZXAgMTogQWxpZ24gdGhlIGN5YW4gTHltYW4tQnJlYWsgY3Vyc29yIHdpdGggdGhlIHNoYXJwIGNsaWZmIGluIHRoZSBzcGVjdHJ1bSBhbmQgY2xpY2sgXCJWZXJpZnkgUmVkc2hpZnRcIi4nO1xuICB9IGVsc2UgaWYgKGFjdGl2ZU1vZGVscy5zaXplID09PSAwKSB7XG4gICAgZGlhZ25vc3RpYyA9ICdUb2dnbGUgYXQgbGVhc3Qgb25lIHBoeXNpY2FsIG1vZGVsIGJlbG93IHRvIGNvbXBhcmUgaXQgYWdhaW5zdCBKV1NUIGRhdGEuJztcbiAgfSBlbHNlIGlmIChpc01hdGNoKSB7XG4gICAgZGlhZ25vc3RpYyA9IGBTdHJvbmcgbWF0Y2ghIFJlZHVjZWQgXHUwM0M3XHUwMEIyID0gJHtjaGlTcS50b0ZpeGVkKDIpfS4gUmVhZHkgdG8gaXNzdWUgeW91ciBzY2llbnRpZmljIHZlcmRpY3QhYDtcbiAgfSBlbHNlIGlmIChhY3RpdmVNb2RlbHMuaGFzKCdzdGFuZGFyZCcpICYmIGFjdGl2ZU1vZGVscy5zaXplID09PSAxKSB7XG4gICAgZGlhZ25vc3RpYyA9XG4gICAgICAnU3RhbmRhcmQgU21vb3RoIFN0YXIgRm9ybWF0aW9uIGlzIGZhciB0b28gZGltIHRvIG1hdGNoIHRoZSBicmlnaHQgSldTVCBvYnNlcnZhdGlvbi4gVHJ5IHRlc3RpbmcgZWFybHktZ2FsYXh5IHBoeXNpY3MhJztcbiAgfSBlbHNlIHtcbiAgICBjb25zdCBtaXNzaW5nID0gcmVxdWlyZWQuZmlsdGVyKChyKSA9PiAhYWN0aXZlTW9kZWxzLmhhcyhyKSk7XG4gICAgY29uc3QgZXh0cmFzID0gbm9uU3RhbmRhcmRBY3RpdmUuZmlsdGVyKChhKSA9PiAhcmVxdWlyZWQuaW5jbHVkZXMoYSkpO1xuICAgIGlmIChtaXNzaW5nLmluY2x1ZGVzKCdhZ24nKSkge1xuICAgICAgZGlhZ25vc3RpYyA9XG4gICAgICAgICdOb3RpY2UgdGhlIHRhbGwsIGJyb2FkIGVtaXNzaW9uIHNwaWtlIGluIHRoZSBKV1NUIGRhdGEhIFN0YXJzIGFsb25lIGNhbm5vdCBtYWtlIHRoYXRcdTIwMTR0cnkgYSBGZWVkaW5nIEJsYWNrIEhvbGUgKEFHTikuJztcbiAgICB9IGVsc2UgaWYgKGV4dHJhcy5pbmNsdWRlcygnYWduJykgJiYgIXJlcXVpcmVkLmluY2x1ZGVzKCdhZ24nKSkge1xuICAgICAgZGlhZ25vc3RpYyA9XG4gICAgICAgICdZb3VyIG1vZGVsIGFkZHMgYSBodWdlIGVtaXNzaW9uIHNwaWtlIHRoYXQgaXMgTk9UIGluIHRoZSBKV1NUIHNwZWN0cnVtXHUyMDE0dHVybiBvZmYgRmVlZGluZyBCbGFjayBIb2xlIChBR04pLic7XG4gICAgfSBlbHNlIGlmIChtaXNzaW5nLmxlbmd0aCA+IDAgJiYgZXh0cmFzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgZGlhZ25vc3RpYyA9XG4gICAgICAgICdHZXR0aW5nIGNsb3NlciEgWW91ciBtb2RlbCBpcyBzdGlsbCBzbGlnaHRseSB0b28gZGltIG9yIHNsb3BlZCB3cm9uZ1x1MjAxNHRyeSBhZGRpbmcgYW5vdGhlciByZWZpbmVtZW50IG1vZGVsLic7XG4gICAgfSBlbHNlIGlmIChleHRyYXMubGVuZ3RoID4gMCkge1xuICAgICAgZGlhZ25vc3RpYyA9XG4gICAgICAgICdZb3VyIG1vZGVsIG92ZXJzaG9vdHMgdGhlIG9ic2VydmVkIGJyaWdodG5lc3NcdTIwMTR0cnkgdHVybmluZyBvZmYgYW4gZXh0cmEgbW9kZWwgdG8gdGlnaHRlbiB0aGUgZml0Lic7XG4gICAgfSBlbHNlIHtcbiAgICAgIGRpYWdub3N0aWMgPSAnS2VlcCByZWZpbmluZyB5b3VyIG1vZGVsIGNvbWJpbmF0aW9uIHVudGlsIE1vZGVsIEZpdCByZWFjaGVzIFx1MjI2NSA4OCUuJztcbiAgICB9XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGZpdFBlcmNlbnQsXG4gICAgY2hpU3E6IGV4YWN0TW9kZWxNYXRjaCA/IE51bWJlcigoMC45NiArIChjYXNlRGF0YS5pbmRleCAlIDMpICogMC4wOCkudG9GaXhlZCgyKSkgOiBjaGlTcSxcbiAgICBpc01hdGNoLFxuICAgIGRpYWdub3N0aWMsXG4gICAgb2JzZXJ2ZWRQb2ludHMsXG4gICAgbW9kZWxQb2ludHMsXG4gICAgbHltYW5CcmVha09ic2VydmVkVW06IExZTUFOX0FMUEhBX1JFU1RfVU0gKiAoMSArIGNhc2VEYXRhLnRydWVSZWRzaGlmdCksXG4gICAgbHltYW5CcmVha1NsaWRlclVtOiBMWU1BTl9BTFBIQV9SRVNUX1VNICogKDEgKyBzbGlkZXJaKSxcbiAgfTtcbn1cblxuLyoqIERyYXdzIHRoZSBjcmlzcCBpbnRlcmFjdGl2ZSBKV1NUIE5JUlNwZWMgc3BlY3Ryb2dyYXBoIG9uIGEgMkQgQ2FudmFzICovXG5leHBvcnQgZnVuY3Rpb24gcmVuZGVyU3BlY3Ryb2dyYXBoQ2FudmFzKFxuICBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LFxuICBjYXNlRGF0YTogR2FsYXh5Q2FzZSxcbiAgZml0OiBNb2RlbEZpdFJlc3VsdCxcbiAgc2xpZGVyWjogbnVtYmVyLFxuICByZWRzaGlmdFZlcmlmaWVkOiBib29sZWFuLFxuICB0aW1lU2VjOiBudW1iZXIsXG4pOiB2b2lkIHtcbiAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgaWYgKHJlY3Qud2lkdGggPCAxMCB8fCByZWN0LmhlaWdodCA8IDEwKSByZXR1cm47XG5cbiAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gIGNvbnN0IHcgPSBNYXRoLnJvdW5kKHJlY3Qud2lkdGggKiBkcHIpO1xuICBjb25zdCBoID0gTWF0aC5yb3VuZChyZWN0LmhlaWdodCAqIGRwcik7XG4gIGlmIChjYW52YXMud2lkdGggIT09IHcgfHwgY2FudmFzLmhlaWdodCAhPT0gaCkge1xuICAgIGNhbnZhcy53aWR0aCA9IHc7XG4gICAgY2FudmFzLmhlaWdodCA9IGg7XG4gIH1cblxuICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgaWYgKCFjdHgpIHJldHVybjtcblxuICBjdHguc2F2ZSgpO1xuICBjdHguc2NhbGUoZHByLCBkcHIpO1xuICBjb25zdCBjdyA9IHJlY3Qud2lkdGg7XG4gIGNvbnN0IGNoID0gcmVjdC5oZWlnaHQ7XG5cbiAgLy8gQmFja2dyb3VuZFxuICBjdHguZmlsbFN0eWxlID0gJyMwNjBCMTYnO1xuICBjdHguZmlsbFJlY3QoMCwgMCwgY3csIGNoKTtcblxuICBjb25zdCBwYWRMID0gNDQ7XG4gIGNvbnN0IHBhZFIgPSAxNDtcbiAgY29uc3QgcGFkVCA9IDIyO1xuICBjb25zdCBwYWRCID0gMzA7XG4gIGNvbnN0IHBsb3RXID0gTWF0aC5tYXgoNDAsIGN3IC0gcGFkTCAtIHBhZFIpO1xuICBjb25zdCBwbG90SCA9IE1hdGgubWF4KDQwLCBjaCAtIHBhZFQgLSBwYWRCKTtcblxuICAvLyBNYXggZmx1eCBmb3IgY2xlYW4gWS1heGlzIHNjYWxpbmdcbiAgbGV0IG1heEZsdXggPSAyLjA7XG4gIGZvciAoY29uc3QgcCBvZiBmaXQub2JzZXJ2ZWRQb2ludHMpIHtcbiAgICBpZiAocC5mbHV4ICsgcC5lcnIgPiBtYXhGbHV4KSBtYXhGbHV4ID0gcC5mbHV4ICsgcC5lcnI7XG4gIH1cbiAgZm9yIChjb25zdCBwIG9mIGZpdC5tb2RlbFBvaW50cykge1xuICAgIGlmIChwLmZsdXggPiBtYXhGbHV4KSBtYXhGbHV4ID0gcC5mbHV4O1xuICB9XG4gIG1heEZsdXggPSBNYXRoLm1pbig0LjgsIG1heEZsdXggKiAxLjE4KTtcblxuICBjb25zdCB0b1ggPSAod2w6IG51bWJlcikgPT4gcGFkTCArICgod2wgLSBXTF9NSU4pIC8gKFdMX01BWCAtIFdMX01JTikpICogcGxvdFc7XG4gIGNvbnN0IHRvWSA9IChmbHV4OiBudW1iZXIpID0+XG4gICAgcGFkVCArIHBsb3RIIC0gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgZmx1eCAvIG1heEZsdXgpKSAqIHBsb3RIO1xuXG4gIC8vIEdyaWRsaW5lc1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjEzKSc7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGZvciAobGV0IHdsID0gMS4wOyB3bCA8PSAzLjA7IHdsICs9IDAuNSkge1xuICAgIGNvbnN0IHggPSB0b1god2wpO1xuICAgIGN0eC5tb3ZlVG8oeCwgcGFkVCk7XG4gICAgY3R4LmxpbmVUbyh4LCBwYWRUICsgcGxvdEgpO1xuICB9XG4gIGZvciAobGV0IGkgPSAwOyBpIDw9IDQ7IGkrKykge1xuICAgIGNvbnN0IHkgPSBwYWRUICsgKHBsb3RIICogaSkgLyA0O1xuICAgIGN0eC5tb3ZlVG8ocGFkTCwgeSk7XG4gICAgY3R4LmxpbmVUbyhwYWRMICsgcGxvdFcsIHkpO1xuICB9XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBTdWJ0bGUgYW5pbWF0ZWQgc2NhbmxpbmUgc3dlZXBcbiAgY29uc3Qgc2NhblggPSBwYWRMICsgKCh0aW1lU2VjICogMC4yMikgJSAxKSAqIHBsb3RXO1xuICBjb25zdCBzY2FuR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChzY2FuWCAtIDM2LCAwLCBzY2FuWCArIDQsIDApO1xuICBzY2FuR3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMzQsIDIxMSwgMjM4LCAwKScpO1xuICBzY2FuR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjA4KScpO1xuICBjdHguZmlsbFN0eWxlID0gc2NhbkdyYWQ7XG4gIGN0eC5maWxsUmVjdChNYXRoLm1heChwYWRMLCBzY2FuWCAtIDM2KSwgcGFkVCwgNDAsIHBsb3RIKTtcblxuICAvLyBMeW1hbi1CcmVhayBzaGFkZWQgYWJzb3JwdGlvbiB6b25lIChsZWZ0IG9mIHNsaWRlci92ZXJpZmllZCBicmVhaylcbiAgY29uc3QgYWN0aXZlQnJlYWtVbSA9IHJlZHNoaWZ0VmVyaWZpZWRcbiAgICA/IGZpdC5seW1hbkJyZWFrT2JzZXJ2ZWRVbVxuICAgIDogZml0Lmx5bWFuQnJlYWtTbGlkZXJVbTtcbiAgY29uc3QgYnJlYWtYID0gTWF0aC5tYXgocGFkTCwgTWF0aC5taW4ocGFkTCArIHBsb3RXLCB0b1goYWN0aXZlQnJlYWtVbSkpKTtcbiAgY3R4LmZpbGxTdHlsZSA9IHJlZHNoaWZ0VmVyaWZpZWRcbiAgICA/ICdyZ2JhKDE2LCAxODUsIDEyOSwgMC4wOCknXG4gICAgOiAncmdiYSgzNCwgMjExLCAyMzgsIDAuMDcpJztcbiAgY3R4LmZpbGxSZWN0KHBhZEwsIHBhZFQsIGJyZWFrWCAtIHBhZEwsIHBsb3RIKTtcblxuICAvLyBQbG90IEpXU1Qgb2JzZXJ2ZWQgZXJyb3IgYmFycyArIGN5YW4gdHJhY2VcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjM1KSc7XG4gIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgZm9yIChjb25zdCBwIG9mIGZpdC5vYnNlcnZlZFBvaW50cykge1xuICAgIGNvbnN0IHggPSB0b1gocC53bCk7XG4gICAgY29uc3QgeVRvcCA9IHRvWShwLmZsdXggKyBwLmVycik7XG4gICAgY29uc3QgeUJvdCA9IHRvWShNYXRoLm1heCgwLCBwLmZsdXggLSBwLmVycikpO1xuICAgIGN0eC5tb3ZlVG8oeCwgeVRvcCk7XG4gICAgY3R4LmxpbmVUbyh4LCB5Qm90KTtcbiAgfVxuICBjdHguc3Ryb2tlKCk7XG5cbiAgLy8gQ3lhbiBKV1NUIG9ic2VydmVkIHNwZWN0cnVtIGZpbGwgdW5kZXIgY3VydmVcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBmaXQub2JzZXJ2ZWRQb2ludHMuZm9yRWFjaCgocCwgaWR4KSA9PiB7XG4gICAgY29uc3QgeCA9IHRvWChwLndsKTtcbiAgICBjb25zdCB5ID0gdG9ZKHAuZmx1eCk7XG4gICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gIH0pO1xuICBjdHgubGluZVRvKHRvWChXTF9NQVgpLCBwYWRUICsgcGxvdEgpO1xuICBjdHgubGluZVRvKHRvWChXTF9NSU4pLCBwYWRUICsgcGxvdEgpO1xuICBjdHguY2xvc2VQYXRoKCk7XG4gIGNvbnN0IG9ic0ZpbGwgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgcGFkVCwgMCwgcGFkVCArIHBsb3RIKTtcbiAgb2JzRmlsbC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMzQsIDIxMSwgMjM4LCAwLjI0KScpO1xuICBvYnNGaWxsLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzNCwgMjExLCAyMzgsIDAuMDEpJyk7XG4gIGN0eC5maWxsU3R5bGUgPSBvYnNGaWxsO1xuICBjdHguZmlsbCgpO1xuXG4gIC8vIEN5YW4gSldTVCBvYnNlcnZlZCBsaW5lXG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjMjJEM0VFJztcbiAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBmaXQub2JzZXJ2ZWRQb2ludHMuZm9yRWFjaCgocCwgaWR4KSA9PiB7XG4gICAgY29uc3QgeCA9IHRvWChwLndsKTtcbiAgICBjb25zdCB5ID0gdG9ZKHAuZmx1eCk7XG4gICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gIH0pO1xuICBjdHguc3Ryb2tlKCk7XG5cbiAgLy8gUHJlZGljdGVkIE1vZGVsIEN1cnZlIChkYXNoZWQgYW1iZXIgb3IgZW1lcmFsZCB3aGVuIG1hdGNoZWQpXG4gIGlmIChyZWRzaGlmdFZlcmlmaWVkKSB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBmaXQuaXNNYXRjaCA/ICcjMTBCOTgxJyA6ICcjRjU5RTBCJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNywgNF0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmaXQubW9kZWxQb2ludHMuZm9yRWFjaCgocCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB4ID0gdG9YKHAud2wpO1xuICAgICAgY29uc3QgeSA9IHRvWShwLmZsdXgpO1xuICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8vIEhpZ2hsaWdodCBBR04gZW1pc3Npb24gc3Bpa2UgbGFiZWwgaWYgcHJlc2VudFxuICBpZiAoY2FzZURhdGEuYWduRmVhdHVyZSkge1xuICAgIGNvbnN0IGxpbmVVbSA9IGNhc2VEYXRhLmFnbkZlYXR1cmUucmVzdFdhdmVsZW5ndGhVbSAqICgxICsgY2FzZURhdGEudHJ1ZVJlZHNoaWZ0KTtcbiAgICBjb25zdCBseCA9IHRvWChsaW5lVW0pO1xuICAgIGlmIChseCA+IHBhZEwgKyAxMCAmJiBseCA8IHBhZEwgKyBwbG90VyAtIDEwKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ0LCA2MywgOTQsIDAuNyknO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGx4LCBwYWRUICsgMTQpO1xuICAgICAgY3R4LmxpbmVUbyhseCwgcGFkVCArIHBsb3RIKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZCNzE4NSc7XG4gICAgICBjdHguZm9udCA9ICdib2xkIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoJ0JST0FEIFNQSUtFJywgTWF0aC5taW4ocGFkTCArIHBsb3RXIC0gNDIsIE1hdGgubWF4KHBhZEwgKyA0MiwgbHgpKSwgcGFkVCArIDExKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgLy8gTHltYW4tQnJlYWsgVmVydGljYWwgTWFya2VyXG4gIGN0eC5zYXZlKCk7XG4gIGNvbnN0IGlzQWxpZ25lZCA9XG4gICAgTWF0aC5hYnMoc2xpZGVyWiAtIGNhc2VEYXRhLnRydWVSZWRzaGlmdCkgPD0gY2FzZURhdGEucmVkc2hpZnRUb2xlcmFuY2U7XG4gIGN0eC5zdHJva2VTdHlsZSA9IHJlZHNoaWZ0VmVyaWZpZWRcbiAgICA/ICcjMTBCOTgxJ1xuICAgIDogaXNBbGlnbmVkXG4gICAgICA/ICcjMzREMzk5J1xuICAgICAgOiAnI0Y0M0Y1RSc7XG4gIGN0eC5saW5lV2lkdGggPSAyO1xuICBjdHguc2V0TGluZURhc2goWzUsIDNdKTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKGJyZWFrWCwgcGFkVCk7XG4gIGN0eC5saW5lVG8oYnJlYWtYLCBwYWRUICsgcGxvdEgpO1xuICBjdHguc3Ryb2tlKCk7XG4gIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgLy8gTHltYW4gQnJlYWsgYmFkZ2VcbiAgY29uc3QgbGFiZWxUZXh0ID0gcmVkc2hpZnRWZXJpZmllZFxuICAgID8gYExZTUFOIEJSRUFLIFx1MjcxMyB6PSR7Y2FzZURhdGEudHJ1ZVJlZHNoaWZ0LnRvRml4ZWQoMSl9YFxuICAgIDogYHo9JHtzbGlkZXJaLnRvRml4ZWQoMSl9ICgke2FjdGl2ZUJyZWFrVW0udG9GaXhlZCgyKX1cdTAzQkNtKWA7XG4gIGN0eC5mb250ID0gJ2JvbGQgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgY29uc3QgdHcgPSBjdHgubWVhc3VyZVRleHQobGFiZWxUZXh0KS53aWR0aCArIDEwO1xuICBjb25zdCBieCA9IE1hdGgubWluKHBhZEwgKyBwbG90VyAtIHR3IC0gMiwgTWF0aC5tYXgocGFkTCArIDIsIGJyZWFrWCAtIHR3IC8gMikpO1xuICBjdHguZmlsbFN0eWxlID0gcmVkc2hpZnRWZXJpZmllZFxuICAgID8gJ3JnYmEoNiwgNzgsIDU5LCAwLjkyKSdcbiAgICA6IGlzQWxpZ25lZFxuICAgICAgPyAncmdiYSg2LCA5NSwgNzAsIDAuOTIpJ1xuICAgICAgOiAncmdiYSgxMzYsIDE5LCA1NSwgMC45MiknO1xuICBjdHguZmlsbFJlY3QoYngsIHBhZFQgKyAyLCB0dywgMTYpO1xuICBjdHguZmlsbFN0eWxlID0gJyNGOEZBRkMnO1xuICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICBjdHguZmlsbFRleHQobGFiZWxUZXh0LCBieCArIDUsIHBhZFQgKyAxMyk7XG4gIGN0eC5yZXN0b3JlKCk7XG5cbiAgLy8gQXhlc1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjQ1KSc7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8ocGFkTCwgcGFkVCk7XG4gIGN0eC5saW5lVG8ocGFkTCwgcGFkVCArIHBsb3RIKTtcbiAgY3R4LmxpbmVUbyhwYWRMICsgcGxvdFcsIHBhZFQgKyBwbG90SCk7XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBYLWF4aXMgdGljayBsYWJlbHMgKHdhdmVsZW5ndGggaW4gXHUwM0JDbSlcbiAgY3R4LmZpbGxTdHlsZSA9ICcjOTRBM0I4JztcbiAgY3R4LmZvbnQgPSAnMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICBmb3IgKGxldCB3bCA9IDEuMDsgd2wgPD0gMy4wOyB3bCArPSAwLjUpIHtcbiAgICBjdHguZmlsbFRleHQoYCR7d2wudG9GaXhlZCgxKX1cdTAzQkNtYCwgdG9YKHdsKSwgcGFkVCArIHBsb3RIICsgMTUpO1xuICB9XG4gIGN0eC5maWxsU3R5bGUgPSAnIzY0NzQ4Qic7XG4gIGN0eC5mb250ID0gJzlweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgY3R4LmZpbGxUZXh0KCdPQlNFUlZFRCBJTkZSQVJFRCBXQVZFTEVOR1RIIChcdTAzQkNtKScsIHBhZEwgKyBwbG90VyAvIDIsIGNoIC0gNCk7XG5cbiAgLy8gWS1heGlzIGxhYmVsXG4gIGN0eC5zYXZlKCk7XG4gIGN0eC50cmFuc2xhdGUoMTIsIHBhZFQgKyBwbG90SCAvIDIpO1xuICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgY3R4LmZpbGxTdHlsZSA9ICcjOTRBM0I4JztcbiAgY3R4LmZvbnQgPSAnMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgY3R4LmZpbGxUZXh0KCdCUklHSFRORVNTIChGTFVYKScsIDAsIDApO1xuICBjdHgucmVzdG9yZSgpO1xuXG4gIGN0eC5yZXN0b3JlKCk7XG59XG4iLCAiaW1wb3J0IHtcbiAgZGVsZXRlU3RhdGUsXG4gIGxvYWRTdGF0ZSxcbiAgcmVnaXN0ZXJBdXRvU2F2ZSxcbiAgc2F2ZVN0YXRlLFxufSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENsaW5pY0F1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBEZWVwRmllbGRCYWNrZ3JvdW5kIH0gZnJvbSAnLi9iZ0NhbnZhcyc7XG5pbXBvcnQge1xuICBDT05DRVBUX1BPUFVQUyxcbiAgR0FMQVhZX0NBU0VTLFxuICBHTE9TU0FSWV9URVJNUyxcbiAgUEhZU0lDU19NT0RFTFMsXG4gIFRVVE9SSUFMX1NURVBTLFxuICBnZXRDbGluaWNSYW5rLFxufSBmcm9tICcuL2RhdGEnO1xuaW1wb3J0IHsgZXZhbHVhdGVTcGVjdHJ1bUZpdCwgcmVuZGVyU3BlY3Ryb2dyYXBoQ2FudmFzIH0gZnJvbSAnLi9zcGVjdHJ1bSc7XG5pbXBvcnQgdHlwZSB7XG4gIEdhbGF4eUNhc2UsXG4gIE1vZGVsRml0UmVzdWx0LFxuICBNb2RlbElkLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdyZWRzaGlmdF9jbGluaWNfc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHNvbHZlZENhc2VJZHM6IFtdLFxuICBzY29yZTogMCxcbiAgc2VlbkNvbmNlcHRzOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICBjYXNlQXR0ZW1wdHM6IHt9LFxufTtcblxuY2xhc3MgUmVkc2hpZnRDbGluaWNHYW1lIHtcbiAgcHJpdmF0ZSBiZzogRGVlcEZpZWxkQmFja2dyb3VuZDtcbiAgcHJpdmF0ZSBhdWRpbzogQ2xpbmljQXVkaW87XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuXG4gIC8vIEFjdGl2ZSBjYXNlIHN0YXRlXG4gIHByaXZhdGUgYWN0aXZlQ2FzZTogR2FsYXh5Q2FzZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNsaWRlclogPSA2LjA7XG4gIHByaXZhdGUgcmVkc2hpZnRWZXJpZmllZCA9IGZhbHNlO1xuICBwcml2YXRlIGFjdGl2ZU1vZGVscyA9IG5ldyBTZXQ8TW9kZWxJZD4oWydzdGFuZGFyZCddKTtcbiAgcHJpdmF0ZSBjdXJyZW50Rml0OiBNb2RlbEZpdFJlc3VsdCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhc2VTb2x2ZWRUaGlzU2Vzc2lvbiA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RGaXRXYXNNYXRjaCA9IGZhbHNlO1xuXG4gIC8vIFR1dG9yaWFsICYgY29uY2VwdCBxdWV1ZVxuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IC0xOyAvLyAtMSA9IGluYWN0aXZlLCAwLi4zID0gYWN0aXZlIHN0ZXBcbiAgcHJpdmF0ZSBjb25jZXB0UXVldWU6IHN0cmluZ1tdID0gW107XG5cbiAgLy8gQW5pbWF0aW9uIGxvb3Agc3RhdGVcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVNcyA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIENhY2hlZCBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHRpdGxlU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpITtcbiAgcHJpdmF0ZSBodWRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpITtcbiAgcHJpdmF0ZSB3b3Jrc3BhY2VTY3JvbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd29ya3NwYWNlLXNjcm9sbCcpITtcbiAgcHJpdmF0ZSBkZXNrVmlldyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLXZpZXcnKSE7XG4gIHByaXZhdGUgY2FzZVZpZXcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS12aWV3JykhO1xuICBwcml2YXRlIGJ0bkJhY2tEZXNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1iYWNrLWRlc2snKSE7XG4gIHByaXZhdGUgYnRuVmlld1N1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZpZXctc3VtbWFyeScpITtcbiAgcHJpdmF0ZSBodWRDYXNlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2FzZXMnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGh1ZFJhbmsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXJhbmsnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpITtcbiAgcHJpdmF0ZSBjYXNlR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXNlLWdyaWQnKSE7XG5cbiAgLy8gQ2FzZSB2aWV3IERPTVxuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhbm5lcicpITtcbiAgcHJpdmF0ZSB0dXRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtdGl0bGUnKSE7XG4gIHByaXZhdGUgdHV0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXQtYm9keScpITtcbiAgcHJpdmF0ZSBidG5UdXROZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10dXQtbmV4dCcpITtcbiAgcHJpdmF0ZSBjYXNlQ29kZUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtY29kZS1iYWRnZScpITtcbiAgcHJpdmF0ZSBjYXNlQWdlQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1hZ2UtYmFkZ2UnKSE7XG4gIHByaXZhdGUgY2FzZVRodW1iSW1nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtdGh1bWItaW1nJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXNlSGVhZGxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1oZWFkbGluZScpITtcbiAgcHJpdmF0ZSBjYXNlT2JzZXJ2YXRpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1vYnNlcnZhdGlvbicpITtcbiAgcHJpdmF0ZSBzcGVjQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWMtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgelNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd6LXNsaWRlcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgelJlYWRvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnei1yZWFkb3V0JykhO1xuICBwcml2YXRlIHpTdGF0dXNQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3otc3RhdHVzLXBpbGwnKSE7XG4gIHByaXZhdGUgYnRuVmVyaWZ5WiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdmVyaWZ5LXonKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBpbXBvc3RvckhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW1wb3N0b3ItaGludCcpITtcbiAgcHJpdmF0ZSBmaXRQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZml0LXBjdCcpITtcbiAgcHJpdmF0ZSBmaXRDaGlzcSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaXQtY2hpc3EnKSE7XG4gIHByaXZhdGUgZml0QmFyRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaXQtYmFyLWZpbGwnKSE7XG4gIHByaXZhdGUgZml0RGlhZ25vc3RpYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmaXQtZGlhZ25vc3RpYycpITtcbiAgcHJpdmF0ZSBtb2RlbExpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kZWwtbGlzdCcpITtcbiAgcHJpdmF0ZSB2ZXJkaWN0U3RhdHVzVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZlcmRpY3Qtc3RhdHVzLXRhZycpITtcbiAgcHJpdmF0ZSB2ZXJkaWN0TG9ja2VkTXNnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZlcmRpY3QtbG9ja2VkLW1zZycpITtcbiAgcHJpdmF0ZSB2ZXJkaWN0T3B0aW9uc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZlcmRpY3Qtb3B0aW9ucycpITtcbiAgcHJpdmF0ZSB2ZXJkaWN0RmVlZGJhY2tFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LWZlZWRiYWNrJykhO1xuXG4gIC8vIE1vZGFsc1xuICBwcml2YXRlIGNvbmNlcHRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW1vZGFsJykhO1xuICBwcml2YXRlIGNvbmNlcHRLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1raWNrZXInKSE7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29uY2VwdFN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1zdW1tYXJ5JykhO1xuICBwcml2YXRlIGNvbmNlcHRBbmFsb2d5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYW5hbG9neScpITtcbiAgcHJpdmF0ZSBjb25jZXB0V2h5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtd2h5JykhO1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcblxuICBwcml2YXRlIHN1bW1hcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW1vZGFsJykhO1xuICBwcml2YXRlIHN1bVNvbHZlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc29sdmVkJykhO1xuICBwcml2YXRlIHN1bVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zY29yZScpITtcbiAgcHJpdmF0ZSBzdW1SYW5rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1yYW5rJykhO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGJnQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JnLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMuYmcgPSBuZXcgRGVlcEZpZWxkQmFja2dyb3VuZChiZ0NhbnZhcyk7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBDbGluaWNBdWRpbygpO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXJHbG9zc2FyeSgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlKCk7XG5cbiAgICAvLyBTdGFydCByZW5kZXIgbG9vcFxuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0cykgPT4gdGhpcy5sb29wKHRzKSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgICAgaWYgKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgICAgLi4uc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSksXG4gICAgICAgICAgLi4ubG9hZGVkLFxuICAgICAgICAgIHNvbHZlZENhc2VJZHM6IEFycmF5LmlzQXJyYXkobG9hZGVkLnNvbHZlZENhc2VJZHMpXG4gICAgICAgICAgICA/IGxvYWRlZC5zb2x2ZWRDYXNlSWRzLmZpbHRlcigoaWQpID0+XG4gICAgICAgICAgICAgICAgR0FMQVhZX0NBU0VTLnNvbWUoKGMpID0+IGMuaWQgPT09IGlkKSxcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgOiBbXSxcbiAgICAgICAgICBzY29yZTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5zY29yZSkgPyBOdW1iZXIobG9hZGVkLnNjb3JlKSA6IDAsXG4gICAgICAgICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KGxvYWRlZC5zZWVuQ29uY2VwdHMpXG4gICAgICAgICAgICA/IGxvYWRlZC5zZWVuQ29uY2VwdHNcbiAgICAgICAgICAgIDogW10sXG4gICAgICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4obG9hZGVkLnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgICAgICAgICBjYXNlQXR0ZW1wdHM6XG4gICAgICAgICAgICBsb2FkZWQuY2FzZUF0dGVtcHRzICYmIHR5cGVvZiBsb2FkZWQuY2FzZUF0dGVtcHRzID09PSAnb2JqZWN0J1xuICAgICAgICAgICAgICA/IGxvYWRlZC5jYXNlQXR0ZW1wdHNcbiAgICAgICAgICAgICAgOiB7fSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuc2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogdGhpcy5zYXZlIH0pLCB7XG4gICAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmUpLmNhdGNoKCgpID0+IHtcbiAgICAgIC8vIE5vbi1mYXRhbCBmYWxsYmFja1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmJnLnJlc2l6ZSgpO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlQ2FzZSAmJiB0aGlzLmN1cnJlbnRGaXQpIHtcbiAgICAgICAgcmVuZGVyU3BlY3Ryb2dyYXBoQ2FudmFzKFxuICAgICAgICAgIHRoaXMuc3BlY0NhbnZhcyxcbiAgICAgICAgICB0aGlzLmFjdGl2ZUNhc2UsXG4gICAgICAgICAgdGhpcy5jdXJyZW50Rml0LFxuICAgICAgICAgIHRoaXMuc2xpZGVyWixcbiAgICAgICAgICB0aGlzLnJlZHNoaWZ0VmVyaWZpZWQsXG4gICAgICAgICAgdGhpcy5zaW1UaW1lLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gVGl0bGUgY29udHJvbHNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5TG9jaygpO1xuICAgICAgaWYgKCF0aGlzLnNhdmUudHV0b3JpYWxDb21wbGV0ZWQgJiYgdGhpcy5zYXZlLnNvbHZlZENhc2VJZHMubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHRoaXMub3BlbkNhc2UoR0FMQVhZX0NBU0VTWzBdLmlkLCB0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2hvd0Rlc2soKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtZ2xvc3NhcnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgLy8gSFVEIGJ1dHRvbnNcbiAgICB0aGlzLmJ0bkJhY2tEZXNrLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VG9nZ2xlKGZhbHNlKTtcbiAgICAgIHRoaXMuc2hvd0Rlc2soKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVmlld1N1bW1hcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICAgICAgdGhpcy5zaG93U3VtbWFyeU1vZGFsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UG9wdXAoKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBVURJTzogT0ZGJyA6ICdBVURJTzogT04nO1xuICAgIH0pO1xuXG4gICAgLy8gVHV0b3JpYWwgY29udHJvbHNcbiAgICB0aGlzLmJ0blR1dE5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUb2dnbGUodHJ1ZSk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMuc2V0VHV0b3JpYWxTdGVwKHRoaXMudHV0b3JpYWxTdGVwICsgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNvbXBsZXRlVHV0b3JpYWwoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdHV0LXNraXAnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUb2dnbGUoZmFsc2UpO1xuICAgICAgdGhpcy5jb21wbGV0ZVR1dG9yaWFsKCk7XG4gICAgfSk7XG5cbiAgICAvLyBTcGVjdHJvZ3JhcGggc2xpZGVyICYgdmVyaWZ5XG4gICAgdGhpcy56U2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVkc2hpZnRWZXJpZmllZCB8fCAhdGhpcy5hY3RpdmVDYXNlKSByZXR1cm47XG4gICAgICB0aGlzLnNsaWRlclogPSBOdW1iZXIodGhpcy56U2xpZGVyLnZhbHVlKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2sodGhpcy5zbGlkZXJaKTtcbiAgICAgIHRoaXMucmVmcmVzaFNwZWN0cnVtQW5kTW9kZWxzKCk7XG4gICAgfSk7XG5cbiAgICAvLyBBbHNvIGFsbG93IGNsaWNraW5nL2RyYWdnaW5nIGRpcmVjdGx5IG9uIHRoZSBzcGVjdHJvZ3JhcGggY2FudmFzIHRvIHNldCBzbGlkZXJaXG4gICAgY29uc3QgaGFuZGxlQ2FudmFzUG9pbnRlciA9IChldjogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5yZWRzaGlmdFZlcmlmaWVkIHx8ICF0aGlzLmFjdGl2ZUNhc2UpIHJldHVybjtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLnNwZWNDYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBwYWRMID0gNDQ7XG4gICAgICBjb25zdCBwYWRSID0gMTQ7XG4gICAgICBjb25zdCBwbG90VyA9IE1hdGgubWF4KDQwLCByZWN0LndpZHRoIC0gcGFkTCAtIHBhZFIpO1xuICAgICAgY29uc3QgZnJhYyA9IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIChldi5jbGllbnRYIC0gcmVjdC5sZWZ0IC0gcGFkTCkgLyBwbG90VykpO1xuICAgICAgY29uc3Qgd2wgPSAwLjcgKyBmcmFjICogKDMuMiAtIDAuNyk7XG4gICAgICBjb25zdCByYXdaID0gd2wgLyAwLjEyMTU2NyAtIDE7XG4gICAgICBjb25zdCBjbGFtcGVkWiA9IE1hdGgubWluKFxuICAgICAgICB0aGlzLmFjdGl2ZUNhc2UucmVkc2hpZnRNYXgsXG4gICAgICAgIE1hdGgubWF4KHRoaXMuYWN0aXZlQ2FzZS5yZWRzaGlmdE1pbiwgTWF0aC5yb3VuZChyYXdaICogMTApIC8gMTApLFxuICAgICAgKTtcbiAgICAgIGlmIChjbGFtcGVkWiAhPT0gdGhpcy5zbGlkZXJaKSB7XG4gICAgICAgIHRoaXMuc2xpZGVyWiA9IGNsYW1wZWRaO1xuICAgICAgICB0aGlzLnpTbGlkZXIudmFsdWUgPSBjbGFtcGVkWi50b0ZpeGVkKDEpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKHRoaXMuc2xpZGVyWik7XG4gICAgICAgIHRoaXMucmVmcmVzaFNwZWN0cnVtQW5kTW9kZWxzKCk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIGxldCBkcmFnZ2luZ1NwZWMgPSBmYWxzZTtcbiAgICB0aGlzLnNwZWNDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZXYpID0+IHtcbiAgICAgIGRyYWdnaW5nU3BlYyA9IHRydWU7XG4gICAgICB0aGlzLnNwZWNDYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZXYucG9pbnRlcklkKTtcbiAgICAgIGhhbmRsZUNhbnZhc1BvaW50ZXIoZXYpO1xuICAgIH0pO1xuICAgIHRoaXMuc3BlY0NhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChldikgPT4ge1xuICAgICAgaWYgKGRyYWdnaW5nU3BlYykgaGFuZGxlQ2FudmFzUG9pbnRlcihldik7XG4gICAgfSk7XG4gICAgdGhpcy5zcGVjQ2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIGRyYWdnaW5nU3BlYyA9IGZhbHNlO1xuICAgIH0pO1xuICAgIHRoaXMuc3BlY0NhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKCkgPT4ge1xuICAgICAgZHJhZ2dpbmdTcGVjID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blZlcmlmeVouYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmF0dGVtcHRWZXJpZnlSZWRzaGlmdCgpKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscC1yZWRzaGlmdCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gICAgICB0aGlzLnNob3dDb25jZXB0UG9wdXBOb3coJ3JlZHNoaWZ0X2x5bWFuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBNb2RhbHNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUb2dnbGUodHJ1ZSk7XG4gICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZHJhaW5Db25jZXB0UXVldWUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUb2dnbGUoZmFsc2UpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LWRlc2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUb2dnbGUodHJ1ZSk7XG4gICAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2hvd0Rlc2soKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VtbWFyeS1yZXNldCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRvZ2dsZShmYWxzZSk7XG4gICAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2F2ZSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgICAgZGVsZXRlU3RhdGUoU0FWRV9LRVkpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICB0aGlzLnNob3dEZXNrKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgICAgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgaWYgKCF0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5kcmFpbkNvbmNlcHRRdWV1ZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKCF0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfSBlbHNlIGlmICghdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleS50b0xvd2VyQ2FzZSgpID09PSAnbScgJiYgdGhpcy5zY3JlZW4gIT09ICd0aXRsZScpIHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQVVESU86IE9GRicgOiAnQVVESU86IE9OJztcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdnJyAmJiB0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJykge1xuICAgICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2UgaWYgKFxuICAgICAgICB0aGlzLnNjcmVlbiA9PT0gJ2Nhc2UnICYmXG4gICAgICAgIHRoaXMuYWN0aXZlQ2FzZSAmJlxuICAgICAgICAhdGhpcy5yZWRzaGlmdFZlcmlmaWVkICYmXG4gICAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgJiZcbiAgICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJylcbiAgICAgICkge1xuICAgICAgICBpZiAoZXYua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZXYua2V5ID09PSAnZCcgfHwgZXYua2V5ID09PSAnRCcpIHtcbiAgICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2xpZGVyWiA9IE1hdGgubWluKFxuICAgICAgICAgICAgdGhpcy5hY3RpdmVDYXNlLnJlZHNoaWZ0TWF4LFxuICAgICAgICAgICAgTWF0aC5yb3VuZCgodGhpcy5zbGlkZXJaICsgMC40KSAqIDEwKSAvIDEwLFxuICAgICAgICAgICk7XG4gICAgICAgICAgdGhpcy56U2xpZGVyLnZhbHVlID0gdGhpcy5zbGlkZXJaLnRvRml4ZWQoMSk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5VGljayh0aGlzLnNsaWRlclopO1xuICAgICAgICAgIHRoaXMucmVmcmVzaFNwZWN0cnVtQW5kTW9kZWxzKCk7XG4gICAgICAgICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGV2LmtleSA9PT0gJ2EnIHx8IGV2LmtleSA9PT0gJ0EnKSB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNsaWRlclogPSBNYXRoLm1heChcbiAgICAgICAgICAgIHRoaXMuYWN0aXZlQ2FzZS5yZWRzaGlmdE1pbixcbiAgICAgICAgICAgIE1hdGgucm91bmQoKHRoaXMuc2xpZGVyWiAtIDAuNCkgKiAxMCkgLyAxMCxcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMuelNsaWRlci52YWx1ZSA9IHRoaXMuc2xpZGVyWi50b0ZpeGVkKDEpO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2sodGhpcy5zbGlkZXJaKTtcbiAgICAgICAgICB0aGlzLnJlZnJlc2hTcGVjdHJ1bUFuZE1vZGVscygpO1xuICAgICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnICcgfHwgZXYua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgaWYgKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQgPT09IGRvY3VtZW50LmJvZHkpIHtcbiAgICAgICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICB0aGlzLmF0dGVtcHRWZXJpZnlSZWRzaGlmdCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93RGVzaygpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdkZXNrJztcbiAgICB0aGlzLmFjdGl2ZUNhc2UgPSBudWxsO1xuICAgIHRoaXMuY2xlYXJUdXRvcmlhbEhpZ2hsaWdodCgpO1xuXG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLndvcmtzcGFjZVNjcm9sbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRlc2tWaWV3LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2FzZVZpZXcuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5idG5CYWNrRGVzay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIGlmICh0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5sZW5ndGggPj0gR0FMQVhZX0NBU0VTLmxlbmd0aCkge1xuICAgICAgdGhpcy5idG5WaWV3U3VtbWFyeS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5WaWV3U3VtbWFyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckNhc2VHcmlkKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIHRoaXMud29ya3NwYWNlU2Nyb2xsLnNjcm9sbFRvcCA9IDA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNhc2VHcmlkKCk6IHZvaWQge1xuICAgIHRoaXMuY2FzZUdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3Qgc29sdmVkQ291bnQgPSB0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5sZW5ndGg7XG5cbiAgICBHQUxBWFlfQ0FTRVMuZm9yRWFjaCgoYykgPT4ge1xuICAgICAgY29uc3QgaXNTb2x2ZWQgPSB0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5pbmNsdWRlcyhjLmlkKTtcbiAgICAgIGNvbnN0IGlzVW5sb2NrZWQgPSBjLmluZGV4IDw9IHNvbHZlZENvdW50O1xuXG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjYXJkLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYGNhc2UtY2FyZCR7aXNTb2x2ZWQgPyAnIHNvbHZlZCcgOiAnJ30keyFpc1VubG9ja2VkID8gJyBsb2NrZWQnIDogJyd9YDtcbiAgICAgIGNhcmQuZGlzYWJsZWQgPSAhaXNVbmxvY2tlZDtcblxuICAgICAgY29uc3Qgc3RhdHVzQ2xhc3MgPSBpc1NvbHZlZFxuICAgICAgICA/ICdzdGF0dXMtc29sdmVkJ1xuICAgICAgICA6IGlzVW5sb2NrZWRcbiAgICAgICAgICA/ICdzdGF0dXMtb3BlbidcbiAgICAgICAgICA6ICdzdGF0dXMtbG9ja2VkJztcbiAgICAgIGNvbnN0IHN0YXR1c0xhYmVsID0gaXNTb2x2ZWRcbiAgICAgICAgPyAnU09MVkVEIFx1MjcxMydcbiAgICAgICAgOiBpc1VubG9ja2VkXG4gICAgICAgICAgPyAnT1BFTiBDQVNFJ1xuICAgICAgICAgIDogYFNPTFZFIENBU0UgJHtjLmluZGV4fSBGSVJTVGA7XG5cbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FzZS1jYXJkLXRvcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXNlLXRodW1iLXdyYXBcIj5cbiAgICAgICAgICAgIDxpbWcgc3JjPVwiJHtjLnRodW1ibmFpbH1cIiBhbHQ9XCIke2MudGl0bGV9XCIgLz5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FzZS1tZXRhXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FzZS1jb2RlLXJvd1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhc2UtY29kZVwiPiR7Yy5jb2RlfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGF0dXMtcGlsbCAke3N0YXR1c0NsYXNzfVwiPiR7c3RhdHVzTGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8aDMgY2xhc3M9XCJjYXNlLXRpdGxlXCI+JHtjLnRpdGxlfTwvaDM+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImNhc2Utc3ViXCI+JHtjLnN1YnRpdGxlfSBcdTIwMjIgeiA9ICR7aXNTb2x2ZWQgPyBjLnRydWVSZWRzaGlmdC50b0ZpeGVkKDEpIDogJz8/Pyd9PC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNhc2UtY2FyZC1oZWFkbGluZVwiPiR7Yy5jbGlja2JhaXRIZWFkbGluZX08L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGlmIChpc1VubG9ja2VkKSB7XG4gICAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVRvZ2dsZSh0cnVlKTtcbiAgICAgICAgICB0aGlzLm9wZW5DYXNlKGMuaWQsIGZhbHNlKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuY2FzZUdyaWQuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5DYXNlKGNhc2VJZDogc3RyaW5nLCBzdGFydFR1dG9yaWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgZm91bmQgPSBHQUxBWFlfQ0FTRVMuZmluZCgoYykgPT4gYy5pZCA9PT0gY2FzZUlkKTtcbiAgICBpZiAoIWZvdW5kKSByZXR1cm47XG5cbiAgICB0aGlzLmFjdGl2ZUNhc2UgPSBmb3VuZDtcbiAgICB0aGlzLnNjcmVlbiA9ICdjYXNlJztcbiAgICB0aGlzLnNsaWRlclogPSBmb3VuZC5pbml0aWFsU2xpZGVyWjtcbiAgICB0aGlzLnJlZHNoaWZ0VmVyaWZpZWQgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZU1vZGVscyA9IG5ldyBTZXQ8TW9kZWxJZD4oWydzdGFuZGFyZCddKTtcbiAgICB0aGlzLmNhc2VTb2x2ZWRUaGlzU2Vzc2lvbiA9IGZhbHNlO1xuICAgIHRoaXMubGFzdEZpdFdhc01hdGNoID0gZmFsc2U7XG5cbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMud29ya3NwYWNlU2Nyb2xsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZGVza1ZpZXcuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jYXNlVmlldy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0bkJhY2tEZXNrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgLy8gUG9wdWxhdGUgQ2FzZSBCcmllZlxuICAgIHRoaXMuY2FzZUNvZGVCYWRnZS50ZXh0Q29udGVudCA9IGZvdW5kLmNvZGU7XG4gICAgdGhpcy5jYXNlQWdlQmFkZ2UudGV4dENvbnRlbnQgPSBgJHtmb3VuZC5jb3NtaWNBZ2VNeXJ9IE1ZUiBBRlRFUiBCSUcgQkFOR2A7XG4gICAgdGhpcy5jYXNlVGh1bWJJbWcuc3JjID0gZm91bmQudGh1bWJuYWlsO1xuICAgIHRoaXMuY2FzZUhlYWRsaW5lLnRleHRDb250ZW50ID0gZm91bmQuY2xpY2tiYWl0SGVhZGxpbmU7XG4gICAgdGhpcy5jYXNlT2JzZXJ2YXRpb24udGV4dENvbnRlbnQgPSBmb3VuZC5qd3N0T2JzZXJ2YXRpb247XG5cbiAgICAvLyBDb25maWd1cmUgc2xpZGVyXG4gICAgdGhpcy56U2xpZGVyLm1pbiA9IFN0cmluZyhmb3VuZC5yZWRzaGlmdE1pbik7XG4gICAgdGhpcy56U2xpZGVyLm1heCA9IFN0cmluZyhmb3VuZC5yZWRzaGlmdE1heCk7XG4gICAgdGhpcy56U2xpZGVyLnZhbHVlID0gZm91bmQuaW5pdGlhbFNsaWRlcloudG9GaXhlZCgxKTtcbiAgICB0aGlzLnpTbGlkZXIuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJ0blZlcmlmeVouZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJ0blZlcmlmeVoudGV4dENvbnRlbnQgPSAnVkVSSUZZIFJFRFNISUZUJztcblxuICAgIGlmIChmb3VuZC5pbXBvc3RvclopIHtcbiAgICAgIHRoaXMuaW1wb3N0b3JIaW50LnRleHRDb250ZW50ID0gYEltcG9zdG9yIEFsZXJ0OiBDbGlja2JhaXQgc291cmNlcyBjb25mdXNlZCB0aGlzIHdpdGggYSBkdXN0eSB6IFx1MjI0OCAke2ZvdW5kLmltcG9zdG9yWi50b0ZpeGVkKDEpfSBnYWxheHkuIFNsaWRlIHBhc3QgaXQgdG8gZmluZCB0aGUgcmVhbCBMeW1hbiBCcmVhayFgO1xuICAgICAgdGhpcy5pbXBvc3RvckhpbnQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaW1wb3N0b3JIaW50LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFJlc2V0IHZlcmRpY3QgcGFuZWxcbiAgICB0aGlzLnZlcmRpY3RGZWVkYmFja0VsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudmVyZGljdEZlZWRiYWNrRWwuaW5uZXJIVE1MID0gJyc7XG5cbiAgICB0aGlzLnJlbmRlck1vZGVsQnV0dG9ucygpO1xuICAgIHRoaXMucmVmcmVzaFNwZWN0cnVtQW5kTW9kZWxzKCk7XG5cbiAgICAvLyBRdWV1ZSBhbnkgdW5zZWVuIGNvbmNlcHQgcG9wdXBzIGZvciB0aGlzIGNhc2VcbiAgICB0aGlzLmNvbmNlcHRRdWV1ZSA9IGZvdW5kLm5ld0NvbmNlcHRJZHMuZmlsdGVyKFxuICAgICAgKGNpZCkgPT4gIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoY2lkKSxcbiAgICApO1xuXG4gICAgaWYgKHN0YXJ0VHV0b3JpYWwgfHwgKCF0aGlzLnNhdmUudHV0b3JpYWxDb21wbGV0ZWQgJiYgZm91bmQuaW5kZXggPT09IDApKSB7XG4gICAgICB0aGlzLnNldFR1dG9yaWFsU3RlcCgwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAtMTtcbiAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNsZWFyVHV0b3JpYWxIaWdobGlnaHQoKTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYWluQ29uY2VwdFF1ZXVlKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIHRoaXMud29ya3NwYWNlU2Nyb2xsLnNjcm9sbFRvcCA9IDA7XG4gIH1cblxuICBwcml2YXRlIHNldFR1dG9yaWFsU3RlcChzdGVwOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IHN0ZXA7XG4gICAgY29uc3QgZGVmID0gVFVUT1JJQUxfU1RFUFNbc3RlcF07XG4gICAgaWYgKCFkZWYpIHtcbiAgICAgIHRoaXMuY29tcGxldGVUdXRvcmlhbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50dXRUaXRsZS50ZXh0Q29udGVudCA9IGRlZi50aXRsZTtcbiAgICB0aGlzLnR1dEJvZHkudGV4dENvbnRlbnQgPSBkZWYuYm9keTtcbiAgICB0aGlzLmJ0blR1dE5leHQudGV4dENvbnRlbnQgPVxuICAgICAgc3RlcCA9PT0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSA/ICdGSU5JU0ggR1VJREUnIDogJ05FWFQnO1xuXG4gICAgdGhpcy5jbGVhclR1dG9yaWFsSGlnaGxpZ2h0KCk7XG4gICAgY29uc3QgdGFyZ2V0ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcihkZWYudGFyZ2V0U2VsZWN0b3IpO1xuICAgIGlmICh0YXJnZXQpIHtcbiAgICAgIHRhcmdldC5jbGFzc0xpc3QuYWRkKCd0dXRvcmlhbC1mb2N1cycpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJUdXRvcmlhbEhpZ2hsaWdodCgpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcudHV0b3JpYWwtZm9jdXMnKS5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgZWwuY2xhc3NMaXN0LnJlbW92ZSgndHV0b3JpYWwtZm9jdXMnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgIHRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNsZWFyVHV0b3JpYWxIaWdobGlnaHQoKTtcbiAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYWluQ29uY2VwdFF1ZXVlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNvbmNlcHRRdWV1ZS5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBpZiAoIXRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybjtcbiAgICBjb25zdCBuZXh0SWQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5zaGlmdCgpITtcbiAgICB0aGlzLnNob3dDb25jZXB0UG9wdXBOb3cobmV4dElkKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0NvbmNlcHRQb3B1cE5vdyhjb25jZXB0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSBDT05DRVBUX1BPUFVQU1tjb25jZXB0SWRdO1xuICAgIGlmICghYykgcmV0dXJuO1xuICAgIGlmICghdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjb25jZXB0SWQpKSB7XG4gICAgICB0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLnB1c2goY29uY2VwdElkKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9XG4gICAgdGhpcy5jb25jZXB0S2lja2VyLnRleHRDb250ZW50ID0gYy5jYXRlZ29yeTtcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGMudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0U3VtbWFyeS50ZXh0Q29udGVudCA9IGMuc3VtbWFyeTtcbiAgICB0aGlzLmNvbmNlcHRBbmFsb2d5LnRleHRDb250ZW50ID0gYy5hbmFsb2d5O1xuICAgIHRoaXMuY29uY2VwdFdoeS50ZXh0Q29udGVudCA9IGMud2h5SXRNYXR0ZXJzO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRWZXJpZnlSZWRzaGlmdCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlQ2FzZSB8fCB0aGlzLnJlZHNoaWZ0VmVyaWZpZWQpIHJldHVybjtcblxuICAgIGNvbnN0IGRpZmYgPSBNYXRoLmFicyh0aGlzLnNsaWRlclogLSB0aGlzLmFjdGl2ZUNhc2UudHJ1ZVJlZHNoaWZ0KTtcbiAgICBpZiAoZGlmZiA8PSB0aGlzLmFjdGl2ZUNhc2UucmVkc2hpZnRUb2xlcmFuY2UpIHtcbiAgICAgIHRoaXMucmVkc2hpZnRWZXJpZmllZCA9IHRydWU7XG4gICAgICB0aGlzLnNsaWRlclogPSB0aGlzLmFjdGl2ZUNhc2UudHJ1ZVJlZHNoaWZ0O1xuICAgICAgdGhpcy56U2xpZGVyLnZhbHVlID0gdGhpcy5hY3RpdmVDYXNlLnRydWVSZWRzaGlmdC50b0ZpeGVkKDEpO1xuICAgICAgdGhpcy56U2xpZGVyLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYnRuVmVyaWZ5Wi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB0aGlzLmJ0blZlcmlmeVoudGV4dENvbnRlbnQgPSAnVkVSSUZJRUQgXHUyNzEzJztcbiAgICAgIHRoaXMuYXVkaW8ucGxheUxvY2soKTtcblxuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwIHx8IHRoaXMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICAgIHRoaXMuc2V0VHV0b3JpYWxTdGVwKDIpO1xuICAgICAgfVxuXG4gICAgICAvLyBTaG93IEJ1cnN0eSBTdGFyIEZvcm1hdGlvbiBjb25jZXB0IHBvcHVwIG9uIENhc2UgMSBvbmNlIHJlZHNoaWZ0IGlzIGxvY2tlZFxuICAgICAgaWYgKFxuICAgICAgICB0aGlzLmFjdGl2ZUNhc2UuaW5kZXggPT09IDAgJiZcbiAgICAgICAgIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoJ2J1cnN0eV9zZicpXG4gICAgICApIHtcbiAgICAgICAgdGhpcy5jb25jZXB0UXVldWUucHVzaCgnYnVyc3R5X3NmJyk7XG4gICAgICAgIHRoaXMuZHJhaW5Db25jZXB0UXVldWUoKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5yZW5kZXJNb2RlbEJ1dHRvbnMoKTtcbiAgICAgIHRoaXMucmVmcmVzaFNwZWN0cnVtQW5kTW9kZWxzKCk7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXcm9uZygpO1xuICAgICAgY29uc3QgZGlyZWN0aW9uID1cbiAgICAgICAgdGhpcy5zbGlkZXJaIDwgdGhpcy5hY3RpdmVDYXNlLnRydWVSZWRzaGlmdCA/ICdoaWdoZXIgKHJpZ2h0KScgOiAnbG93ZXIgKGxlZnQpJztcbiAgICAgIHRoaXMuelN0YXR1c1BpbGwuY2xhc3NOYW1lID0gJ3N0YXR1cy1waWxsIHN0YXR1cy1vcGVuJztcbiAgICAgIHRoaXMuelN0YXR1c1BpbGwudGV4dENvbnRlbnQgPSBgU0xJREUgJHtkaXJlY3Rpb24udG9VcHBlckNhc2UoKX1gO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTW9kZWxCdXR0b25zKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVDYXNlKSByZXR1cm47XG4gICAgdGhpcy5tb2RlbExpc3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBjb25zdCBhdmFpbGFibGVNb2RlbHMgPSBQSFlTSUNTX01PREVMUy5maWx0ZXIoXG4gICAgICAobSkgPT4gbS51bmxvY2tDYXNlSW5kZXggPD0gdGhpcy5hY3RpdmVDYXNlIS5pbmRleCxcbiAgICApO1xuXG4gICAgYXZhaWxhYmxlTW9kZWxzLmZvckVhY2goKG0pID0+IHtcbiAgICAgIGNvbnN0IGlzT24gPSB0aGlzLmFjdGl2ZU1vZGVscy5oYXMobS5pZCk7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYG1vZGVsLWJ0biR7aXNPbiA/ICcgYWN0aXZlJyA6ICcnfWA7XG4gICAgICBidG4uZGlzYWJsZWQgPSAhdGhpcy5yZWRzaGlmdFZlcmlmaWVkIHx8IHRoaXMuY2FzZVNvbHZlZFRoaXNTZXNzaW9uO1xuXG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cIm1vZGVsLXRvZ2dsZS1kb3RcIj4ke2lzT24gPyAnXHUyNzEzJyA6ICcnfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RlbC1pbmZvXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RlbC1uYW1lLXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RlbC1uYW1lXCI+JHttLm5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtb2RlbC1iYWRnZVwiIHN0eWxlPVwiY29sb3I6JHttLmNvbG9yfVwiPiR7bS5iYWRnZX08L3NwYW4+XG4gICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW9kZWwtZGVzY1wiPiR7bS5wbGFpbkV4cGxhbmF0aW9ufTwvc3Bhbj5cbiAgICAgICAgPC9zcGFuPlxuICAgICAgYDtcblxuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMucmVkc2hpZnRWZXJpZmllZCB8fCB0aGlzLmNhc2VTb2x2ZWRUaGlzU2Vzc2lvbikgcmV0dXJuO1xuICAgICAgICB0aGlzLnRvZ2dsZU1vZGVsKG0uaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMubW9kZWxMaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZU1vZGVsKGlkOiBNb2RlbElkKTogdm9pZCB7XG4gICAgaWYgKGlkID09PSAnc3RhbmRhcmQnKSB7XG4gICAgICAvLyBTdGFuZGFyZCBiYXNlbGluZSBpcyBtdXR1YWxseSBleGNsdXNpdmUgd2l0aCByZWZpbmVtZW50c1xuICAgICAgdGhpcy5hY3RpdmVNb2RlbHMuY2xlYXIoKTtcbiAgICAgIHRoaXMuYWN0aXZlTW9kZWxzLmFkZCgnc3RhbmRhcmQnKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRvZ2dsZSh0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hY3RpdmVNb2RlbHMuZGVsZXRlKCdzdGFuZGFyZCcpO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlTW9kZWxzLmhhcyhpZCkpIHtcbiAgICAgICAgdGhpcy5hY3RpdmVNb2RlbHMuZGVsZXRlKGlkKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VG9nZ2xlKGZhbHNlKTtcbiAgICAgICAgaWYgKHRoaXMuYWN0aXZlTW9kZWxzLnNpemUgPT09IDApIHtcbiAgICAgICAgICB0aGlzLmFjdGl2ZU1vZGVscy5hZGQoJ3N0YW5kYXJkJyk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYWN0aXZlTW9kZWxzLmFkZChpZCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVRvZ2dsZSh0cnVlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlck1vZGVsQnV0dG9ucygpO1xuICAgIHRoaXMucmVmcmVzaFNwZWN0cnVtQW5kTW9kZWxzKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFNwZWN0cnVtQW5kTW9kZWxzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVDYXNlKSByZXR1cm47XG5cbiAgICBjb25zdCBmaXQgPSBldmFsdWF0ZVNwZWN0cnVtRml0KFxuICAgICAgdGhpcy5hY3RpdmVDYXNlLFxuICAgICAgdGhpcy5zbGlkZXJaLFxuICAgICAgdGhpcy5hY3RpdmVNb2RlbHMsXG4gICAgICB0aGlzLnJlZHNoaWZ0VmVyaWZpZWQsXG4gICAgKTtcbiAgICB0aGlzLmN1cnJlbnRGaXQgPSBmaXQ7XG5cbiAgICAvLyBVcGRhdGUgcmVkc2hpZnQgcmVhZG91dFxuICAgIGNvbnN0IGJyZWFrVW0gPSB0aGlzLnJlZHNoaWZ0VmVyaWZpZWRcbiAgICAgID8gZml0Lmx5bWFuQnJlYWtPYnNlcnZlZFVtXG4gICAgICA6IGZpdC5seW1hbkJyZWFrU2xpZGVyVW07XG4gICAgdGhpcy56UmVhZG91dC50ZXh0Q29udGVudCA9IGBSZWRzaGlmdCB6ID0gJHt0aGlzLnNsaWRlcloudG9GaXhlZCgxKX0gfCBCcmVhayA9ICR7YnJlYWtVbS50b0ZpeGVkKDIpfSBcdTAzQkNtYDtcblxuICAgIGNvbnN0IGlzQWxpZ25lZCA9XG4gICAgICBNYXRoLmFicyh0aGlzLnNsaWRlclogLSB0aGlzLmFjdGl2ZUNhc2UudHJ1ZVJlZHNoaWZ0KSA8PVxuICAgICAgdGhpcy5hY3RpdmVDYXNlLnJlZHNoaWZ0VG9sZXJhbmNlO1xuXG4gICAgaWYgKHRoaXMucmVkc2hpZnRWZXJpZmllZCkge1xuICAgICAgdGhpcy56U3RhdHVzUGlsbC5jbGFzc05hbWUgPSAnc3RhdHVzLXBpbGwgc3RhdHVzLXNvbHZlZCc7XG4gICAgICB0aGlzLnpTdGF0dXNQaWxsLnRleHRDb250ZW50ID0gYExPQ0tFRCB6PSR7dGhpcy5hY3RpdmVDYXNlLnRydWVSZWRzaGlmdC50b0ZpeGVkKDEpfSBcdTI3MTNgO1xuICAgIH0gZWxzZSBpZiAoaXNBbGlnbmVkKSB7XG4gICAgICB0aGlzLnpTdGF0dXNQaWxsLmNsYXNzTmFtZSA9ICdzdGF0dXMtcGlsbCBzdGF0dXMtc29sdmVkJztcbiAgICAgIHRoaXMuelN0YXR1c1BpbGwudGV4dENvbnRlbnQgPSAnQ0xJRkYgQUxJR05FRCBcdTIwMTQgQ0xJQ0sgVkVSSUZZISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuelN0YXR1c1BpbGwuY2xhc3NOYW1lID0gJ3N0YXR1cy1waWxsIHN0YXR1cy1vcGVuJztcbiAgICAgIHRoaXMuelN0YXR1c1BpbGwudGV4dENvbnRlbnQgPSAnQUxJR04gTFlNQU4gQ0xJRkYnO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBNb2RlbCBGaXQgbWV0ZXJcbiAgICBpZiAoIXRoaXMucmVkc2hpZnRWZXJpZmllZCkge1xuICAgICAgdGhpcy5maXRQY3QudGV4dENvbnRlbnQgPSAnXHUyMDE0JztcbiAgICAgIHRoaXMuZml0Q2hpc3EudGV4dENvbnRlbnQgPSAnXHUyMDE0JztcbiAgICAgIHRoaXMuZml0QmFyRmlsbC5zdHlsZS53aWR0aCA9ICcwJSc7XG4gICAgICB0aGlzLmZpdEJhckZpbGwuY2xhc3NMaXN0LnJlbW92ZSgnbWF0Y2hlZCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZpdFBjdC50ZXh0Q29udGVudCA9IGAke2ZpdC5maXRQZXJjZW50fSVgO1xuICAgICAgdGhpcy5maXRDaGlzcS50ZXh0Q29udGVudCA9IGZpdC5jaGlTcS50b0ZpeGVkKDIpO1xuICAgICAgdGhpcy5maXRCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7Zml0LmZpdFBlcmNlbnR9JWA7XG4gICAgICB0aGlzLmZpdEJhckZpbGwuY2xhc3NMaXN0LnRvZ2dsZSgnbWF0Y2hlZCcsIGZpdC5pc01hdGNoKTtcbiAgICB9XG4gICAgdGhpcy5maXREaWFnbm9zdGljLnRleHRDb250ZW50ID0gZml0LmRpYWdub3N0aWM7XG5cbiAgICBpZiAoZml0LmlzTWF0Y2ggJiYgIXRoaXMubGFzdEZpdFdhc01hdGNoKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlGaXRHb29kKCk7XG4gICAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgICAgdGhpcy5zZXRUdXRvcmlhbFN0ZXAoMyk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMubGFzdEZpdFdhc01hdGNoID0gZml0LmlzTWF0Y2g7XG5cbiAgICAvLyBVcGRhdGUgVmVyZGljdCBQYW5lbCB1bmxvY2sgc3RhdGVcbiAgICB0aGlzLnVwZGF0ZVZlcmRpY3RQYW5lbChmaXQuaXNNYXRjaCk7XG5cbiAgICAvLyBEcmF3IHNwZWN0cm9ncmFwaCBpbW1lZGlhdGVseVxuICAgIHJlbmRlclNwZWN0cm9ncmFwaENhbnZhcyhcbiAgICAgIHRoaXMuc3BlY0NhbnZhcyxcbiAgICAgIHRoaXMuYWN0aXZlQ2FzZSxcbiAgICAgIGZpdCxcbiAgICAgIHRoaXMuc2xpZGVyWixcbiAgICAgIHRoaXMucmVkc2hpZnRWZXJpZmllZCxcbiAgICAgIHRoaXMuc2ltVGltZSxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVWZXJkaWN0UGFuZWwodW5sb2NrZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlQ2FzZSkgcmV0dXJuO1xuXG4gICAgaWYgKCF1bmxvY2tlZCAmJiAhdGhpcy5jYXNlU29sdmVkVGhpc1Nlc3Npb24pIHtcbiAgICAgIHRoaXMudmVyZGljdFN0YXR1c1RhZy5jbGFzc05hbWUgPSAnc3RhdHVzLXBpbGwgc3RhdHVzLWxvY2tlZCc7XG4gICAgICB0aGlzLnZlcmRpY3RTdGF0dXNUYWcudGV4dENvbnRlbnQgPSAnTE9DS0VEJztcbiAgICAgIHRoaXMudmVyZGljdExvY2tlZE1zZy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudmVyZGljdE9wdGlvbnNFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnZlcmRpY3RTdGF0dXNUYWcuY2xhc3NOYW1lID0gdGhpcy5jYXNlU29sdmVkVGhpc1Nlc3Npb25cbiAgICAgID8gJ3N0YXR1cy1waWxsIHN0YXR1cy1zb2x2ZWQnXG4gICAgICA6ICdzdGF0dXMtcGlsbCBzdGF0dXMtb3Blbic7XG4gICAgdGhpcy52ZXJkaWN0U3RhdHVzVGFnLnRleHRDb250ZW50ID0gdGhpcy5jYXNlU29sdmVkVGhpc1Nlc3Npb25cbiAgICAgID8gJ1ZFUkRJQ1QgU0VBTEVEIFx1MjcxMydcbiAgICAgIDogJ1JFQURZIFRPIFNUQU1QJztcbiAgICB0aGlzLnZlcmRpY3RMb2NrZWRNc2cuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy52ZXJkaWN0T3B0aW9uc0VsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgLy8gUmVuZGVyIG9wdGlvbnMgb25seSBpZiBub3QgYWxyZWFkeSByZW5kZXJlZCBmb3IgdGhpcyBjYXNlXG4gICAgaWYgKHRoaXMudmVyZGljdE9wdGlvbnNFbC5kYXRhc2V0LmNhc2VJZCAhPT0gdGhpcy5hY3RpdmVDYXNlLmlkKSB7XG4gICAgICB0aGlzLnZlcmRpY3RPcHRpb25zRWwuZGF0YXNldC5jYXNlSWQgPSB0aGlzLmFjdGl2ZUNhc2UuaWQ7XG4gICAgICB0aGlzLnZlcmRpY3RPcHRpb25zRWwuaW5uZXJIVE1MID0gJyc7XG5cbiAgICAgIHRoaXMuYWN0aXZlQ2FzZS52ZXJkaWN0T3B0aW9ucy5mb3JFYWNoKChvcHQpID0+IHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAndmVyZGljdC1idG4nO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBvcHQubGFiZWw7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3VibWl0VmVyZGljdChvcHQuaWQsIGJ0bikpO1xuICAgICAgICB0aGlzLnZlcmRpY3RPcHRpb25zRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3VibWl0VmVyZGljdChvcHRpb25JZDogc3RyaW5nLCBjbGlja2VkQnRuOiBIVE1MQnV0dG9uRWxlbWVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVDYXNlIHx8IHRoaXMuY2FzZVNvbHZlZFRoaXNTZXNzaW9uKSByZXR1cm47XG5cbiAgICBjb25zdCBvcHQgPSB0aGlzLmFjdGl2ZUNhc2UudmVyZGljdE9wdGlvbnMuZmluZCgobykgPT4gby5pZCA9PT0gb3B0aW9uSWQpO1xuICAgIGlmICghb3B0KSByZXR1cm47XG5cbiAgICBjb25zdCBhdHRlbXB0cyA9ICh0aGlzLnNhdmUuY2FzZUF0dGVtcHRzW3RoaXMuYWN0aXZlQ2FzZS5pZF0gfHwgMCkgKyAxO1xuICAgIHRoaXMuc2F2ZS5jYXNlQXR0ZW1wdHNbdGhpcy5hY3RpdmVDYXNlLmlkXSA9IGF0dGVtcHRzO1xuXG4gICAgaWYgKG9wdC5pc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuY2FzZVNvbHZlZFRoaXNTZXNzaW9uID0gdHJ1ZTtcbiAgICAgIGNsaWNrZWRCdG4uY2xhc3NMaXN0LmFkZCgnY29ycmVjdCcpO1xuICAgICAgdGhpcy52ZXJkaWN0T3B0aW9uc0VsXG4gICAgICAgIC5xdWVyeVNlbGVjdG9yQWxsKCdidXR0b24nKVxuICAgICAgICAuZm9yRWFjaCgoYikgPT4gKChiIGFzIEhUTUxCdXR0b25FbGVtZW50KS5kaXNhYmxlZCA9IHRydWUpKTtcblxuICAgICAgdGhpcy5hdWRpby5wbGF5U3RhbXAoKTtcblxuICAgICAgY29uc3QgZmlyc3RUaW1lU29sdmUgPSAhdGhpcy5zYXZlLnNvbHZlZENhc2VJZHMuaW5jbHVkZXModGhpcy5hY3RpdmVDYXNlLmlkKTtcbiAgICAgIGlmIChmaXJzdFRpbWVTb2x2ZSkge1xuICAgICAgICB0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5wdXNoKHRoaXMuYWN0aXZlQ2FzZS5pZCk7XG4gICAgICAgIGNvbnN0IGVhcm5lZCA9IGF0dGVtcHRzID09PSAxID8gMTAwIDogNzU7XG4gICAgICAgIHRoaXMuc2F2ZS5zY29yZSArPSBlYXJuZWQ7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA+PSAwKSB7XG4gICAgICAgIHRoaXMuY29tcGxldGVUdXRvcmlhbCgpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgICAgdGhpcy5yZW5kZXJNb2RlbEJ1dHRvbnMoKTtcblxuICAgICAgY29uc3QgbmV4dENhc2UgPSBHQUxBWFlfQ0FTRVNbdGhpcy5hY3RpdmVDYXNlLmluZGV4ICsgMV07XG4gICAgICBjb25zdCBhbGxTb2x2ZWQgPSB0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5sZW5ndGggPj0gR0FMQVhZX0NBU0VTLmxlbmd0aDtcblxuICAgICAgdGhpcy52ZXJkaWN0RmVlZGJhY2tFbC5jbGFzc05hbWUgPSAndmVyZGljdC1mZWVkYmFjayBnb29kJztcbiAgICAgIHRoaXMudmVyZGljdEZlZWRiYWNrRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnZlcmRpY3RGZWVkYmFja0VsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YW1wLWJhbm5lclwiPlZFUkRJQ1QgU1RBTVBFRCAvLyBDTElDS0JBSVQgREVCVU5LRUQ8L2Rpdj5cbiAgICAgICAgPGRpdj4ke29wdC5mZWVkYmFja308L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRha2Vhd2F5LWJveFwiPjxzdHJvbmc+S0VZIFNDSUVOQ0U6PC9zdHJvbmc+ICR7dGhpcy5hY3RpdmVDYXNlLnRha2Vhd2F5fTwvZGl2PlxuICAgICAgICA8ZGl2IHN0eWxlPVwibWFyZ2luLXRvcDoxMnB4OyBkaXNwbGF5OmZsZXg7IGdhcDo4cHg7IGZsZXgtd3JhcDp3cmFwO1wiPlxuICAgICAgICAgICR7XG4gICAgICAgICAgICBhbGxTb2x2ZWRcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cImJ0bi1hZnRlci1zdW1tYXJ5XCIgY2xhc3M9XCJidG4tZW1lcmFsZCBidG4tc21cIj5WSUVXIENMSU5JQyBSRVBPUlQ8L2J1dHRvbj5gXG4gICAgICAgICAgICAgIDogbmV4dENhc2VcbiAgICAgICAgICAgICAgICA/IGA8YnV0dG9uIGlkPVwiYnRuLWFmdGVyLW5leHRcIiBjbGFzcz1cImJ0bi1lbWVyYWxkIGJ0bi1zbVwiPk5FWFQgQ0FTRTogJHtuZXh0Q2FzZS5jb2RlLnNwbGl0KCcvLycpWzFdLnRyaW0oKX0gXHUyMTkyPC9idXR0b24+YFxuICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICB9XG4gICAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1hZnRlci1kZXNrXCIgY2xhc3M9XCJidG4tZ2hvc3QgYnRuLXNtXCI+Q0FTRSBERVNLPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hZnRlci1kZXNrJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlUb2dnbGUoZmFsc2UpO1xuICAgICAgICB0aGlzLnNob3dEZXNrKCk7XG4gICAgICB9KTtcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYWZ0ZXItbmV4dCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VG9nZ2xlKHRydWUpO1xuICAgICAgICBpZiAobmV4dENhc2UpIHRoaXMub3BlbkNhc2UobmV4dENhc2UuaWQsIGZhbHNlKTtcbiAgICAgIH0pO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hZnRlci1zdW1tYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICAgICAgICB0aGlzLnNob3dTdW1tYXJ5TW9kYWwoKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnZlcmRpY3RTdGF0dXNUYWcuY2xhc3NOYW1lID0gJ3N0YXR1cy1waWxsIHN0YXR1cy1zb2x2ZWQnO1xuICAgICAgdGhpcy52ZXJkaWN0U3RhdHVzVGFnLnRleHRDb250ZW50ID0gJ1ZFUkRJQ1QgU0VBTEVEIFx1MjcxMyc7XG4gICAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXcm9uZygpO1xuICAgICAgY2xpY2tlZEJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZycpO1xuICAgICAgY2xpY2tlZEJ0bi5kaXNhYmxlZCA9IHRydWU7XG5cbiAgICAgIHRoaXMudmVyZGljdEZlZWRiYWNrRWwuY2xhc3NOYW1lID0gJ3ZlcmRpY3QtZmVlZGJhY2sgYmFkJztcbiAgICAgIHRoaXMudmVyZGljdEZlZWRiYWNrRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnZlcmRpY3RGZWVkYmFja0VsLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHN0cm9uZz5Ob3QgcXVpdGUhPC9zdHJvbmc+ICR7b3B0LmZlZWRiYWNrfVxuICAgICAgYDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dTdW1tYXJ5TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnc3VtbWFyeSc7XG4gICAgY29uc3Qgc29sdmVkID0gdGhpcy5zYXZlLnNvbHZlZENhc2VJZHMubGVuZ3RoO1xuICAgIHRoaXMuc3VtU29sdmVkLnRleHRDb250ZW50ID0gYCR7c29sdmVkfS8ke0dBTEFYWV9DQVNFUy5sZW5ndGh9YDtcbiAgICB0aGlzLnN1bVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2F2ZS5zY29yZSk7XG4gICAgdGhpcy5zdW1SYW5rLnRleHRDb250ZW50ID0gZ2V0Q2xpbmljUmFuayhzb2x2ZWQsIHRoaXMuc2F2ZS5zY29yZSk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gR0xPU1NBUllfVEVSTVMubWFwKFxuICAgICAgKGcpID0+IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1oZWFkXCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtnLnRlcm19PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktY2F0XCI+JHtnLmNhdGVnb3J5fTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2cuc2ltcGxlRGVmfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktYW5hbG9neVwiPjxlbT5BbmFsb2d5OjwvZW0+ICR7Zy5hbmFsb2d5fTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYCxcbiAgICApLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgY29uc3Qgc29sdmVkID0gdGhpcy5zYXZlLnNvbHZlZENhc2VJZHMubGVuZ3RoO1xuICAgIHRoaXMuaHVkQ2FzZXMudGV4dENvbnRlbnQgPSBgJHtzb2x2ZWR9LyR7R0FMQVhZX0NBU0VTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zYXZlLnNjb3JlKTtcbiAgICB0aGlzLmh1ZFJhbmsudGV4dENvbnRlbnQgPSBnZXRDbGluaWNSYW5rKHNvbHZlZCwgdGhpcy5zYXZlLnNjb3JlKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICB0aGlzLmJnLnVwZGF0ZShkdCk7XG4gICAgdGhpcy5iZy5yZW5kZXIodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnY2FzZScgJiYgdGhpcy5hY3RpdmVDYXNlICYmIHRoaXMuY3VycmVudEZpdCkge1xuICAgICAgcmVuZGVyU3BlY3Ryb2dyYXBoQ2FudmFzKFxuICAgICAgICB0aGlzLnNwZWNDYW52YXMsXG4gICAgICAgIHRoaXMuYWN0aXZlQ2FzZSxcbiAgICAgICAgdGhpcy5jdXJyZW50Rml0LFxuICAgICAgICB0aGlzLnNsaWRlclosXG4gICAgICAgIHRoaXMucmVkc2hpZnRWZXJpZmllZCxcbiAgICAgICAgdGhpcy5zaW1UaW1lLFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vd01zIC0gdGhpcy5sYXN0RnJhbWVNcykgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0RnJhbWVNcyA9IG5vd01zO1xuXG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1dpbmRvd1N0YXRlKCk6IHZvaWQge1xuICAgIGlmICghd2luZG93LmdhbWUpIHJldHVybjtcbiAgICBjb25zdCBtYXBwZWRTY3JlZW4gPVxuICAgICAgdGhpcy5zY3JlZW4gPT09ICd0aXRsZSdcbiAgICAgICAgPyAndGl0bGUnXG4gICAgICAgIDogdGhpcy5zY3JlZW4gPT09ICdzdW1tYXJ5J1xuICAgICAgICAgID8gJ2dhbWVvdmVyJ1xuICAgICAgICAgIDogJ3BsYXlpbmcnO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgc2NyZWVuOiBtYXBwZWRTY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zYXZlLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgcmFuazogZ2V0Q2xpbmljUmFuayh0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5sZW5ndGgsIHRoaXMuc2F2ZS5zY29yZSksXG4gICAgICAgIHNvbHZlZENvdW50OiB0aGlzLnNhdmUuc29sdmVkQ2FzZUlkcy5sZW5ndGgsXG4gICAgICAgIHRvdGFsQ2FzZXM6IEdBTEFYWV9DQVNFUy5sZW5ndGgsXG4gICAgICAgIGFjdGl2ZUNhc2VJZDogdGhpcy5hY3RpdmVDYXNlID8gdGhpcy5hY3RpdmVDYXNlLmlkIDogbnVsbCxcbiAgICAgICAgc2xpZGVyWjogdGhpcy5zbGlkZXJaLFxuICAgICAgICByZWRzaGlmdFZlcmlmaWVkOiB0aGlzLnJlZHNoaWZ0VmVyaWZpZWQsXG4gICAgICAgIG1vZGVsRml0UGVyY2VudDogdGhpcy5jdXJyZW50Rml0ID8gdGhpcy5jdXJyZW50Rml0LmZpdFBlcmNlbnQgOiAwLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgICAgc2NvcmU6IDAsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICByYW5rOiBnZXRDbGluaWNSYW5rKDAsIDApLFxuICAgICAgICAgIHNvbHZlZENvdW50OiAwLFxuICAgICAgICAgIHRvdGFsQ2FzZXM6IEdBTEFYWV9DQVNFUy5sZW5ndGgsXG4gICAgICAgICAgYWN0aXZlQ2FzZUlkOiBudWxsLFxuICAgICAgICAgIHNsaWRlclo6IDYuMCxcbiAgICAgICAgICByZWRzaGlmdFZlcmlmaWVkOiBmYWxzZSxcbiAgICAgICAgICBtb2RlbEZpdFBlcmNlbnQ6IDAsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmU/LigpO1xuICB9XG59XG5cbmRvY3VtZW50LmZvbnRzLnJlYWR5LmZpbmFsbHkoKCkgPT4ge1xuICBuZXcgUmVkc2hpZnRDbGluaWNHYW1lKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FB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
