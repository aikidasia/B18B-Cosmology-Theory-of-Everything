import os
import math
import struct
import wave
import numpy as np

SR = 44100
OUT_DIR = "assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)


def save_wav(filename: str, samples: np.ndarray, volume: float = 0.85):
    samples = np.asarray(samples, dtype=np.float64)
    peak = np.max(np.abs(samples))
    if peak > 1e-6:
        samples = samples / peak * volume
    pcm = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)
    path = os.path.join(OUT_DIR, filename)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path} ({len(samples)/SR:.2f}s)")


def env_ad(n: int, attack_s: float, decay_pow: float = 2.2) -> np.ndarray:
    t = np.linspace(0.0, 1.0, n)
    a_n = max(1, int(attack_s * SR))
    env = np.ones(n)
    env[:a_n] = np.linspace(0.0, 1.0, a_n)
    if n > a_n:
        rem = np.linspace(1.0, 0.0, n - a_n)
        env[a_n:] = rem ** decay_pow
    return env


def make_cherenkov_up():
    dur = 0.72
    t = np.linspace(0, dur, int(SR * dur))
    # Ethereal rising crystalline chirp + harmonic sparkle
    f0 = 360.0 + 780.0 * (t / dur) ** 1.4
    phase = 2 * np.pi * np.cumsum(f0) / SR
    sig = 0.55 * np.sin(phase) + 0.25 * np.sin(phase * 2.0) + 0.12 * np.sin(phase * 3.01)
    shimmer = 0.15 * np.sin(2 * np.pi * 1320 * t) * np.exp(-((t - 0.25) / 0.18) ** 2)
    env = env_ad(len(t), 0.03, 1.8)
    save_wav("sfx_cherenkov_up.wav", (sig + shimmer) * env, 0.75)


def make_cherenkov_down():
    dur = 0.48
    t = np.linspace(0, dur, int(SR * dur))
    # Soft descending muffled atmospheric muon streak
    f0 = 520.0 - 290.0 * (t / dur) ** 0.9
    phase = 2 * np.pi * np.cumsum(f0) / SR
    sig = 0.5 * np.sin(phase) + 0.2 * np.sin(phase * 1.5)
    rng = np.random.default_rng(7)
    noise = rng.normal(0, 0.06, len(t))
    # Simple low-pass on noise
    noise = np.convolve(noise, np.ones(12) / 12.0, mode="same")
    env = env_ad(len(t), 0.02, 2.4)
    save_wav("sfx_cherenkov_down.wav", (sig + noise) * env, 0.65)


def make_select():
    dur = 0.18
    t = np.linspace(0, dur, int(SR * dur))
    sig = (
        0.6 * np.sin(2 * np.pi * 880 * t)
        + 0.35 * np.sin(2 * np.pi * 1320 * t)
        + 0.15 * np.sin(2 * np.pi * 2640 * t)
    )
    env = env_ad(len(t), 0.005, 3.0)
    save_wav("sfx_select.wav", sig * env, 0.7)


def make_filter_ok():
    dur = 0.28
    t = np.linspace(0, dur, int(SR * dur))
    # Crisp two-tone confirmation sweep
    f = np.where(t < 0.09, 523.25, 659.25)
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = 0.65 * np.sin(phase) + 0.22 * np.sin(phase * 2.0)
    env = env_ad(len(t), 0.008, 2.4)
    save_wav("sfx_filter_ok.wav", sig * env, 0.75)


def make_neutrino_lock():
    dur = 0.95
    t = np.linspace(0, dur, int(SR * dur))
    # Warm resonant Cmaj9 crystalline chord
    freqs = [523.25, 659.25, 783.99, 987.77, 1174.66]
    sig = np.zeros_like(t)
    for i, f in enumerate(freqs):
        delay = i * 0.045
        mask = t >= delay
        dt = np.maximum(0.0, t - delay)
        e = np.where(mask, np.exp(-dt * 3.1) * np.minimum(1.0, dt / 0.015), 0.0)
        sig += (0.35 / (1 + 0.15 * i)) * np.sin(2 * np.pi * f * dt) * e
    save_wav("sfx_neutrino_lock.wav", sig, 0.85)


def make_error():
    dur = 0.32
    t = np.linspace(0, dur, int(SR * dur))
    f = np.where(t < 0.14, 240.0, 185.0)
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = 0.55 * np.sin(phase) + 0.25 * np.sin(phase * 1.48)
    env = env_ad(len(t), 0.01, 2.2)
    save_wav("sfx_error.wav", sig * env, 0.72)


def make_storm():
    dur = 1.1
    t = np.linspace(0, dur, int(SR * dur))
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1.0, len(t))
    # Band-limited atmospheric whoosh
    k = np.hanning(45)
    k /= np.sum(k)
    whoosh = np.convolve(noise, k, mode="same")
    hum = 0.22 * np.sin(2 * np.pi * (140 + 60 * np.sin(2 * np.pi * 2.5 * t)) * t)
    env = np.sin(np.pi * (t / dur)) ** 1.4
    save_wav("sfx_storm.wav", (whoosh * 0.6 + hum) * env, 0.72)


def make_unlock():
    dur = 1.25
    t = np.linspace(0, dur, int(SR * dur))
    notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]
    sig = np.zeros_like(t)
    for i, f in enumerate(notes):
        start = i * 0.085
        dt = np.maximum(0.0, t - start)
        mask = t >= start
        e = np.where(mask, np.exp(-dt * 2.4) * np.minimum(1.0, dt / 0.012), 0.0)
        sig += 0.35 * (np.sin(2 * np.pi * f * dt) + 0.3 * np.sin(2 * np.pi * f * 2 * dt)) * e
    save_wav("sfx_unlock.wav", sig, 0.85)


def make_ui_click():
    dur = 0.075
    t = np.linspace(0, dur, int(SR * dur))
    sig = 0.7 * np.sin(2 * np.pi * 1150 * t) + 0.3 * np.sin(2 * np.pi * 1720 * t)
    env = env_ad(len(t), 0.003, 3.6)
    save_wav("sfx_ui_click.wav", sig * env, 0.6)


if __name__ == "__main__":
    make_cherenkov_up()
    make_cherenkov_down()
    make_select()
    make_filter_ok()
    make_neutrino_lock()
    make_error()
    make_storm()
    make_unlock()
    make_ui_click()
