import os
import subprocess
import wave
import numpy as np

SR = 44100
DUR = 24.0  # Exact 4-chord x 6s seamless loop
N = int(SR * DUR)


def make_bgm():
    t = np.linspace(0.0, DUR, N, endpoint=False)
    left = np.zeros(N, dtype=np.float64)
    right = np.zeros(N, dtype=np.float64)

    # 4 atmospheric chords (D minor 9 -> Bb maj7 -> C add9 -> A min7)
    chords = [
        [146.83, 220.00, 261.63, 329.63],  # Dm9
        [116.54, 174.61, 220.00, 293.66],  # Bbmaj7
        [130.81, 196.00, 246.94, 293.66],  # Cmaj9
        [110.00, 164.81, 220.00, 261.63],  # Am7
    ]
    chord_dur = DUR / len(chords)

    # Warm detuned pads with smooth crossfade envelopes (periodic across DUR)
    for ci, notes in enumerate(chords):
        center = (ci + 0.5) * chord_dur
        # Periodic distance from chord center
        dt = (t - center + DUR / 2.0) % DUR - DUR / 2.0
        env = np.exp(-0.5 * (dt / (chord_dur * 0.42)) ** 2)
        for ni, freq in enumerate(notes):
            # Subtle stereo detune & gentle LFO shimmer
            lfo = 1.0 + 0.0022 * np.sin(2 * np.pi * (1.0 / DUR) * (ni + 1) * t)
            f_l = freq * 0.9985 * lfo
            f_r = freq * 1.0015 * lfo
            # Periodic phase alignment (snap cycles to integer over DUR)
            c_l = round(freq * 0.9985 * DUR)
            c_r = round(freq * 1.0015 * DUR)
            p_l = 2 * np.pi * (c_l / DUR) * t
            p_r = 2 * np.pi * (c_r / DUR) * t
            # Warm triangle-sine blend
            w_l = 0.72 * np.sin(p_l) + 0.2 * np.sin(2 * p_l) + 0.08 * np.sin(3 * p_l)
            w_r = 0.72 * np.sin(p_r) + 0.2 * np.sin(2 * p_r) + 0.08 * np.sin(3 * p_r)
            amp = 0.14 if ni == 0 else 0.095
            left += amp * env * w_l
            right += amp * env * w_r

    # Deep glacial sub-bass breathing pulse (D2 = 73.42 Hz)
    c_sub = round(73.416 * DUR)
    sub_env = 0.65 + 0.35 * np.sin(2 * np.pi * (2.0 / DUR) * t)
    sub = 0.18 * sub_env * np.sin(2 * np.pi * (c_sub / DUR) * t)
    left += sub
    right += sub

    # Shimmering crystalline ice chimes (pentatonic D Dorian notes)
    chime_events = [
        (1.2, 587.33, 0.35),
        (3.4, 880.00, 0.72),
        (5.1, 659.25, 0.28),
        (7.5, 1046.50, 0.65),
        (9.8, 783.99, 0.40),
        (11.6, 587.33, 0.78),
        (13.9, 880.00, 0.25),
        (16.2, 1174.66, 0.62),
        (18.5, 783.99, 0.32),
        (20.7, 659.25, 0.70),
        (22.4, 523.25, 0.45),
    ]
    for start_s, freq, pan in chime_events:
        dt = (t - start_s) % DUR
        # Bell envelope with gentle attack and 3.5s crystalline tail
        env = np.where(dt < 4.5, np.exp(-dt * 1.15) * np.minimum(1.0, dt / 0.025), 0.0)
        bell = (
            0.65 * np.sin(2 * np.pi * freq * dt)
            + 0.25 * np.sin(2 * np.pi * freq * 2.0 * dt) * np.exp(-dt * 1.8)
            + 0.10 * np.sin(2 * np.pi * freq * 3.01 * dt) * np.exp(-dt * 2.6)
        )
        left += 0.11 * env * bell * (1.0 - pan * 0.6)
        right += 0.11 * env * bell * (0.4 + pan * 0.6)

    # Normalize gently to -14 LUFS-ish calm level
    stereo = np.stack([left, right], axis=1)
    peak = np.max(np.abs(stereo))
    if peak > 1e-6:
        stereo = stereo / peak * 0.62

    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)
    wav_tmp = "/tmp/deep_ice_ambience.wav"
    with wave.open(wav_tmp, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    out_mp3 = "assets/audio/deep_ice_ambience.mp3"
    subprocess.run(
        ["ffmpeg", "-y", "-i", wav_tmp, "-codec:a", "libmp3lame", "-qscale:a", "4", out_mp3],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    os.remove(wav_tmp)
    print(f"Wrote {out_mp3} ({os.path.getsize(out_mp3) / 1024:.1f} KB)")


if __name__ == "__main__":
    make_bgm()
