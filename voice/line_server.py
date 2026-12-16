"""Speaks caption lines for the screen tutorials, with the shared Kokoro voice (voice/tts.py).

Started once per recording by tutorials/lib/voice.mts, and kept running while it lasts, so the
model loads once. Reads one JSON request per line on stdin:

    {"text": "...", "out": "C:/.../clip.wav", "voice": "af_heart", "speed": 1.0}

writes the clip (24 kHz mono WAV, about 40 ms of air at both ends) and answers one JSON line on
stdout:

    {"ms": 4210}    or    {"error": "..."}

It prints {"ready": true} once the voice has loaded. Pronunciations come from
voice/pronunciations.json, shared with the animated episodes.

    voice/.venv/Scripts/python voice/line_server.py --voice af_heart     (Windows)
    voice/.venv/bin/python voice/line_server.py --voice af_heart         (macOS, Linux)
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

# A caption line is one or two short sentences: read them one by one, with the usual pause between
# sentences, but no pause before the first or after the last (the recorder times the gaps) and no
# break at a colon ("Topic 1: Your day." stays one phrase).
PACING = {"clauses": False, "lead": 0, "tail": 0}
AIR_S = 0.04


def protocol_channel():
    """The real stdout, for answers only. Anything else printed (by Python or native code, such as
    a library's progress or warnings) goes to stderr, so it can never break the protocol."""
    channel = os.fdopen(os.dup(1), "w", encoding="utf-8", newline="\n", buffering=1)
    os.dup2(2, 1)
    sys.stdout = sys.stderr
    return channel


def with_air(audio, rate: int):
    """Trims what is left of silence at both ends to AIR_S of air."""
    import numpy as np

    peak = float(np.max(np.abs(audio))) if audio.size else 0.0
    loud = np.flatnonzero(np.abs(audio) > max(peak * 0.012, 1e-4))
    if loud.size == 0:
        return audio
    keep = int(rate * AIR_S)
    body = audio[max(0, loud[0] - keep) : min(audio.size, loud[-1] + keep)]
    # Pad back to the full margin where the trim found less.
    before = keep - (loud[0] - max(0, loud[0] - keep))
    after = keep - (min(audio.size, loud[-1] + keep) - loud[-1])
    return np.concatenate([np.zeros(before, dtype=np.float32), body, np.zeros(max(0, after), dtype=np.float32)])


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--voice", default="af_heart", help="the voice to load before answering ready")
    args = parser.parse_args()

    # The recorder writes UTF-8, but on Windows a pipe defaults to the ANSI code page, which turns
    # "don’t" into "donâ€™t" (spoken as noise) and breaks paths with non-ASCII folder names.
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    answer = protocol_channel()

    def send(message: dict) -> None:
        answer.write(json.dumps(message) + "\n")
        answer.flush()

    import numpy as np
    import soundfile as sf

    import tts

    pronunciations = tts.load_pronunciations()
    # Load the model and the voice now, so the first line isn't the slow one (the first run on a
    # machine also downloads the model from Hugging Face, about 330 MB).
    tts.synthesize("Ready.", args.voice, 1.0)
    send({"ready": True})

    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            request = json.loads(line)
            text = tts.apply_pronunciations(request["text"], pronunciations)
            audio, _ = tts.synthesize_paced(
                text, request.get("voice", args.voice), float(request.get("speed", 1.0)), PACING
            )
            audio = with_air(np.asarray(audio, dtype=np.float32), tts.SAMPLE_RATE)
            Path(request["out"]).parent.mkdir(parents=True, exist_ok=True)
            sf.write(request["out"], audio, tts.SAMPLE_RATE)
            send({"ms": round(audio.size / tts.SAMPLE_RATE * 1000)})
        except Exception as error:  # Answer every request, so the recorder never waits forever.
            send({"error": f"{type(error).__name__}: {error}"})


if __name__ == "__main__":
    main()
