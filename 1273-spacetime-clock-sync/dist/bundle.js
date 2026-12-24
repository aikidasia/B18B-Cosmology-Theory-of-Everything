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

  // src/renderer.ts
  var OrbitalRenderer = class {
    canvas;
    ctx;
    stars = [];
    width = 1280;
    height = 720;
    dpr = 1;
    centerX = 640;
    centerY = 320;
    maxOrbitR = 220;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D context unavailable");
      this.ctx = ctx;
      this.generateStars();
      this.resize();
    }
    generateStars() {
      this.stars = [];
      let seed = 1337;
      const rand = () => {
        seed = seed * 16807 % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 95; i++) {
        this.stars.push({
          x: rand(),
          y: rand(),
          r: 0.7 + rand() * 1.5,
          alpha: 0.2 + rand() * 0.65,
          twinkleOffset: rand() * Math.PI * 2
        });
      }
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, rect.width || window.innerWidth);
      this.height = Math.max(300, rect.height || window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const isPortrait = this.height > this.width;
      const isCompactLandscape = this.height < 460;
      const topReserve = isCompactLandscape ? 52 : 76;
      const bottomReserve = isCompactLandscape ? 114 : isPortrait ? 185 : 165;
      const availH = Math.max(160, this.height - topReserve - bottomReserve);
      const rightReserve = !isPortrait && this.width > 760 ? 250 : 20;
      const availW = Math.max(220, this.width - rightReserve - 24);
      this.centerX = isPortrait ? this.width * 0.5 : Math.min(this.width * 0.44, 24 + availW * 0.5);
      this.centerY = topReserve + availH * 0.5;
      this.maxOrbitR = Math.max(76, Math.min(availW * 0.44, availH * 0.46, 250));
    }
    hitTestSatellite(clientX, clientY, sim) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let bestIdx = -1;
      let bestDist = 42;
      sim.state.satellites.forEach((sat, idx) => {
        const d = Math.hypot(x - sat.screenX, y - sat.screenY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      return bestIdx;
    }
    render(sim) {
      const ctx = this.ctx;
      const st = sim.state;
      const t = st.elapsed;
      const bgGrad = ctx.createRadialGradient(
        this.centerX,
        this.centerY,
        this.maxOrbitR * 0.1,
        this.centerX,
        this.centerY,
        Math.max(this.width, this.height) * 0.85
      );
      bgGrad.addColorStop(0, "#0d1d3a");
      bgGrad.addColorStop(0.45, "#071022");
      bgGrad.addColorStop(1, "#040812");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);
      for (const s of this.stars) {
        const tw = 0.6 + 0.4 * Math.sin(t * 1.8 + s.twinkleOffset);
        ctx.fillStyle = `rgba(186, 226, 255, ${(s.alpha * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * this.width, s.y * this.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawCurvedSpacetimeGrid(ctx, t, st.flareIntensity);
      if (st.flareIntensity > 0.02 || st.flareWarning) {
        this.drawSolarFlareWave(ctx, t, st.flareIntensity, st.flareWarning);
      }
      const earthR = Math.max(26, Math.min(52, this.maxOrbitR * 0.22));
      st.satellites.forEach((sat, idx) => {
        this.drawOrbitPath(ctx, sat, idx === st.activeSatIndex, st.flareIntensity);
      });
      st.satellites.forEach((sat, idx) => {
        const r = this.maxOrbitR * sat.orbitRadiusNorm;
        sat.screenX = this.centerX + Math.cos(sat.angle) * r;
        sat.screenY = this.centerY + Math.sin(sat.angle) * r * 0.88;
        this.drawSignalBeam(ctx, sat, idx === st.activeSatIndex, sim, t);
      });
      this.drawEarth(ctx, earthR, t, st.activeDriftKm, st.lockedCount === st.totalSatellites && st.screen === "playing");
      st.satellites.forEach((sat, idx) => {
        this.drawSatellite(ctx, sat, idx === st.activeSatIndex, sim, t);
      });
      this.drawCrtScanlines(ctx, t, st.scanlineIntensity, st.flareIntensity);
    }
    warpPoint(x, y, wellStrength) {
      const dx = x - this.centerX;
      const dy = y - this.centerY;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return [x, y];
      const pull = wellStrength * 2600 / (dist * dist + 4200);
      const clampedPull = Math.min(0.46, pull);
      return [x - dx * clampedPull, y - dy * clampedPull];
    }
    drawCurvedSpacetimeGrid(ctx, t, flareIntensity) {
      const spacing = Math.max(40, Math.min(58, Math.round(this.width / 22)));
      const wellStrength = 1 + 0.06 * Math.sin(t * 1.2);
      const gridAlpha = 0.14 + flareIntensity * 0.08;
      ctx.strokeStyle = flareIntensity > 0.2 ? `rgba(255, 179, 71, ${gridAlpha.toFixed(3)})` : `rgba(56, 232, 255, ${gridAlpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      for (let gx = this.centerX % spacing - spacing; gx <= this.width + spacing; gx += spacing) {
        ctx.beginPath();
        for (let gy = 0; gy <= this.height; gy += 18) {
          const [wx, wy] = this.warpPoint(gx, gy, wellStrength);
          if (gy === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }
      for (let gy = this.centerY % spacing - spacing; gy <= this.height + spacing; gy += spacing) {
        ctx.beginPath();
        for (let gx = 0; gx <= this.width; gx += 18) {
          const [wx, wy] = this.warpPoint(gx, gy, wellStrength);
          if (gx === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }
      const pulse = t * 0.35 % 1;
      for (let i = 0; i < 3; i++) {
        const p = (pulse + i / 3) % 1;
        const r = this.maxOrbitR * (0.28 + p * 0.78);
        const a = (1 - p) * 0.11;
        ctx.strokeStyle = `rgba(56, 232, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(this.centerX, this.centerY, r, r * 0.88, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    drawSolarFlareWave(ctx, t, intensity, warning) {
      const alpha = Math.max(intensity * 0.34, warning ? 0.12 + 0.08 * Math.sin(t * 10) : 0);
      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, Math.max(this.width, this.height) * 0.95);
      grad.addColorStop(0, `rgba(255, 168, 42, ${(alpha * 1.4).toFixed(3)})`);
      grad.addColorStop(0.4, `rgba(255, 92, 58, ${(alpha * 0.65).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 79, 109, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      if (intensity > 0.05) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 198, 88, ${(intensity * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const waveR = (t * 280 + i * 260) % (this.width * 1.25);
          ctx.beginPath();
          ctx.arc(0, 0, waveR, 0, Math.PI * 0.55);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    drawOrbitPath(ctx, sat, isActive, flareIntensity) {
      const r = this.maxOrbitR * sat.orbitRadiusNorm;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(this.centerX, this.centerY, r, r * 0.88, 0, 0, Math.PI * 2);
      if (sat.locked) {
        ctx.strokeStyle = "rgba(52, 245, 160, 0.42)";
        ctx.lineWidth = isActive ? 2.2 : 1.5;
        ctx.setLineDash([]);
      } else if (isActive) {
        ctx.strokeStyle = flareIntensity > 0.25 ? "rgba(255, 179, 71, 0.72)" : "rgba(56, 232, 255, 0.65)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
      } else {
        ctx.strokeStyle = "rgba(130, 178, 224, 0.26)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
      }
      ctx.stroke();
      ctx.restore();
    }
    drawSignalBeam(ctx, sat, isActive, sim, t) {
      const err = sim.getErrorUs(sat);
      const shift = sim.getCurrentShift();
      const inTol = err <= shift.toleranceUs;
      const color = sat.locked ? "52, 245, 160" : inTol ? "120, 255, 195" : sim.state.flareActive ? "255, 148, 66" : "56, 232, 255";
      ctx.save();
      ctx.strokeStyle = `rgba(${color}, ${isActive ? 0.55 : 0.22})`;
      ctx.lineWidth = isActive ? 2 : 1.2;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -t * 48;
      ctx.beginPath();
      ctx.moveTo(sat.screenX, sat.screenY);
      ctx.lineTo(this.centerX, this.centerY);
      ctx.stroke();
      ctx.restore();
    }
    drawEarth(ctx, r, t, driftKm, allLocked) {
      ctx.save();
      const halo = ctx.createRadialGradient(this.centerX, this.centerY, r * 0.85, this.centerX, this.centerY, r * 1.6);
      halo.addColorStop(0, allLocked ? "rgba(52, 245, 160, 0.34)" : "rgba(56, 232, 255, 0.34)");
      halo.addColorStop(1, "rgba(56, 232, 255, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, r * 1.6, 0, Math.PI * 2);
      ctx.fill();
      const bodyGrad = ctx.createRadialGradient(
        this.centerX - r * 0.3,
        this.centerY - r * 0.3,
        r * 0.1,
        this.centerX,
        this.centerY,
        r
      );
      bodyGrad.addColorStop(0, "#2a8cff");
      bodyGrad.addColorStop(0.55, "#124c94");
      bodyGrad.addColorStop(1, "#082147");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, r - 1, 0, Math.PI * 2);
      ctx.clip();
      const rot = t * 0.14 % (Math.PI * 2);
      ctx.fillStyle = "rgba(64, 214, 152, 0.42)";
      const patches = [
        { ox: Math.sin(rot) * r * 0.55, oy: -r * 0.25, rx: r * 0.34, ry: r * 0.22 },
        { ox: Math.sin(rot + 2.1) * r * 0.65, oy: r * 0.2, rx: r * 0.28, ry: r * 0.24 },
        { ox: Math.sin(rot + 4) * r * 0.6, oy: -r * 0.05, rx: r * 0.22, ry: r * 0.32 }
      ];
      for (const p of patches) {
        ctx.beginPath();
        ctx.ellipse(this.centerX + p.ox, this.centerY + p.oy, p.rx, p.ry, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(138, 224, 255, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(this.centerX, this.centerY, r * 0.96, r * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(this.centerX, this.centerY, r * 0.42, r * 0.96, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = allLocked ? "#34f5a0" : "#52e4ff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, r, 0, Math.PI * 2);
      ctx.stroke();
      const normDrift = Math.min(1, driftKm / 12);
      const driftRingR = 5 + normDrift * (r * 0.78);
      const ringColor = driftKm < 0.35 ? "#34f5a0" : driftKm < 2 ? "#ffb347" : "#ff4f6d";
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(this.centerX, this.centerY, driftRingR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.centerX - 6, this.centerY);
      ctx.lineTo(this.centerX + 6, this.centerY);
      ctx.moveTo(this.centerX, this.centerY - 6);
      ctx.lineTo(this.centerX, this.centerY + 6);
      ctx.stroke();
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.fillStyle = "rgba(202, 236, 255, 0.85)";
      ctx.textAlign = "center";
      ctx.fillText("EARTH \u2022 1g WELL", this.centerX, this.centerY + r + 15);
      ctx.restore();
    }
    drawSatellite(ctx, sat, isActive, sim, t) {
      const x = sat.screenX;
      const y = sat.screenY;
      const err = sim.getErrorUs(sat);
      const shift = sim.getCurrentShift();
      const inTol = err <= shift.toleranceUs;
      ctx.save();
      if (isActive) {
        const pulseR = 24 + Math.sin(t * 5) * 2.5;
        ctx.strokeStyle = sat.locked ? "rgba(52, 245, 160, 0.85)" : "rgba(56, 232, 255, 0.85)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x, y, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (sat.lockCharge > 0 && !sat.locked) {
        ctx.strokeStyle = "#34f5a0";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + sat.lockCharge * Math.PI * 2);
        ctx.stroke();
      }
      const aimAngle = Math.atan2(this.centerY - y, this.centerX - x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(aimAngle);
      ctx.fillStyle = "#1b8ce8";
      ctx.strokeStyle = "#8ce8ff";
      ctx.lineWidth = 1.2;
      ctx.fillRect(-5, -21, 10, 12);
      ctx.strokeRect(-5, -21, 10, 12);
      ctx.fillRect(-5, 9, 10, 12);
      ctx.strokeRect(-5, 9, 10, 12);
      ctx.fillStyle = sat.locked ? "#34f5a0" : "#ffb84d";
      ctx.strokeStyle = "#fff3d6";
      ctx.lineWidth = 1.2;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.strokeStyle = "#e0f7ff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(9, 0, 5, Math.PI * 0.6, Math.PI * 1.4);
      ctx.stroke();
      ctx.restore();
      const clockOffsetX = x >= this.centerX ? 34 : -34;
      const clockX = Math.max(28, Math.min(this.width - 28, x + clockOffsetX));
      const clockY = Math.max(76, Math.min(this.height - 135, y - 20));
      const clockR = 13;
      ctx.fillStyle = "rgba(6, 15, 32, 0.9)";
      ctx.strokeStyle = sat.locked ? "#34f5a0" : inTol ? "#8fffe0" : sim.state.flareActive ? "#ff9944" : "#38e8ff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(clockX, clockY, clockR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(clockX, clockY);
      ctx.lineTo(
        clockX + Math.cos(sat.earthPhase - Math.PI / 2) * (clockR - 5),
        clockY + Math.sin(sat.earthPhase - Math.PI / 2) * (clockR - 5)
      );
      ctx.stroke();
      ctx.strokeStyle = sat.locked ? "#34f5a0" : "#ffb347";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(clockX, clockY);
      ctx.lineTo(
        clockX + Math.cos(sat.clockPhase - Math.PI / 2) * (clockR - 2.5),
        clockY + Math.sin(sat.clockPhase - Math.PI / 2) * (clockR - 2.5)
      );
      ctx.stroke();
      const badgeText = sat.locked ? `${sat.label} LOCK` : sat.label;
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = "center";
      const textW = ctx.measureText(badgeText).width + 10;
      const badgeY = clockY + clockR + 14;
      ctx.fillStyle = "rgba(6, 15, 32, 0.85)";
      ctx.fillRect(clockX - textW / 2, badgeY - 10, textW, 14);
      ctx.fillStyle = sat.locked ? "#34f5a0" : isActive ? "#38e8ff" : "#b7d6f2";
      ctx.fillText(badgeText, clockX, badgeY);
      ctx.restore();
    }
    drawCrtScanlines(ctx, t, scanlineIntensity, flareIntensity) {
      ctx.save();
      const lineAlpha = Math.min(0.42, 0.055 + scanlineIntensity * 0.28);
      ctx.fillStyle = `rgba(0, 6, 16, ${lineAlpha.toFixed(3)})`;
      const step = flareIntensity > 0.2 ? 3 : 4;
      for (let y = 0; y < this.height; y += step) {
        ctx.fillRect(0, y, this.width, flareIntensity > 0.2 ? 1.5 : 1);
      }
      if (flareIntensity > 0.08) {
        const flicker = 0.55 + 0.45 * Math.sin(t * 53);
        const barCount = Math.floor(6 + flareIntensity * 14);
        for (let i = 0; i < barCount; i++) {
          const hash = Math.sin(t * 27.3 + i * 19.31) * 43758.5453;
          const frac = hash - Math.floor(hash);
          const by = frac * this.height;
          const bh = 2 + i % 4 * 3;
          ctx.fillStyle = i % 2 === 0 ? `rgba(255, 186, 73, ${(flareIntensity * 0.34 * flicker).toFixed(3)})` : `rgba(56, 232, 255, ${(flareIntensity * 0.26 * flicker).toFixed(3)})`;
          ctx.fillRect(0, by, this.width, bh);
        }
        const rollY = t * 210 % (this.height + 64) - 32;
        const rollGrad = ctx.createLinearGradient(0, rollY - 26, 0, rollY + 26);
        rollGrad.addColorStop(0, "rgba(255, 150, 50, 0)");
        rollGrad.addColorStop(0.5, `rgba(255, 179, 71, ${(flareIntensity * 0.32).toFixed(3)})`);
        rollGrad.addColorStop(1, "rgba(255, 150, 50, 0)");
        ctx.fillStyle = rollGrad;
        ctx.fillRect(0, rollY - 26, this.width, 52);
      }
      ctx.restore();
    }
  };
  function renderEquivalenceMiniCanvas(canvas, t) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#071124";
    ctx.fillRect(0, 0, w, h);
    const half = w / 2;
    ctx.strokeStyle = "rgba(56, 232, 255, 0.28)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(half, 10);
    ctx.lineTo(half, h - 10);
    ctx.stroke();
    ctx.setLineDash([]);
    const dropPhase = t * 0.65 % 1;
    const fallY = dropPhase * dropPhase;
    const rx = half * 0.5;
    const boxW = 62;
    const boxH = 74;
    const boxTop = 24;
    ctx.strokeStyle = "#38e8ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(rx - boxW / 2, boxTop, boxW, boxH);
    ctx.beginPath();
    ctx.moveTo(rx - boxW / 2, boxTop);
    ctx.lineTo(rx, boxTop - 16);
    ctx.lineTo(rx + boxW / 2, boxTop);
    ctx.stroke();
    const flameH = 10 + Math.sin(t * 32) * 3;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(rx - 12, boxTop + boxH);
    ctx.lineTo(rx, boxTop + boxH + flameH);
    ctx.lineTo(rx + 12, boxTop + boxH);
    ctx.fill();
    ctx.fillStyle = "#34f5a0";
    ctx.beginPath();
    ctx.arc(rx, boxTop + 14 + fallY * (boxH - 24), 5.5, 0, Math.PI * 2);
    ctx.fill();
    const ex = half + half * 0.5;
    ctx.strokeStyle = "#ffb347";
    ctx.lineWidth = 2;
    ctx.strokeRect(ex - boxW / 2, boxTop, boxW, boxH);
    ctx.strokeStyle = "#34f5a0";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ex, boxTop + boxH + 34, 42, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.fillStyle = "#34f5a0";
    ctx.beginPath();
    ctx.arc(ex, boxTop + 14 + fallY * (boxH - 24), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 18px "Space Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("=", half, boxTop + boxH * 0.55);
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.fillStyle = "#9ceeff";
    ctx.fillText("ROCKET (+1g UP)", rx, h - 8);
    ctx.fillStyle = "#ffd18a";
    ctx.fillText("EARTH (1g GRAVITY)", ex, h - 8);
  }

  // src/shifts.ts
  var KM_PER_MICROSECOND = 0.29;
  var SLIDER_MIN = -60;
  var SLIDER_MAX = 60;
  var GLOSSARY_ENTRIES = [
    {
      term: "Equivalence Principle",
      tag: "Gravity & Acceleration",
      plainDefinition: "Standing inside a windowless rocket accelerating upward feels 100% identical to standing on Earth. Einstein showed this means gravity bends spacetime itself!",
      example: "Because Earth bends spacetime deeply, clocks closer to the ground tick slightly slower."
    },
    {
      term: "General Relativity (GR)",
      tag: "Altitude Speedup (+)",
      plainDefinition: "Farther from Earth\u2019s heavy mass, gravity is weaker and spacetime is less curved\u2014so satellite atomic clocks tick FASTER than clocks on Earth.",
      example: "At GPS orbit (20,200 km up), gravity makes clocks run +45 \xB5s/day faster."
    },
    {
      term: "Special Relativity (SR)",
      tag: "Speed Slowdown (-)",
      plainDefinition: "The faster an object moves through space, the slower time passes for it! Orbiting satellites zip around Earth at 14,000 km/h, slowing their clocks down.",
      example: "GPS satellite speed slows atomic clocks down by -7 \xB5s/day."
    },
    {
      term: "Microsecond (\xB5s)",
      tag: "Time Unit",
      plainDefinition: "One millionth of a second (0.000001 s). That sounds tiny, but radio signals travel at the speed of light\u2014300 meters every single microsecond!",
      example: "An unfixed 38 \xB5s/day clock error causes Global Nav maps to drift 11 km off every day."
    },
    {
      term: "Solar Flare Static",
      tag: "Space Weather",
      plainDefinition: "Sudden bursts of energy from the Sun shake Earth\u2019s upper atmosphere and satellite radio beams, adding CRT static and temporary frequency drift.",
      example: "During a flare, watch the flickering monitor and re-center the slider to hold atomic lock."
    }
  ];
  var SHIFTS = [
    {
      shiftNumber: 1,
      title: "Orbital Calibration 101",
      subtitle: "Standard GPS Medium Earth Orbit",
      realWorldGoal: "Keep Global Nav city roads pinpoint-accurate (0.0 m drift)",
      toleranceUs: 1.5,
      durationSec: 90,
      hasFlares: false,
      flareIntervalSec: 999,
      flareDurationSec: 0,
      flareMagnitudeUs: 0,
      introPopups: [
        {
          id: "tut-equivalence",
          badge: "STEP 1 OF 3 \u2022 EQUIVALENCE PRINCIPLE",
          title: "Gravity Curves Spacetime",
          body: "Imagine standing inside a windowless rocket accelerating upward at 1g. It feels 100% identical to standing on Earth! Einstein realized gravity is actually curved spacetime\u2014and heavy mass slows down time.",
          tip: "Notice how the spacetime grid bends inward around Earth below.",
          visual: "equivalence",
          ctaLabel: "Next: Why GPS Drifts"
        },
        {
          id: "tut-relativity",
          badge: "STEP 2 OF 3 \u2022 TWO CLOCK EFFECTS",
          title: "Why Satellites Need Einstein",
          body: "GPS satellites orbit 20,200 km up where weaker gravity SPEEDS clocks up (+45 \xB5s/day), while flying at 14,000 km/h SLOWS clocks down (-7 \xB5s/day). Without fixing that +38 \xB5s/day gap, Global Nav would drift 11 km off every day!",
          formula: "GR (+45 \xB5s/day) + SR (-7 \xB5s/day) = +38 \xB5s/day",
          visual: "relativity",
          ctaLabel: "Next: Calibrate Clock"
        },
        {
          id: "tut-slider",
          badge: "STEP 3 OF 3 \u2022 YOUR CONSOLE",
          title: "Use the Number-Line Slider",
          body: "Drag the bottom Number-Line Slider (or use Arrow keys / -1 & +1 buttons) to match the satellite\u2019s Net Offset (+38 \xB5s/day). Hold it in the green zone\u2014or press LOCK SYNC\u2014to lock the atomic clock!",
          formula: "Target Offset = +38 \xB5s/day  \u2192  Drift: 0.0 m",
          ctaLabel: "Start Calibration"
        }
      ],
      satellites: [
        {
          id: "SAT-01",
          label: "SAT-01",
          orbitName: "Standard GPS (MEO)",
          altitudeKm: 20200,
          speedKmh: 14e3,
          orbitRadiusNorm: 0.62,
          orbitSpeedRad: 0.34,
          initialAngle: -0.65,
          grSpeedupUs: 45,
          srSlowdownUs: -7,
          initialSliderUs: 0
        }
      ]
    },
    {
      shiftNumber: 2,
      title: "Dual-Orbit Constellation",
      subtitle: "Low & High Altitude Timing",
      realWorldGoal: "Synchronize two different orbital shells for highway navigation",
      toleranceUs: 1.2,
      durationSec: 85,
      hasFlares: false,
      flareIntervalSec: 999,
      flareDurationSec: 0,
      flareMagnitudeUs: 0,
      introPopups: [
        {
          id: "concept-constellation",
          badge: "NEW SYSTEM \u2022 MULTI-ORBIT CONSTELLATION",
          title: "Different Orbits, Different Time!",
          body: "Real navigation networks use multiple orbital shells. Higher satellites feel weaker gravity (bigger +GR speedup) and move slower (smaller -SR slowdown). Lower satellites zip faster and sit deeper in Earth\u2019s gravity well!",
          formula: "Add GR + SR for each satellite. Tap SAT-01 / SAT-02 (or keys 1\u20132) to switch.",
          visual: "constellation",
          ctaLabel: "Launch Shift 2"
        }
      ],
      satellites: [
        {
          id: "SAT-01",
          label: "SAT-01",
          orbitName: "Low Relay Orbit",
          altitudeKm: 11800,
          speedKmh: 17600,
          orbitRadiusNorm: 0.44,
          orbitSpeedRad: 0.52,
          initialAngle: 0.4,
          grSpeedupUs: 32,
          srSlowdownUs: -12,
          initialSliderUs: 4
        },
        {
          id: "SAT-02",
          label: "SAT-02",
          orbitName: "High Nav Orbit",
          altitudeKm: 26500,
          speedKmh: 12400,
          orbitRadiusNorm: 0.78,
          orbitSpeedRad: 0.25,
          initialAngle: 2.7,
          grSpeedupUs: 50,
          srSlowdownUs: -5,
          initialSliderUs: 10
        }
      ]
    },
    {
      shiftNumber: 3,
      title: "Solar Flare Alert",
      subtitle: "Ionospheric Static & CRT Interference",
      realWorldGoal: "Hold atomic lock during a solar radiation storm",
      toleranceUs: 1.2,
      durationSec: 85,
      hasFlares: true,
      flareIntervalSec: 13,
      flareDurationSec: 7.5,
      flareMagnitudeUs: 6,
      introPopups: [
        {
          id: "concept-flare",
          badge: "WARNING \u2022 SOLAR FLARE INTERFERENCE",
          title: "Space Weather Incoming!",
          body: "A solar flare is hitting Earth\u2019s atmosphere! Expect flickering CRT scanlines and temporary signal static that shifts satellite clock readings by several \xB5s/day. Re-tune the slider during flares to keep Global Nav locked!",
          formula: "Live Target = GR + SR + Flare Static (\xB5s/day)",
          visual: "flare",
          ctaLabel: "Brace for Shift 3"
        }
      ],
      satellites: [
        {
          id: "SAT-01",
          label: "SAT-01",
          orbitName: "Standard GPS (MEO)",
          altitudeKm: 20200,
          speedKmh: 14e3,
          orbitRadiusNorm: 0.54,
          orbitSpeedRad: 0.38,
          initialAngle: -1.1,
          grSpeedupUs: 45,
          srSlowdownUs: -7,
          initialSliderUs: 12
        },
        {
          id: "SAT-02",
          label: "SAT-02",
          orbitName: "Fast Research Orbit",
          altitudeKm: 4200,
          speedKmh: 23500,
          orbitRadiusNorm: 0.36,
          orbitSpeedRad: 0.68,
          initialAngle: 1.8,
          grSpeedupUs: 18,
          srSlowdownUs: -24,
          initialSliderUs: 10
        }
      ]
    },
    {
      shiftNumber: 4,
      title: "Tri-Sat Precision Grid",
      subtitle: "Airport Runway & Emergency Dispatch Lock",
      realWorldGoal: "Lock all 3 orbital planes simultaneously under periodic flares",
      toleranceUs: 1,
      durationSec: 95,
      hasFlares: true,
      flareIntervalSec: 14,
      flareDurationSec: 8,
      flareMagnitudeUs: 8,
      introPopups: [
        {
          id: "concept-trisat",
          badge: "SHIFT 4 \u2022 GLOBAL TRIANGULATION",
          title: "Three Satellites for Pinpoint Positioning",
          body: "To find your exact spot on Earth, Global Nav triangulates signals from multiple satellites at once. Notice SAT-01 flies so low and fast that Special Relativity wins\u2014making its net clock offset NEGATIVE!",
          formula: "Low & Fast: GR (+12) + SR (-28) = -16 \xB5s/day",
          ctaLabel: "Begin Shift 4"
        }
      ],
      satellites: [
        {
          id: "SAT-01",
          label: "SAT-01",
          orbitName: "Low Express (LEO)",
          altitudeKm: 2200,
          speedKmh: 26200,
          orbitRadiusNorm: 0.36,
          orbitSpeedRad: 0.72,
          initialAngle: 0.2,
          grSpeedupUs: 12,
          srSlowdownUs: -28,
          initialSliderUs: 5
        },
        {
          id: "SAT-02",
          label: "SAT-02",
          orbitName: "Standard GPS (MEO)",
          altitudeKm: 20200,
          speedKmh: 14e3,
          orbitRadiusNorm: 0.6,
          orbitSpeedRad: 0.36,
          initialAngle: 2.3,
          grSpeedupUs: 45,
          srSlowdownUs: -7,
          initialSliderUs: 0
        },
        {
          id: "SAT-03",
          label: "SAT-03",
          orbitName: "Geosync Beacon (GEO)",
          altitudeKm: 35786,
          speedKmh: 11070,
          orbitRadiusNorm: 0.84,
          orbitSpeedRad: 0.2,
          initialAngle: 4.5,
          grSpeedupUs: 54,
          srSlowdownUs: -4,
          initialSliderUs: 15
        }
      ]
    },
    {
      shiftNumber: 5,
      title: "Geomagnetic Storm Mastery",
      subtitle: "Full Relativistic Navigation Engineering",
      realWorldGoal: "Maintain full constellation lock through intense solar storms",
      toleranceUs: 1,
      durationSec: 100,
      hasFlares: true,
      flareIntervalSec: 11,
      flareDurationSec: 8.5,
      flareMagnitudeUs: 10,
      introPopups: [
        {
          id: "concept-master",
          badge: "FINAL SHIFT \u2022 MASTER ENGINEER",
          title: "Peak Solar Storm Calibration",
          body: "Heavy solar weather is buffeting all three orbital planes. Combine General Relativity altitude speedup, Special Relativity speed slowdown, and live flare static to lock all 3 atomic clocks before integrity drops!",
          formula: "Target = GR + SR + Flare Static  (Lock all 3 to win!)",
          ctaLabel: "Start Final Shift"
        }
      ],
      satellites: [
        {
          id: "SAT-01",
          label: "SAT-01",
          orbitName: "Polar Recon (LEO)",
          altitudeKm: 1800,
          speedKmh: 26800,
          orbitRadiusNorm: 0.36,
          orbitSpeedRad: 0.78,
          initialAngle: -0.5,
          grSpeedupUs: 10,
          srSlowdownUs: -30,
          initialSliderUs: 0
        },
        {
          id: "SAT-02",
          label: "SAT-02",
          orbitName: "Nav Core (MEO)",
          altitudeKm: 20200,
          speedKmh: 14e3,
          orbitRadiusNorm: 0.6,
          orbitSpeedRad: 0.38,
          initialAngle: 1.6,
          grSpeedupUs: 45,
          srSlowdownUs: -7,
          initialSliderUs: -10
        },
        {
          id: "SAT-03",
          label: "SAT-03",
          orbitName: "Deep Relay (HEO)",
          altitudeKm: 34e3,
          speedKmh: 11400,
          orbitRadiusNorm: 0.84,
          orbitSpeedRad: 0.22,
          initialAngle: 3.9,
          grSpeedupUs: 53,
          srSlowdownUs: -5,
          initialSliderUs: 5
        }
      ]
    }
  ];

  // src/simulation.ts
  var Simulation = class {
    state;
    callbacks;
    driftAlertCooldown = 0;
    flareSeed = 1;
    constructor(initialSave, callbacks = {}) {
      this.callbacks = callbacks;
      this.state = this.createInitialState(initialSave);
      this.loadTitleDemoSatellites();
    }
    createInitialState(save) {
      return {
        screen: "title",
        shiftIndex: 0,
        shiftNumber: 1,
        score: 0,
        highScore: save.highScore || 0,
        lives: 3,
        integrity: 100,
        timeRemaining: SHIFTS[0].durationSec,
        elapsed: 0,
        paused: false,
        activeSatIndex: 0,
        satellites: [],
        flareActive: false,
        flareWarning: false,
        flareTimer: 0,
        flareCooldown: 15,
        flareIntensity: 0,
        scanlineIntensity: 0.08,
        activePopupQueue: [],
        tutorialStep: 0,
        avgDriftKm: 11.02,
        activeDriftKm: 11.02,
        lockedCount: 0,
        totalSatellites: 1,
        shiftCleared: false,
        shiftClearTimer: 0,
        failReason: "",
        lastLockTime: -10
      };
    }
    loadTitleDemoSatellites() {
      const cfg = SHIFTS[0];
      this.state.satellites = cfg.satellites.map((s) => ({
        ...s,
        angle: s.initialAngle,
        sliderUs: 0,
        flareOffsetUs: 0,
        locked: false,
        lockCharge: 0,
        clockPhase: 0,
        earthPhase: 0,
        screenX: 0,
        screenY: 0
      }));
      this.state.totalSatellites = this.state.satellites.length;
    }
    getCurrentShift() {
      return SHIFTS[Math.min(this.state.shiftIndex, SHIFTS.length - 1)];
    }
    getActiveSatellite() {
      return this.state.satellites[this.state.activeSatIndex] ?? null;
    }
    getTargetUs(sat) {
      return Math.round(sat.grSpeedupUs + sat.srSlowdownUs + sat.flareOffsetUs);
    }
    getErrorUs(sat) {
      return Math.abs(sat.sliderUs - this.getTargetUs(sat));
    }
    getDriftKm(sat) {
      return this.getErrorUs(sat) * KM_PER_MICROSECOND;
    }
    startNewGame(startShiftIndex = 0, skipTutorial = false) {
      this.state.score = 0;
      this.state.lives = 3;
      this.state.screen = "playing";
      this.state.paused = false;
      this.state.failReason = "";
      this.loadShift(startShiftIndex, skipTutorial);
    }
    retryCurrentShift() {
      this.state.lives = 3;
      this.state.screen = "playing";
      this.state.paused = false;
      this.state.failReason = "";
      this.loadShift(this.state.shiftIndex, true);
    }
    loadShift(shiftIndex, skipPopups = false) {
      const idx = Math.max(0, Math.min(shiftIndex, SHIFTS.length - 1));
      const cfg = SHIFTS[idx];
      this.state.shiftIndex = idx;
      this.state.shiftNumber = cfg.shiftNumber;
      this.state.integrity = 100;
      this.state.timeRemaining = cfg.durationSec;
      this.state.activeSatIndex = 0;
      this.state.flareActive = false;
      this.state.flareWarning = false;
      this.state.flareTimer = 0;
      this.state.flareCooldown = cfg.hasFlares ? Math.max(6, cfg.flareIntervalSec * 0.65) : 9999;
      this.state.flareIntensity = 0;
      this.state.scanlineIntensity = 0.08;
      this.state.shiftCleared = false;
      this.state.shiftClearTimer = 0;
      this.state.satellites = cfg.satellites.map((s) => ({
        ...s,
        angle: s.initialAngle,
        sliderUs: s.initialSliderUs,
        flareOffsetUs: 0,
        locked: false,
        lockCharge: 0,
        clockPhase: 0,
        earthPhase: 0,
        screenX: 0,
        screenY: 0
      }));
      this.state.totalSatellites = this.state.satellites.length;
      this.state.activePopupQueue = skipPopups ? [] : [...cfg.introPopups];
      this.state.tutorialStep = !skipPopups && idx === 0 ? 1 : 0;
      this.recomputeMetrics();
    }
    dismissCurrentPopup() {
      if (this.state.activePopupQueue.length === 0) return;
      this.callbacks.onSfx?.("ui_click");
      this.state.activePopupQueue.shift();
      if (this.state.shiftIndex === 0) {
        if (this.state.activePopupQueue.length > 0) {
          this.state.tutorialStep = 4 - this.state.activePopupQueue.length;
        } else {
          this.state.tutorialStep = 0;
          this.callbacks.onSave?.({ tutorialCompleted: true });
        }
      }
    }
    dismissAllPopups() {
      this.state.activePopupQueue = [];
      this.state.tutorialStep = 0;
    }
    selectSatellite(index) {
      if (index < 0 || index >= this.state.satellites.length) return;
      if (this.state.activeSatIndex !== index) {
        this.state.activeSatIndex = index;
        this.callbacks.onSfx?.("ui_click");
        this.recomputeMetrics();
      }
    }
    setActiveSlider(value, playTick = true) {
      const sat = this.getActiveSatellite();
      if (!sat || this.state.screen !== "playing" || this.state.shiftCleared) return;
      const clamped = Math.max(SLIDER_MIN, Math.min(SLIDER_MAX, Math.round(value)));
      if (clamped !== sat.sliderUs) {
        sat.sliderUs = clamped;
        if (playTick) {
          this.callbacks.onSfx?.("tick");
        }
        const shift = this.getCurrentShift();
        if (sat.locked && this.getErrorUs(sat) > shift.toleranceUs) {
          sat.locked = false;
          sat.lockCharge = 0;
        }
        this.recomputeMetrics();
      }
    }
    nudgeSlider(delta) {
      const sat = this.getActiveSatellite();
      if (!sat) return;
      this.setActiveSlider(sat.sliderUs + delta, true);
    }
    tryManualLock() {
      const sat = this.getActiveSatellite();
      if (!sat || this.state.screen !== "playing" || this.state.shiftCleared) return false;
      if (this.state.activePopupQueue.length > 0) return false;
      const shift = this.getCurrentShift();
      if (this.getErrorUs(sat) <= shift.toleranceUs && !sat.locked) {
        this.lockSatellite(sat);
        return true;
      }
      this.callbacks.onSfx?.("drift_alert");
      return false;
    }
    lockSatellite(sat) {
      sat.locked = true;
      sat.lockCharge = 1;
      this.state.lastLockTime = this.state.elapsed;
      const flareBonus = this.state.flareActive ? 150 : 0;
      const accuracyBonus = this.getErrorUs(sat) === 0 ? 100 : 50;
      this.state.score += 200 + accuracyBonus + flareBonus;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
        this.callbacks.onSave?.({ highScore: this.state.highScore });
      }
      this.callbacks.onSfx?.("lock");
      this.recomputeMetrics();
      const nextUnlocked = this.state.satellites.findIndex((s) => !s.locked);
      if (nextUnlocked !== -1) {
        this.state.activeSatIndex = nextUnlocked;
      } else {
        this.completeShift();
      }
    }
    completeShift() {
      this.state.shiftCleared = true;
      this.state.shiftClearTimer = 2.6;
      const timeBonus = Math.round(this.state.timeRemaining * 8);
      const integrityBonus = Math.round(this.state.integrity * 3);
      this.state.score += timeBonus + integrityBonus;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
      }
      const nextHighest = Math.min(SHIFTS.length, this.state.shiftNumber + 1);
      this.callbacks.onSave?.({
        highScore: this.state.highScore,
        highestShift: nextHighest,
        tutorialCompleted: true
      });
      this.callbacks.onSfx?.("shift_clear");
    }
    advanceAfterShiftClear() {
      if (this.state.shiftIndex + 1 < SHIFTS.length) {
        this.loadShift(this.state.shiftIndex + 1, false);
      } else {
        this.state.screen = "victory";
        this.state.shiftCleared = false;
      }
    }
    triggerSolarFlare() {
      const shift = this.getCurrentShift();
      const mag = shift.flareMagnitudeUs > 0 ? shift.flareMagnitudeUs : 6;
      this.state.flareActive = true;
      this.state.flareWarning = false;
      this.state.flareTimer = shift.flareDurationSec > 0 ? shift.flareDurationSec : 7;
      this.callbacks.onSfx?.("flare_static");
      this.state.satellites.forEach((sat, idx) => {
        const sign = (this.flareSeed + idx) % 2 === 0 ? 1 : -1;
        const offset = sign * Math.max(3, Math.round(mag * (0.75 + idx % 2 * 0.25)));
        sat.flareOffsetUs = offset;
        if (sat.locked && this.getErrorUs(sat) > shift.toleranceUs) {
          sat.locked = false;
          sat.lockCharge = 0;
        }
      });
      this.flareSeed += 1;
      this.recomputeMetrics();
    }
    endSolarFlare() {
      this.state.flareActive = false;
      this.state.flareTimer = 0;
      const shift = this.getCurrentShift();
      this.state.flareCooldown = shift.flareIntervalSec;
      this.state.satellites.forEach((sat) => {
        if (sat.locked) {
          sat.sliderUs = Math.round(sat.grSpeedupUs + sat.srSlowdownUs);
        }
        sat.flareOffsetUs = 0;
      });
      this.recomputeMetrics();
    }
    step(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.state.elapsed += clampedDt;
      for (const sat of this.state.satellites) {
        sat.angle = (sat.angle + sat.orbitSpeedRad * clampedDt) % (Math.PI * 2);
        sat.earthPhase = (sat.earthPhase + clampedDt * 1.4) % (Math.PI * 2);
        const err = sat.locked ? 0 : this.getTargetUs(sat) - sat.sliderUs;
        const rateFactor = 1 + err * 0.014;
        sat.clockPhase = (sat.clockPhase + clampedDt * 1.4 * rateFactor) % (Math.PI * 2);
      }
      if (this.state.screen !== "playing" || this.state.paused) {
        this.state.flareIntensity = Math.max(0, this.state.flareIntensity - clampedDt * 2);
        this.state.scanlineIntensity = 0.08 + this.state.flareIntensity * 0.82;
        return;
      }
      if (this.state.activePopupQueue.length > 0) {
        this.recomputeMetrics();
        return;
      }
      if (this.state.shiftCleared) {
        this.state.shiftClearTimer -= clampedDt;
        this.state.flareIntensity = Math.max(0, this.state.flareIntensity - clampedDt * 2.2);
        this.state.scanlineIntensity = 0.08 + this.state.flareIntensity * 0.82;
        if (this.state.shiftClearTimer <= 0) {
          this.advanceAfterShiftClear();
        }
        return;
      }
      const shift = this.getCurrentShift();
      this.state.timeRemaining = Math.max(0, this.state.timeRemaining - clampedDt);
      if (this.state.timeRemaining <= 0) {
        this.state.screen = "gameover";
        this.state.failReason = "Shift window expired before all atomic clocks were synchronized.";
        return;
      }
      if (shift.hasFlares) {
        if (this.state.flareActive) {
          this.state.flareTimer -= clampedDt;
          this.state.flareIntensity = Math.min(1, this.state.flareIntensity + clampedDt * 3.5);
          if (this.state.flareTimer <= 0) {
            this.endSolarFlare();
          }
        } else {
          this.state.flareIntensity = Math.max(0, this.state.flareIntensity - clampedDt * 2);
          this.state.flareCooldown -= clampedDt;
          if (this.state.flareCooldown <= 2.4 && !this.state.flareWarning) {
            this.state.flareWarning = true;
            this.callbacks.onSfx?.("flare_warn");
          }
          if (this.state.flareCooldown <= 0) {
            this.triggerSolarFlare();
          }
        }
      } else {
        this.state.flareIntensity = Math.max(0, this.state.flareIntensity - clampedDt * 2);
      }
      this.state.scanlineIntensity = 0.08 + this.state.flareIntensity * 0.85 + (this.state.flareWarning ? 0.16 : 0);
      let totalDriftKm = 0;
      for (const sat of this.state.satellites) {
        const err = this.getErrorUs(sat);
        totalDriftKm += err * KM_PER_MICROSECOND;
        if (!sat.locked) {
          if (err <= shift.toleranceUs) {
            sat.lockCharge = Math.min(1, sat.lockCharge + clampedDt * 0.85);
            if (sat.lockCharge >= 1) {
              this.lockSatellite(sat);
              if (this.state.shiftCleared) return;
            }
          } else {
            sat.lockCharge = Math.max(0, sat.lockCharge - clampedDt * 1.6);
          }
        }
      }
      const avgDrift = totalDriftKm / Math.max(1, this.state.satellites.length);
      const shiftDrainScale = this.state.shiftNumber === 1 ? 0.18 : 0.28 + this.state.shiftNumber * 0.07;
      if (avgDrift > 0.6) {
        this.state.integrity = Math.max(0, this.state.integrity - avgDrift * shiftDrainScale * clampedDt);
      } else {
        this.state.integrity = Math.min(100, this.state.integrity + 3 * clampedDt);
      }
      this.driftAlertCooldown = Math.max(0, this.driftAlertCooldown - clampedDt);
      if (this.state.integrity < 25 && this.driftAlertCooldown <= 0) {
        this.driftAlertCooldown = 4;
        this.callbacks.onSfx?.("drift_alert");
      }
      if (this.state.integrity <= 0) {
        this.state.lives -= 1;
        if (this.state.lives <= 0) {
          this.state.screen = "gameover";
          this.state.failReason = "Global Nav signal integrity collapsed due to relativistic clock drift.";
          return;
        }
        this.state.integrity = 100;
        this.callbacks.onSfx?.("drift_alert");
      }
      this.recomputeMetrics();
    }
    recomputeMetrics() {
      const sats = this.state.satellites;
      if (sats.length === 0) return;
      let driftSum = 0;
      let locked = 0;
      for (const s of sats) {
        if (s.locked) locked += 1;
        driftSum += this.getDriftKm(s);
      }
      this.state.lockedCount = locked;
      this.state.totalSatellites = sats.length;
      this.state.avgDriftKm = driftSum / sats.length;
      const active = this.getActiveSatellite();
      this.state.activeDriftKm = active ? this.getDriftKm(active) : this.state.avgDriftKm;
    }
  };

  // src/ui.ts
  var GameUI = class {
    sim;
    cb;
    draggingSlider = false;
    glossaryOpen = false;
    lastRenderedPopupId = "";
    lastSatCount = -1;
    // DOM references
    hud = document.getElementById("hud");
    titleOverlay = document.getElementById("title-overlay");
    conceptOverlay = document.getElementById("concept-overlay");
    glossaryOverlay = document.getElementById("glossary-overlay");
    endOverlay = document.getElementById("end-overlay");
    hudShift = document.getElementById("hud-shift");
    hudShiftTitle = document.getElementById("hud-shift-title");
    hudScore = document.getElementById("hud-score");
    hudTimer = document.getElementById("hud-timer");
    hudIntegrityBar = document.getElementById("hud-integrity-bar");
    hudShields = document.getElementById("hud-shields");
    btnMute = document.getElementById("btn-mute");
    statusBanner = document.getElementById("status-banner");
    statusBannerText = document.getElementById("status-banner-text");
    satTabs = document.getElementById("sat-tabs");
    teleSatName = document.getElementById("tele-sat-name");
    teleOrbitName = document.getElementById("tele-orbit-name");
    teleLockBadge = document.getElementById("tele-lock-badge");
    teleAlt = document.getElementById("tele-alt");
    teleSpd = document.getElementById("tele-spd");
    teleGr = document.getElementById("tele-gr");
    teleSr = document.getElementById("tele-sr");
    teleFlareRow = document.getElementById("tele-flare-row");
    teleFlare = document.getElementById("tele-flare");
    teleHint = document.getElementById("tele-hint");
    teleDrift = document.getElementById("tele-drift");
    teleDriftSub = document.getElementById("tele-drift-sub");
    sliderValDisplay = document.getElementById("slider-val-display");
    numberlineTrack = document.getElementById("numberline-track");
    nlFill = document.getElementById("nl-fill");
    nlTicks = document.getElementById("nl-ticks");
    nlThumb = document.getElementById("nl-thumb");
    btnLock = document.getElementById("btn-lock");
    btnContinue = document.getElementById("btn-continue");
    titleHighscore = document.getElementById("title-highscore");
    conceptBadge = document.getElementById("concept-badge");
    conceptTitle = document.getElementById("concept-title");
    conceptVisualWrap = document.getElementById("concept-visual-wrap");
    equivCanvas = document.getElementById("equiv-canvas");
    conceptBody = document.getElementById("concept-body");
    conceptFormula = document.getElementById("concept-formula");
    conceptTip = document.getElementById("concept-tip");
    btnConceptNext = document.getElementById("btn-concept-next");
    endBadge = document.getElementById("end-badge");
    endTitle = document.getElementById("end-title");
    endBody = document.getElementById("end-body");
    endScore = document.getElementById("end-score");
    endHighscore = document.getElementById("end-highscore");
    endShift = document.getElementById("end-shift");
    btnEndPrimary = document.getElementById("btn-end-primary");
    constructor(sim, callbacks) {
      this.sim = sim;
      this.cb = callbacks;
      this.buildNumberLineTicks();
      this.buildGlossary();
      this.bindEvents();
    }
    buildNumberLineTicks() {
      this.nlTicks.innerHTML = "";
      const range = SLIDER_MAX - SLIDER_MIN;
      for (let v = SLIDER_MIN; v <= SLIDER_MAX; v += 5) {
        const pct = (v - SLIDER_MIN) / range * 100;
        const tick = document.createElement("div");
        tick.className = v % 10 === 0 ? "nl-tick major" : "nl-tick";
        tick.style.left = `${pct}%`;
        this.nlTicks.appendChild(tick);
      }
    }
    buildGlossary() {
      const list = document.getElementById("glossary-list");
      list.innerHTML = "";
      for (const entry of GLOSSARY_ENTRIES) {
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-term">${entry.term}</span>
          <span class="glossary-tag">${entry.tag}</span>
        </div>
        <div class="glossary-def">${entry.plainDefinition}</div>
        <div class="glossary-ex">Example: ${entry.example}</div>
      `;
        list.appendChild(item);
      }
    }
    bindEvents() {
      const unlock = () => this.cb.onUnlockAudio();
      document.getElementById("btn-start").addEventListener("click", () => {
        unlock();
        this.cb.onStartNew();
      });
      this.btnContinue.addEventListener("click", () => {
        unlock();
        this.cb.onContinue();
      });
      this.btnConceptNext.addEventListener("click", () => {
        unlock();
        this.sim.dismissCurrentPopup();
      });
      document.getElementById("btn-guide").addEventListener("click", () => {
        unlock();
        this.cb.onUiClick();
        this.setGlossaryOpen(true);
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.cb.onUiClick();
        this.setGlossaryOpen(false);
      });
      this.btnMute.addEventListener("click", () => {
        unlock();
        const muted = this.cb.onToggleMute();
        this.setMuteLabel(muted);
      });
      document.getElementById("btn-restart").addEventListener("click", () => {
        unlock();
        this.cb.onUiClick();
        this.cb.onRetryShift();
      });
      this.btnEndPrimary.addEventListener("click", () => {
        unlock();
        if (this.sim.state.screen === "victory") {
          this.cb.onStartNew();
        } else {
          this.cb.onRetryShift();
        }
      });
      document.getElementById("btn-end-title").addEventListener("click", () => {
        unlock();
        this.cb.onBackToTitle();
      });
      document.getElementById("btn-minus-5").addEventListener("click", () => {
        unlock();
        this.sim.nudgeSlider(-5);
      });
      document.getElementById("btn-minus-1").addEventListener("click", () => {
        unlock();
        this.sim.nudgeSlider(-1);
      });
      document.getElementById("btn-plus-1").addEventListener("click", () => {
        unlock();
        this.sim.nudgeSlider(1);
      });
      document.getElementById("btn-plus-5").addEventListener("click", () => {
        unlock();
        this.sim.nudgeSlider(5);
      });
      this.btnLock.addEventListener("click", () => {
        unlock();
        this.sim.tryManualLock();
      });
      const updateFromClientX = (clientX) => {
        const rect = this.numberlineTrack.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const val = SLIDER_MIN + ratio * (SLIDER_MAX - SLIDER_MIN);
        this.sim.setActiveSlider(val, true);
      };
      this.numberlineTrack.addEventListener("pointerdown", (e) => {
        unlock();
        this.draggingSlider = true;
        this.numberlineTrack.setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      });
      this.numberlineTrack.addEventListener("pointermove", (e) => {
        if (!this.draggingSlider) return;
        updateFromClientX(e.clientX);
      });
      const stopDrag = () => {
        this.draggingSlider = false;
      };
      this.numberlineTrack.addEventListener("pointerup", stopDrag);
      this.numberlineTrack.addEventListener("pointercancel", stopDrag);
    }
    setGlossaryOpen(open) {
      this.glossaryOpen = open;
      this.glossaryOverlay.classList.toggle("hidden", !open);
      this.sim.state.paused = open;
    }
    isGlossaryOpen() {
      return this.glossaryOpen;
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
    }
    configureTitleSave(highScore, highestShift) {
      this.titleHighscore.textContent = `BEST SCORE: ${highScore}`;
      if (highestShift > 1) {
        this.btnContinue.textContent = `CONTINUE SHIFT ${highestShift}`;
        this.btnContinue.classList.remove("hidden");
      } else {
        this.btnContinue.classList.add("hidden");
      }
    }
    update() {
      const st = this.sim.state;
      const isTitle = st.screen === "title";
      const isPlaying = st.screen === "playing";
      const isEnd = st.screen === "gameover" || st.screen === "victory";
      const hasPopup = isPlaying && st.activePopupQueue.length > 0;
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hud.classList.toggle("hidden", !isPlaying || hasPopup || this.glossaryOpen);
      this.endOverlay.classList.toggle("hidden", !isEnd);
      if (isTitle) {
        this.conceptOverlay.classList.add("hidden");
        return;
      }
      if (isEnd) {
        this.conceptOverlay.classList.add("hidden");
        const won = st.screen === "victory";
        this.endBadge.textContent = won ? "MISSION ACCOMPLISHED" : "SHIFT INTERRUPTED";
        this.endTitle.textContent = won ? "Master Relativistic Engineer!" : "Navigation Drift Alert";
        this.endBody.textContent = won ? "You kept the entire Global Nav satellite constellation synchronized across Special Relativity, General Relativity, and geomagnetic solar storms!" : st.failReason || "Global Nav drifted off target. Re-calibrate the atomic clocks and try again!";
        this.endScore.textContent = `${st.score}`;
        this.endHighscore.textContent = `${st.highScore}`;
        this.endShift.textContent = `${st.shiftNumber}/${SHIFTS.length}`;
        this.btnEndPrimary.textContent = won ? "PLAY AGAIN" : "RETRY SHIFT";
        return;
      }
      const shift = this.sim.getCurrentShift();
      this.hudShift.textContent = `${shift.shiftNumber}/${SHIFTS.length}`;
      this.hudShiftTitle.textContent = shift.title;
      this.hudScore.textContent = `${st.score}`;
      const mins = Math.floor(st.timeRemaining / 60);
      const secs = Math.floor(st.timeRemaining % 60);
      this.hudTimer.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      this.hudIntegrityBar.style.width = `${Math.max(0, Math.min(100, st.integrity)).toFixed(1)}%`;
      this.hudIntegrityBar.style.background = st.integrity < 30 ? "linear-gradient(90deg, #ff4f6d, #ff8b52)" : st.integrity < 60 ? "linear-gradient(90deg, #ffb347, #ffe07d)" : "linear-gradient(90deg, #34f5a0, #38e8ff)";
      this.hudShields.textContent = "\u25CF".repeat(Math.max(0, st.lives)) + "\u25CB".repeat(Math.max(0, 3 - st.lives));
      if (st.shiftCleared) {
        this.statusBanner.classList.remove("hidden");
        this.statusBanner.classList.add("cleared");
        this.statusBannerText.textContent = `SHIFT ${shift.shiftNumber} COMPLETE \u2022 ALL ATOMIC CLOCKS LOCKED!`;
      } else if (st.flareActive) {
        this.statusBanner.classList.remove("hidden");
        this.statusBanner.classList.remove("cleared");
        this.statusBannerText.textContent = `SOLAR FLARE ACTIVE (${st.flareTimer.toFixed(1)}s) \u2022 RE-CHECK OFFSET!`;
      } else if (st.flareWarning) {
        this.statusBanner.classList.remove("hidden");
        this.statusBanner.classList.remove("cleared");
        this.statusBannerText.textContent = "WARNING: SOLAR FLARE INCOMING \u2014 EXPECT CRT STATIC";
      } else {
        this.statusBanner.classList.add("hidden");
      }
      if (this.lastSatCount !== st.satellites.length) {
        this.lastSatCount = st.satellites.length;
        this.satTabs.innerHTML = "";
        if (st.satellites.length > 1) {
          st.satellites.forEach((s, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "sat-tab";
            btn.dataset.idx = String(idx);
            btn.textContent = s.label;
            btn.addEventListener("click", () => {
              this.cb.onUnlockAudio();
              this.sim.selectSatellite(idx);
            });
            this.satTabs.appendChild(btn);
          });
        }
      }
      const tabBtns = this.satTabs.querySelectorAll(".sat-tab");
      tabBtns.forEach((btn, idx) => {
        const sat2 = st.satellites[idx];
        if (!sat2) return;
        btn.classList.toggle("active", idx === st.activeSatIndex);
        btn.classList.toggle("locked", sat2.locked);
        btn.textContent = sat2.locked ? `${sat2.label} \u2713` : sat2.label;
      });
      const sat = this.sim.getActiveSatellite();
      if (sat) {
        const target = this.sim.getTargetUs(sat);
        const err = this.sim.getErrorUs(sat);
        const driftKm = this.sim.getDriftKm(sat);
        const inRange = err <= shift.toleranceUs;
        this.teleSatName.textContent = sat.label;
        this.teleOrbitName.textContent = sat.orbitName;
        this.teleAlt.textContent = `${sat.altitudeKm.toLocaleString()} km`;
        this.teleSpd.textContent = `${sat.speedKmh.toLocaleString()} km/h`;
        this.teleGr.textContent = `+${sat.grSpeedupUs} \xB5s/d`;
        this.teleSr.textContent = `${sat.srSlowdownUs} \xB5s/d`;
        if (st.flareActive || sat.flareOffsetUs !== 0) {
          this.teleFlareRow.classList.remove("hidden");
          const sign2 = sat.flareOffsetUs >= 0 ? "+" : "";
          this.teleFlare.textContent = `${sign2}${sat.flareOffsetUs} \xB5s/d`;
        } else {
          this.teleFlareRow.classList.add("hidden");
        }
        if (shift.shiftNumber === 1) {
          const flarePart = sat.flareOffsetUs !== 0 ? ` + (${sat.flareOffsetUs >= 0 ? "+" : ""}${sat.flareOffsetUs})` : "";
          this.teleHint.textContent = `Target = +${sat.grSpeedupUs} + (${sat.srSlowdownUs})${flarePart} = ${target >= 0 ? "+" : ""}${target} \xB5s/d`;
        } else if (st.flareActive) {
          this.teleHint.textContent = "Live Target = GR + SR + Flare Static";
        } else {
          this.teleHint.textContent = "Combine GR (+altitude) + SR (-speed)";
        }
        this.teleLockBadge.classList.remove("locked", "in-range");
        if (sat.locked) {
          this.teleLockBadge.textContent = "LOCKED";
          this.teleLockBadge.classList.add("locked");
        } else if (inRange) {
          this.teleLockBadge.textContent = `LOCKING ${Math.round(sat.lockCharge * 100)}%`;
          this.teleLockBadge.classList.add("in-range");
        } else {
          this.teleLockBadge.textContent = "DRIFTING";
        }
        this.teleDrift.classList.remove("near", "pinpoint");
        if (err === 0 || sat.locked) {
          this.teleDrift.textContent = "0.0 m";
          this.teleDrift.classList.add("pinpoint");
          this.teleDriftSub.textContent = "Pinpoint Global Nav accuracy!";
        } else if (driftKm < 1) {
          this.teleDrift.textContent = `${Math.round(driftKm * 1e3)} m/day`;
          this.teleDrift.classList.add("near");
          this.teleDriftSub.textContent = inRange ? "Hold steady or tap LOCK SYNC" : "Very close \u2014 fine-tune \xB11";
        } else {
          this.teleDrift.textContent = `${driftKm.toFixed(1)} km/day`;
          this.teleDriftSub.textContent = "High GPS error \u2014 slide toward target";
        }
        const sign = sat.sliderUs > 0 ? "+" : "";
        this.sliderValDisplay.textContent = `${sign}${sat.sliderUs} \xB5s/day`;
        this.numberlineTrack.setAttribute("aria-valuenow", String(sat.sliderUs));
        const pct = (sat.sliderUs - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN) * 100;
        this.nlThumb.style.left = `${pct}%`;
        this.nlThumb.classList.toggle("in-range", inRange || sat.locked);
        const zeroPct = 50;
        const fillLeft = Math.min(zeroPct, pct);
        const fillWidth = Math.abs(pct - zeroPct);
        this.nlFill.style.left = `${fillLeft}%`;
        this.nlFill.style.width = `${fillWidth}%`;
        this.nlFill.classList.toggle("in-range", inRange || sat.locked);
        this.btnLock.classList.toggle("ready", inRange && !sat.locked);
        this.btnLock.classList.toggle("locked", sat.locked);
        this.btnLock.textContent = sat.locked ? "LOCKED \u2713" : inRange ? "LOCK SYNC!" : "LOCK SYNC";
      }
      const popup = st.activePopupQueue[0];
      if (popup) {
        this.conceptOverlay.classList.remove("hidden");
        if (this.lastRenderedPopupId !== popup.id) {
          this.lastRenderedPopupId = popup.id;
          this.conceptBadge.textContent = popup.badge;
          this.conceptTitle.textContent = popup.title;
          this.conceptBody.textContent = popup.body;
          this.btnConceptNext.textContent = popup.ctaLabel;
          if (popup.formula) {
            this.conceptFormula.textContent = popup.formula;
            this.conceptFormula.classList.remove("hidden");
          } else {
            this.conceptFormula.classList.add("hidden");
          }
          if (popup.tip) {
            this.conceptTip.textContent = popup.tip;
            this.conceptTip.classList.remove("hidden");
          } else {
            this.conceptTip.classList.add("hidden");
          }
          this.conceptVisualWrap.classList.toggle("hidden", popup.visual !== "equivalence");
        }
        if (popup.visual === "equivalence") {
          renderEquivalenceMiniCanvas(this.equivCanvas, st.elapsed);
        }
      } else {
        this.conceptOverlay.classList.add("hidden");
        this.lastRenderedPopupId = "";
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    highestShift: 1,
    tutorialCompleted: false
  };
  var SAVE_KEY = "spacetime_clock_sync_v1";
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 400))]);
    }
    const rawSave = await loadState(SAVE_KEY, DEFAULT_SAVE);
    const saveData = {
      schemaVersion: 1,
      highScore: Number.isFinite(rawSave?.highScore) ? Number(rawSave.highScore) : 0,
      highestShift: Number.isFinite(rawSave?.highestShift) ? Math.max(1, Math.min(5, Number(rawSave.highestShift))) : 1,
      tutorialCompleted: Boolean(rawSave?.tutorialCompleted)
    };
    const audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: "spacetime_clock_sync_muted"
    });
    let audioLoaded = false;
    let audioUnlocked = false;
    const loadAudioPromise = audio.load({
      bgm: "assets/audio/orbital_bgm.mp3",
      tick: "assets/audio/tick.wav",
      ui_click: "assets/audio/ui_click.wav",
      lock: "assets/audio/lock.wav",
      shift_clear: "assets/audio/shift_clear.wav",
      flare_warn: "assets/audio/flare_warn.wav",
      flare_static: "assets/audio/flare_static.wav",
      drift_alert: "assets/audio/drift_alert.wav"
    }).then(() => {
      audioLoaded = true;
      if (audioUnlocked) {
        audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    });
    void loadAudioPromise;
    const ensureAudioUnlocked = () => {
      if (!audioUnlocked) {
        audioUnlocked = true;
        void audio.unlock();
        if (audioLoaded) {
          audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      }
    };
    const playSfx = (sfx) => {
      if (!audioUnlocked || !audioLoaded) return;
      const minGapMs = sfx === "tick" ? 35 : 80;
      const vol = sfx === "tick" ? 0.45 : sfx === "flare_static" ? 0.55 : 0.7;
      audio.playSfx(sfx, { volume: vol, minGapMs });
    };
    const persistSave = (patch) => {
      if (patch.highScore !== void 0) saveData.highScore = Math.max(saveData.highScore, patch.highScore);
      if (patch.highestShift !== void 0) saveData.highestShift = Math.max(saveData.highestShift, patch.highestShift);
      if (patch.tutorialCompleted !== void 0) saveData.tutorialCompleted = patch.tutorialCompleted;
      void saveState(SAVE_KEY, saveData);
    };
    const sim = new Simulation(saveData, {
      onSfx: playSfx,
      onSave: persistSave
    });
    const canvas = document.getElementById("orbital-canvas");
    const renderer = new OrbitalRenderer(canvas);
    const ui = new GameUI(sim, {
      onStartNew: () => {
        playSfx("ui_click");
        sim.startNewGame(0, false);
        ui.update();
      },
      onContinue: () => {
        playSfx("ui_click");
        sim.startNewGame(Math.max(0, saveData.highestShift - 1), true);
        ui.update();
      },
      onRetryShift: () => {
        sim.retryCurrentShift();
        ui.update();
      },
      onBackToTitle: () => {
        playSfx("ui_click");
        sim.state.screen = "title";
        ui.configureTitleSave(saveData.highScore, saveData.highestShift);
        ui.update();
      },
      onToggleMute: () => {
        const muted = audio.toggleMute();
        return muted;
      },
      onUnlockAudio: ensureAudioUnlocked,
      onUiClick: () => playSfx("ui_click")
    });
    ui.setMuteLabel(audio.isMuted());
    ui.configureTitleSave(saveData.highScore, saveData.highestShift);
    const unsubscribeAutoSave = registerAutoSave(
      () => ({ [SAVE_KEY]: { ...saveData, highScore: Math.max(saveData.highScore, sim.state.highScore) } }),
      { intervalMs: 12e3 }
    );
    canvas.addEventListener("pointerdown", (e) => {
      ensureAudioUnlocked();
      if (sim.state.screen !== "playing" || sim.state.activePopupQueue.length > 0) return;
      const hitIdx = renderer.hitTestSatellite(e.clientX, e.clientY, sim);
      if (hitIdx !== -1) {
        sim.selectSatellite(hitIdx);
      }
    });
    window.addEventListener("keydown", (e) => {
      ensureAudioUnlocked();
      if (ui.isGlossaryOpen()) {
        if (e.key === "Escape") {
          ui.setGlossaryOpen(false);
        }
        return;
      }
      if (sim.state.screen === "title") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          sim.startNewGame(0, false);
        }
        return;
      }
      if (sim.state.screen !== "playing") return;
      if (sim.state.activePopupQueue.length > 0) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          sim.dismissCurrentPopup();
        }
        return;
      }
      const step = e.shiftKey ? 5 : 1;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        sim.nudgeSlider(-step);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        sim.nudgeSlider(step);
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        sim.tryManualLock();
      } else if (e.key === "1" || e.key === "2" || e.key === "3") {
        const idx = Number(e.key) - 1;
        sim.selectSatellite(idx);
      }
    });
    let gamepadRepeatTimer = 0;
    const pollGamepad = (dt) => {
      if (sim.state.screen !== "playing" || sim.state.activePopupQueue.length > 0) return;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (!pad) return;
      gamepadRepeatTimer = Math.max(0, gamepadRepeatTimer - dt);
      const axisX = pad.axes[0] ?? 0;
      const dpadLeft = pad.buttons[14]?.pressed;
      const dpadRight = pad.buttons[15]?.pressed;
      if (gamepadRepeatTimer <= 0) {
        if (axisX < -0.35 || dpadLeft) {
          sim.nudgeSlider(-1);
          gamepadRepeatTimer = 0.09;
        } else if (axisX > 0.35 || dpadRight) {
          sim.nudgeSlider(1);
          gamepadRepeatTimer = 0.09;
        }
      }
      if (pad.buttons[0]?.pressed) {
        sim.tryManualLock();
      }
    };
    const onResize = () => renderer.resize();
    window.addEventListener("resize", onResize);
    window.addEventListener("beforeunload", () => {
      unsubscribeAutoSave();
      window.removeEventListener("resize", onResize);
    });
    const handle = {
      get state() {
        const active = sim.getActiveSatellite();
        return {
          screen: sim.state.screen,
          score: sim.state.score,
          lives: sim.state.lives,
          shift: sim.state.shiftNumber,
          integrity: Math.round(sim.state.integrity),
          driftKm: Number(sim.state.activeDriftKm.toFixed(2)),
          lockedCount: sim.state.lockedCount,
          totalSatellites: sim.state.totalSatellites,
          flareActive: sim.state.flareActive,
          tutorialStep: sim.state.tutorialStep,
          activeSatOffset: active ? active.sliderUs : 0,
          activeSatTarget: active ? sim.getTargetUs(active) : 0,
          player: {
            x: active ? Math.round(active.screenX) : 0,
            y: active ? Math.round(active.screenY) : 0,
            offset: active ? active.sliderUs : 0
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          sim.step(dt);
        }
        renderer.render(sim);
        ui.update();
      },
      pause() {
        sim.state.paused = true;
      },
      resume() {
        sim.state.paused = false;
      },
      setOffset(val) {
        sim.setActiveSlider(val, false);
        ui.update();
      },
      triggerFlare() {
        sim.triggerSolarFlare();
        renderer.render(sim);
        ui.update();
      },
      dismissPopups() {
        sim.dismissAllPopups();
        ui.update();
      }
    };
    window.game = handle;
    let lastTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      pollGamepad(dt);
      sim.step(dt);
      renderer.render(sim);
      ui.update();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvc2hpZnRzLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB0eXBlIHsgU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5pbXBvcnQgdHlwZSB7IFNhdGVsbGl0ZVN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTdGFyIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgdHdpbmtsZU9mZnNldDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgT3JiaXRhbFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHN0YXJzOiBTdGFyW10gPSBbXTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgY2VudGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSBjZW50ZXJZID0gMzIwO1xuICBwcml2YXRlIG1heE9yYml0UiA9IDIyMDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignMkQgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuZ2VuZXJhdGVTdGFycygpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGdlbmVyYXRlU3RhcnMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFycyA9IFtdO1xuICAgIGxldCBzZWVkID0gMTMzNztcbiAgICBjb25zdCByYW5kID0gKCkgPT4ge1xuICAgICAgc2VlZCA9IChzZWVkICogMTY4MDcpICUgMjE0NzQ4MzY0NztcbiAgICAgIHJldHVybiAoc2VlZCAtIDEpIC8gMjE0NzQ4MzY0NjtcbiAgICB9O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgOTU7IGkrKykge1xuICAgICAgdGhpcy5zdGFycy5wdXNoKHtcbiAgICAgICAgeDogcmFuZCgpLFxuICAgICAgICB5OiByYW5kKCksXG4gICAgICAgIHI6IDAuNyArIHJhbmQoKSAqIDEuNSxcbiAgICAgICAgYWxwaGE6IDAuMiArIHJhbmQoKSAqIDAuNjUsXG4gICAgICAgIHR3aW5rbGVPZmZzZXQ6IHJhbmQoKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgcmVjdC53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgzMDAsIHJlY3QuaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuXG4gICAgLy8gUG9zaXRpb24gb3JiaXRhbCBjZW50ZXIgc28gaXQgc3RheXMgY2xlYXIgb2YgdG9wIEhVRCAmIGJvdHRvbSBzbGlkZXIgZGVja1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSB0aGlzLmhlaWdodCA+IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaXNDb21wYWN0TGFuZHNjYXBlID0gdGhpcy5oZWlnaHQgPCA0NjA7XG4gICAgY29uc3QgdG9wUmVzZXJ2ZSA9IGlzQ29tcGFjdExhbmRzY2FwZSA/IDUyIDogNzY7XG4gICAgY29uc3QgYm90dG9tUmVzZXJ2ZSA9IGlzQ29tcGFjdExhbmRzY2FwZSA/IDExNCA6IGlzUG9ydHJhaXQgPyAxODUgOiAxNjU7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTYwLCB0aGlzLmhlaWdodCAtIHRvcFJlc2VydmUgLSBib3R0b21SZXNlcnZlKTtcbiAgICBjb25zdCByaWdodFJlc2VydmUgPSAhaXNQb3J0cmFpdCAmJiB0aGlzLndpZHRoID4gNzYwID8gMjUwIDogMjA7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjIwLCB0aGlzLndpZHRoIC0gcmlnaHRSZXNlcnZlIC0gMjQpO1xuXG4gICAgdGhpcy5jZW50ZXJYID0gaXNQb3J0cmFpdCA/IHRoaXMud2lkdGggKiAwLjUgOiBNYXRoLm1pbih0aGlzLndpZHRoICogMC40NCwgMjQgKyBhdmFpbFcgKiAwLjUpO1xuICAgIHRoaXMuY2VudGVyWSA9IHRvcFJlc2VydmUgKyBhdmFpbEggKiAwLjU7XG4gICAgdGhpcy5tYXhPcmJpdFIgPSBNYXRoLm1heCg3NiwgTWF0aC5taW4oYXZhaWxXICogMC40NCwgYXZhaWxIICogMC40NiwgMjUwKSk7XG4gIH1cblxuICBwdWJsaWMgaGl0VGVzdFNhdGVsbGl0ZShjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlciwgc2ltOiBTaW11bGF0aW9uKTogbnVtYmVyIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgeCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgeSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBsZXQgYmVzdElkeCA9IC0xO1xuICAgIGxldCBiZXN0RGlzdCA9IDQyO1xuICAgIHNpbS5zdGF0ZS5zYXRlbGxpdGVzLmZvckVhY2goKHNhdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdCh4IC0gc2F0LnNjcmVlblgsIHkgLSBzYXQuc2NyZWVuWSk7XG4gICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgYmVzdElkeCA9IGlkeDtcbiAgICAgIH1cbiAgICB9KTtcbiAgICByZXR1cm4gYmVzdElkeDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc2ltOiBTaW11bGF0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3Qgc3QgPSBzaW0uc3RhdGU7XG4gICAgY29uc3QgdCA9IHN0LmVsYXBzZWQ7XG5cbiAgICAvLyAxLiBEZWVwIHNwYWNlIGJhY2tncm91bmRcbiAgICBjb25zdCBiZ0dyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLmNlbnRlclgsXG4gICAgICB0aGlzLmNlbnRlclksXG4gICAgICB0aGlzLm1heE9yYml0UiAqIDAuMSxcbiAgICAgIHRoaXMuY2VudGVyWCxcbiAgICAgIHRoaXMuY2VudGVyWSxcbiAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuODUsXG4gICAgKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDAsICcjMGQxZDNhJyk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLjQ1LCAnIzA3MTAyMicpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNDA4MTInKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyAyLiBUd2lua2xpbmcgc3RhcnNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zdGFycykge1xuICAgICAgY29uc3QgdHcgPSAwLjYgKyAwLjQgKiBNYXRoLnNpbih0ICogMS44ICsgcy50d2lua2xlT2Zmc2V0KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxODYsIDIyNiwgMjU1LCAkeyhzLmFscGhhICogdHcpLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCAqIHRoaXMud2lkdGgsIHMueSAqIHRoaXMuaGVpZ2h0LCBzLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gMy4gQ3VydmVkIFNwYWNldGltZSBHcmlkICh3YXJwZWQgdG93YXJkIEVhcnRoJ3MgbWFzcylcbiAgICB0aGlzLmRyYXdDdXJ2ZWRTcGFjZXRpbWVHcmlkKGN0eCwgdCwgc3QuZmxhcmVJbnRlbnNpdHkpO1xuXG4gICAgLy8gNC4gU29sYXIgZmxhcmUgY29yb25hbCB3YXZlIChiZWhpbmQgb3JiaXRzLCBmcm9tIHRvcC1sZWZ0KVxuICAgIGlmIChzdC5mbGFyZUludGVuc2l0eSA+IDAuMDIgfHwgc3QuZmxhcmVXYXJuaW5nKSB7XG4gICAgICB0aGlzLmRyYXdTb2xhckZsYXJlV2F2ZShjdHgsIHQsIHN0LmZsYXJlSW50ZW5zaXR5LCBzdC5mbGFyZVdhcm5pbmcpO1xuICAgIH1cblxuICAgIC8vIDUuIE9yYml0IHBhdGhzXG4gICAgY29uc3QgZWFydGhSID0gTWF0aC5tYXgoMjYsIE1hdGgubWluKDUyLCB0aGlzLm1heE9yYml0UiAqIDAuMjIpKTtcbiAgICBzdC5zYXRlbGxpdGVzLmZvckVhY2goKHNhdCwgaWR4KSA9PiB7XG4gICAgICB0aGlzLmRyYXdPcmJpdFBhdGgoY3R4LCBzYXQsIGlkeCA9PT0gc3QuYWN0aXZlU2F0SW5kZXgsIHN0LmZsYXJlSW50ZW5zaXR5KTtcbiAgICB9KTtcblxuICAgIC8vIDYuIFNpZ25hbCBiZWFtcyBmcm9tIHNhdGVsbGl0ZXMgdG8gRWFydGhcbiAgICBzdC5zYXRlbGxpdGVzLmZvckVhY2goKHNhdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCByID0gdGhpcy5tYXhPcmJpdFIgKiBzYXQub3JiaXRSYWRpdXNOb3JtO1xuICAgICAgc2F0LnNjcmVlblggPSB0aGlzLmNlbnRlclggKyBNYXRoLmNvcyhzYXQuYW5nbGUpICogcjtcbiAgICAgIHNhdC5zY3JlZW5ZID0gdGhpcy5jZW50ZXJZICsgTWF0aC5zaW4oc2F0LmFuZ2xlKSAqIHIgKiAwLjg4O1xuICAgICAgdGhpcy5kcmF3U2lnbmFsQmVhbShjdHgsIHNhdCwgaWR4ID09PSBzdC5hY3RpdmVTYXRJbmRleCwgc2ltLCB0KTtcbiAgICB9KTtcblxuICAgIC8vIDcuIEVhcnRoICYgR2xvYmFsIE5hdiBsaXZlIGRyaWZ0IHJpbmdcbiAgICB0aGlzLmRyYXdFYXJ0aChjdHgsIGVhcnRoUiwgdCwgc3QuYWN0aXZlRHJpZnRLbSwgc3QubG9ja2VkQ291bnQgPT09IHN0LnRvdGFsU2F0ZWxsaXRlcyAmJiBzdC5zY3JlZW4gPT09ICdwbGF5aW5nJyk7XG5cbiAgICAvLyA4LiBTYXRlbGxpdGVzICYgb3JiaXRhbCBhdG9taWMgY2xvY2sgZGlhbHNcbiAgICBzdC5zYXRlbGxpdGVzLmZvckVhY2goKHNhdCwgaWR4KSA9PiB7XG4gICAgICB0aGlzLmRyYXdTYXRlbGxpdGUoY3R4LCBzYXQsIGlkeCA9PT0gc3QuYWN0aXZlU2F0SW5kZXgsIHNpbSwgdCk7XG4gICAgfSk7XG5cbiAgICAvLyA5LiBGbGlja2VyaW5nIGhvcml6b250YWwgQ1JUIHNjYW5saW5lcyAmIHN0YXRpYyBpbnRlcmZlcmVuY2UgYmFyc1xuICAgIHRoaXMuZHJhd0NydFNjYW5saW5lcyhjdHgsIHQsIHN0LnNjYW5saW5lSW50ZW5zaXR5LCBzdC5mbGFyZUludGVuc2l0eSk7XG4gIH1cblxuICBwcml2YXRlIHdhcnBQb2ludCh4OiBudW1iZXIsIHk6IG51bWJlciwgd2VsbFN0cmVuZ3RoOiBudW1iZXIpOiBbbnVtYmVyLCBudW1iZXJdIHtcbiAgICBjb25zdCBkeCA9IHggLSB0aGlzLmNlbnRlclg7XG4gICAgY29uc3QgZHkgPSB5IC0gdGhpcy5jZW50ZXJZO1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgaWYgKGRpc3QgPCAxKSByZXR1cm4gW3gsIHldO1xuICAgIGNvbnN0IHB1bGwgPSAod2VsbFN0cmVuZ3RoICogMjYwMCkgLyAoZGlzdCAqIGRpc3QgKyA0MjAwKTtcbiAgICBjb25zdCBjbGFtcGVkUHVsbCA9IE1hdGgubWluKDAuNDYsIHB1bGwpO1xuICAgIHJldHVybiBbeCAtIGR4ICogY2xhbXBlZFB1bGwsIHkgLSBkeSAqIGNsYW1wZWRQdWxsXTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0N1cnZlZFNwYWNldGltZUdyaWQoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHQ6IG51bWJlciwgZmxhcmVJbnRlbnNpdHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNwYWNpbmcgPSBNYXRoLm1heCg0MCwgTWF0aC5taW4oNTgsIE1hdGgucm91bmQodGhpcy53aWR0aCAvIDIyKSkpO1xuICAgIGNvbnN0IHdlbGxTdHJlbmd0aCA9IDEuMCArIDAuMDYgKiBNYXRoLnNpbih0ICogMS4yKTtcbiAgICBjb25zdCBncmlkQWxwaGEgPSAwLjE0ICsgZmxhcmVJbnRlbnNpdHkgKiAwLjA4O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGZsYXJlSW50ZW5zaXR5ID4gMC4yXG4gICAgICA/IGByZ2JhKDI1NSwgMTc5LCA3MSwgJHtncmlkQWxwaGEudG9GaXhlZCgzKX0pYFxuICAgICAgOiBgcmdiYSg1NiwgMjMyLCAyNTUsICR7Z3JpZEFscGhhLnRvRml4ZWQoMyl9KWA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG5cbiAgICAvLyBWZXJ0aWNhbCB3YXJwZWQgbGluZXNcbiAgICBmb3IgKGxldCBneCA9ICh0aGlzLmNlbnRlclggJSBzcGFjaW5nKSAtIHNwYWNpbmc7IGd4IDw9IHRoaXMud2lkdGggKyBzcGFjaW5nOyBneCArPSBzcGFjaW5nKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBneSA9IDA7IGd5IDw9IHRoaXMuaGVpZ2h0OyBneSArPSAxOCkge1xuICAgICAgICBjb25zdCBbd3gsIHd5XSA9IHRoaXMud2FycFBvaW50KGd4LCBneSwgd2VsbFN0cmVuZ3RoKTtcbiAgICAgICAgaWYgKGd5ID09PSAwKSBjdHgubW92ZVRvKHd4LCB3eSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyh3eCwgd3kpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEhvcml6b250YWwgd2FycGVkIGxpbmVzXG4gICAgZm9yIChsZXQgZ3kgPSAodGhpcy5jZW50ZXJZICUgc3BhY2luZykgLSBzcGFjaW5nOyBneSA8PSB0aGlzLmhlaWdodCArIHNwYWNpbmc7IGd5ICs9IHNwYWNpbmcpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPD0gdGhpcy53aWR0aDsgZ3ggKz0gMTgpIHtcbiAgICAgICAgY29uc3QgW3d4LCB3eV0gPSB0aGlzLndhcnBQb2ludChneCwgZ3ksIHdlbGxTdHJlbmd0aCk7XG4gICAgICAgIGlmIChneCA9PT0gMCkgY3R4Lm1vdmVUbyh3eCwgd3kpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8od3gsIHd5KTtcbiAgICAgIH1cbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgY29uY2VudHJpYyBncmF2aXR5IHdlbGwgY29udG91ciByaW5nc1xuICAgIGNvbnN0IHB1bHNlID0gKHQgKiAwLjM1KSAlIDE7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSAocHVsc2UgKyBpIC8gMykgJSAxO1xuICAgICAgY29uc3QgciA9IHRoaXMubWF4T3JiaXRSICogKDAuMjggKyBwICogMC43OCk7XG4gICAgICBjb25zdCBhID0gKDEgLSBwKSAqIDAuMTE7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSg1NiwgMjMyLCAyNTUsICR7YS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmVsbGlwc2UodGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHIsIHIgKiAwLjg4LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U29sYXJGbGFyZVdhdmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdDogbnVtYmVyLFxuICAgIGludGVuc2l0eTogbnVtYmVyLFxuICAgIHdhcm5pbmc6IGJvb2xlYW4sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoaW50ZW5zaXR5ICogMC4zNCwgd2FybmluZyA/IDAuMTIgKyAwLjA4ICogTWF0aC5zaW4odCAqIDEwKSA6IDApO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMCwgMCwgMTAsIDAsIDAsIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuOTUpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI1NSwgMTY4LCA0MiwgJHsoYWxwaGEgKiAxLjQpLnRvRml4ZWQoMyl9KWApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNCwgYHJnYmEoMjU1LCA5MiwgNTgsICR7KGFscGhhICogMC42NSkudG9GaXhlZCgzKX0pYCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LCA3OSwgMTA5LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBTd2VlcGluZyBjb3JvbmFsIHNob2NrIGFyY3NcbiAgICBpZiAoaW50ZW5zaXR5ID4gMC4wNSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMTk4LCA4OCwgJHsoaW50ZW5zaXR5ICogMC40NSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgICAgY29uc3Qgd2F2ZVIgPSAoKHQgKiAyODAgKyBpICogMjYwKSAlICh0aGlzLndpZHRoICogMS4yNSkpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoMCwgMCwgd2F2ZVIsIDAsIE1hdGguUEkgKiAwLjU1KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdPcmJpdFBhdGgoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc2F0OiBTYXRlbGxpdGVTdGF0ZSxcbiAgICBpc0FjdGl2ZTogYm9vbGVhbixcbiAgICBmbGFyZUludGVuc2l0eTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCByID0gdGhpcy5tYXhPcmJpdFIgKiBzYXQub3JiaXRSYWRpdXNOb3JtO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5lbGxpcHNlKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCByLCByICogMC44OCwgMCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGlmIChzYXQubG9ja2VkKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1MiwgMjQ1LCAxNjAsIDAuNDIpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc0FjdGl2ZSA/IDIuMiA6IDEuNTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgfSBlbHNlIGlmIChpc0FjdGl2ZSkge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gZmxhcmVJbnRlbnNpdHkgPiAwLjI1ID8gJ3JnYmEoMjU1LCAxNzksIDcxLCAwLjcyKScgOiAncmdiYSg1NiwgMjMyLCAyNTUsIDAuNjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs4LCA2XSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMTc4LCAyMjQsIDAuMjYpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDZdKTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTaWduYWxCZWFtKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHNhdDogU2F0ZWxsaXRlU3RhdGUsXG4gICAgaXNBY3RpdmU6IGJvb2xlYW4sXG4gICAgc2ltOiBTaW11bGF0aW9uLFxuICAgIHQ6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZXJyID0gc2ltLmdldEVycm9yVXMoc2F0KTtcbiAgICBjb25zdCBzaGlmdCA9IHNpbS5nZXRDdXJyZW50U2hpZnQoKTtcbiAgICBjb25zdCBpblRvbCA9IGVyciA8PSBzaGlmdC50b2xlcmFuY2VVcztcbiAgICBjb25zdCBjb2xvciA9IHNhdC5sb2NrZWRcbiAgICAgID8gJzUyLCAyNDUsIDE2MCdcbiAgICAgIDogaW5Ub2xcbiAgICAgICAgPyAnMTIwLCAyNTUsIDE5NSdcbiAgICAgICAgOiBzaW0uc3RhdGUuZmxhcmVBY3RpdmVcbiAgICAgICAgICA/ICcyNTUsIDE0OCwgNjYnXG4gICAgICAgICAgOiAnNTYsIDIzMiwgMjU1JztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoJHtjb2xvcn0sICR7aXNBY3RpdmUgPyAwLjU1IDogMC4yMn0pYDtcbiAgICBjdHgubGluZVdpZHRoID0gaXNBY3RpdmUgPyAyIDogMS4yO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNl0pO1xuICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC10ICogNDg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oc2F0LnNjcmVlblgsIHNhdC5zY3JlZW5ZKTtcbiAgICBjdHgubGluZVRvKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0VhcnRoKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHI6IG51bWJlcixcbiAgICB0OiBudW1iZXIsXG4gICAgZHJpZnRLbTogbnVtYmVyLFxuICAgIGFsbExvY2tlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBPdXRlciBhdG1vc3BoZXJlIGhhbG9cbiAgICBjb25zdCBoYWxvID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCByICogMC44NSwgdGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHIgKiAxLjYpO1xuICAgIGhhbG8uYWRkQ29sb3JTdG9wKDAsIGFsbExvY2tlZCA/ICdyZ2JhKDUyLCAyNDUsIDE2MCwgMC4zNCknIDogJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjM0KScpO1xuICAgIGhhbG8uYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LCAyMzIsIDI1NSwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gaGFsbztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgciAqIDEuNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBFYXJ0aCBib2R5XG4gICAgY29uc3QgYm9keUdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLmNlbnRlclggLSByICogMC4zLFxuICAgICAgdGhpcy5jZW50ZXJZIC0gciAqIDAuMyxcbiAgICAgIHIgKiAwLjEsXG4gICAgICB0aGlzLmNlbnRlclgsXG4gICAgICB0aGlzLmNlbnRlclksXG4gICAgICByLFxuICAgICk7XG4gICAgYm9keUdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMmE4Y2ZmJyk7XG4gICAgYm9keUdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICcjMTI0Yzk0Jyk7XG4gICAgYm9keUdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDgyMTQ3Jyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJvZHlHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENsaXAgc3R5bGl6ZWQgY29udGluZW50cyAmIHJvdGF0aW5nIG1lcmlkaWFuc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmModGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclksIHIgLSAxLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIGNvbnN0IHJvdCA9ICh0ICogMC4xNCkgJSAoTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg2NCwgMjE0LCAxNTIsIDAuNDIpJztcbiAgICBjb25zdCBwYXRjaGVzID0gW1xuICAgICAgeyBveDogTWF0aC5zaW4ocm90KSAqIHIgKiAwLjU1LCBveTogLXIgKiAwLjI1LCByeDogciAqIDAuMzQsIHJ5OiByICogMC4yMiB9LFxuICAgICAgeyBveDogTWF0aC5zaW4ocm90ICsgMi4xKSAqIHIgKiAwLjY1LCBveTogciAqIDAuMiwgcng6IHIgKiAwLjI4LCByeTogciAqIDAuMjQgfSxcbiAgICAgIHsgb3g6IE1hdGguc2luKHJvdCArIDQuMCkgKiByICogMC42LCBveTogLXIgKiAwLjA1LCByeDogciAqIDAuMjIsIHJ5OiByICogMC4zMiB9LFxuICAgIF07XG4gICAgZm9yIChjb25zdCBwIG9mIHBhdGNoZXMpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5lbGxpcHNlKHRoaXMuY2VudGVyWCArIHAub3gsIHRoaXMuY2VudGVyWSArIHAub3ksIHAucngsIHAucnksIDAuMywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBDcmlzcCBsYXQvbG9uIHZlY3RvciBhcmNzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTM4LCAyMjQsIDI1NSwgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgciAqIDAuOTYsIHIgKiAwLjM2LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguZWxsaXBzZSh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgciAqIDAuNDIsIHIgKiAwLjk2LCAwLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDcmlzcCByaW0gb3V0bGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGFsbExvY2tlZCA/ICcjMzRmNWEwJyA6ICcjNTJlNGZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHRoaXMuY2VudGVyWCwgdGhpcy5jZW50ZXJZLCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gR2xvYmFsIE5hdiBsaXZlIGdyb3VuZCBkcmlmdCByaW5nIGFyb3VuZCBFYXJ0aCBjZW50ZXJcbiAgICBjb25zdCBub3JtRHJpZnQgPSBNYXRoLm1pbigxLCBkcmlmdEttIC8gMTIpO1xuICAgIGNvbnN0IGRyaWZ0UmluZ1IgPSA1ICsgbm9ybURyaWZ0ICogKHIgKiAwLjc4KTtcbiAgICBjb25zdCByaW5nQ29sb3IgPSBkcmlmdEttIDwgMC4zNSA/ICcjMzRmNWEwJyA6IGRyaWZ0S20gPCAyLjAgPyAnI2ZmYjM0NycgOiAnI2ZmNGY2ZCc7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSByaW5nQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSwgZHJpZnRSaW5nUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENlbnRlciBjcm9zc2hhaXIgcGluXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8odGhpcy5jZW50ZXJYIC0gNiwgdGhpcy5jZW50ZXJZKTtcbiAgICBjdHgubGluZVRvKHRoaXMuY2VudGVyWCArIDYsIHRoaXMuY2VudGVyWSk7XG4gICAgY3R4Lm1vdmVUbyh0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSAtIDYpO1xuICAgIGN0eC5saW5lVG8odGhpcy5jZW50ZXJYLCB0aGlzLmNlbnRlclkgKyA2KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBFYXJ0aCBsYWJlbFxuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMDIsIDIzNiwgMjU1LCAwLjg1KSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnRUFSVEggXHUyMDIyIDFnIFdFTEwnLCB0aGlzLmNlbnRlclgsIHRoaXMuY2VudGVyWSArIHIgKyAxNSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NhdGVsbGl0ZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzYXQ6IFNhdGVsbGl0ZVN0YXRlLFxuICAgIGlzQWN0aXZlOiBib29sZWFuLFxuICAgIHNpbTogU2ltdWxhdGlvbixcbiAgICB0OiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHggPSBzYXQuc2NyZWVuWDtcbiAgICBjb25zdCB5ID0gc2F0LnNjcmVlblk7XG4gICAgY29uc3QgZXJyID0gc2ltLmdldEVycm9yVXMoc2F0KTtcbiAgICBjb25zdCBzaGlmdCA9IHNpbS5nZXRDdXJyZW50U2hpZnQoKTtcbiAgICBjb25zdCBpblRvbCA9IGVyciA8PSBzaGlmdC50b2xlcmFuY2VVcztcblxuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBBY3RpdmUgc2VsZWN0aW9uIGhhbG9cbiAgICBpZiAoaXNBY3RpdmUpIHtcbiAgICAgIGNvbnN0IHB1bHNlUiA9IDI0ICsgTWF0aC5zaW4odCAqIDUpICogMi41O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gc2F0LmxvY2tlZCA/ICdyZ2JhKDUyLCAyNDUsIDE2MCwgMC44NSknIDogJ3JnYmEoNTYsIDIzMiwgMjU1LCAwLjg1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyh4LCB5LCBwdWxzZVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBMb2NrIGNoYXJnZSBwcm9ncmVzcyByaW5nXG4gICAgaWYgKHNhdC5sb2NrQ2hhcmdlID4gMCAmJiAhc2F0LmxvY2tlZCkge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzNGY1YTAnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgMjAsIC1NYXRoLlBJIC8gMiwgLU1hdGguUEkgLyAyICsgc2F0LmxvY2tDaGFyZ2UgKiBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gUm90YXRlIHNhdGVsbGl0ZSB0byBmYWNlIEVhcnRoXG4gICAgY29uc3QgYWltQW5nbGUgPSBNYXRoLmF0YW4yKHRoaXMuY2VudGVyWSAtIHksIHRoaXMuY2VudGVyWCAtIHgpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSh4LCB5KTtcbiAgICBjdHgucm90YXRlKGFpbUFuZ2xlKTtcblxuICAgIC8vIFNvbGFyIHBhbmVscyAodHdpbiB3aW5ncylcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxYjhjZTgnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjOGNlOGZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIGN0eC5maWxsUmVjdCgtNSwgLTIxLCAxMCwgMTIpO1xuICAgIGN0eC5zdHJva2VSZWN0KC01LCAtMjEsIDEwLCAxMik7XG4gICAgY3R4LmZpbGxSZWN0KC01LCA5LCAxMCwgMTIpO1xuICAgIGN0eC5zdHJva2VSZWN0KC01LCA5LCAxMCwgMTIpO1xuXG4gICAgLy8gU2F0ZWxsaXRlIGJ1cyAoZ29sZCB0aGVybWFsIGZvaWwpXG4gICAgY3R4LmZpbGxTdHlsZSA9IHNhdC5sb2NrZWQgPyAnIzM0ZjVhMCcgOiAnI2ZmYjg0ZCc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmYzZDYnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LmZpbGxSZWN0KC03LCAtNywgMTQsIDE0KTtcbiAgICBjdHguc3Ryb2tlUmVjdCgtNywgLTcsIDE0LCAxNCk7XG5cbiAgICAvLyBQYXJhYm9saWMgZGlzaCBwb2ludGluZyB0b3dhcmQgRWFydGggKCtYKVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZTBmN2ZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKDksIDAsIDUsIE1hdGguUEkgKiAwLjYsIE1hdGguUEkgKiAxLjQpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRmxvYXRpbmcgT3JiaXRhbCBBdG9taWMgQ2xvY2sgRGlhbCBiZXNpZGUgc2F0ZWxsaXRlXG4gICAgY29uc3QgY2xvY2tPZmZzZXRYID0geCA+PSB0aGlzLmNlbnRlclggPyAzNCA6IC0zNDtcbiAgICBjb25zdCBjbG9ja1ggPSBNYXRoLm1heCgyOCwgTWF0aC5taW4odGhpcy53aWR0aCAtIDI4LCB4ICsgY2xvY2tPZmZzZXRYKSk7XG4gICAgY29uc3QgY2xvY2tZID0gTWF0aC5tYXgoNzYsIE1hdGgubWluKHRoaXMuaGVpZ2h0IC0gMTM1LCB5IC0gMjApKTtcbiAgICBjb25zdCBjbG9ja1IgPSAxMztcblxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg2LCAxNSwgMzIsIDAuOSknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHNhdC5sb2NrZWQgPyAnIzM0ZjVhMCcgOiBpblRvbCA/ICcjOGZmZmUwJyA6IHNpbS5zdGF0ZS5mbGFyZUFjdGl2ZSA/ICcjZmY5OTQ0JyA6ICcjMzhlOGZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGNsb2NrWCwgY2xvY2tZLCBjbG9ja1IsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEVhcnRoIHJlZmVyZW5jZSBjbG9jayBoYW5kICh3aGl0ZSwgc2hvcnRlcilcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjbG9ja1gsIGNsb2NrWSk7XG4gICAgY3R4LmxpbmVUbyhcbiAgICAgIGNsb2NrWCArIE1hdGguY29zKHNhdC5lYXJ0aFBoYXNlIC0gTWF0aC5QSSAvIDIpICogKGNsb2NrUiAtIDUpLFxuICAgICAgY2xvY2tZICsgTWF0aC5zaW4oc2F0LmVhcnRoUGhhc2UgLSBNYXRoLlBJIC8gMikgKiAoY2xvY2tSIC0gNSksXG4gICAgKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBTYXRlbGxpdGUgYXRvbWljIGNsb2NrIGhhbmQgKGNvbG9yZWQsIGxvbmdlcilcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzYXQubG9ja2VkID8gJyMzNGY1YTAnIDogJyNmZmIzNDcnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY2xvY2tYLCBjbG9ja1kpO1xuICAgIGN0eC5saW5lVG8oXG4gICAgICBjbG9ja1ggKyBNYXRoLmNvcyhzYXQuY2xvY2tQaGFzZSAtIE1hdGguUEkgLyAyKSAqIChjbG9ja1IgLSAyLjUpLFxuICAgICAgY2xvY2tZICsgTWF0aC5zaW4oc2F0LmNsb2NrUGhhc2UgLSBNYXRoLlBJIC8gMikgKiAoY2xvY2tSIC0gMi41KSxcbiAgICApO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNhdGVsbGl0ZSBiYWRnZSBsYWJlbFxuICAgIGNvbnN0IGJhZGdlVGV4dCA9IHNhdC5sb2NrZWQgPyBgJHtzYXQubGFiZWx9IExPQ0tgIDogc2F0LmxhYmVsO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjb25zdCB0ZXh0VyA9IGN0eC5tZWFzdXJlVGV4dChiYWRnZVRleHQpLndpZHRoICsgMTA7XG4gICAgY29uc3QgYmFkZ2VZID0gY2xvY2tZICsgY2xvY2tSICsgMTQ7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDYsIDE1LCAzMiwgMC44NSknO1xuICAgIGN0eC5maWxsUmVjdChjbG9ja1ggLSB0ZXh0VyAvIDIsIGJhZGdlWSAtIDEwLCB0ZXh0VywgMTQpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzYXQubG9ja2VkID8gJyMzNGY1YTAnIDogaXNBY3RpdmUgPyAnIzM4ZThmZicgOiAnI2I3ZDZmMic7XG4gICAgY3R4LmZpbGxUZXh0KGJhZGdlVGV4dCwgY2xvY2tYLCBiYWRnZVkpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NydFNjYW5saW5lcyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB0OiBudW1iZXIsXG4gICAgc2NhbmxpbmVJbnRlbnNpdHk6IG51bWJlcixcbiAgICBmbGFyZUludGVuc2l0eTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIEJhc2UgaG9yaXpvbnRhbCBDUlQgc2NhbmxpbmVzXG4gICAgY29uc3QgbGluZUFscGhhID0gTWF0aC5taW4oMC40MiwgMC4wNTUgKyBzY2FubGluZUludGVuc2l0eSAqIDAuMjgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgwLCA2LCAxNiwgJHtsaW5lQWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICBjb25zdCBzdGVwID0gZmxhcmVJbnRlbnNpdHkgPiAwLjIgPyAzIDogNDtcbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCB5LCB0aGlzLndpZHRoLCBmbGFyZUludGVuc2l0eSA+IDAuMiA/IDEuNSA6IDEpO1xuICAgIH1cblxuICAgIC8vIEZsaWNrZXJpbmcgaG9yaXpvbnRhbCBDUlQgaW50ZXJmZXJlbmNlIGJhcnMgZHVyaW5nIHNvbGFyIGZsYXJlc1xuICAgIGlmIChmbGFyZUludGVuc2l0eSA+IDAuMDgpIHtcbiAgICAgIGNvbnN0IGZsaWNrZXIgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHQgKiA1Myk7XG4gICAgICBjb25zdCBiYXJDb3VudCA9IE1hdGguZmxvb3IoNiArIGZsYXJlSW50ZW5zaXR5ICogMTQpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBiYXJDb3VudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGhhc2ggPSBNYXRoLnNpbih0ICogMjcuMyArIGkgKiAxOS4zMSkgKiA0Mzc1OC41NDUzO1xuICAgICAgICBjb25zdCBmcmFjID0gaGFzaCAtIE1hdGguZmxvb3IoaGFzaCk7XG4gICAgICAgIGNvbnN0IGJ5ID0gZnJhYyAqIHRoaXMuaGVpZ2h0O1xuICAgICAgICBjb25zdCBiaCA9IDIgKyAoaSAlIDQpICogMztcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgICAgaSAlIDIgPT09IDBcbiAgICAgICAgICAgID8gYHJnYmEoMjU1LCAxODYsIDczLCAkeyhmbGFyZUludGVuc2l0eSAqIDAuMzQgKiBmbGlja2VyKS50b0ZpeGVkKDMpfSlgXG4gICAgICAgICAgICA6IGByZ2JhKDU2LCAyMzIsIDI1NSwgJHsoZmxhcmVJbnRlbnNpdHkgKiAwLjI2ICogZmxpY2tlcikudG9GaXhlZCgzKX0pYDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIGJ5LCB0aGlzLndpZHRoLCBiaCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJvbGxpbmcgQ1JUIHN5bmMgYmFyXG4gICAgICBjb25zdCByb2xsWSA9ICgodCAqIDIxMCkgJSAodGhpcy5oZWlnaHQgKyA2NCkpIC0gMzI7XG4gICAgICBjb25zdCByb2xsR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCByb2xsWSAtIDI2LCAwLCByb2xsWSArIDI2KTtcbiAgICAgIHJvbGxHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDE1MCwgNTAsIDApJyk7XG4gICAgICByb2xsR3JhZC5hZGRDb2xvclN0b3AoMC41LCBgcmdiYSgyNTUsIDE3OSwgNzEsICR7KGZsYXJlSW50ZW5zaXR5ICogMC4zMikudG9GaXhlZCgzKX0pYCk7XG4gICAgICByb2xsR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LCAxNTAsIDUwLCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHJvbGxHcmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIHJvbGxZIC0gMjYsIHRoaXMud2lkdGgsIDUyKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlbmRlcnMgdGhlIGFuaW1hdGVkIEVxdWl2YWxlbmNlIFByaW5jaXBsZSBtaW5pLWRpYWdyYW0gaW5zaWRlIFR1dG9yaWFsIFN0ZXAgMTpcbiAqIExlZnQ6IFdpbmRvd2xlc3Mgcm9ja2V0IGFjY2VsZXJhdGluZyB1cHdhcmQgYXQgMWcuXG4gKiBSaWdodDogUm9vbSBzdGFuZGluZyBvbiBFYXJ0aCdzIHN1cmZhY2UgYXQgMWcuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJFcXVpdmFsZW5jZU1pbmlDYW52YXMoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgdDogbnVtYmVyKTogdm9pZCB7XG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICBpZiAoIWN0eCkgcmV0dXJuO1xuICBjb25zdCB3ID0gY2FudmFzLndpZHRoO1xuICBjb25zdCBoID0gY2FudmFzLmhlaWdodDtcblxuICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuICBjdHguZmlsbFN0eWxlID0gJyMwNzExMjQnO1xuICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgY29uc3QgaGFsZiA9IHcgLyAyO1xuICAvLyBEaXZpZGVyXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAyMzIsIDI1NSwgMC4yOCknO1xuICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKGhhbGYsIDEwKTtcbiAgY3R4LmxpbmVUbyhoYWxmLCBoIC0gMTApO1xuICBjdHguc3Ryb2tlKCk7XG4gIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgLy8gRHJvcCBjeWNsZSAoMCB0byAxKVxuICBjb25zdCBkcm9wUGhhc2UgPSAodCAqIDAuNjUpICUgMTtcbiAgY29uc3QgZmFsbFkgPSBkcm9wUGhhc2UgKiBkcm9wUGhhc2U7IC8vIHF1YWRyYXRpYyAxZyBhY2NlbGVyYXRpb24hXG5cbiAgLy8gTGVmdDogQWNjZWxlcmF0aW5nIFJvY2tldCAoMWcgdXApXG4gIGNvbnN0IHJ4ID0gaGFsZiAqIDAuNTtcbiAgY29uc3QgYm94VyA9IDYyO1xuICBjb25zdCBib3hIID0gNzQ7XG4gIGNvbnN0IGJveFRvcCA9IDI0O1xuICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM4ZThmZic7XG4gIGN0eC5saW5lV2lkdGggPSAyO1xuICBjdHguc3Ryb2tlUmVjdChyeCAtIGJveFcgLyAyLCBib3hUb3AsIGJveFcsIGJveEgpO1xuICAvLyBSb2NrZXQgbm9zZSBjb25lXG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4Lm1vdmVUbyhyeCAtIGJveFcgLyAyLCBib3hUb3ApO1xuICBjdHgubGluZVRvKHJ4LCBib3hUb3AgLSAxNik7XG4gIGN0eC5saW5lVG8ocnggKyBib3hXIC8gMiwgYm94VG9wKTtcbiAgY3R4LnN0cm9rZSgpO1xuICAvLyBUaHJ1c3RlciBmbGFtZVxuICBjb25zdCBmbGFtZUggPSAxMCArIE1hdGguc2luKHQgKiAzMikgKiAzO1xuICBjdHguZmlsbFN0eWxlID0gJyNmZmIzNDcnO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8ocnggLSAxMiwgYm94VG9wICsgYm94SCk7XG4gIGN0eC5saW5lVG8ocngsIGJveFRvcCArIGJveEggKyBmbGFtZUgpO1xuICBjdHgubGluZVRvKHJ4ICsgMTIsIGJveFRvcCArIGJveEgpO1xuICBjdHguZmlsbCgpO1xuICAvLyBGYWxsaW5nIGJhbGwgaW5zaWRlIHJvY2tldFxuICBjdHguZmlsbFN0eWxlID0gJyMzNGY1YTAnO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMocngsIGJveFRvcCArIDE0ICsgZmFsbFkgKiAoYm94SCAtIDI0KSwgNS41LCAwLCBNYXRoLlBJICogMik7XG4gIGN0eC5maWxsKCk7XG5cbiAgLy8gUmlnaHQ6IFJvb20gb24gRWFydGggKDFnIGdyYXZpdHkpXG4gIGNvbnN0IGV4ID0gaGFsZiArIGhhbGYgKiAwLjU7XG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZiMzQ3JztcbiAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gIGN0eC5zdHJva2VSZWN0KGV4IC0gYm94VyAvIDIsIGJveFRvcCwgYm94VywgYm94SCk7XG4gIC8vIEN1cnZlZCBFYXJ0aCBncm91bmQgYXJjXG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRmNWEwJztcbiAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKGV4LCBib3hUb3AgKyBib3hIICsgMzQsIDQyLCBNYXRoLlBJICogMS4yNSwgTWF0aC5QSSAqIDEuNzUpO1xuICBjdHguc3Ryb2tlKCk7XG4gIC8vIEZhbGxpbmcgYmFsbCBvbiBFYXJ0aCAoZXhhY3Qgc2FtZSBxdWFkcmF0aWMgZmFsbCEpXG4gIGN0eC5maWxsU3R5bGUgPSAnIzM0ZjVhMCc7XG4gIGN0eC5iZWdpblBhdGgoKTtcbiAgY3R4LmFyYyhleCwgYm94VG9wICsgMTQgKyBmYWxsWSAqIChib3hIIC0gMjQpLCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgY3R4LmZpbGwoKTtcblxuICAvLyBFcXVhbHMgc2lnbiBpbiBjZW50ZXJcbiAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgY3R4LmZvbnQgPSAnNzAwIDE4cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgY3R4LmZpbGxUZXh0KCc9JywgaGFsZiwgYm94VG9wICsgYm94SCAqIDAuNTUpO1xuXG4gIC8vIExhYmVsc1xuICBjdHguZm9udCA9ICc3MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgY3R4LmZpbGxTdHlsZSA9ICcjOWNlZWZmJztcbiAgY3R4LmZpbGxUZXh0KCdST0NLRVQgKCsxZyBVUCknLCByeCwgaCAtIDgpO1xuICBjdHguZmlsbFN0eWxlID0gJyNmZmQxOGEnO1xuICBjdHguZmlsbFRleHQoJ0VBUlRIICgxZyBHUkFWSVRZKScsIGV4LCBoIC0gOCk7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHbG9zc2FyeUVudHJ5LCBTaGlmdENvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgS01fUEVSX01JQ1JPU0VDT05EID0gMC4yOTsgLy8gYyAqIDEgXHUwMEI1cyBcdTIyNDggMC4zMCBrbSAtPiAzOCBcdTAwQjVzIFx1MjI0OCAxMS4wIGttL2RheVxuZXhwb3J0IGNvbnN0IFNMSURFUl9NSU4gPSAtNjA7XG5leHBvcnQgY29uc3QgU0xJREVSX01BWCA9IDYwO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgdGVybTogJ0VxdWl2YWxlbmNlIFByaW5jaXBsZScsXG4gICAgdGFnOiAnR3Jhdml0eSAmIEFjY2VsZXJhdGlvbicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1N0YW5kaW5nIGluc2lkZSBhIHdpbmRvd2xlc3Mgcm9ja2V0IGFjY2VsZXJhdGluZyB1cHdhcmQgZmVlbHMgMTAwJSBpZGVudGljYWwgdG8gc3RhbmRpbmcgb24gRWFydGguIEVpbnN0ZWluIHNob3dlZCB0aGlzIG1lYW5zIGdyYXZpdHkgYmVuZHMgc3BhY2V0aW1lIGl0c2VsZiEnLFxuICAgIGV4YW1wbGU6ICdCZWNhdXNlIEVhcnRoIGJlbmRzIHNwYWNldGltZSBkZWVwbHksIGNsb2NrcyBjbG9zZXIgdG8gdGhlIGdyb3VuZCB0aWNrIHNsaWdodGx5IHNsb3dlci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0dlbmVyYWwgUmVsYXRpdml0eSAoR1IpJyxcbiAgICB0YWc6ICdBbHRpdHVkZSBTcGVlZHVwICgrKScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0ZhcnRoZXIgZnJvbSBFYXJ0aFx1MjAxOXMgaGVhdnkgbWFzcywgZ3Jhdml0eSBpcyB3ZWFrZXIgYW5kIHNwYWNldGltZSBpcyBsZXNzIGN1cnZlZFx1MjAxNHNvIHNhdGVsbGl0ZSBhdG9taWMgY2xvY2tzIHRpY2sgRkFTVEVSIHRoYW4gY2xvY2tzIG9uIEVhcnRoLicsXG4gICAgZXhhbXBsZTogJ0F0IEdQUyBvcmJpdCAoMjAsMjAwIGttIHVwKSwgZ3Jhdml0eSBtYWtlcyBjbG9ja3MgcnVuICs0NSBcdTAwQjVzL2RheSBmYXN0ZXIuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdTcGVjaWFsIFJlbGF0aXZpdHkgKFNSKScsXG4gICAgdGFnOiAnU3BlZWQgU2xvd2Rvd24gKC0pJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIGZhc3RlciBhbiBvYmplY3QgbW92ZXMgdGhyb3VnaCBzcGFjZSwgdGhlIHNsb3dlciB0aW1lIHBhc3NlcyBmb3IgaXQhIE9yYml0aW5nIHNhdGVsbGl0ZXMgemlwIGFyb3VuZCBFYXJ0aCBhdCAxNCwwMDAga20vaCwgc2xvd2luZyB0aGVpciBjbG9ja3MgZG93bi4nLFxuICAgIGV4YW1wbGU6ICdHUFMgc2F0ZWxsaXRlIHNwZWVkIHNsb3dzIGF0b21pYyBjbG9ja3MgZG93biBieSAtNyBcdTAwQjVzL2RheS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ01pY3Jvc2Vjb25kIChcdTAwQjVzKScsXG4gICAgdGFnOiAnVGltZSBVbml0JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnT25lIG1pbGxpb250aCBvZiBhIHNlY29uZCAoMC4wMDAwMDEgcykuIFRoYXQgc291bmRzIHRpbnksIGJ1dCByYWRpbyBzaWduYWxzIHRyYXZlbCBhdCB0aGUgc3BlZWQgb2YgbGlnaHRcdTIwMTQzMDAgbWV0ZXJzIGV2ZXJ5IHNpbmdsZSBtaWNyb3NlY29uZCEnLFxuICAgIGV4YW1wbGU6ICdBbiB1bmZpeGVkIDM4IFx1MDBCNXMvZGF5IGNsb2NrIGVycm9yIGNhdXNlcyBHbG9iYWwgTmF2IG1hcHMgdG8gZHJpZnQgMTEga20gb2ZmIGV2ZXJ5IGRheS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1NvbGFyIEZsYXJlIFN0YXRpYycsXG4gICAgdGFnOiAnU3BhY2UgV2VhdGhlcicsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1N1ZGRlbiBidXJzdHMgb2YgZW5lcmd5IGZyb20gdGhlIFN1biBzaGFrZSBFYXJ0aFx1MjAxOXMgdXBwZXIgYXRtb3NwaGVyZSBhbmQgc2F0ZWxsaXRlIHJhZGlvIGJlYW1zLCBhZGRpbmcgQ1JUIHN0YXRpYyBhbmQgdGVtcG9yYXJ5IGZyZXF1ZW5jeSBkcmlmdC4nLFxuICAgIGV4YW1wbGU6ICdEdXJpbmcgYSBmbGFyZSwgd2F0Y2ggdGhlIGZsaWNrZXJpbmcgbW9uaXRvciBhbmQgcmUtY2VudGVyIHRoZSBzbGlkZXIgdG8gaG9sZCBhdG9taWMgbG9jay4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFNISUZUUzogU2hpZnRDb25maWdbXSA9IFtcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnT3JiaXRhbCBDYWxpYnJhdGlvbiAxMDEnLFxuICAgIHN1YnRpdGxlOiAnU3RhbmRhcmQgR1BTIE1lZGl1bSBFYXJ0aCBPcmJpdCcsXG4gICAgcmVhbFdvcmxkR29hbDogJ0tlZXAgR2xvYmFsIE5hdiBjaXR5IHJvYWRzIHBpbnBvaW50LWFjY3VyYXRlICgwLjAgbSBkcmlmdCknLFxuICAgIHRvbGVyYW5jZVVzOiAxLjUsXG4gICAgZHVyYXRpb25TZWM6IDkwLFxuICAgIGhhc0ZsYXJlczogZmFsc2UsXG4gICAgZmxhcmVJbnRlcnZhbFNlYzogOTk5LFxuICAgIGZsYXJlRHVyYXRpb25TZWM6IDAsXG4gICAgZmxhcmVNYWduaXR1ZGVVczogMCxcbiAgICBpbnRyb1BvcHVwczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3R1dC1lcXVpdmFsZW5jZScsXG4gICAgICAgIGJhZGdlOiAnU1RFUCAxIE9GIDMgXHUyMDIyIEVRVUlWQUxFTkNFIFBSSU5DSVBMRScsXG4gICAgICAgIHRpdGxlOiAnR3Jhdml0eSBDdXJ2ZXMgU3BhY2V0aW1lJyxcbiAgICAgICAgYm9keTogJ0ltYWdpbmUgc3RhbmRpbmcgaW5zaWRlIGEgd2luZG93bGVzcyByb2NrZXQgYWNjZWxlcmF0aW5nIHVwd2FyZCBhdCAxZy4gSXQgZmVlbHMgMTAwJSBpZGVudGljYWwgdG8gc3RhbmRpbmcgb24gRWFydGghIEVpbnN0ZWluIHJlYWxpemVkIGdyYXZpdHkgaXMgYWN0dWFsbHkgY3VydmVkIHNwYWNldGltZVx1MjAxNGFuZCBoZWF2eSBtYXNzIHNsb3dzIGRvd24gdGltZS4nLFxuICAgICAgICB0aXA6ICdOb3RpY2UgaG93IHRoZSBzcGFjZXRpbWUgZ3JpZCBiZW5kcyBpbndhcmQgYXJvdW5kIEVhcnRoIGJlbG93LicsXG4gICAgICAgIHZpc3VhbDogJ2VxdWl2YWxlbmNlJyxcbiAgICAgICAgY3RhTGFiZWw6ICdOZXh0OiBXaHkgR1BTIERyaWZ0cycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3R1dC1yZWxhdGl2aXR5JyxcbiAgICAgICAgYmFkZ2U6ICdTVEVQIDIgT0YgMyBcdTIwMjIgVFdPIENMT0NLIEVGRkVDVFMnLFxuICAgICAgICB0aXRsZTogJ1doeSBTYXRlbGxpdGVzIE5lZWQgRWluc3RlaW4nLFxuICAgICAgICBib2R5OiAnR1BTIHNhdGVsbGl0ZXMgb3JiaXQgMjAsMjAwIGttIHVwIHdoZXJlIHdlYWtlciBncmF2aXR5IFNQRUVEUyBjbG9ja3MgdXAgKCs0NSBcdTAwQjVzL2RheSksIHdoaWxlIGZseWluZyBhdCAxNCwwMDAga20vaCBTTE9XUyBjbG9ja3MgZG93biAoLTcgXHUwMEI1cy9kYXkpLiBXaXRob3V0IGZpeGluZyB0aGF0ICszOCBcdTAwQjVzL2RheSBnYXAsIEdsb2JhbCBOYXYgd291bGQgZHJpZnQgMTEga20gb2ZmIGV2ZXJ5IGRheSEnLFxuICAgICAgICBmb3JtdWxhOiAnR1IgKCs0NSBcdTAwQjVzL2RheSkgKyBTUiAoLTcgXHUwMEI1cy9kYXkpID0gKzM4IFx1MDBCNXMvZGF5JyxcbiAgICAgICAgdmlzdWFsOiAncmVsYXRpdml0eScsXG4gICAgICAgIGN0YUxhYmVsOiAnTmV4dDogQ2FsaWJyYXRlIENsb2NrJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHV0LXNsaWRlcicsXG4gICAgICAgIGJhZGdlOiAnU1RFUCAzIE9GIDMgXHUyMDIyIFlPVVIgQ09OU09MRScsXG4gICAgICAgIHRpdGxlOiAnVXNlIHRoZSBOdW1iZXItTGluZSBTbGlkZXInLFxuICAgICAgICBib2R5OiAnRHJhZyB0aGUgYm90dG9tIE51bWJlci1MaW5lIFNsaWRlciAob3IgdXNlIEFycm93IGtleXMgLyAtMSAmICsxIGJ1dHRvbnMpIHRvIG1hdGNoIHRoZSBzYXRlbGxpdGVcdTIwMTlzIE5ldCBPZmZzZXQgKCszOCBcdTAwQjVzL2RheSkuIEhvbGQgaXQgaW4gdGhlIGdyZWVuIHpvbmVcdTIwMTRvciBwcmVzcyBMT0NLIFNZTkNcdTIwMTR0byBsb2NrIHRoZSBhdG9taWMgY2xvY2shJyxcbiAgICAgICAgZm9ybXVsYTogJ1RhcmdldCBPZmZzZXQgPSArMzggXHUwMEI1cy9kYXkgIFx1MjE5MiAgRHJpZnQ6IDAuMCBtJyxcbiAgICAgICAgY3RhTGFiZWw6ICdTdGFydCBDYWxpYnJhdGlvbicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgc2F0ZWxsaXRlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ1NBVC0wMScsXG4gICAgICAgIGxhYmVsOiAnU0FULTAxJyxcbiAgICAgICAgb3JiaXROYW1lOiAnU3RhbmRhcmQgR1BTIChNRU8pJyxcbiAgICAgICAgYWx0aXR1ZGVLbTogMjAyMDAsXG4gICAgICAgIHNwZWVkS21oOiAxNDAwMCxcbiAgICAgICAgb3JiaXRSYWRpdXNOb3JtOiAwLjYyLFxuICAgICAgICBvcmJpdFNwZWVkUmFkOiAwLjM0LFxuICAgICAgICBpbml0aWFsQW5nbGU6IC0wLjY1LFxuICAgICAgICBnclNwZWVkdXBVczogNDUsXG4gICAgICAgIHNyU2xvd2Rvd25VczogLTcsXG4gICAgICAgIGluaXRpYWxTbGlkZXJVczogMCxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAyLFxuICAgIHRpdGxlOiAnRHVhbC1PcmJpdCBDb25zdGVsbGF0aW9uJyxcbiAgICBzdWJ0aXRsZTogJ0xvdyAmIEhpZ2ggQWx0aXR1ZGUgVGltaW5nJyxcbiAgICByZWFsV29ybGRHb2FsOiAnU3luY2hyb25pemUgdHdvIGRpZmZlcmVudCBvcmJpdGFsIHNoZWxscyBmb3IgaGlnaHdheSBuYXZpZ2F0aW9uJyxcbiAgICB0b2xlcmFuY2VVczogMS4yLFxuICAgIGR1cmF0aW9uU2VjOiA4NSxcbiAgICBoYXNGbGFyZXM6IGZhbHNlLFxuICAgIGZsYXJlSW50ZXJ2YWxTZWM6IDk5OSxcbiAgICBmbGFyZUR1cmF0aW9uU2VjOiAwLFxuICAgIGZsYXJlTWFnbml0dWRlVXM6IDAsXG4gICAgaW50cm9Qb3B1cHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb25jZXB0LWNvbnN0ZWxsYXRpb24nLFxuICAgICAgICBiYWRnZTogJ05FVyBTWVNURU0gXHUyMDIyIE1VTFRJLU9SQklUIENPTlNURUxMQVRJT04nLFxuICAgICAgICB0aXRsZTogJ0RpZmZlcmVudCBPcmJpdHMsIERpZmZlcmVudCBUaW1lIScsXG4gICAgICAgIGJvZHk6ICdSZWFsIG5hdmlnYXRpb24gbmV0d29ya3MgdXNlIG11bHRpcGxlIG9yYml0YWwgc2hlbGxzLiBIaWdoZXIgc2F0ZWxsaXRlcyBmZWVsIHdlYWtlciBncmF2aXR5IChiaWdnZXIgK0dSIHNwZWVkdXApIGFuZCBtb3ZlIHNsb3dlciAoc21hbGxlciAtU1Igc2xvd2Rvd24pLiBMb3dlciBzYXRlbGxpdGVzIHppcCBmYXN0ZXIgYW5kIHNpdCBkZWVwZXIgaW4gRWFydGhcdTIwMTlzIGdyYXZpdHkgd2VsbCEnLFxuICAgICAgICBmb3JtdWxhOiAnQWRkIEdSICsgU1IgZm9yIGVhY2ggc2F0ZWxsaXRlLiBUYXAgU0FULTAxIC8gU0FULTAyIChvciBrZXlzIDFcdTIwMTMyKSB0byBzd2l0Y2guJyxcbiAgICAgICAgdmlzdWFsOiAnY29uc3RlbGxhdGlvbicsXG4gICAgICAgIGN0YUxhYmVsOiAnTGF1bmNoIFNoaWZ0IDInLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNhdGVsbGl0ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdTQVQtMDEnLFxuICAgICAgICBsYWJlbDogJ1NBVC0wMScsXG4gICAgICAgIG9yYml0TmFtZTogJ0xvdyBSZWxheSBPcmJpdCcsXG4gICAgICAgIGFsdGl0dWRlS206IDExODAwLFxuICAgICAgICBzcGVlZEttaDogMTc2MDAsXG4gICAgICAgIG9yYml0UmFkaXVzTm9ybTogMC40NCxcbiAgICAgICAgb3JiaXRTcGVlZFJhZDogMC41MixcbiAgICAgICAgaW5pdGlhbEFuZ2xlOiAwLjQsXG4gICAgICAgIGdyU3BlZWR1cFVzOiAzMixcbiAgICAgICAgc3JTbG93ZG93blVzOiAtMTIsXG4gICAgICAgIGluaXRpYWxTbGlkZXJVczogNCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnU0FULTAyJyxcbiAgICAgICAgbGFiZWw6ICdTQVQtMDInLFxuICAgICAgICBvcmJpdE5hbWU6ICdIaWdoIE5hdiBPcmJpdCcsXG4gICAgICAgIGFsdGl0dWRlS206IDI2NTAwLFxuICAgICAgICBzcGVlZEttaDogMTI0MDAsXG4gICAgICAgIG9yYml0UmFkaXVzTm9ybTogMC43OCxcbiAgICAgICAgb3JiaXRTcGVlZFJhZDogMC4yNSxcbiAgICAgICAgaW5pdGlhbEFuZ2xlOiAyLjcsXG4gICAgICAgIGdyU3BlZWR1cFVzOiA1MCxcbiAgICAgICAgc3JTbG93ZG93blVzOiAtNSxcbiAgICAgICAgaW5pdGlhbFNsaWRlclVzOiAxMCxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnU29sYXIgRmxhcmUgQWxlcnQnLFxuICAgIHN1YnRpdGxlOiAnSW9ub3NwaGVyaWMgU3RhdGljICYgQ1JUIEludGVyZmVyZW5jZScsXG4gICAgcmVhbFdvcmxkR29hbDogJ0hvbGQgYXRvbWljIGxvY2sgZHVyaW5nIGEgc29sYXIgcmFkaWF0aW9uIHN0b3JtJyxcbiAgICB0b2xlcmFuY2VVczogMS4yLFxuICAgIGR1cmF0aW9uU2VjOiA4NSxcbiAgICBoYXNGbGFyZXM6IHRydWUsXG4gICAgZmxhcmVJbnRlcnZhbFNlYzogMTMsXG4gICAgZmxhcmVEdXJhdGlvblNlYzogNy41LFxuICAgIGZsYXJlTWFnbml0dWRlVXM6IDYsXG4gICAgaW50cm9Qb3B1cHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb25jZXB0LWZsYXJlJyxcbiAgICAgICAgYmFkZ2U6ICdXQVJOSU5HIFx1MjAyMiBTT0xBUiBGTEFSRSBJTlRFUkZFUkVOQ0UnLFxuICAgICAgICB0aXRsZTogJ1NwYWNlIFdlYXRoZXIgSW5jb21pbmchJyxcbiAgICAgICAgYm9keTogJ0Egc29sYXIgZmxhcmUgaXMgaGl0dGluZyBFYXJ0aFx1MjAxOXMgYXRtb3NwaGVyZSEgRXhwZWN0IGZsaWNrZXJpbmcgQ1JUIHNjYW5saW5lcyBhbmQgdGVtcG9yYXJ5IHNpZ25hbCBzdGF0aWMgdGhhdCBzaGlmdHMgc2F0ZWxsaXRlIGNsb2NrIHJlYWRpbmdzIGJ5IHNldmVyYWwgXHUwMEI1cy9kYXkuIFJlLXR1bmUgdGhlIHNsaWRlciBkdXJpbmcgZmxhcmVzIHRvIGtlZXAgR2xvYmFsIE5hdiBsb2NrZWQhJyxcbiAgICAgICAgZm9ybXVsYTogJ0xpdmUgVGFyZ2V0ID0gR1IgKyBTUiArIEZsYXJlIFN0YXRpYyAoXHUwMEI1cy9kYXkpJyxcbiAgICAgICAgdmlzdWFsOiAnZmxhcmUnLFxuICAgICAgICBjdGFMYWJlbDogJ0JyYWNlIGZvciBTaGlmdCAzJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzYXRlbGxpdGVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnU0FULTAxJyxcbiAgICAgICAgbGFiZWw6ICdTQVQtMDEnLFxuICAgICAgICBvcmJpdE5hbWU6ICdTdGFuZGFyZCBHUFMgKE1FTyknLFxuICAgICAgICBhbHRpdHVkZUttOiAyMDIwMCxcbiAgICAgICAgc3BlZWRLbWg6IDE0MDAwLFxuICAgICAgICBvcmJpdFJhZGl1c05vcm06IDAuNTQsXG4gICAgICAgIG9yYml0U3BlZWRSYWQ6IDAuMzgsXG4gICAgICAgIGluaXRpYWxBbmdsZTogLTEuMSxcbiAgICAgICAgZ3JTcGVlZHVwVXM6IDQ1LFxuICAgICAgICBzclNsb3dkb3duVXM6IC03LFxuICAgICAgICBpbml0aWFsU2xpZGVyVXM6IDEyLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdTQVQtMDInLFxuICAgICAgICBsYWJlbDogJ1NBVC0wMicsXG4gICAgICAgIG9yYml0TmFtZTogJ0Zhc3QgUmVzZWFyY2ggT3JiaXQnLFxuICAgICAgICBhbHRpdHVkZUttOiA0MjAwLFxuICAgICAgICBzcGVlZEttaDogMjM1MDAsXG4gICAgICAgIG9yYml0UmFkaXVzTm9ybTogMC4zNixcbiAgICAgICAgb3JiaXRTcGVlZFJhZDogMC42OCxcbiAgICAgICAgaW5pdGlhbEFuZ2xlOiAxLjgsXG4gICAgICAgIGdyU3BlZWR1cFVzOiAxOCxcbiAgICAgICAgc3JTbG93ZG93blVzOiAtMjQsXG4gICAgICAgIGluaXRpYWxTbGlkZXJVczogMTAsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBzaGlmdE51bWJlcjogNCxcbiAgICB0aXRsZTogJ1RyaS1TYXQgUHJlY2lzaW9uIEdyaWQnLFxuICAgIHN1YnRpdGxlOiAnQWlycG9ydCBSdW53YXkgJiBFbWVyZ2VuY3kgRGlzcGF0Y2ggTG9jaycsXG4gICAgcmVhbFdvcmxkR29hbDogJ0xvY2sgYWxsIDMgb3JiaXRhbCBwbGFuZXMgc2ltdWx0YW5lb3VzbHkgdW5kZXIgcGVyaW9kaWMgZmxhcmVzJyxcbiAgICB0b2xlcmFuY2VVczogMS4wLFxuICAgIGR1cmF0aW9uU2VjOiA5NSxcbiAgICBoYXNGbGFyZXM6IHRydWUsXG4gICAgZmxhcmVJbnRlcnZhbFNlYzogMTQsXG4gICAgZmxhcmVEdXJhdGlvblNlYzogOCxcbiAgICBmbGFyZU1hZ25pdHVkZVVzOiA4LFxuICAgIGludHJvUG9wdXBzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29uY2VwdC10cmlzYXQnLFxuICAgICAgICBiYWRnZTogJ1NISUZUIDQgXHUyMDIyIEdMT0JBTCBUUklBTkdVTEFUSU9OJyxcbiAgICAgICAgdGl0bGU6ICdUaHJlZSBTYXRlbGxpdGVzIGZvciBQaW5wb2ludCBQb3NpdGlvbmluZycsXG4gICAgICAgIGJvZHk6ICdUbyBmaW5kIHlvdXIgZXhhY3Qgc3BvdCBvbiBFYXJ0aCwgR2xvYmFsIE5hdiB0cmlhbmd1bGF0ZXMgc2lnbmFscyBmcm9tIG11bHRpcGxlIHNhdGVsbGl0ZXMgYXQgb25jZS4gTm90aWNlIFNBVC0wMSBmbGllcyBzbyBsb3cgYW5kIGZhc3QgdGhhdCBTcGVjaWFsIFJlbGF0aXZpdHkgd2luc1x1MjAxNG1ha2luZyBpdHMgbmV0IGNsb2NrIG9mZnNldCBORUdBVElWRSEnLFxuICAgICAgICBmb3JtdWxhOiAnTG93ICYgRmFzdDogR1IgKCsxMikgKyBTUiAoLTI4KSA9IC0xNiBcdTAwQjVzL2RheScsXG4gICAgICAgIGN0YUxhYmVsOiAnQmVnaW4gU2hpZnQgNCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgc2F0ZWxsaXRlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ1NBVC0wMScsXG4gICAgICAgIGxhYmVsOiAnU0FULTAxJyxcbiAgICAgICAgb3JiaXROYW1lOiAnTG93IEV4cHJlc3MgKExFTyknLFxuICAgICAgICBhbHRpdHVkZUttOiAyMjAwLFxuICAgICAgICBzcGVlZEttaDogMjYyMDAsXG4gICAgICAgIG9yYml0UmFkaXVzTm9ybTogMC4zNixcbiAgICAgICAgb3JiaXRTcGVlZFJhZDogMC43MixcbiAgICAgICAgaW5pdGlhbEFuZ2xlOiAwLjIsXG4gICAgICAgIGdyU3BlZWR1cFVzOiAxMixcbiAgICAgICAgc3JTbG93ZG93blVzOiAtMjgsXG4gICAgICAgIGluaXRpYWxTbGlkZXJVczogNSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnU0FULTAyJyxcbiAgICAgICAgbGFiZWw6ICdTQVQtMDInLFxuICAgICAgICBvcmJpdE5hbWU6ICdTdGFuZGFyZCBHUFMgKE1FTyknLFxuICAgICAgICBhbHRpdHVkZUttOiAyMDIwMCxcbiAgICAgICAgc3BlZWRLbWg6IDE0MDAwLFxuICAgICAgICBvcmJpdFJhZGl1c05vcm06IDAuNjAsXG4gICAgICAgIG9yYml0U3BlZWRSYWQ6IDAuMzYsXG4gICAgICAgIGluaXRpYWxBbmdsZTogMi4zLFxuICAgICAgICBnclNwZWVkdXBVczogNDUsXG4gICAgICAgIHNyU2xvd2Rvd25VczogLTcsXG4gICAgICAgIGluaXRpYWxTbGlkZXJVczogMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnU0FULTAzJyxcbiAgICAgICAgbGFiZWw6ICdTQVQtMDMnLFxuICAgICAgICBvcmJpdE5hbWU6ICdHZW9zeW5jIEJlYWNvbiAoR0VPKScsXG4gICAgICAgIGFsdGl0dWRlS206IDM1Nzg2LFxuICAgICAgICBzcGVlZEttaDogMTEwNzAsXG4gICAgICAgIG9yYml0UmFkaXVzTm9ybTogMC44NCxcbiAgICAgICAgb3JiaXRTcGVlZFJhZDogMC4yMCxcbiAgICAgICAgaW5pdGlhbEFuZ2xlOiA0LjUsXG4gICAgICAgIGdyU3BlZWR1cFVzOiA1NCxcbiAgICAgICAgc3JTbG93ZG93blVzOiAtNCxcbiAgICAgICAgaW5pdGlhbFNsaWRlclVzOiAxNSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiA1LFxuICAgIHRpdGxlOiAnR2VvbWFnbmV0aWMgU3Rvcm0gTWFzdGVyeScsXG4gICAgc3VidGl0bGU6ICdGdWxsIFJlbGF0aXZpc3RpYyBOYXZpZ2F0aW9uIEVuZ2luZWVyaW5nJyxcbiAgICByZWFsV29ybGRHb2FsOiAnTWFpbnRhaW4gZnVsbCBjb25zdGVsbGF0aW9uIGxvY2sgdGhyb3VnaCBpbnRlbnNlIHNvbGFyIHN0b3JtcycsXG4gICAgdG9sZXJhbmNlVXM6IDEuMCxcbiAgICBkdXJhdGlvblNlYzogMTAwLFxuICAgIGhhc0ZsYXJlczogdHJ1ZSxcbiAgICBmbGFyZUludGVydmFsU2VjOiAxMSxcbiAgICBmbGFyZUR1cmF0aW9uU2VjOiA4LjUsXG4gICAgZmxhcmVNYWduaXR1ZGVVczogMTAsXG4gICAgaW50cm9Qb3B1cHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb25jZXB0LW1hc3RlcicsXG4gICAgICAgIGJhZGdlOiAnRklOQUwgU0hJRlQgXHUyMDIyIE1BU1RFUiBFTkdJTkVFUicsXG4gICAgICAgIHRpdGxlOiAnUGVhayBTb2xhciBTdG9ybSBDYWxpYnJhdGlvbicsXG4gICAgICAgIGJvZHk6ICdIZWF2eSBzb2xhciB3ZWF0aGVyIGlzIGJ1ZmZldGluZyBhbGwgdGhyZWUgb3JiaXRhbCBwbGFuZXMuIENvbWJpbmUgR2VuZXJhbCBSZWxhdGl2aXR5IGFsdGl0dWRlIHNwZWVkdXAsIFNwZWNpYWwgUmVsYXRpdml0eSBzcGVlZCBzbG93ZG93biwgYW5kIGxpdmUgZmxhcmUgc3RhdGljIHRvIGxvY2sgYWxsIDMgYXRvbWljIGNsb2NrcyBiZWZvcmUgaW50ZWdyaXR5IGRyb3BzIScsXG4gICAgICAgIGZvcm11bGE6ICdUYXJnZXQgPSBHUiArIFNSICsgRmxhcmUgU3RhdGljICAoTG9jayBhbGwgMyB0byB3aW4hKScsXG4gICAgICAgIGN0YUxhYmVsOiAnU3RhcnQgRmluYWwgU2hpZnQnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNhdGVsbGl0ZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdTQVQtMDEnLFxuICAgICAgICBsYWJlbDogJ1NBVC0wMScsXG4gICAgICAgIG9yYml0TmFtZTogJ1BvbGFyIFJlY29uIChMRU8pJyxcbiAgICAgICAgYWx0aXR1ZGVLbTogMTgwMCxcbiAgICAgICAgc3BlZWRLbWg6IDI2ODAwLFxuICAgICAgICBvcmJpdFJhZGl1c05vcm06IDAuMzYsXG4gICAgICAgIG9yYml0U3BlZWRSYWQ6IDAuNzgsXG4gICAgICAgIGluaXRpYWxBbmdsZTogLTAuNSxcbiAgICAgICAgZ3JTcGVlZHVwVXM6IDEwLFxuICAgICAgICBzclNsb3dkb3duVXM6IC0zMCxcbiAgICAgICAgaW5pdGlhbFNsaWRlclVzOiAwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdTQVQtMDInLFxuICAgICAgICBsYWJlbDogJ1NBVC0wMicsXG4gICAgICAgIG9yYml0TmFtZTogJ05hdiBDb3JlIChNRU8pJyxcbiAgICAgICAgYWx0aXR1ZGVLbTogMjAyMDAsXG4gICAgICAgIHNwZWVkS21oOiAxNDAwMCxcbiAgICAgICAgb3JiaXRSYWRpdXNOb3JtOiAwLjYwLFxuICAgICAgICBvcmJpdFNwZWVkUmFkOiAwLjM4LFxuICAgICAgICBpbml0aWFsQW5nbGU6IDEuNixcbiAgICAgICAgZ3JTcGVlZHVwVXM6IDQ1LFxuICAgICAgICBzclNsb3dkb3duVXM6IC03LFxuICAgICAgICBpbml0aWFsU2xpZGVyVXM6IC0xMCxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnU0FULTAzJyxcbiAgICAgICAgbGFiZWw6ICdTQVQtMDMnLFxuICAgICAgICBvcmJpdE5hbWU6ICdEZWVwIFJlbGF5IChIRU8pJyxcbiAgICAgICAgYWx0aXR1ZGVLbTogMzQwMDAsXG4gICAgICAgIHNwZWVkS21oOiAxMTQwMCxcbiAgICAgICAgb3JiaXRSYWRpdXNOb3JtOiAwLjg0LFxuICAgICAgICBvcmJpdFNwZWVkUmFkOiAwLjIyLFxuICAgICAgICBpbml0aWFsQW5nbGU6IDMuOSxcbiAgICAgICAgZ3JTcGVlZHVwVXM6IDUzLFxuICAgICAgICBzclNsb3dkb3duVXM6IC01LFxuICAgICAgICBpbml0aWFsU2xpZGVyVXM6IDUsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IEtNX1BFUl9NSUNST1NFQ09ORCwgU0hJRlRTLCBTTElERVJfTUFYLCBTTElERVJfTUlOIH0gZnJvbSAnLi9zaGlmdHMnO1xuaW1wb3J0IHR5cGUgeyBTYXRlbGxpdGVTdGF0ZSwgU2F2ZURhdGEsIFNoaWZ0Q29uZmlnLCBTaW1TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgdHlwZSBTZnhFdmVudCA9XG4gIHwgJ3RpY2snXG4gIHwgJ3VpX2NsaWNrJ1xuICB8ICdsb2NrJ1xuICB8ICdzaGlmdF9jbGVhcidcbiAgfCAnZmxhcmVfd2FybidcbiAgfCAnZmxhcmVfc3RhdGljJ1xuICB8ICdkcmlmdF9hbGVydCc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltQ2FsbGJhY2tzIHtcbiAgb25TZng/OiAoc2Z4OiBTZnhFdmVudCkgPT4gdm9pZDtcbiAgb25TYXZlPzogKGRhdGE6IFBhcnRpYWw8U2F2ZURhdGE+KSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgU2ltdWxhdGlvbiB7XG4gIHB1YmxpYyBzdGF0ZTogU2ltU3RhdGU7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTaW1DYWxsYmFja3M7XG4gIHByaXZhdGUgZHJpZnRBbGVydENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBmbGFyZVNlZWQgPSAxO1xuXG4gIGNvbnN0cnVjdG9yKGluaXRpYWxTYXZlOiBTYXZlRGF0YSwgY2FsbGJhY2tzOiBTaW1DYWxsYmFja3MgPSB7fSkge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuc3RhdGUgPSB0aGlzLmNyZWF0ZUluaXRpYWxTdGF0ZShpbml0aWFsU2F2ZSk7XG4gICAgdGhpcy5sb2FkVGl0bGVEZW1vU2F0ZWxsaXRlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVJbml0aWFsU3RhdGUoc2F2ZTogU2F2ZURhdGEpOiBTaW1TdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHNoaWZ0SW5kZXg6IDAsXG4gICAgICBzaGlmdE51bWJlcjogMSxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgaGlnaFNjb3JlOiBzYXZlLmhpZ2hTY29yZSB8fCAwLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBpbnRlZ3JpdHk6IDEwMCxcbiAgICAgIHRpbWVSZW1haW5pbmc6IFNISUZUU1swXS5kdXJhdGlvblNlYyxcbiAgICAgIGVsYXBzZWQ6IDAsXG4gICAgICBwYXVzZWQ6IGZhbHNlLFxuICAgICAgYWN0aXZlU2F0SW5kZXg6IDAsXG4gICAgICBzYXRlbGxpdGVzOiBbXSxcbiAgICAgIGZsYXJlQWN0aXZlOiBmYWxzZSxcbiAgICAgIGZsYXJlV2FybmluZzogZmFsc2UsXG4gICAgICBmbGFyZVRpbWVyOiAwLFxuICAgICAgZmxhcmVDb29sZG93bjogMTUsXG4gICAgICBmbGFyZUludGVuc2l0eTogMCxcbiAgICAgIHNjYW5saW5lSW50ZW5zaXR5OiAwLjA4LFxuICAgICAgYWN0aXZlUG9wdXBRdWV1ZTogW10sXG4gICAgICB0dXRvcmlhbFN0ZXA6IDAsXG4gICAgICBhdmdEcmlmdEttOiAxMS4wMixcbiAgICAgIGFjdGl2ZURyaWZ0S206IDExLjAyLFxuICAgICAgbG9ja2VkQ291bnQ6IDAsXG4gICAgICB0b3RhbFNhdGVsbGl0ZXM6IDEsXG4gICAgICBzaGlmdENsZWFyZWQ6IGZhbHNlLFxuICAgICAgc2hpZnRDbGVhclRpbWVyOiAwLFxuICAgICAgZmFpbFJlYXNvbjogJycsXG4gICAgICBsYXN0TG9ja1RpbWU6IC0xMCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkVGl0bGVEZW1vU2F0ZWxsaXRlcygpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBTSElGVFNbMF07XG4gICAgdGhpcy5zdGF0ZS5zYXRlbGxpdGVzID0gY2ZnLnNhdGVsbGl0ZXMubWFwKChzKSA9PiAoe1xuICAgICAgLi4ucyxcbiAgICAgIGFuZ2xlOiBzLmluaXRpYWxBbmdsZSxcbiAgICAgIHNsaWRlclVzOiAwLFxuICAgICAgZmxhcmVPZmZzZXRVczogMCxcbiAgICAgIGxvY2tlZDogZmFsc2UsXG4gICAgICBsb2NrQ2hhcmdlOiAwLFxuICAgICAgY2xvY2tQaGFzZTogMCxcbiAgICAgIGVhcnRoUGhhc2U6IDAsXG4gICAgICBzY3JlZW5YOiAwLFxuICAgICAgc2NyZWVuWTogMCxcbiAgICB9KSk7XG4gICAgdGhpcy5zdGF0ZS50b3RhbFNhdGVsbGl0ZXMgPSB0aGlzLnN0YXRlLnNhdGVsbGl0ZXMubGVuZ3RoO1xuICB9XG5cbiAgcHVibGljIGdldEN1cnJlbnRTaGlmdCgpOiBTaGlmdENvbmZpZyB7XG4gICAgcmV0dXJuIFNISUZUU1tNYXRoLm1pbih0aGlzLnN0YXRlLnNoaWZ0SW5kZXgsIFNISUZUUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwdWJsaWMgZ2V0QWN0aXZlU2F0ZWxsaXRlKCk6IFNhdGVsbGl0ZVN0YXRlIHwgbnVsbCB7XG4gICAgcmV0dXJuIHRoaXMuc3RhdGUuc2F0ZWxsaXRlc1t0aGlzLnN0YXRlLmFjdGl2ZVNhdEluZGV4XSA/PyBudWxsO1xuICB9XG5cbiAgcHVibGljIGdldFRhcmdldFVzKHNhdDogU2F0ZWxsaXRlU3RhdGUpOiBudW1iZXIge1xuICAgIHJldHVybiBNYXRoLnJvdW5kKHNhdC5nclNwZWVkdXBVcyArIHNhdC5zclNsb3dkb3duVXMgKyBzYXQuZmxhcmVPZmZzZXRVcyk7XG4gIH1cblxuICBwdWJsaWMgZ2V0RXJyb3JVcyhzYXQ6IFNhdGVsbGl0ZVN0YXRlKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5hYnMoc2F0LnNsaWRlclVzIC0gdGhpcy5nZXRUYXJnZXRVcyhzYXQpKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXREcmlmdEttKHNhdDogU2F0ZWxsaXRlU3RhdGUpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmdldEVycm9yVXMoc2F0KSAqIEtNX1BFUl9NSUNST1NFQ09ORDtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoc3RhcnRTaGlmdEluZGV4ID0gMCwgc2tpcFR1dG9yaWFsID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0YXRlLmxpdmVzID0gMztcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUuZmFpbFJlYXNvbiA9ICcnO1xuICAgIHRoaXMubG9hZFNoaWZ0KHN0YXJ0U2hpZnRJbmRleCwgc2tpcFR1dG9yaWFsKTtcbiAgfVxuXG4gIHB1YmxpYyByZXRyeUN1cnJlbnRTaGlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmxpdmVzID0gMztcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN0YXRlLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUuZmFpbFJlYXNvbiA9ICcnO1xuICAgIHRoaXMubG9hZFNoaWZ0KHRoaXMuc3RhdGUuc2hpZnRJbmRleCwgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgbG9hZFNoaWZ0KHNoaWZ0SW5kZXg6IG51bWJlciwgc2tpcFBvcHVwcyA9IGZhbHNlKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oc2hpZnRJbmRleCwgU0hJRlRTLmxlbmd0aCAtIDEpKTtcbiAgICBjb25zdCBjZmcgPSBTSElGVFNbaWR4XTtcbiAgICB0aGlzLnN0YXRlLnNoaWZ0SW5kZXggPSBpZHg7XG4gICAgdGhpcy5zdGF0ZS5zaGlmdE51bWJlciA9IGNmZy5zaGlmdE51bWJlcjtcbiAgICB0aGlzLnN0YXRlLmludGVncml0eSA9IDEwMDtcbiAgICB0aGlzLnN0YXRlLnRpbWVSZW1haW5pbmcgPSBjZmcuZHVyYXRpb25TZWM7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVTYXRJbmRleCA9IDA7XG4gICAgdGhpcy5zdGF0ZS5mbGFyZUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc3RhdGUuZmxhcmVXYXJuaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5mbGFyZVRpbWVyID0gMDtcbiAgICB0aGlzLnN0YXRlLmZsYXJlQ29vbGRvd24gPSBjZmcuaGFzRmxhcmVzID8gTWF0aC5tYXgoNiwgY2ZnLmZsYXJlSW50ZXJ2YWxTZWMgKiAwLjY1KSA6IDk5OTk7XG4gICAgdGhpcy5zdGF0ZS5mbGFyZUludGVuc2l0eSA9IDA7XG4gICAgdGhpcy5zdGF0ZS5zY2FubGluZUludGVuc2l0eSA9IDAuMDg7XG4gICAgdGhpcy5zdGF0ZS5zaGlmdENsZWFyZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXRlLnNoaWZ0Q2xlYXJUaW1lciA9IDA7XG4gICAgdGhpcy5zdGF0ZS5zYXRlbGxpdGVzID0gY2ZnLnNhdGVsbGl0ZXMubWFwKChzKSA9PiAoe1xuICAgICAgLi4ucyxcbiAgICAgIGFuZ2xlOiBzLmluaXRpYWxBbmdsZSxcbiAgICAgIHNsaWRlclVzOiBzLmluaXRpYWxTbGlkZXJVcyxcbiAgICAgIGZsYXJlT2Zmc2V0VXM6IDAsXG4gICAgICBsb2NrZWQ6IGZhbHNlLFxuICAgICAgbG9ja0NoYXJnZTogMCxcbiAgICAgIGNsb2NrUGhhc2U6IDAsXG4gICAgICBlYXJ0aFBoYXNlOiAwLFxuICAgICAgc2NyZWVuWDogMCxcbiAgICAgIHNjcmVlblk6IDAsXG4gICAgfSkpO1xuICAgIHRoaXMuc3RhdGUudG90YWxTYXRlbGxpdGVzID0gdGhpcy5zdGF0ZS5zYXRlbGxpdGVzLmxlbmd0aDtcbiAgICB0aGlzLnN0YXRlLmFjdGl2ZVBvcHVwUXVldWUgPSBza2lwUG9wdXBzID8gW10gOiBbLi4uY2ZnLmludHJvUG9wdXBzXTtcbiAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9ICFza2lwUG9wdXBzICYmIGlkeCA9PT0gMCA/IDEgOiAwO1xuICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICB9XG5cbiAgcHVibGljIGRpc21pc3NDdXJyZW50UG9wdXAoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuYWN0aXZlUG9wdXBRdWV1ZS5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCd1aV9jbGljaycpO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlUG9wdXBRdWV1ZS5zaGlmdCgpO1xuICAgIGlmICh0aGlzLnN0YXRlLnNoaWZ0SW5kZXggPT09IDApIHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLmFjdGl2ZVBvcHVwUXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICB0aGlzLnN0YXRlLnR1dG9yaWFsU3RlcCA9IDQgLSB0aGlzLnN0YXRlLmFjdGl2ZVBvcHVwUXVldWUubGVuZ3RoO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGF0ZS50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNhdmU/Lih7IHR1dG9yaWFsQ29tcGxldGVkOiB0cnVlIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBkaXNtaXNzQWxsUG9wdXBzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlUG9wdXBRdWV1ZSA9IFtdO1xuICAgIHRoaXMuc3RhdGUudHV0b3JpYWxTdGVwID0gMDtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RTYXRlbGxpdGUoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gdGhpcy5zdGF0ZS5zYXRlbGxpdGVzLmxlbmd0aCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YXRlLmFjdGl2ZVNhdEluZGV4ICE9PSBpbmRleCkge1xuICAgICAgdGhpcy5zdGF0ZS5hY3RpdmVTYXRJbmRleCA9IGluZGV4O1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LigndWlfY2xpY2snKTtcbiAgICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRBY3RpdmVTbGlkZXIodmFsdWU6IG51bWJlciwgcGxheVRpY2sgPSB0cnVlKTogdm9pZCB7XG4gICAgY29uc3Qgc2F0ID0gdGhpcy5nZXRBY3RpdmVTYXRlbGxpdGUoKTtcbiAgICBpZiAoIXNhdCB8fCB0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUuc2hpZnRDbGVhcmVkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KFNMSURFUl9NSU4sIE1hdGgubWluKFNMSURFUl9NQVgsIE1hdGgucm91bmQodmFsdWUpKSk7XG4gICAgaWYgKGNsYW1wZWQgIT09IHNhdC5zbGlkZXJVcykge1xuICAgICAgc2F0LnNsaWRlclVzID0gY2xhbXBlZDtcbiAgICAgIGlmIChwbGF5VGljaykge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCd0aWNrJyk7XG4gICAgICB9XG4gICAgICAvLyBJZiBtb3ZlZCBvdXRzaWRlIHRvbGVyYW5jZSB3aGlsZSBsb2NrZWQsIHVubG9ja1xuICAgICAgY29uc3Qgc2hpZnQgPSB0aGlzLmdldEN1cnJlbnRTaGlmdCgpO1xuICAgICAgaWYgKHNhdC5sb2NrZWQgJiYgdGhpcy5nZXRFcnJvclVzKHNhdCkgPiBzaGlmdC50b2xlcmFuY2VVcykge1xuICAgICAgICBzYXQubG9ja2VkID0gZmFsc2U7XG4gICAgICAgIHNhdC5sb2NrQ2hhcmdlID0gMDtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVjb21wdXRlTWV0cmljcygpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBudWRnZVNsaWRlcihkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2F0ID0gdGhpcy5nZXRBY3RpdmVTYXRlbGxpdGUoKTtcbiAgICBpZiAoIXNhdCkgcmV0dXJuO1xuICAgIHRoaXMuc2V0QWN0aXZlU2xpZGVyKHNhdC5zbGlkZXJVcyArIGRlbHRhLCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyB0cnlNYW51YWxMb2NrKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHNhdCA9IHRoaXMuZ2V0QWN0aXZlU2F0ZWxsaXRlKCk7XG4gICAgaWYgKCFzYXQgfHwgdGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLnNoaWZ0Q2xlYXJlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnN0YXRlLmFjdGl2ZVBvcHVwUXVldWUubGVuZ3RoID4gMCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHNoaWZ0ID0gdGhpcy5nZXRDdXJyZW50U2hpZnQoKTtcbiAgICBpZiAodGhpcy5nZXRFcnJvclVzKHNhdCkgPD0gc2hpZnQudG9sZXJhbmNlVXMgJiYgIXNhdC5sb2NrZWQpIHtcbiAgICAgIHRoaXMubG9ja1NhdGVsbGl0ZShzYXQpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ2RyaWZ0X2FsZXJ0Jyk7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2NrU2F0ZWxsaXRlKHNhdDogU2F0ZWxsaXRlU3RhdGUpOiB2b2lkIHtcbiAgICBzYXQubG9ja2VkID0gdHJ1ZTtcbiAgICBzYXQubG9ja0NoYXJnZSA9IDE7XG4gICAgdGhpcy5zdGF0ZS5sYXN0TG9ja1RpbWUgPSB0aGlzLnN0YXRlLmVsYXBzZWQ7XG4gICAgY29uc3QgZmxhcmVCb251cyA9IHRoaXMuc3RhdGUuZmxhcmVBY3RpdmUgPyAxNTAgOiAwO1xuICAgIGNvbnN0IGFjY3VyYWN5Qm9udXMgPSB0aGlzLmdldEVycm9yVXMoc2F0KSA9PT0gMCA/IDEwMCA6IDUwO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gMjAwICsgYWNjdXJhY3lCb251cyArIGZsYXJlQm9udXM7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NvcmUgPiB0aGlzLnN0YXRlLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zdGF0ZS5oaWdoU2NvcmUgPSB0aGlzLnN0YXRlLnNjb3JlO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TYXZlPy4oeyBoaWdoU2NvcmU6IHRoaXMuc3RhdGUuaGlnaFNjb3JlIH0pO1xuICAgIH1cbiAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCdsb2NrJyk7XG4gICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG5cbiAgICAvLyBBdXRvLXNlbGVjdCBuZXh0IHVubG9ja2VkIHNhdGVsbGl0ZSBmb3Igc21vb3RoIHdvcmtmbG93XG4gICAgY29uc3QgbmV4dFVubG9ja2VkID0gdGhpcy5zdGF0ZS5zYXRlbGxpdGVzLmZpbmRJbmRleCgocykgPT4gIXMubG9ja2VkKTtcbiAgICBpZiAobmV4dFVubG9ja2VkICE9PSAtMSkge1xuICAgICAgdGhpcy5zdGF0ZS5hY3RpdmVTYXRJbmRleCA9IG5leHRVbmxvY2tlZDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQWxsIHNhdGVsbGl0ZXMgbG9ja2VkIC0+IFNoaWZ0IENsZWFyZWQhXG4gICAgICB0aGlzLmNvbXBsZXRlU2hpZnQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlU2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zaGlmdENsZWFyZWQgPSB0cnVlO1xuICAgIHRoaXMuc3RhdGUuc2hpZnRDbGVhclRpbWVyID0gMi42O1xuICAgIGNvbnN0IHRpbWVCb251cyA9IE1hdGgucm91bmQodGhpcy5zdGF0ZS50aW1lUmVtYWluaW5nICogOCk7XG4gICAgY29uc3QgaW50ZWdyaXR5Qm9udXMgPSBNYXRoLnJvdW5kKHRoaXMuc3RhdGUuaW50ZWdyaXR5ICogMyk7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSArPSB0aW1lQm9udXMgKyBpbnRlZ3JpdHlCb251cztcbiAgICBpZiAodGhpcy5zdGF0ZS5zY29yZSA+IHRoaXMuc3RhdGUuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLnN0YXRlLmhpZ2hTY29yZSA9IHRoaXMuc3RhdGUuc2NvcmU7XG4gICAgfVxuICAgIGNvbnN0IG5leHRIaWdoZXN0ID0gTWF0aC5taW4oU0hJRlRTLmxlbmd0aCwgdGhpcy5zdGF0ZS5zaGlmdE51bWJlciArIDEpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU2F2ZT8uKHtcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5zdGF0ZS5oaWdoU2NvcmUsXG4gICAgICBoaWdoZXN0U2hpZnQ6IG5leHRIaWdoZXN0LFxuICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IHRydWUsXG4gICAgfSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TZng/Lignc2hpZnRfY2xlYXInKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlQWZ0ZXJTaGlmdENsZWFyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNoaWZ0SW5kZXggKyAxIDwgU0hJRlRTLmxlbmd0aCkge1xuICAgICAgdGhpcy5sb2FkU2hpZnQodGhpcy5zdGF0ZS5zaGlmdEluZGV4ICsgMSwgZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIHRoaXMuc3RhdGUuc2hpZnRDbGVhcmVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTb2xhckZsYXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNoaWZ0ID0gdGhpcy5nZXRDdXJyZW50U2hpZnQoKTtcbiAgICBjb25zdCBtYWcgPSBzaGlmdC5mbGFyZU1hZ25pdHVkZVVzID4gMCA/IHNoaWZ0LmZsYXJlTWFnbml0dWRlVXMgOiA2O1xuICAgIHRoaXMuc3RhdGUuZmxhcmVBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuc3RhdGUuZmxhcmVXYXJuaW5nID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5mbGFyZVRpbWVyID0gc2hpZnQuZmxhcmVEdXJhdGlvblNlYyA+IDAgPyBzaGlmdC5mbGFyZUR1cmF0aW9uU2VjIDogNy4wO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ2ZsYXJlX3N0YXRpYycpO1xuXG4gICAgLy8gRGV0ZXJtaW5pc3RpYyBhbHRlcm5hdGluZyBmbGFyZSBwZXJ0dXJiYXRpb25zIGFjcm9zcyBzYXRlbGxpdGVzXG4gICAgdGhpcy5zdGF0ZS5zYXRlbGxpdGVzLmZvckVhY2goKHNhdCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBzaWduID0gKHRoaXMuZmxhcmVTZWVkICsgaWR4KSAlIDIgPT09IDAgPyAxIDogLTE7XG4gICAgICBjb25zdCBvZmZzZXQgPSBzaWduICogTWF0aC5tYXgoMywgTWF0aC5yb3VuZChtYWcgKiAoMC43NSArIChpZHggJSAyKSAqIDAuMjUpKSk7XG4gICAgICBzYXQuZmxhcmVPZmZzZXRVcyA9IG9mZnNldDtcbiAgICAgIC8vIEJyZWFrIGxvY2sgb24gdW5sb2NrZWQgb3IgcmFuZG9tbHkgcGVydHVyYmVkIHNhdGVsbGl0ZXMgaWYgZXJyb3IgZXhjZWVkcyB0b2xlcmFuY2VcbiAgICAgIGlmIChzYXQubG9ja2VkICYmIHRoaXMuZ2V0RXJyb3JVcyhzYXQpID4gc2hpZnQudG9sZXJhbmNlVXMpIHtcbiAgICAgICAgc2F0LmxvY2tlZCA9IGZhbHNlO1xuICAgICAgICBzYXQubG9ja0NoYXJnZSA9IDA7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5mbGFyZVNlZWQgKz0gMTtcbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5kU29sYXJGbGFyZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmZsYXJlQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0ZS5mbGFyZVRpbWVyID0gMDtcbiAgICBjb25zdCBzaGlmdCA9IHRoaXMuZ2V0Q3VycmVudFNoaWZ0KCk7XG4gICAgdGhpcy5zdGF0ZS5mbGFyZUNvb2xkb3duID0gc2hpZnQuZmxhcmVJbnRlcnZhbFNlYztcbiAgICB0aGlzLnN0YXRlLnNhdGVsbGl0ZXMuZm9yRWFjaCgoc2F0KSA9PiB7XG4gICAgICBpZiAoc2F0LmxvY2tlZCkge1xuICAgICAgICAvLyBSZXdhcmQgcGxheWVycyB3aG8gbG9ja2VkIGR1cmluZyB0aGUgZmxhcmUgYnkgYXV0by10cmFja2luZyBiYWNrIHRvIG5vbWluYWxcbiAgICAgICAgc2F0LnNsaWRlclVzID0gTWF0aC5yb3VuZChzYXQuZ3JTcGVlZHVwVXMgKyBzYXQuc3JTbG93ZG93blVzKTtcbiAgICAgIH1cbiAgICAgIHNhdC5mbGFyZU9mZnNldFVzID0gMDtcbiAgICB9KTtcbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgdGhpcy5zdGF0ZS5lbGFwc2VkICs9IGNsYW1wZWREdDtcblxuICAgIC8vIEFsd2F5cyBhbmltYXRlIG9yYml0YWwgbW90aW9uIGV2ZW4gb24gdGl0bGUvbW9kYWxzIGZvciBhIGxpdmluZyBjYW52YXNcbiAgICBmb3IgKGNvbnN0IHNhdCBvZiB0aGlzLnN0YXRlLnNhdGVsbGl0ZXMpIHtcbiAgICAgIHNhdC5hbmdsZSA9IChzYXQuYW5nbGUgKyBzYXQub3JiaXRTcGVlZFJhZCAqIGNsYW1wZWREdCkgJSAoTWF0aC5QSSAqIDIpO1xuICAgICAgc2F0LmVhcnRoUGhhc2UgPSAoc2F0LmVhcnRoUGhhc2UgKyBjbGFtcGVkRHQgKiAxLjQpICUgKE1hdGguUEkgKiAyKTtcbiAgICAgIGNvbnN0IGVyciA9IHNhdC5sb2NrZWQgPyAwIDogdGhpcy5nZXRUYXJnZXRVcyhzYXQpIC0gc2F0LnNsaWRlclVzO1xuICAgICAgLy8gVmlzdWFsIGNsb2NrIHNwZWVkIGRpZmZlcmVuY2UgZXhhZ2dlcmF0ZWQgc28gcGxheWVycyBzZWUgc2F0ZWxsaXRlIGNsb2NrIHJ1bm5pbmcgZmFzdGVyL3Nsb3dlclxuICAgICAgY29uc3QgcmF0ZUZhY3RvciA9IDEgKyBlcnIgKiAwLjAxNDtcbiAgICAgIHNhdC5jbG9ja1BoYXNlID0gKHNhdC5jbG9ja1BoYXNlICsgY2xhbXBlZER0ICogMS40ICogcmF0ZUZhY3RvcikgJSAoTWF0aC5QSSAqIDIpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUucGF1c2VkKSB7XG4gICAgICB0aGlzLnN0YXRlLmZsYXJlSW50ZW5zaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS5mbGFyZUludGVuc2l0eSAtIGNsYW1wZWREdCAqIDIpO1xuICAgICAgdGhpcy5zdGF0ZS5zY2FubGluZUludGVuc2l0eSA9IDAuMDggKyB0aGlzLnN0YXRlLmZsYXJlSW50ZW5zaXR5ICogMC44MjtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBQYXVzZSBzaGlmdCB0aW1lciAmIGhhemFyZHMgd2hpbGUgZWR1Y2F0aW9uYWwgcG9wdXAgaXMgb3BlblxuICAgIGlmICh0aGlzLnN0YXRlLmFjdGl2ZVBvcHVwUXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5yZWNvbXB1dGVNZXRyaWNzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gSGFuZGxlIHBvc3Qtc2hpZnQgY2VsZWJyYXRpb24gY291bnRkb3duXG4gICAgaWYgKHRoaXMuc3RhdGUuc2hpZnRDbGVhcmVkKSB7XG4gICAgICB0aGlzLnN0YXRlLnNoaWZ0Q2xlYXJUaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICB0aGlzLnN0YXRlLmZsYXJlSW50ZW5zaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS5mbGFyZUludGVuc2l0eSAtIGNsYW1wZWREdCAqIDIuMik7XG4gICAgICB0aGlzLnN0YXRlLnNjYW5saW5lSW50ZW5zaXR5ID0gMC4wOCArIHRoaXMuc3RhdGUuZmxhcmVJbnRlbnNpdHkgKiAwLjgyO1xuICAgICAgaWYgKHRoaXMuc3RhdGUuc2hpZnRDbGVhclRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5hZHZhbmNlQWZ0ZXJTaGlmdENsZWFyKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmdldEN1cnJlbnRTaGlmdCgpO1xuXG4gICAgLy8gU2hpZnQgdGltZXJcbiAgICB0aGlzLnN0YXRlLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLnRpbWVSZW1haW5pbmcgLSBjbGFtcGVkRHQpO1xuICAgIGlmICh0aGlzLnN0YXRlLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5zdGF0ZS5mYWlsUmVhc29uID0gJ1NoaWZ0IHdpbmRvdyBleHBpcmVkIGJlZm9yZSBhbGwgYXRvbWljIGNsb2NrcyB3ZXJlIHN5bmNocm9uaXplZC4nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFNvbGFyIGZsYXJlIHNjaGVkdWxlciAoU2hpZnRzIDMtNSlcbiAgICBpZiAoc2hpZnQuaGFzRmxhcmVzKSB7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5mbGFyZUFjdGl2ZSkge1xuICAgICAgICB0aGlzLnN0YXRlLmZsYXJlVGltZXIgLT0gY2xhbXBlZER0O1xuICAgICAgICB0aGlzLnN0YXRlLmZsYXJlSW50ZW5zaXR5ID0gTWF0aC5taW4oMSwgdGhpcy5zdGF0ZS5mbGFyZUludGVuc2l0eSArIGNsYW1wZWREdCAqIDMuNSk7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLmZsYXJlVGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMuZW5kU29sYXJGbGFyZSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0YXRlLmZsYXJlSW50ZW5zaXR5ID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS5mbGFyZUludGVuc2l0eSAtIGNsYW1wZWREdCAqIDIuMCk7XG4gICAgICAgIHRoaXMuc3RhdGUuZmxhcmVDb29sZG93biAtPSBjbGFtcGVkRHQ7XG4gICAgICAgIGlmICh0aGlzLnN0YXRlLmZsYXJlQ29vbGRvd24gPD0gMi40ICYmICF0aGlzLnN0YXRlLmZsYXJlV2FybmluZykge1xuICAgICAgICAgIHRoaXMuc3RhdGUuZmxhcmVXYXJuaW5nID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNmeD8uKCdmbGFyZV93YXJuJyk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuZmxhcmVDb29sZG93biA8PSAwKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyU29sYXJGbGFyZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdGUuZmxhcmVJbnRlbnNpdHkgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmZsYXJlSW50ZW5zaXR5IC0gY2xhbXBlZER0ICogMi4wKTtcbiAgICB9XG4gICAgdGhpcy5zdGF0ZS5zY2FubGluZUludGVuc2l0eSA9IDAuMDggKyB0aGlzLnN0YXRlLmZsYXJlSW50ZW5zaXR5ICogMC44NSArICh0aGlzLnN0YXRlLmZsYXJlV2FybmluZyA/IDAuMTYgOiAwKTtcblxuICAgIC8vIFVwZGF0ZSBsb2NrIGNoYXJnZSBvbiBhY3RpdmUgc2F0ZWxsaXRlIGFuZCBpbnRlZ3JpdHkgZHJhaW5cbiAgICBsZXQgdG90YWxEcmlmdEttID0gMDtcbiAgICBmb3IgKGNvbnN0IHNhdCBvZiB0aGlzLnN0YXRlLnNhdGVsbGl0ZXMpIHtcbiAgICAgIGNvbnN0IGVyciA9IHRoaXMuZ2V0RXJyb3JVcyhzYXQpO1xuICAgICAgdG90YWxEcmlmdEttICs9IGVyciAqIEtNX1BFUl9NSUNST1NFQ09ORDtcbiAgICAgIGlmICghc2F0LmxvY2tlZCkge1xuICAgICAgICBpZiAoZXJyIDw9IHNoaWZ0LnRvbGVyYW5jZVVzKSB7XG4gICAgICAgICAgc2F0LmxvY2tDaGFyZ2UgPSBNYXRoLm1pbigxLCBzYXQubG9ja0NoYXJnZSArIGNsYW1wZWREdCAqIDAuODUpO1xuICAgICAgICAgIGlmIChzYXQubG9ja0NoYXJnZSA+PSAxKSB7XG4gICAgICAgICAgICB0aGlzLmxvY2tTYXRlbGxpdGUoc2F0KTtcbiAgICAgICAgICAgIGlmICh0aGlzLnN0YXRlLnNoaWZ0Q2xlYXJlZCkgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBzYXQubG9ja0NoYXJnZSA9IE1hdGgubWF4KDAsIHNhdC5sb2NrQ2hhcmdlIC0gY2xhbXBlZER0ICogMS42KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGF2Z0RyaWZ0ID0gdG90YWxEcmlmdEttIC8gTWF0aC5tYXgoMSwgdGhpcy5zdGF0ZS5zYXRlbGxpdGVzLmxlbmd0aCk7XG4gICAgLy8gR2VudGxlIGludGVncml0eSBkcmFpbiBwcm9wb3J0aW9uYWwgdG8gR1BTIGRyaWZ0ICh2ZXJ5IGZvcmdpdmluZyBvbiBTaGlmdCAxKVxuICAgIGNvbnN0IHNoaWZ0RHJhaW5TY2FsZSA9IHRoaXMuc3RhdGUuc2hpZnROdW1iZXIgPT09IDEgPyAwLjE4IDogMC4yOCArIHRoaXMuc3RhdGUuc2hpZnROdW1iZXIgKiAwLjA3O1xuICAgIGlmIChhdmdEcmlmdCA+IDAuNikge1xuICAgICAgdGhpcy5zdGF0ZS5pbnRlZ3JpdHkgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmludGVncml0eSAtIGF2Z0RyaWZ0ICogc2hpZnREcmFpblNjYWxlICogY2xhbXBlZER0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0ZS5pbnRlZ3JpdHkgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhdGUuaW50ZWdyaXR5ICsgMy4wICogY2xhbXBlZER0KTtcbiAgICB9XG5cbiAgICB0aGlzLmRyaWZ0QWxlcnRDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZHJpZnRBbGVydENvb2xkb3duIC0gY2xhbXBlZER0KTtcbiAgICBpZiAodGhpcy5zdGF0ZS5pbnRlZ3JpdHkgPCAyNSAmJiB0aGlzLmRyaWZ0QWxlcnRDb29sZG93biA8PSAwKSB7XG4gICAgICB0aGlzLmRyaWZ0QWxlcnRDb29sZG93biA9IDQuMDtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2Z4Py4oJ2RyaWZ0X2FsZXJ0Jyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUuaW50ZWdyaXR5IDw9IDApIHtcbiAgICAgIHRoaXMuc3RhdGUubGl2ZXMgLT0gMTtcbiAgICAgIGlmICh0aGlzLnN0YXRlLmxpdmVzIDw9IDApIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgICB0aGlzLnN0YXRlLmZhaWxSZWFzb24gPSAnR2xvYmFsIE5hdiBzaWduYWwgaW50ZWdyaXR5IGNvbGxhcHNlZCBkdWUgdG8gcmVsYXRpdmlzdGljIGNsb2NrIGRyaWZ0Lic7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhdGUuaW50ZWdyaXR5ID0gMTAwO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TZng/LignZHJpZnRfYWxlcnQnKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZU1ldHJpY3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlTWV0cmljcygpOiB2b2lkIHtcbiAgICBjb25zdCBzYXRzID0gdGhpcy5zdGF0ZS5zYXRlbGxpdGVzO1xuICAgIGlmIChzYXRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGxldCBkcmlmdFN1bSA9IDA7XG4gICAgbGV0IGxvY2tlZCA9IDA7XG4gICAgZm9yIChjb25zdCBzIG9mIHNhdHMpIHtcbiAgICAgIGlmIChzLmxvY2tlZCkgbG9ja2VkICs9IDE7XG4gICAgICBkcmlmdFN1bSArPSB0aGlzLmdldERyaWZ0S20ocyk7XG4gICAgfVxuICAgIHRoaXMuc3RhdGUubG9ja2VkQ291bnQgPSBsb2NrZWQ7XG4gICAgdGhpcy5zdGF0ZS50b3RhbFNhdGVsbGl0ZXMgPSBzYXRzLmxlbmd0aDtcbiAgICB0aGlzLnN0YXRlLmF2Z0RyaWZ0S20gPSBkcmlmdFN1bSAvIHNhdHMubGVuZ3RoO1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZ2V0QWN0aXZlU2F0ZWxsaXRlKCk7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVEcmlmdEttID0gYWN0aXZlID8gdGhpcy5nZXREcmlmdEttKGFjdGl2ZSkgOiB0aGlzLnN0YXRlLmF2Z0RyaWZ0S207XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHTE9TU0FSWV9FTlRSSUVTLCBTSElGVFMsIFNMSURFUl9NQVgsIFNMSURFUl9NSU4gfSBmcm9tICcuL3NoaWZ0cyc7XG5pbXBvcnQgdHlwZSB7IFNpbXVsYXRpb24gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgcmVuZGVyRXF1aXZhbGVuY2VNaW5pQ2FudmFzIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0TmV3OiAoKSA9PiB2b2lkO1xuICBvbkNvbnRpbnVlOiAoKSA9PiB2b2lkO1xuICBvblJldHJ5U2hpZnQ6ICgpID0+IHZvaWQ7XG4gIG9uQmFja1RvVGl0bGU6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgb25VbmxvY2tBdWRpbzogKCkgPT4gdm9pZDtcbiAgb25VaUNsaWNrOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVVJIHtcbiAgcHJpdmF0ZSBzaW06IFNpbXVsYXRpb247XG4gIHByaXZhdGUgY2I6IFVJQ2FsbGJhY2tzO1xuICBwcml2YXRlIGRyYWdnaW5nU2xpZGVyID0gZmFsc2U7XG4gIHByaXZhdGUgZ2xvc3NhcnlPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFJlbmRlcmVkUG9wdXBJZCA9ICcnO1xuICBwcml2YXRlIGxhc3RTYXRDb3VudCA9IC0xO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgaHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZCcpITtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBjb25jZXB0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZ2xvc3NhcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZW5kT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtb3ZlcmxheScpITtcblxuICBwcml2YXRlIGh1ZFNoaWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zaGlmdCcpITtcbiAgcHJpdmF0ZSBodWRTaGlmdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zaGlmdC10aXRsZScpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuICBwcml2YXRlIGh1ZEludGVncml0eUJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW50ZWdyaXR5LWJhcicpITtcbiAgcHJpdmF0ZSBodWRTaGllbGRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zaGllbGRzJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSE7XG4gIHByaXZhdGUgc3RhdHVzQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1iYW5uZXInKSE7XG4gIHByaXZhdGUgc3RhdHVzQmFubmVyVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYmFubmVyLXRleHQnKSE7XG5cbiAgcHJpdmF0ZSBzYXRUYWJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NhdC10YWJzJykhO1xuICBwcml2YXRlIHRlbGVTYXROYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtc2F0LW5hbWUnKSE7XG4gIHByaXZhdGUgdGVsZU9yYml0TmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLW9yYml0LW5hbWUnKSE7XG4gIHByaXZhdGUgdGVsZUxvY2tCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLWxvY2stYmFkZ2UnKSE7XG4gIHByaXZhdGUgdGVsZUFsdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLWFsdCcpITtcbiAgcHJpdmF0ZSB0ZWxlU3BkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtc3BkJykhO1xuICBwcml2YXRlIHRlbGVHciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLWdyJykhO1xuICBwcml2YXRlIHRlbGVTciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLXNyJykhO1xuICBwcml2YXRlIHRlbGVGbGFyZVJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLWZsYXJlLXJvdycpITtcbiAgcHJpdmF0ZSB0ZWxlRmxhcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVsZS1mbGFyZScpITtcbiAgcHJpdmF0ZSB0ZWxlSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlLWhpbnQnKSE7XG4gIHByaXZhdGUgdGVsZURyaWZ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtZHJpZnQnKSE7XG4gIHByaXZhdGUgdGVsZURyaWZ0U3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbGUtZHJpZnQtc3ViJykhO1xuXG4gIHByaXZhdGUgc2xpZGVyVmFsRGlzcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItdmFsLWRpc3BsYXknKSE7XG4gIHByaXZhdGUgbnVtYmVybGluZVRyYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ251bWJlcmxpbmUtdHJhY2snKSE7XG4gIHByaXZhdGUgbmxGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25sLWZpbGwnKSE7XG4gIHByaXZhdGUgbmxUaWNrcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdubC10aWNrcycpITtcbiAgcHJpdmF0ZSBubFRodW1iID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25sLXRodW1iJykhO1xuICBwcml2YXRlIGJ0bkxvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxvY2snKSE7XG5cbiAgcHJpdmF0ZSBidG5Db250aW51ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29udGludWUnKSE7XG4gIHByaXZhdGUgdGl0bGVIaWdoc2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGlnaHNjb3JlJykhO1xuXG4gIHByaXZhdGUgY29uY2VwdEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYmFkZ2UnKSE7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29uY2VwdFZpc3VhbFdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC12aXN1YWwtd3JhcCcpITtcbiAgcHJpdmF0ZSBlcXVpdkNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcXVpdi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdEZvcm11bGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1mb3JtdWxhJykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXAnKSE7XG4gIHByaXZhdGUgYnRuQ29uY2VwdE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtbmV4dCcpITtcblxuICBwcml2YXRlIGVuZEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1iYWRnZScpITtcbiAgcHJpdmF0ZSBlbmRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtdGl0bGUnKSE7XG4gIHByaXZhdGUgZW5kQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtYm9keScpITtcbiAgcHJpdmF0ZSBlbmRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc2NvcmUnKSE7XG4gIHByaXZhdGUgZW5kSGlnaHNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1oaWdoc2NvcmUnKSE7XG4gIHByaXZhdGUgZW5kU2hpZnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNoaWZ0JykhO1xuICBwcml2YXRlIGJ0bkVuZFByaW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVuZC1wcmltYXJ5JykhO1xuXG4gIGNvbnN0cnVjdG9yKHNpbTogU2ltdWxhdGlvbiwgY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5idWlsZE51bWJlckxpbmVUaWNrcygpO1xuICAgIHRoaXMuYnVpbGRHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZE51bWJlckxpbmVUaWNrcygpOiB2b2lkIHtcbiAgICB0aGlzLm5sVGlja3MuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgcmFuZ2UgPSBTTElERVJfTUFYIC0gU0xJREVSX01JTjtcbiAgICBmb3IgKGxldCB2ID0gU0xJREVSX01JTjsgdiA8PSBTTElERVJfTUFYOyB2ICs9IDUpIHtcbiAgICAgIGNvbnN0IHBjdCA9ICgodiAtIFNMSURFUl9NSU4pIC8gcmFuZ2UpICogMTAwO1xuICAgICAgY29uc3QgdGljayA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGljay5jbGFzc05hbWUgPSB2ICUgMTAgPT09IDAgPyAnbmwtdGljayBtYWpvcicgOiAnbmwtdGljayc7XG4gICAgICB0aWNrLnN0eWxlLmxlZnQgPSBgJHtwY3R9JWA7XG4gICAgICB0aGlzLm5sVGlja3MuYXBwZW5kQ2hpbGQodGljayk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIGNvbnN0IGxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcbiAgICBsaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZW50cnkgb2YgR0xPU1NBUllfRU5UUklFUykge1xuICAgICAgY29uc3QgaXRlbSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgaXRlbS5jbGFzc05hbWUgPSAnZ2xvc3NhcnktaXRlbSc7XG4gICAgICBpdGVtLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWl0ZW0taGVhZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7ZW50cnkudGVybX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJnbG9zc2FyeS10YWdcIj4ke2VudHJ5LnRhZ308L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtlbnRyeS5wbGFpbkRlZmluaXRpb259PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1leFwiPkV4YW1wbGU6ICR7ZW50cnkuZXhhbXBsZX08L2Rpdj5cbiAgICAgIGA7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCB1bmxvY2sgPSAoKSA9PiB0aGlzLmNiLm9uVW5sb2NrQXVkaW8oKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuY2Iub25TdGFydE5ldygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5jYi5vbkNvbnRpbnVlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNvbmNlcHROZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLnNpbS5kaXNtaXNzQ3VycmVudFBvcHVwKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5zZXRHbG9zc2FyeU9wZW4odHJ1ZSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc2V0R2xvc3NhcnlPcGVuKGZhbHNlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblJldHJ5U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuRW5kUHJpbWFyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgaWYgKHRoaXMuc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICAgIHRoaXMuY2Iub25TdGFydE5ldygpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jYi5vblJldHJ5U2hpZnQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZW5kLXRpdGxlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmNiLm9uQmFja1RvVGl0bGUoKTtcbiAgICB9KTtcblxuICAgIC8vIE51ZGdlIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1pbnVzLTUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuc2ltLm51ZGdlU2xpZGVyKC01KTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1pbnVzLTEnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuc2ltLm51ZGdlU2xpZGVyKC0xKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsdXMtMScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5zaW0ubnVkZ2VTbGlkZXIoMSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbHVzLTUnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuc2ltLm51ZGdlU2xpZGVyKDUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Mb2NrLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLnNpbS50cnlNYW51YWxMb2NrKCk7XG4gICAgfSk7XG5cbiAgICAvLyBQb2ludGVyIGRyYWcgb24gTnVtYmVyLUxpbmUgU2xpZGVyXG4gICAgY29uc3QgdXBkYXRlRnJvbUNsaWVudFggPSAoY2xpZW50WDogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5udW1iZXJsaW5lVHJhY2suZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAocmVjdC53aWR0aCA8PSAwKSByZXR1cm47XG4gICAgICBjb25zdCByYXRpbyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChjbGllbnRYIC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGgpKTtcbiAgICAgIGNvbnN0IHZhbCA9IFNMSURFUl9NSU4gKyByYXRpbyAqIChTTElERVJfTUFYIC0gU0xJREVSX01JTik7XG4gICAgICB0aGlzLnNpbS5zZXRBY3RpdmVTbGlkZXIodmFsLCB0cnVlKTtcbiAgICB9O1xuXG4gICAgdGhpcy5udW1iZXJsaW5lVHJhY2suYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmRyYWdnaW5nU2xpZGVyID0gdHJ1ZTtcbiAgICAgIHRoaXMubnVtYmVybGluZVRyYWNrLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgIHVwZGF0ZUZyb21DbGllbnRYKGUuY2xpZW50WCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm51bWJlcmxpbmVUcmFjay5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuZHJhZ2dpbmdTbGlkZXIpIHJldHVybjtcbiAgICAgIHVwZGF0ZUZyb21DbGllbnRYKGUuY2xpZW50WCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBzdG9wRHJhZyA9ICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdTbGlkZXIgPSBmYWxzZTtcbiAgICB9O1xuICAgIHRoaXMubnVtYmVybGluZVRyYWNrLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHN0b3BEcmFnKTtcbiAgICB0aGlzLm51bWJlcmxpbmVUcmFjay5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgc3RvcERyYWcpO1xuICB9XG5cbiAgcHVibGljIHNldEdsb3NzYXJ5T3BlbihvcGVuOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeU9wZW4gPSBvcGVuO1xuICAgIHRoaXMuZ2xvc3NhcnlPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFvcGVuKTtcbiAgICB0aGlzLnNpbS5zdGF0ZS5wYXVzZWQgPSBvcGVuO1xuICB9XG5cbiAgcHVibGljIGlzR2xvc3NhcnlPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmdsb3NzYXJ5T3BlbjtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICB9XG5cbiAgcHVibGljIGNvbmZpZ3VyZVRpdGxlU2F2ZShoaWdoU2NvcmU6IG51bWJlciwgaGlnaGVzdFNoaWZ0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlSGlnaHNjb3JlLnRleHRDb250ZW50ID0gYEJFU1QgU0NPUkU6ICR7aGlnaFNjb3JlfWA7XG4gICAgaWYgKGhpZ2hlc3RTaGlmdCA+IDEpIHtcbiAgICAgIHRoaXMuYnRuQ29udGludWUudGV4dENvbnRlbnQgPSBgQ09OVElOVUUgU0hJRlQgJHtoaWdoZXN0U2hpZnR9YDtcbiAgICAgIHRoaXMuYnRuQ29udGludWUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuQ29udGludWUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzdCA9IHRoaXMuc2ltLnN0YXRlO1xuXG4gICAgLy8gU2NyZWVuIHZpc2liaWxpdHlcbiAgICBjb25zdCBpc1RpdGxlID0gc3Quc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzUGxheWluZyA9IHN0LnNjcmVlbiA9PT0gJ3BsYXlpbmcnO1xuICAgIGNvbnN0IGlzRW5kID0gc3Quc2NyZWVuID09PSAnZ2FtZW92ZXInIHx8IHN0LnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgIGNvbnN0IGhhc1BvcHVwID0gaXNQbGF5aW5nICYmIHN0LmFjdGl2ZVBvcHVwUXVldWUubGVuZ3RoID4gMDtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nIHx8IGhhc1BvcHVwIHx8IHRoaXMuZ2xvc3NhcnlPcGVuKTtcbiAgICB0aGlzLmVuZE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzRW5kKTtcblxuICAgIGlmIChpc1RpdGxlKSB7XG4gICAgICB0aGlzLmNvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChpc0VuZCkge1xuICAgICAgdGhpcy5jb25jZXB0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGNvbnN0IHdvbiA9IHN0LnNjcmVlbiA9PT0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5lbmRCYWRnZS50ZXh0Q29udGVudCA9IHdvbiA/ICdNSVNTSU9OIEFDQ09NUExJU0hFRCcgOiAnU0hJRlQgSU5URVJSVVBURUQnO1xuICAgICAgdGhpcy5lbmRUaXRsZS50ZXh0Q29udGVudCA9IHdvbiA/ICdNYXN0ZXIgUmVsYXRpdmlzdGljIEVuZ2luZWVyIScgOiAnTmF2aWdhdGlvbiBEcmlmdCBBbGVydCc7XG4gICAgICB0aGlzLmVuZEJvZHkudGV4dENvbnRlbnQgPSB3b25cbiAgICAgICAgPyAnWW91IGtlcHQgdGhlIGVudGlyZSBHbG9iYWwgTmF2IHNhdGVsbGl0ZSBjb25zdGVsbGF0aW9uIHN5bmNocm9uaXplZCBhY3Jvc3MgU3BlY2lhbCBSZWxhdGl2aXR5LCBHZW5lcmFsIFJlbGF0aXZpdHksIGFuZCBnZW9tYWduZXRpYyBzb2xhciBzdG9ybXMhJ1xuICAgICAgICA6IHN0LmZhaWxSZWFzb24gfHwgJ0dsb2JhbCBOYXYgZHJpZnRlZCBvZmYgdGFyZ2V0LiBSZS1jYWxpYnJhdGUgdGhlIGF0b21pYyBjbG9ja3MgYW5kIHRyeSBhZ2FpbiEnO1xuICAgICAgdGhpcy5lbmRTY29yZS50ZXh0Q29udGVudCA9IGAke3N0LnNjb3JlfWA7XG4gICAgICB0aGlzLmVuZEhpZ2hzY29yZS50ZXh0Q29udGVudCA9IGAke3N0LmhpZ2hTY29yZX1gO1xuICAgICAgdGhpcy5lbmRTaGlmdC50ZXh0Q29udGVudCA9IGAke3N0LnNoaWZ0TnVtYmVyfS8ke1NISUZUUy5sZW5ndGh9YDtcbiAgICAgIHRoaXMuYnRuRW5kUHJpbWFyeS50ZXh0Q29udGVudCA9IHdvbiA/ICdQTEFZIEFHQUlOJyA6ICdSRVRSWSBTSElGVCc7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGxheWluZyBIVUQgdXBkYXRlc1xuICAgIGNvbnN0IHNoaWZ0ID0gdGhpcy5zaW0uZ2V0Q3VycmVudFNoaWZ0KCk7XG4gICAgdGhpcy5odWRTaGlmdC50ZXh0Q29udGVudCA9IGAke3NoaWZ0LnNoaWZ0TnVtYmVyfS8ke1NISUZUUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZFNoaWZ0VGl0bGUudGV4dENvbnRlbnQgPSBzaGlmdC50aXRsZTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYCR7c3Quc2NvcmV9YDtcblxuICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHN0LnRpbWVSZW1haW5pbmcgLyA2MCk7XG4gICAgY29uc3Qgc2VjcyA9IE1hdGguZmxvb3Ioc3QudGltZVJlbWFpbmluZyAlIDYwKTtcbiAgICB0aGlzLmh1ZFRpbWVyLnRleHRDb250ZW50ID0gYCR7U3RyaW5nKG1pbnMpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHNlY3MpLnBhZFN0YXJ0KDIsICcwJyl9YDtcblxuICAgIHRoaXMuaHVkSW50ZWdyaXR5QmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdC5pbnRlZ3JpdHkpKS50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMuaHVkSW50ZWdyaXR5QmFyLnN0eWxlLmJhY2tncm91bmQgPVxuICAgICAgc3QuaW50ZWdyaXR5IDwgMzBcbiAgICAgICAgPyAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjZmY0ZjZkLCAjZmY4YjUyKSdcbiAgICAgICAgOiBzdC5pbnRlZ3JpdHkgPCA2MFxuICAgICAgICAgID8gJ2xpbmVhci1ncmFkaWVudCg5MGRlZywgI2ZmYjM0NywgI2ZmZTA3ZCknXG4gICAgICAgICAgOiAnbGluZWFyLWdyYWRpZW50KDkwZGVnLCAjMzRmNWEwLCAjMzhlOGZmKSc7XG4gICAgdGhpcy5odWRTaGllbGRzLnRleHRDb250ZW50ID0gJ1x1MjVDRicucmVwZWF0KE1hdGgubWF4KDAsIHN0LmxpdmVzKSkgKyAnXHUyNUNCJy5yZXBlYXQoTWF0aC5tYXgoMCwgMyAtIHN0LmxpdmVzKSk7XG5cbiAgICAvLyBTdGF0dXMgYmFubmVyIChTaGlmdCBDbGVhcmVkIG9yIFNvbGFyIEZsYXJlKVxuICAgIGlmIChzdC5zaGlmdENsZWFyZWQpIHtcbiAgICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LmFkZCgnY2xlYXJlZCcpO1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXJUZXh0LnRleHRDb250ZW50ID0gYFNISUZUICR7c2hpZnQuc2hpZnROdW1iZXJ9IENPTVBMRVRFIFx1MjAyMiBBTEwgQVRPTUlDIENMT0NLUyBMT0NLRUQhYDtcbiAgICB9IGVsc2UgaWYgKHN0LmZsYXJlQWN0aXZlKSB7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2NsZWFyZWQnKTtcbiAgICAgIHRoaXMuc3RhdHVzQmFubmVyVGV4dC50ZXh0Q29udGVudCA9IGBTT0xBUiBGTEFSRSBBQ1RJVkUgKCR7c3QuZmxhcmVUaW1lci50b0ZpeGVkKDEpfXMpIFx1MjAyMiBSRS1DSEVDSyBPRkZTRVQhYDtcbiAgICB9IGVsc2UgaWYgKHN0LmZsYXJlV2FybmluZykge1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdjbGVhcmVkJyk7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lclRleHQudGV4dENvbnRlbnQgPSAnV0FSTklORzogU09MQVIgRkxBUkUgSU5DT01JTkcgXHUyMDE0IEVYUEVDVCBDUlQgU1RBVElDJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gU2F0ZWxsaXRlIHNlbGVjdG9yIHRhYnNcbiAgICBpZiAodGhpcy5sYXN0U2F0Q291bnQgIT09IHN0LnNhdGVsbGl0ZXMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxhc3RTYXRDb3VudCA9IHN0LnNhdGVsbGl0ZXMubGVuZ3RoO1xuICAgICAgdGhpcy5zYXRUYWJzLmlubmVySFRNTCA9ICcnO1xuICAgICAgaWYgKHN0LnNhdGVsbGl0ZXMubGVuZ3RoID4gMSkge1xuICAgICAgICBzdC5zYXRlbGxpdGVzLmZvckVhY2goKHMsIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdzYXQtdGFiJztcbiAgICAgICAgICBidG4uZGF0YXNldC5pZHggPSBTdHJpbmcoaWR4KTtcbiAgICAgICAgICBidG4udGV4dENvbnRlbnQgPSBzLmxhYmVsO1xuICAgICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuY2Iub25VbmxvY2tBdWRpbygpO1xuICAgICAgICAgICAgdGhpcy5zaW0uc2VsZWN0U2F0ZWxsaXRlKGlkeCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgdGhpcy5zYXRUYWJzLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHRhYkJ0bnMgPSB0aGlzLnNhdFRhYnMucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zYXQtdGFiJyk7XG4gICAgdGFiQnRucy5mb3JFYWNoKChidG4sIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgc2F0ID0gc3Quc2F0ZWxsaXRlc1tpZHhdO1xuICAgICAgaWYgKCFzYXQpIHJldHVybjtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBpZHggPT09IHN0LmFjdGl2ZVNhdEluZGV4KTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdsb2NrZWQnLCBzYXQubG9ja2VkKTtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHNhdC5sb2NrZWQgPyBgJHtzYXQubGFiZWx9IFx1MjcxM2AgOiBzYXQubGFiZWw7XG4gICAgfSk7XG5cbiAgICAvLyBBY3RpdmUgU2F0ZWxsaXRlIFRlbGVtZXRyeVxuICAgIGNvbnN0IHNhdCA9IHRoaXMuc2ltLmdldEFjdGl2ZVNhdGVsbGl0ZSgpO1xuICAgIGlmIChzYXQpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuc2ltLmdldFRhcmdldFVzKHNhdCk7XG4gICAgICBjb25zdCBlcnIgPSB0aGlzLnNpbS5nZXRFcnJvclVzKHNhdCk7XG4gICAgICBjb25zdCBkcmlmdEttID0gdGhpcy5zaW0uZ2V0RHJpZnRLbShzYXQpO1xuICAgICAgY29uc3QgaW5SYW5nZSA9IGVyciA8PSBzaGlmdC50b2xlcmFuY2VVcztcblxuICAgICAgdGhpcy50ZWxlU2F0TmFtZS50ZXh0Q29udGVudCA9IHNhdC5sYWJlbDtcbiAgICAgIHRoaXMudGVsZU9yYml0TmFtZS50ZXh0Q29udGVudCA9IHNhdC5vcmJpdE5hbWU7XG4gICAgICB0aGlzLnRlbGVBbHQudGV4dENvbnRlbnQgPSBgJHtzYXQuYWx0aXR1ZGVLbS50b0xvY2FsZVN0cmluZygpfSBrbWA7XG4gICAgICB0aGlzLnRlbGVTcGQudGV4dENvbnRlbnQgPSBgJHtzYXQuc3BlZWRLbWgudG9Mb2NhbGVTdHJpbmcoKX0ga20vaGA7XG4gICAgICB0aGlzLnRlbGVHci50ZXh0Q29udGVudCA9IGArJHtzYXQuZ3JTcGVlZHVwVXN9IFx1MDBCNXMvZGA7XG4gICAgICB0aGlzLnRlbGVTci50ZXh0Q29udGVudCA9IGAke3NhdC5zclNsb3dkb3duVXN9IFx1MDBCNXMvZGA7XG5cbiAgICAgIGlmIChzdC5mbGFyZUFjdGl2ZSB8fCBzYXQuZmxhcmVPZmZzZXRVcyAhPT0gMCkge1xuICAgICAgICB0aGlzLnRlbGVGbGFyZVJvdy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgY29uc3Qgc2lnbiA9IHNhdC5mbGFyZU9mZnNldFVzID49IDAgPyAnKycgOiAnJztcbiAgICAgICAgdGhpcy50ZWxlRmxhcmUudGV4dENvbnRlbnQgPSBgJHtzaWdufSR7c2F0LmZsYXJlT2Zmc2V0VXN9IFx1MDBCNXMvZGA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnRlbGVGbGFyZVJvdy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHNoaWZ0LnNoaWZ0TnVtYmVyID09PSAxKSB7XG4gICAgICAgIGNvbnN0IGZsYXJlUGFydCA9IHNhdC5mbGFyZU9mZnNldFVzICE9PSAwXG4gICAgICAgICAgPyBgICsgKCR7c2F0LmZsYXJlT2Zmc2V0VXMgPj0gMCA/ICcrJyA6ICcnfSR7c2F0LmZsYXJlT2Zmc2V0VXN9KWBcbiAgICAgICAgICA6ICcnO1xuICAgICAgICB0aGlzLnRlbGVIaW50LnRleHRDb250ZW50ID0gYFRhcmdldCA9ICske3NhdC5nclNwZWVkdXBVc30gKyAoJHtzYXQuc3JTbG93ZG93blVzfSkke2ZsYXJlUGFydH0gPSAke3RhcmdldCA+PSAwID8gJysnIDogJyd9JHt0YXJnZXR9IFx1MDBCNXMvZGA7XG4gICAgICB9IGVsc2UgaWYgKHN0LmZsYXJlQWN0aXZlKSB7XG4gICAgICAgIHRoaXMudGVsZUhpbnQudGV4dENvbnRlbnQgPSAnTGl2ZSBUYXJnZXQgPSBHUiArIFNSICsgRmxhcmUgU3RhdGljJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudGVsZUhpbnQudGV4dENvbnRlbnQgPSAnQ29tYmluZSBHUiAoK2FsdGl0dWRlKSArIFNSICgtc3BlZWQpJztcbiAgICAgIH1cblxuICAgICAgLy8gTG9jayBiYWRnZVxuICAgICAgdGhpcy50ZWxlTG9ja0JhZGdlLmNsYXNzTGlzdC5yZW1vdmUoJ2xvY2tlZCcsICdpbi1yYW5nZScpO1xuICAgICAgaWYgKHNhdC5sb2NrZWQpIHtcbiAgICAgICAgdGhpcy50ZWxlTG9ja0JhZGdlLnRleHRDb250ZW50ID0gJ0xPQ0tFRCc7XG4gICAgICAgIHRoaXMudGVsZUxvY2tCYWRnZS5jbGFzc0xpc3QuYWRkKCdsb2NrZWQnKTtcbiAgICAgIH0gZWxzZSBpZiAoaW5SYW5nZSkge1xuICAgICAgICB0aGlzLnRlbGVMb2NrQmFkZ2UudGV4dENvbnRlbnQgPSBgTE9DS0lORyAke01hdGgucm91bmQoc2F0LmxvY2tDaGFyZ2UgKiAxMDApfSVgO1xuICAgICAgICB0aGlzLnRlbGVMb2NrQmFkZ2UuY2xhc3NMaXN0LmFkZCgnaW4tcmFuZ2UnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudGVsZUxvY2tCYWRnZS50ZXh0Q29udGVudCA9ICdEUklGVElORyc7XG4gICAgICB9XG5cbiAgICAgIC8vIEdsb2JhbCBOYXYgRHJpZnQgUmVhZG91dFxuICAgICAgdGhpcy50ZWxlRHJpZnQuY2xhc3NMaXN0LnJlbW92ZSgnbmVhcicsICdwaW5wb2ludCcpO1xuICAgICAgaWYgKGVyciA9PT0gMCB8fCBzYXQubG9ja2VkKSB7XG4gICAgICAgIHRoaXMudGVsZURyaWZ0LnRleHRDb250ZW50ID0gJzAuMCBtJztcbiAgICAgICAgdGhpcy50ZWxlRHJpZnQuY2xhc3NMaXN0LmFkZCgncGlucG9pbnQnKTtcbiAgICAgICAgdGhpcy50ZWxlRHJpZnRTdWIudGV4dENvbnRlbnQgPSAnUGlucG9pbnQgR2xvYmFsIE5hdiBhY2N1cmFjeSEnO1xuICAgICAgfSBlbHNlIGlmIChkcmlmdEttIDwgMS4wKSB7XG4gICAgICAgIHRoaXMudGVsZURyaWZ0LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChkcmlmdEttICogMTAwMCl9IG0vZGF5YDtcbiAgICAgICAgdGhpcy50ZWxlRHJpZnQuY2xhc3NMaXN0LmFkZCgnbmVhcicpO1xuICAgICAgICB0aGlzLnRlbGVEcmlmdFN1Yi50ZXh0Q29udGVudCA9IGluUmFuZ2UgPyAnSG9sZCBzdGVhZHkgb3IgdGFwIExPQ0sgU1lOQycgOiAnVmVyeSBjbG9zZSBcdTIwMTQgZmluZS10dW5lIFx1MDBCMTEnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50ZWxlRHJpZnQudGV4dENvbnRlbnQgPSBgJHtkcmlmdEttLnRvRml4ZWQoMSl9IGttL2RheWA7XG4gICAgICAgIHRoaXMudGVsZURyaWZ0U3ViLnRleHRDb250ZW50ID0gJ0hpZ2ggR1BTIGVycm9yIFx1MjAxNCBzbGlkZSB0b3dhcmQgdGFyZ2V0JztcbiAgICAgIH1cblxuICAgICAgLy8gTnVtYmVyLWxpbmUgc2xpZGVyIHZpc3VhbCB1cGRhdGVcbiAgICAgIGNvbnN0IHNpZ24gPSBzYXQuc2xpZGVyVXMgPiAwID8gJysnIDogJyc7XG4gICAgICB0aGlzLnNsaWRlclZhbERpc3BsYXkudGV4dENvbnRlbnQgPSBgJHtzaWdufSR7c2F0LnNsaWRlclVzfSBcdTAwQjVzL2RheWA7XG4gICAgICB0aGlzLm51bWJlcmxpbmVUcmFjay5zZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWVub3cnLCBTdHJpbmcoc2F0LnNsaWRlclVzKSk7XG5cbiAgICAgIGNvbnN0IHBjdCA9ICgoc2F0LnNsaWRlclVzIC0gU0xJREVSX01JTikgLyAoU0xJREVSX01BWCAtIFNMSURFUl9NSU4pKSAqIDEwMDtcbiAgICAgIHRoaXMubmxUaHVtYi5zdHlsZS5sZWZ0ID0gYCR7cGN0fSVgO1xuICAgICAgdGhpcy5ubFRodW1iLmNsYXNzTGlzdC50b2dnbGUoJ2luLXJhbmdlJywgaW5SYW5nZSB8fCBzYXQubG9ja2VkKTtcblxuICAgICAgY29uc3QgemVyb1BjdCA9IDUwO1xuICAgICAgY29uc3QgZmlsbExlZnQgPSBNYXRoLm1pbih6ZXJvUGN0LCBwY3QpO1xuICAgICAgY29uc3QgZmlsbFdpZHRoID0gTWF0aC5hYnMocGN0IC0gemVyb1BjdCk7XG4gICAgICB0aGlzLm5sRmlsbC5zdHlsZS5sZWZ0ID0gYCR7ZmlsbExlZnR9JWA7XG4gICAgICB0aGlzLm5sRmlsbC5zdHlsZS53aWR0aCA9IGAke2ZpbGxXaWR0aH0lYDtcbiAgICAgIHRoaXMubmxGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2luLXJhbmdlJywgaW5SYW5nZSB8fCBzYXQubG9ja2VkKTtcblxuICAgICAgdGhpcy5idG5Mb2NrLmNsYXNzTGlzdC50b2dnbGUoJ3JlYWR5JywgaW5SYW5nZSAmJiAhc2F0LmxvY2tlZCk7XG4gICAgICB0aGlzLmJ0bkxvY2suY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgc2F0LmxvY2tlZCk7XG4gICAgICB0aGlzLmJ0bkxvY2sudGV4dENvbnRlbnQgPSBzYXQubG9ja2VkXG4gICAgICAgID8gJ0xPQ0tFRCBcdTI3MTMnXG4gICAgICAgIDogaW5SYW5nZVxuICAgICAgICAgID8gJ0xPQ0sgU1lOQyEnXG4gICAgICAgICAgOiAnTE9DSyBTWU5DJztcbiAgICB9XG5cbiAgICAvLyBDb25jZXB0IC8gVHV0b3JpYWwgTW9kYWxcbiAgICBjb25zdCBwb3B1cCA9IHN0LmFjdGl2ZVBvcHVwUXVldWVbMF07XG4gICAgaWYgKHBvcHVwKSB7XG4gICAgICB0aGlzLmNvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgaWYgKHRoaXMubGFzdFJlbmRlcmVkUG9wdXBJZCAhPT0gcG9wdXAuaWQpIHtcbiAgICAgICAgdGhpcy5sYXN0UmVuZGVyZWRQb3B1cElkID0gcG9wdXAuaWQ7XG4gICAgICAgIHRoaXMuY29uY2VwdEJhZGdlLnRleHRDb250ZW50ID0gcG9wdXAuYmFkZ2U7XG4gICAgICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gcG9wdXAudGl0bGU7XG4gICAgICAgIHRoaXMuY29uY2VwdEJvZHkudGV4dENvbnRlbnQgPSBwb3B1cC5ib2R5O1xuICAgICAgICB0aGlzLmJ0bkNvbmNlcHROZXh0LnRleHRDb250ZW50ID0gcG9wdXAuY3RhTGFiZWw7XG5cbiAgICAgICAgaWYgKHBvcHVwLmZvcm11bGEpIHtcbiAgICAgICAgICB0aGlzLmNvbmNlcHRGb3JtdWxhLnRleHRDb250ZW50ID0gcG9wdXAuZm9ybXVsYTtcbiAgICAgICAgICB0aGlzLmNvbmNlcHRGb3JtdWxhLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuY29uY2VwdEZvcm11bGEuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAocG9wdXAudGlwKSB7XG4gICAgICAgICAgdGhpcy5jb25jZXB0VGlwLnRleHRDb250ZW50ID0gcG9wdXAudGlwO1xuICAgICAgICAgIHRoaXMuY29uY2VwdFRpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmNvbmNlcHRUaXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLmNvbmNlcHRWaXN1YWxXcmFwLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHBvcHVwLnZpc3VhbCAhPT0gJ2VxdWl2YWxlbmNlJyk7XG4gICAgICB9XG5cbiAgICAgIGlmIChwb3B1cC52aXN1YWwgPT09ICdlcXVpdmFsZW5jZScpIHtcbiAgICAgICAgcmVuZGVyRXF1aXZhbGVuY2VNaW5pQ2FudmFzKHRoaXMuZXF1aXZDYW52YXMsIHN0LmVsYXBzZWQpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5sYXN0UmVuZGVyZWRQb3B1cElkID0gJyc7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBPcmJpdGFsUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IFNpbXVsYXRpb24sIHR5cGUgU2Z4RXZlbnQgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBHYW1lSGFuZGxlLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgR2FtZVVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgaGlnaGVzdFNoaWZ0OiAxLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG59O1xuXG5jb25zdCBTQVZFX0tFWSA9ICdzcGFjZXRpbWVfY2xvY2tfc3luY192MSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIEBmb250LWZhY2UgZm9udHMgc28gY2FudmFzIHRleHQgcmVuZGVycyBjcmlzcGx5XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbZG9jdW1lbnQuZm9udHMucmVhZHksIG5ldyBQcm9taXNlKChyKSA9PiBzZXRUaW1lb3V0KHIsIDQwMCkpXSk7XG4gIH1cblxuICAvLyBMb2FkIHBlcnNpc3RlbnQgcHJvZ3Jlc3MgdmlhIEBwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm1cbiAgY29uc3QgcmF3U2F2ZSA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHNhdmVEYXRhOiBTYXZlRGF0YSA9IHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhd1NhdmU/LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3U2F2ZS5oaWdoU2NvcmUpIDogMCxcbiAgICBoaWdoZXN0U2hpZnQ6IE51bWJlci5pc0Zpbml0ZShyYXdTYXZlPy5oaWdoZXN0U2hpZnQpXG4gICAgICA/IE1hdGgubWF4KDEsIE1hdGgubWluKDUsIE51bWJlcihyYXdTYXZlLmhpZ2hlc3RTaGlmdCkpKVxuICAgICAgOiAxLFxuICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhd1NhdmU/LnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgfTtcblxuICAvLyBJbml0aWFsaXplIGF1ZGlvIG1hbmFnZXIgKHVubG9ja3Mgb24gZmlyc3QgdXNlciBnZXN0dXJlKVxuICBjb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgIG11dGVTdG9yYWdlS2V5OiAnc3BhY2V0aW1lX2Nsb2NrX3N5bmNfbXV0ZWQnLFxuICB9KTtcblxuICBsZXQgYXVkaW9Mb2FkZWQgPSBmYWxzZTtcbiAgbGV0IGF1ZGlvVW5sb2NrZWQgPSBmYWxzZTtcbiAgY29uc3QgbG9hZEF1ZGlvUHJvbWlzZSA9IGF1ZGlvLmxvYWQoe1xuICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9vcmJpdGFsX2JnbS5tcDMnLFxuICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vdGljay53YXYnLFxuICAgIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gICAgbG9jazogJ2Fzc2V0cy9hdWRpby9sb2NrLndhdicsXG4gICAgc2hpZnRfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2hpZnRfY2xlYXIud2F2JyxcbiAgICBmbGFyZV93YXJuOiAnYXNzZXRzL2F1ZGlvL2ZsYXJlX3dhcm4ud2F2JyxcbiAgICBmbGFyZV9zdGF0aWM6ICdhc3NldHMvYXVkaW8vZmxhcmVfc3RhdGljLndhdicsXG4gICAgZHJpZnRfYWxlcnQ6ICdhc3NldHMvYXVkaW8vZHJpZnRfYWxlcnQud2F2JyxcbiAgfSkudGhlbigoKSA9PiB7XG4gICAgYXVkaW9Mb2FkZWQgPSB0cnVlO1xuICAgIGlmIChhdWRpb1VubG9ja2VkKSB7XG4gICAgICBhdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9KTtcbiAgdm9pZCBsb2FkQXVkaW9Qcm9taXNlO1xuXG4gIGNvbnN0IGVuc3VyZUF1ZGlvVW5sb2NrZWQgPSAoKSA9PiB7XG4gICAgaWYgKCFhdWRpb1VubG9ja2VkKSB7XG4gICAgICBhdWRpb1VubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHZvaWQgYXVkaW8udW5sb2NrKCk7XG4gICAgICBpZiAoYXVkaW9Mb2FkZWQpIHtcbiAgICAgICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICBjb25zdCBwbGF5U2Z4ID0gKHNmeDogU2Z4RXZlbnQpID0+IHtcbiAgICBpZiAoIWF1ZGlvVW5sb2NrZWQgfHwgIWF1ZGlvTG9hZGVkKSByZXR1cm47XG4gICAgY29uc3QgbWluR2FwTXMgPSBzZnggPT09ICd0aWNrJyA/IDM1IDogODA7XG4gICAgY29uc3Qgdm9sID0gc2Z4ID09PSAndGljaycgPyAwLjQ1IDogc2Z4ID09PSAnZmxhcmVfc3RhdGljJyA/IDAuNTUgOiAwLjc7XG4gICAgYXVkaW8ucGxheVNmeChzZngsIHsgdm9sdW1lOiB2b2wsIG1pbkdhcE1zIH0pO1xuICB9O1xuXG4gIGNvbnN0IHBlcnNpc3RTYXZlID0gKHBhdGNoOiBQYXJ0aWFsPFNhdmVEYXRhPikgPT4ge1xuICAgIGlmIChwYXRjaC5oaWdoU2NvcmUgIT09IHVuZGVmaW5lZCkgc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgoc2F2ZURhdGEuaGlnaFNjb3JlLCBwYXRjaC5oaWdoU2NvcmUpO1xuICAgIGlmIChwYXRjaC5oaWdoZXN0U2hpZnQgIT09IHVuZGVmaW5lZCkgc2F2ZURhdGEuaGlnaGVzdFNoaWZ0ID0gTWF0aC5tYXgoc2F2ZURhdGEuaGlnaGVzdFNoaWZ0LCBwYXRjaC5oaWdoZXN0U2hpZnQpO1xuICAgIGlmIChwYXRjaC50dXRvcmlhbENvbXBsZXRlZCAhPT0gdW5kZWZpbmVkKSBzYXZlRGF0YS50dXRvcmlhbENvbXBsZXRlZCA9IHBhdGNoLnR1dG9yaWFsQ29tcGxldGVkO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBzYXZlRGF0YSk7XG4gIH07XG5cbiAgY29uc3Qgc2ltID0gbmV3IFNpbXVsYXRpb24oc2F2ZURhdGEsIHtcbiAgICBvblNmeDogcGxheVNmeCxcbiAgICBvblNhdmU6IHBlcnNpc3RTYXZlLFxuICB9KTtcblxuICBjb25zdCBjYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JiaXRhbC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3QgcmVuZGVyZXIgPSBuZXcgT3JiaXRhbFJlbmRlcmVyKGNhbnZhcyk7XG5cbiAgY29uc3QgdWkgPSBuZXcgR2FtZVVJKHNpbSwge1xuICAgIG9uU3RhcnROZXc6ICgpID0+IHtcbiAgICAgIHBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICBzaW0uc3RhcnROZXdHYW1lKDAsIGZhbHNlKTtcbiAgICAgIHVpLnVwZGF0ZSgpO1xuICAgIH0sXG4gICAgb25Db250aW51ZTogKCkgPT4ge1xuICAgICAgcGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgIHNpbS5zdGFydE5ld0dhbWUoTWF0aC5tYXgoMCwgc2F2ZURhdGEuaGlnaGVzdFNoaWZ0IC0gMSksIHRydWUpO1xuICAgICAgdWkudXBkYXRlKCk7XG4gICAgfSxcbiAgICBvblJldHJ5U2hpZnQ6ICgpID0+IHtcbiAgICAgIHNpbS5yZXRyeUN1cnJlbnRTaGlmdCgpO1xuICAgICAgdWkudXBkYXRlKCk7XG4gICAgfSxcbiAgICBvbkJhY2tUb1RpdGxlOiAoKSA9PiB7XG4gICAgICBwbGF5U2Z4KCd1aV9jbGljaycpO1xuICAgICAgc2ltLnN0YXRlLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICB1aS5jb25maWd1cmVUaXRsZVNhdmUoc2F2ZURhdGEuaGlnaFNjb3JlLCBzYXZlRGF0YS5oaWdoZXN0U2hpZnQpO1xuICAgICAgdWkudXBkYXRlKCk7XG4gICAgfSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgIGNvbnN0IG11dGVkID0gYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgb25VbmxvY2tBdWRpbzogZW5zdXJlQXVkaW9VbmxvY2tlZCxcbiAgICBvblVpQ2xpY2s6ICgpID0+IHBsYXlTZngoJ3VpX2NsaWNrJyksXG4gIH0pO1xuXG4gIHVpLnNldE11dGVMYWJlbChhdWRpby5pc011dGVkKCkpO1xuICB1aS5jb25maWd1cmVUaXRsZVNhdmUoc2F2ZURhdGEuaGlnaFNjb3JlLCBzYXZlRGF0YS5oaWdoZXN0U2hpZnQpO1xuXG4gIC8vIFJlZ2lzdGVyIHBlcmlvZGljIC8gdGFiLWNsb3NlIGF1dG8tc2F2ZVxuICBjb25zdCB1bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiAoeyBbU0FWRV9LRVldOiB7IC4uLnNhdmVEYXRhLCBoaWdoU2NvcmU6IE1hdGgubWF4KHNhdmVEYXRhLmhpZ2hTY29yZSwgc2ltLnN0YXRlLmhpZ2hTY29yZSkgfSB9KSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH0sXG4gICk7XG5cbiAgLy8gQWxsb3cgY2xpY2tpbmcvdGFwcGluZyBzYXRlbGxpdGVzIGRpcmVjdGx5IG9uIHRoZSBjYW52YXMgdG8gc2VsZWN0IHRoZW1cbiAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICBlbnN1cmVBdWRpb1VubG9ja2VkKCk7XG4gICAgaWYgKHNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBzaW0uc3RhdGUuYWN0aXZlUG9wdXBRdWV1ZS5sZW5ndGggPiAwKSByZXR1cm47XG4gICAgY29uc3QgaGl0SWR4ID0gcmVuZGVyZXIuaGl0VGVzdFNhdGVsbGl0ZShlLmNsaWVudFgsIGUuY2xpZW50WSwgc2ltKTtcbiAgICBpZiAoaGl0SWR4ICE9PSAtMSkge1xuICAgICAgc2ltLnNlbGVjdFNhdGVsbGl0ZShoaXRJZHgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGVuc3VyZUF1ZGlvVW5sb2NrZWQoKTtcbiAgICBpZiAodWkuaXNHbG9zc2FyeU9wZW4oKSkge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB1aS5zZXRHbG9zc2FyeU9wZW4oZmFsc2UpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNpbS5zdGFydE5ld0dhbWUoMCwgZmFsc2UpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmIChzaW0uc3RhdGUuYWN0aXZlUG9wdXBRdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNpbS5kaXNtaXNzQ3VycmVudFBvcHVwKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3RlcCA9IGUuc2hpZnRLZXkgPyA1IDogMTtcbiAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc2ltLm51ZGdlU2xpZGVyKC1zdGVwKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzaW0ubnVkZ2VTbGlkZXIoc3RlcCk7XG4gICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJyAnIHx8IGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzaW0udHJ5TWFudWFsTG9jaygpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcxJyB8fCBlLmtleSA9PT0gJzInIHx8IGUua2V5ID09PSAnMycpIHtcbiAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihlLmtleSkgLSAxO1xuICAgICAgc2ltLnNlbGVjdFNhdGVsbGl0ZShpZHgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBwb2xsaW5nIChvcHRpb25hbCBib251cylcbiAgbGV0IGdhbWVwYWRSZXBlYXRUaW1lciA9IDA7XG4gIGNvbnN0IHBvbGxHYW1lcGFkID0gKGR0OiBudW1iZXIpID0+IHtcbiAgICBpZiAoc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHNpbS5zdGF0ZS5hY3RpdmVQb3B1cFF1ZXVlLmxlbmd0aCA+IDApIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG4gICAgZ2FtZXBhZFJlcGVhdFRpbWVyID0gTWF0aC5tYXgoMCwgZ2FtZXBhZFJlcGVhdFRpbWVyIC0gZHQpO1xuICAgIGNvbnN0IGF4aXNYID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICBjb25zdCBkcGFkTGVmdCA9IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZDtcbiAgICBjb25zdCBkcGFkUmlnaHQgPSBwYWQuYnV0dG9uc1sxNV0/LnByZXNzZWQ7XG4gICAgaWYgKGdhbWVwYWRSZXBlYXRUaW1lciA8PSAwKSB7XG4gICAgICBpZiAoYXhpc1ggPCAtMC4zNSB8fCBkcGFkTGVmdCkge1xuICAgICAgICBzaW0ubnVkZ2VTbGlkZXIoLTEpO1xuICAgICAgICBnYW1lcGFkUmVwZWF0VGltZXIgPSAwLjA5O1xuICAgICAgfSBlbHNlIGlmIChheGlzWCA+IDAuMzUgfHwgZHBhZFJpZ2h0KSB7XG4gICAgICAgIHNpbS5udWRnZVNsaWRlcigxKTtcbiAgICAgICAgZ2FtZXBhZFJlcGVhdFRpbWVyID0gMC4wOTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkKSB7XG4gICAgICBzaW0udHJ5TWFudWFsTG9jaygpO1xuICAgIH1cbiAgfTtcblxuICAvLyBSZXNwb25zaXZlIHJlc2l6ZVxuICBjb25zdCBvblJlc2l6ZSA9ICgpID0+IHJlbmRlcmVyLnJlc2l6ZSgpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgb25SZXNpemUpO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignYmVmb3JldW5sb2FkJywgKCkgPT4ge1xuICAgIHVuc3Vic2NyaWJlQXV0b1NhdmUoKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgb25SZXNpemUpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICBjb25zdCBhY3RpdmUgPSBzaW0uZ2V0QWN0aXZlU2F0ZWxsaXRlKCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHNpbS5zdGF0ZS5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBzaW0uc3RhdGUuc2NvcmUsXG4gICAgICAgIGxpdmVzOiBzaW0uc3RhdGUubGl2ZXMsXG4gICAgICAgIHNoaWZ0OiBzaW0uc3RhdGUuc2hpZnROdW1iZXIsXG4gICAgICAgIGludGVncml0eTogTWF0aC5yb3VuZChzaW0uc3RhdGUuaW50ZWdyaXR5KSxcbiAgICAgICAgZHJpZnRLbTogTnVtYmVyKHNpbS5zdGF0ZS5hY3RpdmVEcmlmdEttLnRvRml4ZWQoMikpLFxuICAgICAgICBsb2NrZWRDb3VudDogc2ltLnN0YXRlLmxvY2tlZENvdW50LFxuICAgICAgICB0b3RhbFNhdGVsbGl0ZXM6IHNpbS5zdGF0ZS50b3RhbFNhdGVsbGl0ZXMsXG4gICAgICAgIGZsYXJlQWN0aXZlOiBzaW0uc3RhdGUuZmxhcmVBY3RpdmUsXG4gICAgICAgIHR1dG9yaWFsU3RlcDogc2ltLnN0YXRlLnR1dG9yaWFsU3RlcCxcbiAgICAgICAgYWN0aXZlU2F0T2Zmc2V0OiBhY3RpdmUgPyBhY3RpdmUuc2xpZGVyVXMgOiAwLFxuICAgICAgICBhY3RpdmVTYXRUYXJnZXQ6IGFjdGl2ZSA/IHNpbS5nZXRUYXJnZXRVcyhhY3RpdmUpIDogMCxcbiAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgeDogYWN0aXZlID8gTWF0aC5yb3VuZChhY3RpdmUuc2NyZWVuWCkgOiAwLFxuICAgICAgICAgIHk6IGFjdGl2ZSA/IE1hdGgucm91bmQoYWN0aXZlLnNjcmVlblkpIDogMCxcbiAgICAgICAgICBvZmZzZXQ6IGFjdGl2ZSA/IGFjdGl2ZS5zbGlkZXJVcyA6IDAsXG4gICAgICAgIH0sXG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2ltLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbSk7XG4gICAgICB1aS51cGRhdGUoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0uc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBzZXRPZmZzZXQodmFsOiBudW1iZXIpIHtcbiAgICAgIHNpbS5zZXRBY3RpdmVTbGlkZXIodmFsLCBmYWxzZSk7XG4gICAgICB1aS51cGRhdGUoKTtcbiAgICB9LFxuICAgIHRyaWdnZXJGbGFyZSgpIHtcbiAgICAgIHNpbS50cmlnZ2VyU29sYXJGbGFyZSgpO1xuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbSk7XG4gICAgICB1aS51cGRhdGUoKTtcbiAgICB9LFxuICAgIGRpc21pc3NQb3B1cHMoKSB7XG4gICAgICBzaW0uZGlzbWlzc0FsbFBvcHVwcygpO1xuICAgICAgdWkudXBkYXRlKCk7XG4gICAgfSxcbiAgfTtcbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG5cbiAgLy8gTWFpbiBhbmltYXRpb24gbG9vcFxuICBsZXQgbGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vdyAtIGxhc3RUaW1lKSAvIDEwMDApKTtcbiAgICBsYXN0VGltZSA9IG5vdztcbiAgICBwb2xsR2FtZXBhZChkdCk7XG4gICAgc2ltLnN0ZXAoZHQpO1xuICAgIHJlbmRlcmVyLnJlbmRlcihzaW0pO1xuICAgIHVpLnVwZGF0ZSgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShsb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElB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
