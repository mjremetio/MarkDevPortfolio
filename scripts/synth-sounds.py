"""
Synthesise the original sound effects in client/public/sounds/generated/.

Everything is generated from oscillators and noise with numpy, so the files are
ours to release as CC0. Writes 44.1 kHz mono MP3s (via ffmpeg) and prints the
sounds.json entries for any new ids.

    python3 scripts/synth-sounds.py            # only sounds that don't exist yet
    python3 scripts/synth-sounds.py --all      # regenerate everything listed here
"""
import json
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "client", "public", "sounds", "generated")
rng = np.random.default_rng(7)


# ── building blocks ──────────────────────────────────────────────────────────
def t(d):
    return np.arange(int(SR * d)) / SR


def env(d, a=0.005, decay=6.0):
    """Short attack, exponential decay."""
    x = t(d)
    e = np.exp(-decay * x)
    n = max(1, int(SR * a))
    e[:n] *= np.linspace(0, 1, n)
    return e


def sweep(f0, f1, d, shape="sine", curve="exp"):
    x = t(d)
    if curve == "exp":
        f = f0 * (f1 / f0) ** (x / d)
    else:
        f = f0 + (f1 - f0) * x / d
    ph = 2 * np.pi * np.cumsum(f) / SR
    return osc(ph, shape)


def osc(ph, shape):
    if shape == "sine":
        return np.sin(ph)
    if shape == "square":
        return np.sign(np.sin(ph)) * 0.6
    if shape == "saw":
        return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if shape == "tri":
        return 2 * np.abs(2 * ((ph / (2 * np.pi)) % 1) - 1) - 1
    raise ValueError(shape)


def tone(f, d, shape="sine"):
    return osc(2 * np.pi * f * t(d), shape)


def noise(d):
    return rng.uniform(-1, 1, int(SR * d))


def lowpass(x, cutoff):
    """One-pole low-pass; cutoff may be a number or an array (sweeps)."""
    c = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = 1 - np.exp(-2 * np.pi * c / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def bandpass(x, lo, hi):
    return highpass(lowpass(x, hi), lo)


def at(total, *parts):
    """Mix (start_seconds, signal) parts into one buffer of `total` seconds."""
    out = np.zeros(int(SR * total))
    for start, sig in parts:
        i = int(SR * start)
        j = min(len(out), i + len(sig))
        out[i:j] += sig[: j - i]
    return out


def bell(f, d, decay=3.0):
    partials = [(1, 1.0), (2.76, 0.5), (5.4, 0.25), (8.93, 0.12)]
    return sum(a * tone(f * r, d) * env(d, 0.002, decay * (1 + r / 3)) for r, a in partials)


def note(f, d, shape="sine", decay=8.0):
    return tone(f, d, shape) * env(d, 0.004, decay)


def echo(x, delay=0.11, fb=0.35, taps=4):
    out = np.concatenate([x, np.zeros(int(SR * delay * taps))])
    for k in range(1, taps + 1):
        i = int(SR * delay * k)
        out[i : i + len(x)] += x * (fb**k)
    return out


N = {"C5": 523.25, "E5": 659.25, "G5": 783.99, "C6": 1046.5, "E6": 1318.5, "G6": 1568.0, "B6": 1975.5, "A4": 440.0, "F4": 349.2, "D4": 293.7, "B3": 246.9}


# ── the sounds ───────────────────────────────────────────────────────────────
def toggle_on():
    return at(0.14, (0, note(1200, 0.06, "sine", 40)), (0.05, note(1650, 0.08, "sine", 35)))


def toggle_off():
    return at(0.14, (0, note(1650, 0.06, "sine", 40)), (0.05, note(1100, 0.08, "sine", 35)))


def hover_tick():
    return highpass(noise(0.025), 2500) * env(0.025, 0.001, 180) + 0.3 * note(3200, 0.025, "sine", 160)


def soft_tap():
    return sweep(220, 120, 0.09) * env(0.09, 0.002, 45) + 0.15 * lowpass(noise(0.09), 1500) * env(0.09, 0.001, 80)


def message_in():
    return at(0.6, (0, note(N["E6"], 0.35, "sine", 9)), (0.1, note(N["B6"], 0.5, "sine", 7)))


def message_sent():
    d = 0.32
    sw = bandpass(noise(d), 600, np.linspace(1500, 7000, int(SR * d))) * np.sin(np.linspace(0, np.pi, int(SR * d)))
    return at(0.4, (0, sw * 0.8), (0.24, note(1760, 0.12, "sine", 30) * 0.5))


def alert_warning():
    b = note(880, 0.16, "square", 6)
    return lowpass(at(0.5, (0, b), (0.22, b)), 4000)


def reminder_bell():
    return bell(880, 1.4, 2.6)


def whoosh_short():
    d = 0.42
    n = int(SR * d)
    shape = np.sin(np.linspace(0, np.pi, n)) ** 2
    return bandpass(noise(d), 300, np.linspace(900, 4200, n)) * shape


def whoosh_long():
    d = 1.2
    n = int(SR * d)
    shape = np.sin(np.linspace(0, np.pi, n)) ** 1.6
    return bandpass(noise(d), 200, 600 + 3200 * np.sin(np.linspace(0, np.pi, n))) * shape


def air_swish():
    d = 0.26
    n = int(SR * d)
    return highpass(noise(d), 3500) * np.sin(np.linspace(0, np.pi, n)) ** 3


def riser_2s():
    d = 2.0
    n = int(SR * d)
    grow = np.linspace(0, 1, n) ** 2
    hiss = bandpass(noise(d), 500, np.linspace(800, 9000, n)) * grow
    tone_ = sweep(180, 1400, d, "saw") * grow * 0.25
    return lowpass(hiss + tone_, 9000)


def sub_drop():
    d = 1.1
    return sweep(140, 32, d) * env(d, 0.004, 2.6)


def rewind():
    d = 0.9
    chirp = np.concatenate([sweep(2400, 600, 0.06, "saw") * env(0.06, 0.001, 20) for _ in range(12)])
    wob = sweep(900, 200, d, "saw") * env(d, 0.01, 2.0) * 0.35
    return lowpass(at(d, (0, chirp[: int(SR * d)] * 0.6), (0, wob)), 5000)


def impact_boom():
    d = 1.4
    body = sweep(85, 38, d) * env(d, 0.002, 3.0)
    crack = lowpass(noise(0.3), 2500) * env(0.3, 0.001, 18)
    return at(d, (0, body), (0, crack * 0.8))


def punch():
    d = 0.3
    return sweep(150, 60, d) * env(d, 0.001, 18) + lowpass(noise(d), 1800) * env(d, 0.001, 30) * 0.7


def wood_knock():
    k = bandpass(noise(0.12), 400, 1800) * env(0.12, 0.001, 45) + note(520, 0.12, "sine", 45) * 0.6
    return at(0.45, (0, k), (0.18, k * 0.85))


def glitch_burst():
    d = 0.42
    out = np.zeros(int(SR * d))
    i = 0
    while i < len(out):
        seg = int(SR * rng.uniform(0.012, 0.045))
        kind = rng.integers(0, 3)
        if kind == 0:
            s = tone(rng.uniform(200, 2400), seg / SR, "square")
        elif kind == 1:
            s = noise(seg / SR) * 0.7
        else:
            s = np.zeros(seg)
        s = s[: min(seg, len(out) - i)]
        out[i : i + len(s)] = s
        i += seg
    return np.round(out * 6) / 6  # bit-crush


def scanner_sweep():
    d = 0.9
    trem = 0.5 + 0.5 * np.sin(2 * np.pi * 22 * t(d))
    return sweep(400, 2400, d) * trem * env(d, 0.05, 1.2)


def zap():
    d = 0.3
    return np.round(sweep(2600, 180, d, "saw") * env(d, 0.001, 9) * 5) / 5


def jump():
    d = 0.2
    return sweep(300, 950, d, "square") * env(d, 0.002, 9)


def power_up():
    notes = [N["C5"], N["E5"], N["G5"], N["C6"], N["E6"], N["G6"]]
    return at(0.62, *[(i * 0.07, note(f, 0.18, "square", 14) * 0.8) for i, f in enumerate(notes)])


def gem_collect():
    return at(0.35, (0, note(1568, 0.12, "sine", 18)), (0.07, note(2093, 0.25, "sine", 12)))


def game_over():
    notes = [N["G5"], 739.99, N["E5"], 587.3, N["C5"]]
    seq = at(1.3, *[(i * 0.18, note(f, 0.3, "square", 6) * 0.7) for i, f in enumerate(notes)])
    return lowpass(seq, 3500)


def hit_hurt():
    d = 0.22
    return sweep(500, 90, d, "square") * env(d, 0.001, 14) * 0.7 + noise(d) * env(d, 0.001, 35) * 0.4


def success_arpeggio():
    notes = [N["C5"], N["E5"], N["G5"], N["C6"]]
    dry = at(0.9, *[(i * 0.09, note(f, 0.6, "tri", 5) * 0.8) for i, f in enumerate(notes)])
    return echo(lowpass(dry, 6000), 0.13, 0.28, 3)


def fail_descend():
    notes = [N["A4"], 415.3, N["F4"] * 1.0, 311.1]
    parts = []
    for i, f in enumerate(notes):
        d = 0.5 if i == 3 else 0.26
        vib = 1 + 0.012 * np.sin(2 * np.pi * 6 * t(d)) * (i == 3)
        parts.append((i * 0.27, osc(2 * np.pi * np.cumsum(f * vib) / SR, "saw") * env(d, 0.02, 3 if i == 3 else 7) * 0.6))
    return lowpass(at(1.4, *parts), 1800)


def drumroll():
    d = 1.6
    out = np.zeros(int(SR * d))
    hits = np.arange(0, 1.35, 0.035)
    for k, s in enumerate(hits):
        g = 0.25 + 0.75 * (k / len(hits))
        hit = bandpass(noise(0.05), 900, 6000) * env(0.05, 0.001, 70) * g
        i = int(SR * s)
        out[i : i + len(hit)] += hit[: len(out) - i]
    crash = highpass(noise(0.9), 3000) * env(0.9, 0.002, 3.5)
    return at(d + 0.6, (0, out * 0.8), (1.36, crash), (1.36, sweep(120, 60, 0.3) * env(0.3, 0.001, 14)))


def countdown_beep():
    b = note(880, 0.14, "sine", 5)
    long_ = tone(1760, 0.6) * env(0.6, 0.004, 2.0)
    return at(3.4, (0, b), (1.0, b), (2.0, b), (2.7, long_))


def clock_tick():
    tick = bandpass(noise(0.03), 2000, 7000) * env(0.03, 0.0005, 160) + note(3000, 0.03, "sine", 150) * 0.3
    tock = bandpass(noise(0.03), 900, 3500) * env(0.03, 0.0005, 160) + note(1700, 0.03, "sine", 150) * 0.3
    return at(2.05, *[(i * 0.5, tick if i % 2 == 0 else tock) for i in range(4)])


SOUNDS = [
    # id, name, group, fn
    ("toggle-on", "Toggle on", "Clicks and taps", toggle_on),
    ("toggle-off", "Toggle off", "Clicks and taps", toggle_off),
    ("hover-tick", "Hover tick", "Clicks and taps", hover_tick),
    ("soft-tap", "Soft tap", "Clicks and taps", soft_tap),
    ("message-in", "Message in", "Pop-ups and notifications", message_in),
    ("message-sent", "Message sent", "Pop-ups and notifications", message_sent),
    ("alert-warning", "Alert warning", "Pop-ups and notifications", alert_warning),
    ("reminder-bell", "Reminder bell", "Pop-ups and notifications", reminder_bell),
    ("transition-swoosh", "Transition swoosh", "Whooshes", whoosh_short),
    ("slow-sweep", "Slow sweep", "Whooshes", whoosh_long),
    ("air-swish", "Air swish", "Whooshes", air_swish),
    ("noise-riser", "Noise riser", "Risers and drops", riser_2s),
    ("sub-drop", "Sub drop", "Risers and drops", sub_drop),
    ("rewind", "Rewind", "Risers and drops", rewind),
    ("impact-boom", "Impact boom", "Hits and impacts", impact_boom),
    ("body-punch", "Body punch", "Hits and impacts", punch),
    ("door-knock", "Door knock", "Hits and impacts", wood_knock),
    ("glitch-burst", "Glitch burst", "Glitch and digital", glitch_burst),
    ("scanner-sweep", "Scanner sweep", "Glitch and digital", scanner_sweep),
    ("electric-zap", "Electric zap", "Glitch and digital", zap),
    ("jump", "Jump", "Game and arcade", jump),
    ("power-up-8bit", "8-bit power-up", "Game and arcade", power_up),
    ("gem-collect", "Gem collect", "Game and arcade", gem_collect),
    ("game-over", "Game over", "Game and arcade", game_over),
    ("hit-hurt", "Hit / hurt", "Game and arcade", hit_hurt),
    ("success-arpeggio", "Success arpeggio", "Musical stingers", success_arpeggio),
    ("fail-descend", "Fail descend", "Musical stingers", fail_descend),
    ("drumroll", "Drumroll + crash", "Musical stingers", drumroll),
    ("countdown-beep", "Countdown 3-2-1", "Musical stingers", countdown_beep),
    ("clock-tick", "Clock tick-tock", "Musical stingers", clock_tick),
]


def finish(x, peak_db=-1.0):
    x = np.asarray(x, dtype=float)
    # trim trailing silence, 4 ms fades, normalise
    nz = np.where(np.abs(x) > 1e-3 * np.max(np.abs(x)))[0]
    if len(nz):
        x = x[: nz[-1] + int(SR * 0.02)]
    f = int(SR * 0.004)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    return x / np.max(np.abs(x)) * 10 ** (peak_db / 20)


def write_mp3(path, x):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        wav = tmp.name
    with wave.open(wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-ac", "1", "-ar", str(SR), "-codec:a", "libmp3lame", "-q:a", "4", path], check=True)
    os.remove(wav)


def main():
    force = "--all" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    entries = []
    for sid, name, group, fn in SOUNDS:
        path = os.path.join(OUT, f"{sid}.mp3")
        if os.path.exists(path) and not force:
            continue
        x = finish(fn())
        write_mp3(path, x)
        entries.append(
            {
                "id": sid,
                "name": name,
                "group": group,
                "file": f"/sounds/generated/{sid}.mp3",
                "duration": round(len(x) / SR, 2),
                "source": "Mark Remetio (original)",
                "license": "CC0",
            }
        )
    print(json.dumps(entries, indent=2))


if __name__ == "__main__":
    main()
