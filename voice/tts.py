"""Kokoro TTS: scene narration -> 24 kHz mono audio + raw token timings.

Shared by both pipelines: voice/build_audio.py (animated episodes) and voice/line_server.py
(screen tutorials). Also runnable on its own, to audition a voice:

    voice/.venv/Scripts/python voice/tts.py "Read the signals before the shock." --voice am_michael --out out/test.wav
    (macOS/Linux: voice/.venv/bin/python)
"""
from __future__ import annotations

import argparse
import json
import re
import warnings
from pathlib import Path

import numpy as np

warnings.filterwarnings("ignore")

SAMPLE_RATE = 24_000
REPO_ID = "hexgrad/Kokoro-82M"
PRONUNCIATIONS_FILE = Path(__file__).with_name("pronunciations.json")

_pipelines: dict = {}


def lang_for_voice(voice: str) -> str:
    """Kokoro voice ids start with the language code: am_michael -> 'a' (US), bm_george -> 'b' (UK).

    Blends ("am_michael,bm_george") use the first voice's language.
    """
    return voice.split(",")[0].strip()[0]


def get_pipeline(lang_code: str):
    if lang_code not in _pipelines:
        from kokoro import KPipeline

        _pipelines[lang_code] = KPipeline(lang_code=lang_code, repo_id=REPO_ID)
    return _pipelines[lang_code]


def load_pronunciations(path: Path = PRONUNCIATIONS_FILE) -> dict[str, str]:
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    return {k: v for k, v in data.items() if not k.startswith("_")}


def apply_pronunciations(text: str, mapping: dict[str, str]) -> str:
    """Rewrite whole-word matches as misaki inline overrides: [word](/phonemes/).

    Matching is case-insensitive ("Kokoro" also matches "kokoro") and whole-word only, so an entry for
    "Voc" does not touch "Vocatorium". Text already inside [..](..) markup is left alone.
    """
    if not mapping:
        return text
    # Longest keys first so multi-word or longer entries win.
    keys = sorted(mapping, key=len, reverse=True)
    pattern = re.compile(
        r"(\[[^\]]*\]\([^)]*\))|(?<![\w\[])(" + "|".join(re.escape(k) for k in keys) + r")(?![\w\]])",
        flags=re.IGNORECASE,
    )
    lookup = {k.lower(): v for k, v in mapping.items()}

    def repl(m: re.Match) -> str:
        if m.group(1):  # existing markup
            return m.group(1)
        word = m.group(2)
        return f"[{word}](/{lookup[word.lower()]}/)"

    return pattern.sub(repl, text)


# Pauses (seconds) inserted after each kind of sentence/clause break. Kokoro on its own runs
# sentences together with very short gaps, which sounds flat and rushed.
# "beat": the held silence after a "||" marker in the narration (a dramatic pause).
DEFAULT_PACING = {"sentence": 0.38, "exclaim": 0.34, "question": 0.5, "ellipsis": 0.7, "colon": 0.24, "lead": 0.15, "tail": 0.3, "beat": 1.4}

PAUSE_MARK = "||"


def strip_pauses(text: str) -> str:
    """The narration without its "||" pause markers (what captions and alignment see)."""
    return " ".join(text.replace(PAUSE_MARK, " ").split())

_BREAK = re.compile(r"(?<=[.!?…:;])[\"”')\]]*\s+")
_SENTENCE_BREAK = re.compile(r"(?<=[.!?…])[\"”')\]]*\s+")


def split_for_pacing(text: str, clauses: bool = True) -> list[tuple[str, str]]:
    """Split narration into (chunk, break_kind) pieces at sentence (and, with clauses=True, colon and
    semicolon) punctuation.

    clauses=False keeps "Next stop: ancient Greece." in one piece. Synthesized on its own, the part
    before a colon ends with a full-stop intonation, which sounds choppy, so new work should set
    "pacing": {"clauses": false} (every channel preset does).
    """
    pieces: list[tuple[str, str]] = []
    start = 0
    for m in (_BREAK if clauses else _SENTENCE_BREAK).finditer(text):
        chunk = text[start:m.start() + len(m.group(0).rstrip())].strip()
        start = m.end()
        if chunk:
            pieces.append((chunk, _kind(chunk)))
    tail = text[start:].strip()
    if tail:
        pieces.append((tail, "end"))
    return pieces


def _kind(chunk: str) -> str:
    c = chunk.rstrip("\"”')] ")
    if c.endswith("…") or c.endswith("..."):
        return "ellipsis"
    if c.endswith("?"):
        return "question"
    if c.endswith("!"):
        return "exclaim"
    if c.endswith(":") or c.endswith(";"):
        return "colon"
    return "sentence"


def _trim(audio: np.ndarray, margin: float = 0.04, thresh: float = 0.012) -> tuple[np.ndarray, float]:
    """Trim leading/trailing silence. Returns (audio, seconds removed from the start)."""
    loud = np.flatnonzero(np.abs(audio) > thresh * max(float(np.max(np.abs(audio))), 1e-6))
    if not len(loud):
        return audio, 0.0
    m = int(margin * SAMPLE_RATE)
    a = max(int(loud[0]) - m, 0)
    b = min(int(loud[-1]) + m, len(audio))
    return audio[a:b], a / SAMPLE_RATE


def synthesize_paced(text: str, voice: str, speed: float = 1.0, pacing: dict | None = None) -> tuple[np.ndarray, list[dict]]:
    """Sentence-by-sentence synthesis with explicit pauses. Same return shape as synthesize().

    One Kokoro pass per scene was tried and turned down: Kokoro speaks long passages about 30%
    faster, and even at a matched speed, sentence by sentence sounded better.
    """
    p = {**DEFAULT_PACING, **(pacing or {})}
    parts: list[np.ndarray] = [np.zeros(int(p["lead"] * SAMPLE_RATE), dtype=np.float32)]
    tokens: list[dict] = []
    t = p["lead"]
    # "||" marks a dramatic pause: the chunk before it is followed by a "beat" instead of the usual gap
    pieces: list[tuple[str, str]] = []
    blocks = [b.strip() for b in text.split(PAUSE_MARK)]
    for bi, block in enumerate(blocks):
        if not block:
            continue
        ps = split_for_pacing(block, clauses=bool(p.get("clauses", True)))
        if ps and bi < len(blocks) - 1:
            ps[-1] = (ps[-1][0], "beat")
        pieces.extend(ps)
    for i, (chunk, kind) in enumerate(pieces):
        audio, toks = synthesize(chunk, voice, speed)
        audio, cut = _trim(audio)
        length = len(audio) / SAMPLE_RATE
        # Kokoro's predicted durations can run past the trimmed audio; keep timings inside it.
        clamp = lambda x: min(max(x - cut, 0.0), length)  # noqa: E731
        for tok in toks:
            tokens.append({
                **tok,
                "start": None if tok["start"] is None else round(clamp(tok["start"]) + t, 4),
                "end": None if tok["end"] is None else round(clamp(tok["end"]) + t, 4),
            })
        parts.append(audio)
        t += len(audio) / SAMPLE_RATE
        gap = p["tail"] if i == len(pieces) - 1 else p.get(kind, p["sentence"])
        parts.append(np.zeros(int(gap * SAMPLE_RATE), dtype=np.float32))
        t += gap
    return np.concatenate(parts), tokens


def synthesize(text: str, voice: str, speed: float = 1.0) -> tuple[np.ndarray, list[dict]]:
    """Return (float32 audio at 24 kHz, tokens) where tokens are
    [{"text", "whitespace", "start", "end"}] with times in seconds from the start of the audio.
    start/end are None for tokens Kokoro could not time (e.g. non-English pipelines)."""
    pipeline = get_pipeline(lang_for_voice(voice))
    chunks: list[np.ndarray] = []
    tokens: list[dict] = []
    offset = 0.0
    for result in pipeline(text, voice=voice, speed=speed, split_pattern=r"\n+"):
        if result.audio is None:
            continue
        audio = result.audio.detach().cpu().numpy() if hasattr(result.audio, "detach") else np.asarray(result.audio)
        audio = audio.astype(np.float32).reshape(-1)
        for t in result.tokens or []:
            tokens.append(
                {
                    "text": t.text,
                    "whitespace": t.whitespace,
                    "start": None if t.start_ts is None else round(offset + t.start_ts, 4),
                    "end": None if t.end_ts is None else round(offset + t.end_ts, 4),
                }
            )
        chunks.append(audio)
        offset += len(audio) / SAMPLE_RATE
    if not chunks:
        raise RuntimeError(f"Kokoro returned no audio for: {text[:80]!r}")
    return np.concatenate(chunks), tokens


def main() -> None:
    import soundfile as sf

    ap = argparse.ArgumentParser(description="Synthesize one line with Kokoro (voice audition helper).")
    ap.add_argument("text")
    ap.add_argument("--voice", default="am_michael")
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--out", default="out/tts-test.wav")
    ap.add_argument("--unpaced", action="store_true", help="one Kokoro pass, no sentence pauses")
    ap.add_argument("--clauses", action="store_true", help="also split at colons/semicolons")
    args = ap.parse_args()

    text = apply_pronunciations(args.text, load_pronunciations())
    if args.unpaced:
        audio, _ = synthesize(text, args.voice, args.speed)
    else:
        audio, _ = synthesize_paced(text, args.voice, args.speed, {"clauses": args.clauses})
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    sf.write(out, audio, SAMPLE_RATE)
    print(f"wrote {out} ({len(audio) / SAMPLE_RATE:.2f}s)")


if __name__ == "__main__":
    main()
