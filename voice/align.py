"""Word timestamps: map Kokoro token timings back onto the narration's own words.

Captions must show the narration exactly as written (with its punctuation), so every
whitespace-separated word of the narration gets one entry:

    [{"word": "Tick-tock!", "start": 0.35, "end": 1.03}, ...]

Primary source: Kokoro's per-token timestamps (available for English voices in kokoro>=0.9).
Fallback (no timestamps): spread words over the speech part of the audio, weighted by length.
"""
from __future__ import annotations

import difflib
import functools
import os
import re
from pathlib import Path

import numpy as np

_ALNUM = re.compile(r"\w", re.UNICODE)
_MARKUP = re.compile(r"\[([^\]]*)\]\(/[^)]*/\)")


def narration_words(narration: str) -> list[tuple[str, int, int]]:
    """(word, start_char, end_char) for each whitespace-separated word."""
    return [(m.group(0), m.start(), m.end()) for m in re.finditer(r"\S+", narration)]


def _norm(s: str) -> str:
    return (
        s.replace("’", "'")
        .replace("‘", "'")
        .replace("“", '"')
        .replace("”", '"')
        .replace("—", "-")
        .replace("–", "-")
    )


def align_tokens(narration: str, tokens: list[dict], duration: float) -> list[dict]:
    words = narration_words(narration)
    if not words:
        return []
    timed = [t for t in tokens if t.get("start") is not None and t.get("end") is not None]
    if not timed:
        return proportional(narration, duration)

    text = _norm(narration)
    lowered = text.lower()
    cursor = 0
    # For every word: list of (start, end, is_alnum) timings that fall inside it.
    per_word: list[list[tuple[float, float, bool]]] = [[] for _ in words]
    word_idx = 0
    for tok in timed:
        piece = _norm(_MARKUP.sub(r"\1", tok["text"])).strip()
        if not piece:
            continue
        pos = lowered.find(piece.lower(), cursor, cursor + 80 + len(piece))
        if pos < 0:
            continue  # misaki rewrote this token (e.g. expanded a symbol); neighbours fill the gap
        cursor = pos + len(piece)
        while word_idx < len(words) - 1 and words[word_idx][2] <= pos:
            word_idx += 1
        # The token may span several narration words ("Tick-tock" is one word, "1897" too).
        j = word_idx
        while j < len(words) and words[j][1] < cursor:
            per_word[j].append((tok["start"], tok["end"], bool(_ALNUM.search(piece))))
            j += 1

    out: list[dict] = []
    for (w, _, _), timings in zip(words, per_word):
        alnum = [t for t in timings if t[2]] or timings
        if alnum:
            out.append({"word": w, "start": min(t[0] for t in alnum), "end": max(t[1] for t in alnum)})
        else:
            out.append({"word": w, "start": None, "end": None})
    _fill_gaps(out, duration)
    return out


def _fill_gaps(words: list[dict], duration: float) -> None:
    """Interpolate words that got no timing between their timed neighbours."""
    n = len(words)
    i = 0
    while i < n:
        if words[i]["start"] is not None:
            i += 1
            continue
        j = i
        while j < n and words[j]["start"] is None:
            j += 1
        left = words[i - 1]["end"] if i > 0 else 0.0
        right = words[j]["start"] if j < n else duration
        span = max(right - left, 0.05 * (j - i))
        step = span / (j - i)
        for k in range(i, j):
            words[k]["start"] = round(left + (k - i) * step, 3)
            words[k]["end"] = round(left + (k - i + 1) * step, 3)
        i = j


def proportional(narration: str, duration: float, lead: float = 0.3, tail: float = 0.3) -> list[dict]:
    words = narration_words(narration)
    weights = np.array([max(len(re.sub(r"\W", "", w)), 1) + 1.5 for w, _, _ in words], dtype=float)
    usable = max(duration - lead - tail, 0.1)
    edges = lead + np.concatenate([[0.0], np.cumsum(weights)]) / weights.sum() * usable
    return [
        {"word": w, "start": round(float(edges[i]), 3), "end": round(float(edges[i + 1]) - 0.02, 3)}
        for i, (w, _, _) in enumerate(words)
    ]


# --------------------------------------------------------------------------- real speech (soundbites)


@functools.lru_cache(maxsize=1)
def _whisper():
    from faster_whisper import WhisperModel

    return WhisperModel(os.environ.get("WHISPER_MODEL", "small.en"), device="cpu", compute_type="int8")


def _pcm16k(path: Path) -> np.ndarray:
    """Mono 16 kHz float samples, decoded by ffmpeg (faster-whisper's own decoder needs a newer PyAV)."""
    import subprocess

    raw = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def _key(w: str) -> str:
    return re.sub(r"[^\w%$]", "", _norm(w).lower())


def align_speech(narration: str, wav: Path, duration: float) -> tuple[list[dict], list[str]]:
    """Word timings for a real voice (a soundbite): Whisper's word timestamps mapped onto the
    transcript's own words. Returns (timings, differences between the transcript and what Whisper
    heard). Without faster-whisper installed: proportional timings and one note saying so."""
    words = narration_words(narration)
    try:
        model = _whisper()
    except ImportError:
        return proportional(narration, duration), ["faster-whisper is not installed: timings are spread evenly"]
    # no initial prompt: what Whisper hears unbiased is also the check on the transcript
    segs, _ = model.transcribe(_pcm16k(wav), language="en", word_timestamps=True, beam_size=5, vad_filter=False)
    heard: list[tuple[str, float, float]] = []
    for seg in segs:
        for w in seg.words or []:
            t = w.word.strip()
            if not t:
                continue
            if heard and (t == "%" or t.startswith("-")):  # Whisper writes "95 %" and "world -leading"
                heard[-1] = (heard[-1][0] + t, heard[-1][1], float(w.end))
            else:
                heard.append((t, float(w.start), float(w.end)))
    out: list[dict] = [{"word": w, "start": None, "end": None} for w, _, _ in words]
    diffs: list[str] = []
    sm = difflib.SequenceMatcher(a=[_key(w) for w, _, _ in words], b=[_key(w) for w, _, _ in heard], autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                out[i1 + k]["start"], out[i1 + k]["end"] = heard[j1 + k][1], heard[j1 + k][2]
            continue
        said = " ".join(w for w, _, _ in heard[j1:j2])
        written = " ".join(w for w, _, _ in words[i1:i2])
        diffs.append(f"transcript '{written}' / heard '{said}'")
        if tag == "replace":  # "70%" written, "70 percent" heard: spread the heard span over the written words
            s0, e0 = heard[j1][1], heard[j2 - 1][2]
            n = i2 - i1
            for k in range(n):
                out[i1 + k]["start"], out[i1 + k]["end"] = s0 + (e0 - s0) * k / n, s0 + (e0 - s0) * (k + 1) / n
    _fill_gaps(out, duration)
    for w in out:
        w["start"], w["end"] = round(min(w["start"], duration), 3), round(min(w["end"], duration), 3)
    return out, diffs
