"""Character voices (optional): Kyutai's Pocket TTS speaks the cartoon dialogue lines, Whisper times their words.

build_audio.py runs this in its own venv, voice/.venv-voices (Python 3.12), because Pocket TTS wants its
own torch. Without that venv, build_audio.py speaks character lines with the Kokoro voice listed for each
character in voice/voices.json instead, so dialogue works out of the box; Pocket TTS just sounds more like
distinct people. To set it up (once; voice/.venv-voices is not committed):

    uv venv voice/.venv-voices --python 3.12
    uv pip install --python voice/.venv-voices pocket-tts soundfile numpy faster-whisper

(or point the CHARACTER_VOICE_PYTHON environment variable at another Python that has them). It reads a job as JSON
on stdin:

    {"lines": [{"id", "text", "voice", "fx"?, "file"}]}

and writes every line to its `file` (24 kHz mono WAV, trimmed, long inner pauses shortened, levelled,
then through its ffmpeg filters `fx`) plus `<file minus .wav>.words.json`: the line's own words with
start/end seconds, for captions and beat cues. Whisper also listens to every take and flags the ones
that say something else (a speech model now and then swallows a word).

Voice audition:

    voice/.venv-voices/Scripts/python voice/voices.py --say "What is the status?" --voice michael --fx "..." --out out/a.wav
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import warnings
from difflib import SequenceMatcher

import numpy as np
import soundfile as sf

warnings.filterwarnings("ignore")
os.environ.setdefault("TQDM_DISABLE", "1")

SR_OUT = 24_000
LOUDNESS = -19.0  # RMS of the speech, dBFS
LONGEST, KEEP = 0.55, 0.4  # inner pauses longer than LONGEST shrink to KEEP seconds


def trim(x: np.ndarray, sr: int, thresh: float = 0.02, margin: float = 0.03) -> np.ndarray:
    loud = np.flatnonzero(np.abs(x) > thresh * np.abs(x).max())
    if not len(loud):
        return x
    a, b = max(loud[0] - int(margin * sr), 0), min(loud[-1] + int(margin * sr), len(x))
    return x[a:b]


def tighten(x: np.ndarray, sr: int) -> np.ndarray:
    w = sr // 100
    n = len(x) // w
    if n == 0:
        return x
    rms = np.sqrt((x[: n * w].reshape(n, w) ** 2).mean(axis=1))
    quiet = rms < rms.max() * 0.03
    out, i = [], 0
    while i < n:
        j = i
        while j < n and quiet[j] == quiet[i]:
            j += 1
        seg = x[i * w : j * w]
        if quiet[i] and (j - i) * w > LONGEST * sr:
            half = int(KEEP * sr) // 2
            seg = np.concatenate([seg[:half], seg[-half:]])
        out.append(seg)
        i = j
    out.append(x[n * w :])
    return np.concatenate(out)


def level(x: np.ndarray, sr: int) -> np.ndarray:
    w = sr // 100
    frames = x[: len(x) // w * w].reshape(-1, w)
    rms = np.sqrt((frames**2).mean(axis=1))
    active = rms[rms > rms.max() * 0.1]
    y = x * (10 ** (LOUDNESS / 20) / max(float(np.sqrt((active**2).mean())), 1e-6))
    peak = float(np.abs(y).max())
    return y * (0.89 / peak) if peak > 0.89 else y


def ffmpeg_fx(x: np.ndarray, sr: int, fx: str) -> np.ndarray:
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = os.path.join(tmp, "in.wav"), os.path.join(tmp, "out.wav")
        sf.write(src, x, sr, subtype="FLOAT")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", fx, "-ar", str(sr), "-ac", "1", "-c:a", "pcm_f32le", dst], check=True)
        y, _ = sf.read(dst, dtype="float32")
        return y


def resample(x: np.ndarray, sr: int) -> np.ndarray:
    if sr == SR_OUT:
        return x
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = os.path.join(tmp, "in.wav"), os.path.join(tmp, "out.wav")
        sf.write(src, x, sr, subtype="FLOAT")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-ar", str(SR_OUT), "-ac", "1", "-c:a", "pcm_f32le", dst], check=True)
        y, _ = sf.read(dst, dtype="float32")
        return y


def pocket():
    from pocket_tts.models.tts_model import TTSModel

    model = TTSModel.load_model()
    states: dict = {}

    def say(text: str, voice: str) -> np.ndarray:
        if voice not in states:
            states[voice] = model.get_state_for_audio_prompt(voice)
        chunks = model.generate_audio_stream(model_state=states[voice], text_to_generate=text)
        return np.concatenate([np.asarray(c).reshape(-1) for c in chunks]).astype(np.float32)

    return say, model.config.mimi.sample_rate


def take(say, sr: int, line: dict) -> np.ndarray:
    raw = say(line["text"], line["voice"])
    x = level(tighten(trim(raw, sr), sr), sr)
    if line.get("fx"):
        x = level(trim(ffmpeg_fx(x, sr, line["fx"]), sr, thresh=0.01), sr)
    return resample(x, sr).astype(np.float32)


# ---------------------------------------------------------------- word timings


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def time_words(text: str, heard: list[tuple[str, float, float]], duration: float) -> list[dict]:
    """The line's own words (as written, with punctuation) timed by Whisper's words. Words Whisper
    missed get the gap between their timed neighbours."""
    words = text.split()
    a = [norm(w) for w in words]
    b = [norm(h[0]) for h in heard]
    out: list[dict] = [{"word": w, "start": None, "end": None} for w in words]
    for tag, i1, i2, j1, j2 in SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                out[i1 + k]["start"], out[i1 + k]["end"] = heard[j1 + k][1], heard[j1 + k][2]
        elif tag == "replace" and j2 > j1:
            # different word counts ("forty two" vs "42"): spread the heard span over the written words
            s, e = heard[j1][1], heard[j2 - 1][2]
            n = i2 - i1
            for k in range(n):
                out[i1 + k]["start"], out[i1 + k]["end"] = s + (e - s) * k / n, s + (e - s) * (k + 1) / n
    # fill gaps
    n = len(out)
    i = 0
    while i < n:
        if out[i]["start"] is not None:
            i += 1
            continue
        j = i
        while j < n and out[j]["start"] is None:
            j += 1
        left = out[i - 1]["end"] if i > 0 else 0.05
        right = out[j]["start"] if j < n else duration - 0.05
        step = max(right - left, 0.08 * (j - i)) / (j - i)
        for k in range(i, j):
            out[k]["start"], out[k]["end"] = left + (k - i) * step, left + (k - i + 1) * step
        i = j
    for w in out:
        w["start"] = round(min(max(w["start"], 0.0), duration), 3)
        w["end"] = round(min(max(w["end"], w["start"] + 0.02), duration), 3)
    return out


def listener():
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return None
    return WhisperModel("small.en", device="cpu", compute_type="int8")


def hear(whisper, file: str, text: str) -> list[tuple[str, float, float]]:
    # 16 kHz float samples (faster-whisper's own decoder trips over some PyAV versions)
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", file, "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    segs, _ = whisper.transcribe(np.frombuffer(pcm, dtype=np.float32), language="en", word_timestamps=True, beam_size=5, initial_prompt=text, condition_on_previous_text=False)
    return [(w.word.strip(), float(w.start), float(w.end)) for s in segs for w in (s.words or [])]


def differs(text: str, heard: list[tuple[str, float, float]]) -> bool:
    a = " ".join(norm(w) for w in text.split())
    b = " ".join(norm(h[0]) for h in heard)
    return SequenceMatcher(None, a, b).ratio() < 0.85


# ---------------------------------------------------------------- main


def run_job(job: dict) -> None:
    lines = job["lines"]
    say, sr = pocket()
    for i, line in enumerate(lines):
        x = take(say, sr, line)
        os.makedirs(os.path.dirname(line["file"]) or ".", exist_ok=True)
        sf.write(line["file"], x, SR_OUT, subtype="PCM_16")
        print(f"  voice [{i + 1}/{len(lines)}] {line['id']} ({line['voice']}, {len(x) / SR_OUT:.1f}s): {line['text']}", flush=True)
    whisper = listener()
    for line in lines:
        dur = sf.info(line["file"]).duration
        heard = hear(whisper, line["file"], line["text"]) if whisper else []
        if whisper and differs(line["text"], heard):
            print(f'  CHECK {line["id"]}: the line is "{line["text"]}", Whisper heard "{" ".join(h[0] for h in heard)}"', flush=True)
        words = time_words(line["text"], heard, dur) if heard else even_words(line["text"], dur)
        with open(line["file"][:-4] + ".words.json", "w", encoding="utf-8") as f:
            json.dump(words, f, ensure_ascii=False)


def even_words(text: str, dur: float) -> list[dict]:
    words = text.split()
    wts = np.array([max(len(norm(w)), 1) + 1.5 for w in words], dtype=float)
    edges = 0.05 + np.concatenate([[0.0], np.cumsum(wts)]) / wts.sum() * max(dur - 0.1, 0.1)
    return [{"word": w, "start": round(float(edges[i]), 3), "end": round(float(edges[i + 1]), 3)} for i, w in enumerate(words)]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--say", help="audition: speak this text")
    ap.add_argument("--voice", default="alba")
    ap.add_argument("--fx", default="")
    ap.add_argument("--out", default="out/voice-test.wav")
    args = ap.parse_args()
    if args.say:
        run_job({"lines": [{"id": "audition", "text": args.say, "voice": args.voice, "fx": args.fx, "file": args.out}]})
        return
    run_job(json.load(sys.stdin))


if __name__ == "__main__":
    main()
