"""Build the narration audio of one episode (the animated explainers).

    voice/.venv/Scripts/python voice/build_audio.py example/ep01            (npm run episode:audio -- example/ep01)
    voice/.venv/Scripts/python voice/build_audio.py example/ep01 --only s01,s02 --force

(voice/.venv/bin/python on macOS and Linux.) The episode is channels/<channel>/episodes/<id>-<slug>.json;
the channel's channel.json fills in what the episode leaves out, by the same rules as the engine
(explainers/src/lib/episodeDefaults.ts): voice = episode `voice` or channel `voice.narrator`, speed =
episode `speed` or channel `voice.speed`, pacing = channel `voice.pacing` with the episode's `pacing` on top.

For every scene: Kokoro TTS -> loudness-normalized WAV + <scene>.words.json, cached by a hash of
(narration after pronunciation overrides, voice, speed, pacing). A scene with a `bite` takes its sound
from a recording instead (ffmpeg cut, same loudness) and its word timings from Whisper (voice/align.py).
A scene with dialogue `lines` instead of `narration` is spoken line by line: narrator lines with the
episode's Kokoro voice, every other speaker with the voice voice/voices.json gives them (Pocket TTS in the
optional voice/.venv-voices, see voice/voices.py; without it, the Kokoro voice listed for them), and every
word in words.json carries its speaker (`who`). Writes public/audio/<channel>/<id>/manifest.json:

    { "episodeId", "channel", "voice", "speed", "pacing", "pronunciationsHash", "sampleRate",
      "scenes": [{id, file, wordsFile, durationSec, hash, narration, voice, speed, pacing?, bite?, lines?}], "totalSec" }

Also prints content warnings (placeholder text, length against the channel's word targets).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

import align  # noqa: E402
import tts  # noqa: E402

PIPELINE_VERSION = "3"  # bump to invalidate every cached WAV (2: sentence-paced synthesis, 3: clamped timings)
TARGET_LUFS = -16.0
TARGET_TP = -1.5
VOICES_FILE = HERE / "voices.json"
TAKE_VERSION = "1"  # bump to re-record every character line

# Keep in step with explainers/src/lib/episodeDefaults.ts (ENGINE_DEFAULTS) and explainers/scripts/lib.mjs (FORMAT_DEFAULTS).
ENGINE_VOICE = "am_michael"
ENGINE_SPEED = 1.0
FORMAT_WORDS = {"video": (400, 600), "short": (70, 140), "instagram": (200, 300)}


# --------------------------------------------------------------------------- episodes


def resolve_episode(arg: str) -> tuple[Path, dict]:
    """"<channel>/<id>" (or a path to the episode JSON) -> (episode file, channel with its id)."""
    p = Path(arg)
    if p.suffix == ".json" and p.exists():
        p = p.resolve()
        channel_id = p.parent.parent.name
    else:
        if "/" not in arg:
            # a bare id: fine when exactly one channel has it
            hits = sorted(ROOT.glob(f"channels/*/episodes/{arg}-*.json"))
            if len(hits) != 1:
                sys.exit(f"Name the episode as <channel>/<id> ('{arg}' matches {[str(h.relative_to(ROOT)) for h in hits] or 'nothing'})")
            p = hits[0]
            channel_id = p.parent.parent.name
        else:
            channel_id, ep_id = arg.split("/", 1)
            matches = sorted((ROOT / "channels" / channel_id / "episodes").glob(f"{ep_id}-*.json"))
            if len(matches) != 1:
                sys.exit(f"Could not resolve episode '{arg}' (matches: {[m.name for m in matches]})")
            p = matches[0]
    ch_file = ROOT / "channels" / channel_id / "channel.json"
    if not ch_file.exists():
        sys.exit(f"No channel.json for channel '{channel_id}' ({ch_file.relative_to(ROOT)})")
    channel = json.loads(ch_file.read_text(encoding="utf-8"))
    channel["id"] = channel_id
    return p, channel


def scene_text(sc: dict) -> str:
    """The narration of a scene: its `narration`, or its dialogue `lines` joined (as captions show them)."""
    if sc.get("lines"):
        return " ".join(l["text"].strip() for l in sc["lines"])
    return sc.get("narration", "")


def load_episode(arg: str) -> tuple[dict, dict, Path]:
    """The episode with the channel's defaults applied (voice, speed, pacing), and its channel."""
    path, channel = resolve_episode(arg)
    ep = json.loads(path.read_text(encoding="utf-8"))
    cv = channel.get("voice") or {}
    ep["channel"] = channel["id"]
    ep["voice"] = ep.get("voice") or cv.get("narrator") or ENGINE_VOICE
    ep["speed"] = ep.get("speed") or cv.get("speed") or ENGINE_SPEED
    pacing = {**(cv.get("pacing") or {}), **(ep.get("pacing") or {})}
    ep["pacing"] = pacing or None
    for sc in ep["scenes"]:
        sc["narration"] = scene_text(sc)
    return ep, channel, path


# --------------------------------------------------------------------------- checks


def content_warnings(ep: dict, channel: dict) -> list[str]:
    warns: list[str] = []
    for sc in ep["scenes"]:
        if re.search(r"\[[^\]]*\](?!\()", sc["narration"]):
            warns.append(f"{sc['id']}: narration contains a [placeholder] that would be read aloud")
        if re.search(r"\[[^\]]*\]\(", sc["narration"]):
            warns.append(f"{sc['id']}: inline [word](/phonemes/) markup would show in captions; use voice/pronunciations.json")
        if re.search(r"\bTODO\b", sc["narration"]):
            warns.append(f"{sc['id']}: narration contains TODO")
    words = sum(len(tts.strip_pauses(sc["narration"]).split()) for sc in ep["scenes"])
    fmt = ep.get("format") or "video"
    target = ((channel.get("formats") or {}).get(fmt) or {}).get("words") or FORMAT_WORDS.get(fmt, FORMAT_WORDS["video"])
    lo, hi = target
    if not lo <= words <= hi:
        warns.append(f"narration is {words} words (this channel's target for a {fmt}: {lo}-{hi})")
    return warns


# --------------------------------------------------------------------------- audio helpers


def scene_hash(tts_text: str, voice: str, speed: float, pacing: dict, normalize: bool) -> str:
    payload = json.dumps([PIPELINE_VERSION, tts_text, voice, speed, pacing, normalize, TARGET_LUFS, TARGET_TP], ensure_ascii=False, sort_keys=True)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:16]


def bite_hash(narration: str, bite: dict, src: Path, normalize: bool) -> str:
    payload = json.dumps(
        [PIPELINE_VERSION, "bite", narration, bite["src"], bite["from"], bite["to"], src.stat().st_size, normalize, TARGET_LUFS, TARGET_TP],
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:16]


def cut_bite(src: Path, start: float, end: float, dst: Path) -> None:
    """The sound of a recording between two times, mono at the narration's rate, with short fades."""
    dur = end - start
    fade = 0.05
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{dur:.3f}", "-i", str(src), "-vn",
         "-af", f"highpass=f=80,afade=t=in:d={fade},afade=t=out:st={max(0.0, dur - fade):.3f}:d={fade}",
         "-ar", str(tts.SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(dst)],
        check=True,
    )


def file_hash(path: Path) -> str:
    # line endings normalized: a git checkout with core.autocrlf rewrites LF as CRLF without changing the content
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:16] if path.exists() else ""


def write_json_atomic(path: Path, data: dict) -> None:
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    os.replace(tmp, path)


def loudnorm(src: Path, dst: Path) -> None:
    """Two-pass ffmpeg loudnorm (linear mode keeps the voice's natural dynamics)."""
    base = f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA=11"
    probe = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-af", base + ":print_format=json", "-f", "null", "-"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", probe.stderr)
    if not m:
        raise RuntimeError("loudnorm measurement failed:\n" + probe.stderr[-800:])
    s = json.loads(m.group(0))
    second = (
        f"{base}:measured_I={s['input_i']}:measured_TP={s['input_tp']}:measured_LRA={s['input_lra']}"
        f":measured_thresh={s['input_thresh']}:offset={s['target_offset']}:linear=true"
    )
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src), "-af", second,
         "-ar", str(tts.SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(dst)],
        check=True,
    )


def wav_duration(path: Path) -> float:
    import soundfile as sf

    info = sf.info(str(path))
    return info.frames / info.samplerate


# --------------------------------------------------------------------------- dialogue


def load_cast() -> dict:
    data = json.loads(VOICES_FILE.read_text(encoding="utf-8"))
    return {k: {kk: vv for kk, vv in v.items() if not kk.startswith("_")} for k, v in data.items() if not k.startswith("_")}


def voices_python() -> str | None:
    """The Python of the optional character-voice venv (Pocket TTS), or None to use Kokoro voices."""
    env = os.environ.get("CHARACTER_VOICE_PYTHON")
    if env:
        return env
    for p in (HERE / ".venv-voices" / "Scripts" / "python.exe", HERE / ".venv-voices" / "bin" / "python"):
        if p.exists():
            return str(p)
    return None


def take_file(out_dir: Path, text: str, part: dict, engine: str) -> Path:
    h = hashlib.sha256(json.dumps([TAKE_VERSION, engine, text, part], sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()[:16]
    return out_dir / "lines" / f"{h}.wav"


def record_takes(jobs: list[dict], python: str) -> None:
    """Pocket TTS + Whisper timings for character lines, in the voices venv (voice/voices.py)."""
    if not jobs:
        return
    print(f"  recording {len(jobs)} character line(s) with Pocket TTS...")
    r = subprocess.run([python, str(HERE / "voices.py")], input=json.dumps({"lines": jobs}), text=True, encoding="utf-8", cwd=str(ROOT))
    if r.returncode != 0:
        sys.exit(f"voice/voices.py failed ({r.returncode})")


def level(x, sr: int, dbfs: float = -19.0):
    """Every speaker at the same speech loudness (RMS of the active part)."""
    import numpy as np

    w = sr // 100
    frames = x[: len(x) // w * w].reshape(-1, w)
    rms = np.sqrt((frames**2).mean(axis=1))
    active = rms[rms > rms.max() * 0.1]
    y = x * (10 ** (dbfs / 20) / max(float(np.sqrt((active**2).mean())), 1e-6))
    peak = float(np.abs(y).max())
    return (y * (0.89 / peak) if peak > 0.89 else y).astype(np.float32)


def ffmpeg_fx(x, sr: int, fx: str):
    import soundfile as sf

    with tempfile.TemporaryDirectory() as tmp:
        src, dst = os.path.join(tmp, "in.wav"), os.path.join(tmp, "out.wav")
        sf.write(src, x, sr, subtype="FLOAT")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", fx, "-ar", str(sr), "-ac", "1", "-c:a", "pcm_f32le", dst], check=True)
        y, _ = sf.read(dst, dtype="float32")
        return y


def build_dialogue(sc: dict, cast: dict, out_dir: Path, voice: str, speed: float, pacing: dict, pron: dict, engine: str):
    """A dialogue scene: (audio, words) with every line's words offset and tagged with its speaker."""
    import numpy as np
    import soundfile as sf

    sr = tts.SAMPLE_RATE
    lines = sc["lines"]
    parts: list = [np.zeros(int(pacing["lead"] * sr), dtype=np.float32)]
    words: list[dict] = []
    t = pacing["lead"]
    flat = {**pacing, "lead": 0.0, "tail": 0.0}
    for i, line in enumerate(lines):
        who, text = line["who"], line["text"].strip()
        if who == "narrator" or engine == "kokoro":
            v = voice if who == "narrator" else cast[who]["kokoro"]
            audio, tokens = tts.synthesize_paced(tts.apply_pronunciations(text, pron), v, speed, flat)
            if who != "narrator" and cast[who].get("fx"):
                audio = ffmpeg_fx(audio, sr, cast[who]["fx"])
            audio = level(audio, sr)
            seg_words = [{**w, "who": who} for w in align.align_tokens(tts.strip_pauses(text), tokens, len(audio) / sr)]
        else:
            f = take_file(out_dir, text, cast[who], engine)
            audio, _ = sf.read(f, dtype="float32")
            audio = level(audio, sr)
            seg_words = [{**w, "who": who} for w in json.loads(f.with_suffix(".words.json").read_text(encoding="utf-8"))]
        for w in seg_words:
            words.append({**w, "start": round(w["start"] + t, 3), "end": round(w["end"] + t, 3)})
        parts.append(audio)
        t += len(audio) / sr
        nxt = lines[i + 1] if i + 1 < len(lines) else None
        if "pause" in line:
            gap = float(line["pause"])
        elif nxt is None:
            gap = pacing["tail"]
        elif nxt["who"] == who:
            gap = pacing["sentence"]
        elif "narrator" in (who, nxt["who"]):
            gap = 0.5
        else:
            gap = 0.32  # dialogue: quick answers
        parts.append(np.zeros(int(gap * sr), dtype=np.float32))
        t += gap
    return np.concatenate(parts), words


# --------------------------------------------------------------------------- main


def main() -> None:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # phonemes and quotes print on a Windows console too
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("episode", help="<channel>/<id> (e.g. example/ep01) or the episode's JSON file")
    ap.add_argument("--only", help="comma-separated scene ids to (re)build")
    ap.add_argument("--force", action="store_true", help="ignore the cache")
    ap.add_argument("--voice", help="override the episode voice (auditions)")
    ap.add_argument("--speed", type=float, help="override the episode speed")
    ap.add_argument("--no-normalize", action="store_true", help="skip ffmpeg loudness normalization")
    args = ap.parse_args()

    ep, channel, ep_path = load_episode(args.episode)
    ep_id = ep["id"]
    ch_id = channel["id"]
    voice = args.voice or ep["voice"]
    speed = args.speed or ep["speed"]
    only = set(args.only.split(",")) if args.only else None

    if not args.no_normalize and not shutil.which("ffmpeg"):
        sys.exit("ffmpeg not found on PATH (needed for loudness normalization; or pass --no-normalize)")

    print(f"Episode {ch_id}/{ep_id} | {ep['title']} | voice {voice} | speed {speed}  ({ep_path.name})")
    for w in content_warnings(ep, channel):
        print(f"  ! {w}")

    rel_dir = f"audio/{ch_id}/{ep_id}"
    out_dir = ROOT / "public" / "audio" / ch_id / ep_id
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest_path = out_dir / "manifest.json"
    old = {}
    if manifest_path.exists():
        old = {s["id"]: s for s in json.loads(manifest_path.read_text(encoding="utf-8")).get("scenes", [])}

    pron = tts.load_pronunciations()
    pacing = {**tts.DEFAULT_PACING, **(ep.get("pacing") or {})}
    normalize = not args.no_normalize
    # Entries for every scene of the episode, in order; written after each scene so an interrupted
    # run never leaves new audio described by old durations.
    entries: dict[str, dict | None] = {sc["id"]: old.get(sc["id"]) for sc in ep["scenes"]}

    def save() -> None:
        scenes = [e for e in entries.values() if e]
        write_json_atomic(manifest_path, {
            "episodeId": ep_id, "channel": ch_id, "voice": ep["voice"], "speed": ep["speed"], "pacing": pacing,
            "pronunciationsHash": file_hash(tts.PRONUNCIATIONS_FILE), "sampleRate": tts.SAMPLE_RATE,
            "scenes": scenes, "totalSec": round(sum(s["durationSec"] for s in scenes), 3),
        })

    dialogue = any(sc.get("lines") for sc in ep["scenes"])
    cast = load_cast() if dialogue else {}
    vpy = voices_python() if dialogue else None
    engine = "pocket" if vpy else "kokoro"
    if dialogue and not vpy:
        print("  (character lines use their Kokoro voices from voice/voices.json; set up voice/.venv-voices for Pocket TTS, see voice/voices.py)")

    def scene_parts(sc: dict) -> dict:
        out = {}
        for l in sc.get("lines") or []:
            if l["who"] == "narrator":
                continue
            if l["who"] not in cast:
                sys.exit(f"{sc['id']}: no voice for '{l['who']}' in voice/voices.json")
            part = cast[l["who"]]
            if engine == "kokoro" and not part.get("kokoro"):
                sys.exit(f"{sc['id']}: '{l['who']}' has no \"kokoro\" voice in voice/voices.json (needed without voice/.venv-voices)")
            out[l["who"]] = part
        return out

    def scene_speed(sc: dict) -> float:
        # A scene may set its own speed and pauses (a faster hook); --speed still wins for auditions.
        return args.speed or sc.get("speed") or speed

    def scene_pacing(sc: dict) -> dict:
        return {**pacing, **(sc.get("pacing") or {})}

    def scene_key(sc: dict) -> str | None:
        bite = sc.get("bite")
        if bite:
            src = ROOT / "public" / bite["src"]
            return bite_hash(sc["narration"], bite, src, normalize) if src.exists() else None
        tts_text = tts.apply_pronunciations(sc["narration"], pron)
        if sc.get("lines"):
            tts_text = json.dumps([[l["who"], l["text"], l.get("pause")] for l in sc["lines"]] + [scene_parts(sc), TAKE_VERSION, engine], ensure_ascii=False)
        return scene_hash(tts_text, voice, scene_speed(sc), scene_pacing(sc), normalize)

    def needs_build(sc: dict) -> bool:
        sid = sc["id"]
        cached = old.get(sid)
        have = (out_dir / f"{sid}.wav").exists() and (out_dir / f"{sid}.words.json").exists()
        fresh = bool(cached) and cached.get("hash") == scene_key(sc) and have
        wanted = only is None or sid in only
        return not ((fresh and not args.force) or (not wanted and have))

    # Character lines first, in one Pocket TTS run (the model loads once).
    if vpy:
        jobs, seen = [], set()
        for sc in ep["scenes"]:
            if not sc.get("lines") or not needs_build(sc):
                continue
            for l in sc["lines"]:
                if l["who"] == "narrator":
                    continue
                f = take_file(out_dir, l["text"].strip(), cast[l["who"]], engine)
                if str(f) in seen or (f.exists() and f.with_suffix(".words.json").exists() and not args.force):
                    continue
                seen.add(str(f))
                part = {k: v for k, v in cast[l["who"]].items() if k != "kokoro"}
                jobs.append({"id": f"{sc['id']}/{l['who']}", "text": l["text"].strip(), "file": str(f), **part})
        record_takes(jobs, vpy)

    t_start = time.time()
    built = 0
    import soundfile as sf

    for sc in ep["scenes"]:
        sid = sc["id"]
        bite = sc.get("bite")
        if bite and not (ROOT / "public" / bite["src"]).exists():
            print(f"  ! {sid}: soundbite source public/{bite['src']} is missing; skipped")
            continue
        h = scene_key(sc)
        wav = out_dir / f"{sid}.wav"
        words_file = out_dir / f"{sid}.words.json"
        cached = old.get(sid)
        have_files = wav.exists() and words_file.exists()
        fresh = bool(cached) and cached.get("hash") == h and have_files
        wanted = only is None or sid in only
        if (fresh and not args.force) or (not wanted and have_files):
            # Keep what's there. A file we have no manifest entry for is of unknown origin: no hash,
            # so `npm run episode:check` reports it as stale instead of trusting it.
            entry = dict(cached) if cached else {"id": sid, "hash": None, "narration": None}
            entry.update(file=f"{rel_dir}/{sid}.wav", wordsFile=f"{rel_dir}/{sid}.words.json", durationSec=round(wav_duration(wav), 3))
            entries[sid] = entry
            print(f"  = {sid} {'cached' if fresh else 'kept (not rebuilt)'} ({entry['durationSec']:.1f}s)")
            continue

        t0 = time.time()
        sc_speed = scene_speed(sc)
        sc_pacing = scene_pacing(sc)
        if bite:
            with tempfile.TemporaryDirectory() as tmp:
                raw = Path(tmp) / "raw.wav"
                cut_bite(ROOT / "public" / bite["src"], float(bite["from"]), float(bite["to"]), raw)
                if normalize:
                    loudnorm(raw, Path(tmp) / "norm.wav")
                    shutil.copyfile(Path(tmp) / "norm.wav", wav)
                else:
                    shutil.copyfile(raw, wav)
            dur = wav_duration(wav)
            words, diffs = align.align_speech(sc["narration"], wav, dur)
            words_file.write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
            entries[sid] = {"id": sid, "file": f"{rel_dir}/{sid}.wav", "wordsFile": f"{rel_dir}/{sid}.words.json",
                            "durationSec": round(dur, 3), "hash": h, "narration": sc["narration"], "bite": bite}
            save()
            built += 1
            print(f"  + {sid} {dur:5.1f}s  soundbite from {bite['src']} ({time.time() - t0:.1f}s, {len(words)} words)")
            for d in diffs:
                print(f"    ~ {d}")
            continue

        if sc.get("lines"):
            audio, words = build_dialogue(sc, cast, out_dir, voice, sc_speed, sc_pacing, pron, engine)
            tokens = None
        else:
            audio, tokens = tts.synthesize_paced(tts.apply_pronunciations(sc["narration"], pron), voice, sc_speed, sc_pacing)
            words = None
        with tempfile.TemporaryDirectory() as tmp:
            raw = Path(tmp) / "raw.wav"
            sf.write(raw, audio, tts.SAMPLE_RATE)
            if normalize:
                loudnorm(raw, Path(tmp) / "norm.wav")
                shutil.copyfile(Path(tmp) / "norm.wav", wav)
            else:
                shutil.copyfile(raw, wav)
        dur = wav_duration(wav)
        if words is None:
            words = align.align_tokens(tts.strip_pauses(sc["narration"]), tokens, dur)
        words_file.write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
        entry = {"id": sid, "file": f"{rel_dir}/{sid}.wav", "wordsFile": f"{rel_dir}/{sid}.words.json",
                 "durationSec": round(dur, 3), "hash": h, "narration": sc["narration"], "voice": voice, "speed": sc_speed}
        if sc.get("pacing"):
            entry["pacing"] = sc["pacing"]
        if sc.get("lines"):
            entry["lines"] = [{"who": l["who"], "text": l["text"]} for l in sc["lines"]]
            entry["parts"] = scene_parts(sc)
            entry["voices"] = engine
        entries[sid] = entry
        save()
        built += 1
        print(f"  + {sid} {dur:5.1f}s  ({time.time() - t0:.1f}s to build, {len(words)} words)")

    save()
    total = sum(e["durationSec"] for e in entries.values() if e)
    print(f"Built {built} scene(s) in {time.time() - t_start:.0f}s | narration total {total:.1f} s "
          f"-> {manifest_path.relative_to(ROOT).as_posix()}")


if __name__ == "__main__":
    main()
