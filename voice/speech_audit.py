"""Speech audit: words Kokoro has to guess, how numbers are read, and word-timing anomalies.

    voice/.venv/Scripts/python voice/speech_audit.py example/ep01 example/ep02     (npm run episode:audit runs it)

(voice/.venv/bin/python on macOS and Linux.)

- "guessed": words not in misaki's dictionaries and not in voice/pronunciations.json. They are
  pronounced by the espeak fallback, which is where mispronunciations come from. Listen to these,
  and add an override to pronunciations.json when one sounds wrong.
- "numbers": how each number/year will be read aloud.
- "timing": words with implausible durations, long silences inside a scene, and speech that runs
  past the end of the audio file.
"""
from __future__ import annotations

import json
import re
import sys
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import tts  # noqa: E402
from build_audio import load_episode  # noqa: E402

ROOT = HERE.parent


def main() -> None:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # phonemes and quotes print on a Windows console too
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    from misaki import en, espeak

    g2p = en.G2P(trf=False, british=False, fallback=espeak.EspeakFallback(british=False))
    lex = g2p.lexicon
    known = set(lex.golds) | set(lex.silvers)

    def in_dict(w: str) -> bool:
        if "-" in w:  # compounds: fine when every part is known ("first-year", "seventy-six")
            return all(in_dict(part) for part in w.split("-") if part)
        if re.fullmatch(r"[A-Z]{2,4}", w):  # acronyms are spelled out (UK, TV, BC)
            return True
        cands = {w, w.lower(), w.capitalize()}
        low = w.lower()
        for suf, rep in (("'s", ""), ("’s", ""), ("ies", "y"), ("es", ""), ("s", ""), ("ed", ""), ("ed", "e"), ("ing", ""), ("ing", "e"), ("d", "")):
            if low.endswith(suf) and len(w) > len(suf) + 2:
                base = w[: -len(suf)] + rep
                cands |= {base, base.lower(), base.capitalize()}
        return any(c in known for c in cands)

    pron = tts.load_pronunciations()
    overridden = {k.lower() for k in pron}
    for arg in sys.argv[1:]:
        ep, channel, _ = load_episode(arg)
        guessed: dict[str, tuple[str, set[str]]] = {}
        numbers: dict[str, str] = {}
        for sc in ep["scenes"]:
            if sc.get("bite"):
                continue  # a soundbite is a real voice, not Kokoro
            _, toks = g2p(tts.apply_pronunciations(tts.strip_pauses(sc["narration"]), pron))
            for t in toks:
                w = t.text
                if re.fullmatch(r"\d[\d,]*(st|nd|rd|th|s)?", w):
                    numbers[w] = t.phonemes or ""
                elif re.search(r"[A-Za-zÀ-ÿ]", w) and w.lower() not in overridden and not in_dict(w):
                    guessed.setdefault(w, (t.phonemes or "", set()))[1].add(sc["id"])
        print(f"\n{channel['id']}/{ep['id']} | {ep['title']}")
        if guessed:
            print("  guessed by espeak (listen; add to voice/pronunciations.json if wrong):")
            for w, (ph, where) in sorted(guessed.items(), key=lambda x: x[0].lower()):
                print(f"    {w:18} /{ph}/  ({', '.join(sorted(where))})")
        else:
            print("  every word is in Kokoro's dictionary or overridden")
        if numbers:
            print("  numbers: " + "; ".join(f"{n} -> /{p}/" for n, p in numbers.items()))

        manifest_path = ROOT / "public" / "audio" / channel["id"] / ep["id"] / "manifest.json"
        if not manifest_path.exists():
            print("  timing: no audio yet")
            continue
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
        manifest = {s["id"]: s for s in data["scenes"]}
        problems = []
        for sc in ep["scenes"]:
            m = manifest.get(sc["id"])
            if not m:
                continue
            words = json.loads((ROOT / "public" / m["wordsFile"]).read_text(encoding="utf-8"))
            # a "||" in the narration asks for a held pause (pacing "beat"): the silence before the next word is meant
            beat = float({**(data.get("pacing") or {}), **(sc.get("pacing") or {})}.get("beat", tts.DEFAULT_PACING["beat"]))
            after_beat: set[int] = set()
            k = 0
            for tok in sc["narration"].split():
                if tok == tts.PAUSE_MARK:
                    after_beat.add(k)
                else:
                    k += 1
            allowed = lambda i: beat + 0.4 if i in after_beat else 1.3  # noqa: E731
            for i, w in enumerate(words):
                d = w["end"] - w["start"]
                if d < 0.04 and re.search(r"\w", w["word"]):
                    problems.append(f"{sc['id']}: '{w['word']}' lasts only {d * 1000:.0f} ms")
                if d > 1.6:
                    problems.append(f"{sc['id']}: '{w['word']}' lasts {d:.1f} s")
                if i and w["start"] - words[i - 1]["end"] > allowed(i):
                    problems.append(f"{sc['id']}: {w['start'] - words[i - 1]['end']:.1f} s silence before '{w['word']}'")
            if words and words[-1]["end"] > m["durationSec"] + 0.05:
                problems.append(f"{sc['id']}: speech ends at {words[-1]['end']:.2f}s but the file is {m['durationSec']:.2f}s")
        print("  timing: " + ("ok" if not problems else ""))
        for p in problems:
            print(f"    ! {p}")


if __name__ == "__main__":
    main()
