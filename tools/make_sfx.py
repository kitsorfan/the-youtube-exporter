"""Synthesize the episode engine's sound-effect kit into public/sfx/ (48 kHz stereo WAV).

    voice/.venv/Scripts/python tools/make_sfx.py      (npm run setup runs it for you)

Everything is generated here from sine waves and noise (seeded, so the files are reproducible): no
samples, no third-party licenses. The engine (explainers/src/components/Sfx.tsx) places them on cuts
and widget events when an episode sets "sfxAuto": true; a beat can add more with
"sfx": ["boom", "riser@1.2*0.6"].

    glitch1-3     a short digital glitch on every cut
    whoosh        a map flight / globe
    ping          a sonar ping when a map pin lands
    impact        a low hit (title, stamps, big numbers)
    boom          a deep, long boom for the heaviest moments
    data          a burst of data ticks under typing panels
    scan          a rising scan sweep (dossiers, photos)
    transmission  radio static and beeps (intercepted quotes)
    projector     8 s loop of a film projector (archive footage)
    pulse         heartbeat "lub-dub" and a ping (the signal line of the logo)
    click         a UI click
    select        a two-tone blip (highlighting a scenario)
    riser         a 2.6 s tension riser into a hit
    typing        6 s loop of keystrokes, synced to the letters of a `log` panel ("sfx": ["typing"])

Keep effects sparse: by default only "typing", on the text panels that ask for it.
"""

from pathlib import Path

import numpy as np
import soundfile as sf

SR = 48_000
OUT = Path(__file__).resolve().parent.parent / "public" / "sfx"


def t_axis(sec: float) -> np.ndarray:
    return np.arange(int(sec * SR)) / SR


def fft_filter(x: np.ndarray, lo: float | None = None, hi: float | None = None, soft: float = 0.15) -> np.ndarray:
    """Band-limit x with a smooth spectral mask (lo/hi in Hz; None = open)."""
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    m = np.ones_like(f)
    if lo:
        m *= 1 / (1 + (lo / np.maximum(f, 1)) ** (2 / soft * 0.1 + 2))
    if hi:
        m *= 1 / (1 + (np.maximum(f, 1) / hi) ** (2 / soft * 0.1 + 2))
    return np.fft.irfft(X * m, n)


def env_exp(t: np.ndarray, attack: float, tau: float) -> np.ndarray:
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-np.maximum(t - attack, 0) / tau)


def sweep(t: np.ndarray, f0: float, f1: float, dur: float, log: bool = True) -> np.ndarray:
    k = np.clip(t / dur, 0, 1)
    f = f0 * (f1 / f0) ** k if log else f0 + (f1 - f0) * k
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def stereo(x: np.ndarray, pan: float | np.ndarray = 0.0) -> np.ndarray:
    """pan -1 (left) .. 1 (right), constant power."""
    a = (np.asarray(pan) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1)


def norm(x: np.ndarray, peak: float = 0.89) -> np.ndarray:
    m = np.max(np.abs(x))
    return x * (peak / m) if m > 0 else x


def fade(x: np.ndarray, fin: float = 0.002, fout: float = 0.02) -> np.ndarray:
    n = len(x)
    i, o = int(fin * SR), int(fout * SR)
    e = np.ones(n)
    if i:
        e[:i] = np.linspace(0, 1, i)
    if o:
        e[-o:] = np.linspace(1, 0, o)
    return x * (e[:, None] if x.ndim == 2 else e)


def write(name: str, x: np.ndarray) -> None:
    if x.ndim == 1:
        x = stereo(x)
    x = fade(norm(x))
    OUT.mkdir(parents=True, exist_ok=True)
    sf.write(OUT / f"{name}.wav", x.astype(np.float32), SR, subtype="PCM_16")
    print(f"OK public/sfx/{name}.wav  {len(x) / SR:.2f}s")


rng = np.random.default_rng(1945)


def glitch(seed: int) -> np.ndarray:
    r = np.random.default_rng(seed)
    out = np.zeros((int(0.17 * SR), 2))
    pos = 0
    for _ in range(r.integers(3, 6)):
        n = int(r.uniform(0.008, 0.028) * SR)
        if pos + n >= len(out):
            break
        tt = np.arange(n) / SR
        if r.random() < 0.5:
            # bit-crushed, sample-and-held noise
            hold = int(r.integers(4, 14))
            x = np.repeat(r.uniform(-1, 1, n // hold + 1), hold)[:n]
            x = np.round(x * 4) / 4
        else:
            f = r.uniform(180, 2200)
            x = np.sign(np.sin(2 * np.pi * f * tt)) * 0.7
        x *= np.linspace(1, 0.3, n) * r.uniform(0.5, 1)
        out[pos : pos + n] += stereo(fft_filter(x, lo=250, hi=9000), r.uniform(-0.7, 0.7))
        pos += n + int(r.uniform(0.002, 0.018) * SR)
    return out


def whoosh() -> np.ndarray:
    t = t_axis(1.5)
    T = t[-1]
    n = rng.uniform(-1, 1, len(t))
    low = fft_filter(n, lo=80, hi=700)
    high = fft_filter(n, lo=1200, hi=7000)
    k = np.sin(np.pi * np.clip(t / T, 0, 1))  # 0 -> 1 -> 0
    x = low * (1 - 0.6 * k) + high * k * 0.8
    e = np.where(t < 0.85, (t / 0.85) ** 2.2, np.exp(-(t - 0.85) / 0.22))
    rumble = sweep(t, 70, 45, T) * env_exp(t, 0.6, 0.4) * 0.25
    return stereo(x * e + rumble, np.linspace(-0.8, 0.8, len(t)))


def ping() -> np.ndarray:
    t = t_axis(2.2)
    tone = np.sin(2 * np.pi * 1180 * t) + 0.25 * np.sin(2 * np.pi * 2360 * t) + 0.08 * np.sin(2 * np.pi * 3540 * t)
    x = tone * env_exp(t, 0.003, 0.32)
    y = x.copy()
    for d, g in [(0.34, 0.38), (0.68, 0.15)]:
        k = int(d * SR)
        y[k:] += fft_filter(x, hi=2500)[: len(y) - k] * g
    left = y
    right = np.concatenate([np.zeros(int(0.012 * SR)), y])[: len(y)]
    return np.stack([left, right], axis=1)


def impact() -> np.ndarray:
    t = t_axis(1.7)
    body = sweep(t, 120, 42, 0.28) * env_exp(t, 0.002, 0.36)
    click = fft_filter(rng.uniform(-1, 1, len(t)), hi=3000) * env_exp(t, 0.0005, 0.012)
    tail = fft_filter(rng.uniform(-1, 1, len(t)), hi=380) * env_exp(t, 0.01, 0.55) * 0.5
    x = np.tanh(1.6 * (body + 0.6 * click + tail))
    return stereo(x)


def boom() -> np.ndarray:
    t = t_axis(3.6)
    body = sweep(t, 72, 27, 1.3) * env_exp(t, 0.004, 1.05)
    sub = np.sin(2 * np.pi * 36 * t) * env_exp(t, 0.02, 1.4) * 0.5
    rumble = fft_filter(rng.uniform(-1, 1, len(t)), hi=220) * env_exp(t, 0.03, 1.2) * 0.9
    crack = fft_filter(rng.uniform(-1, 1, len(t)), lo=200, hi=2500) * env_exp(t, 0.0008, 0.05) * 0.6
    x = np.tanh(1.4 * (body + sub + rumble + crack))
    wide = np.concatenate([np.zeros(int(0.009 * SR)), x])[: len(x)]
    return np.stack([x, 0.85 * x + 0.15 * wide], axis=1)


def data() -> np.ndarray:
    t = t_axis(1.4)
    out = np.zeros((len(t), 2))
    pos = int(0.01 * SR)
    while pos < len(t) - int(0.01 * SR):
        n = int(rng.uniform(0.002, 0.005) * SR)
        f = rng.uniform(1700, 4300)
        tt = np.arange(n) / SR
        x = np.sign(np.sin(2 * np.pi * f * tt)) * np.exp(-tt / 0.0016) * rng.uniform(0.3, 1)
        out[pos : pos + n] += stereo(x, rng.uniform(-0.6, 0.6))
        pos += int(rng.uniform(0.012, 0.048) * SR)
    e = np.clip(t / 0.08, 0, 1) * np.clip((t[-1] - t) / 0.3, 0, 1)
    out = np.stack([fft_filter(out[:, 0], lo=900, hi=7000), fft_filter(out[:, 1], lo=900, hi=7000)], axis=1)
    return out * e[:, None]


def scan() -> np.ndarray:
    t = t_axis(1.05)
    T = t[-1]
    x = sweep(t, 300, 1650, T) * (0.65 + 0.35 * np.sin(2 * np.pi * 17 * t))
    air = fft_filter(rng.uniform(-1, 1, len(t)), lo=3000, hi=9000) * 0.12
    e = np.sin(np.pi * np.clip(t / T, 0, 1)) ** 1.5
    return stereo((x * 0.6 + air) * e, np.linspace(-0.5, 0.5, len(t)))


def transmission() -> np.ndarray:
    t = t_axis(0.95)
    static = fft_filter(rng.uniform(-1, 1, len(t)), lo=700, hi=3600)
    steps = np.repeat(rng.uniform(0.2, 1, len(t) // 960 + 1), 960)[: len(t)]
    static *= steps * np.clip((0.9 - t) / 0.15, 0, 1) * 0.7
    beeps = np.zeros(len(t))
    for s0 in (0.05, 0.19):
        m = (t >= s0) & (t < s0 + 0.06)
        beeps[m] = np.sin(2 * np.pi * 1000 * t[m]) * 0.8
    return stereo(static + beeps)


def projector() -> np.ndarray:
    t = t_axis(8.0)
    out = np.zeros(len(t))
    for i in range(int(8 * 24)):
        p = int(i / 24 * SR)
        n = int(0.004 * SR)
        click = rng.uniform(-1, 1, n) * np.exp(-np.arange(n) / (0.0012 * SR)) * (1.0 if i % 2 == 0 else 0.55) * rng.uniform(0.8, 1)
        out[p : p + n] += click
    out = fft_filter(out, lo=300, hi=3200)
    hum = 0.12 * np.sin(2 * np.pi * 50 * t) + 0.05 * np.sin(2 * np.pi * 100 * t)
    whir = fft_filter(rng.uniform(-1, 1, len(t)), lo=300, hi=900) * 0.12
    return stereo(out + hum + whir)


def pulse() -> np.ndarray:
    t = t_axis(2.0)
    x = np.zeros(len(t))
    for s0, f, amp in [(0.0, 55, 1.0), (0.27, 66, 0.75)]:
        tt = np.clip(t - s0, 0, None)
        e = np.where(t >= s0, env_exp(tt, 0.005, 0.07), 0)
        x += amp * (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt)) * e
    tt = np.clip(t - 0.62, 0, None)
    x += np.where(t >= 0.62, (np.sin(2 * np.pi * 1320 * tt) + 0.2 * np.sin(2 * np.pi * 2640 * tt)) * env_exp(tt, 0.003, 0.35) * 0.35, 0)
    return stereo(np.tanh(1.3 * x))


def click() -> np.ndarray:
    t = t_axis(0.09)
    x = fft_filter(rng.uniform(-1, 1, len(t)), lo=1500, hi=6000) * env_exp(t, 0.0005, 0.006) + np.sin(2 * np.pi * 2200 * t) * env_exp(t, 0.0005, 0.01) * 0.6
    return stereo(x)


def select() -> np.ndarray:
    t = t_axis(0.16)
    f = np.where(t < 0.06, 880, 1320)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(t, 0.002, 0.07)
    return stereo(x)


def riser() -> np.ndarray:
    t = t_axis(2.6)
    T = t[-1]
    k = t / T
    tone = sweep(t, 160, 950, T) * 0.5 + sweep(t, 240, 1425, T) * 0.25
    n = rng.uniform(-1, 1, len(t))
    air = fft_filter(n, lo=500, hi=2000) * (1 - k) + fft_filter(n, lo=2500, hi=9000) * k
    e = k**2.4
    x = (tone + air * 0.8) * e
    x[-int(0.02 * SR) :] *= np.linspace(1, 0, int(0.02 * SR))
    return stereo(x, np.sin(2 * np.pi * 0.6 * t) * 0.4)


def typing() -> np.ndarray:
    """6 s loop of a terminal keyboard: a click (key switch) plus a small low thump (key bottoming
    out), uneven spacing, the odd heavier key. Looped under a `log` line while it types."""
    t = t_axis(6.0)
    out = np.zeros((len(t), 2))
    pos = int(0.01 * SR)
    while pos < len(t) - int(0.06 * SR):
        heavy = rng.random() < 0.12
        n = int(0.03 * SR)
        tt = np.arange(n) / SR
        clickf = rng.uniform(2600, 4200)
        click = rng.uniform(-1, 1, n) * np.exp(-tt / 0.0018) + 0.4 * np.sin(2 * np.pi * clickf * tt) * np.exp(-tt / 0.0012)
        thump = np.sin(2 * np.pi * rng.uniform(180, 320) * tt) * np.exp(-tt / (0.009 if heavy else 0.006)) * (0.9 if heavy else 0.5)
        key = (click * rng.uniform(0.5, 1.0) + thump) * (1.3 if heavy else 1.0)
        key = fft_filter(key, lo=120, hi=8000)
        out[pos : pos + n] += stereo(key, rng.uniform(-0.25, 0.25))
        pos += int(rng.uniform(0.045, 0.085) * SR) + (int(0.06 * SR) if rng.random() < 0.06 else 0)
    return out


if __name__ == "__main__":
    for i in range(3):
        write(f"glitch{i + 1}", glitch(100 + i))
    write("whoosh", whoosh())
    write("ping", ping())
    write("impact", impact())
    write("boom", boom())
    write("data", data())
    write("scan", scan())
    write("transmission", transmission())
    write("projector", projector())
    write("pulse", pulse())
    write("click", click())
    write("select", select())
    write("riser", riser())
    write("typing", typing())
