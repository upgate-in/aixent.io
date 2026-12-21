"""Regenerate the site's voice clips (assets/audio/*.mp3) from tools/voice-lines.json.

Uses Kokoro, an open-source (Apache-2.0) neural text-to-speech model, plus ffmpeg.

    python -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile
    # model files: https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
    .venv/bin/python tools/make_audio.py --models /path/to/models [--only call-01,avatar-aira]

The models folder must hold kokoro-v1.0.onnx and voices-v1.0.bin.
"""
import argparse
import json
import pathlib
import subprocess
import tempfile

import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parent.parent
LINES = ROOT / "tools" / "voice-lines.json"
OUT = ROOT / "assets" / "audio"

# Trim silence at both ends, even out loudness, add a short lead-in and tail.
BASE_FILTER = (
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,"
    "loudnorm=I=-16:TP=-1.5:LRA=11,adelay=120:all=1,apad=pad_dur=0.25"
)
# Band-limit to a telephone line and add a little grit, for the caller's side of a call.
PHONE_FILTER = "highpass=f=320,lowpass=f=3300,acompressor=threshold=-18dB:ratio=3,"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--models", required=True, help="folder with kokoro-v1.0.onnx and voices-v1.0.bin")
    ap.add_argument("--only", default="", help="comma-separated clip ids to regenerate")
    args = ap.parse_args()

    models = pathlib.Path(args.models)
    kokoro = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))
    clips = json.loads(LINES.read_text(encoding="utf-8"))["clips"]
    only = {c for c in args.only.split(",") if c}
    OUT.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        for clip in clips:
            if only and clip["id"] not in only:
                continue
            samples, rate = kokoro.create(clip["text"], voice=clip["voice"], speed=clip.get("speed", 1.0), lang=clip["lang"])
            wav = pathlib.Path(tmp) / f"{clip['id']}.wav"
            sf.write(wav, samples, rate)
            mp3 = OUT / f"{clip['id']}.mp3"
            filt = (PHONE_FILTER if clip.get("phone") else "") + BASE_FILTER
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", filt,
                 "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "64k", str(mp3)],
                check=True,
            )
            print(f"{clip['id']:<16} {len(samples) / rate:5.1f}s  {mp3.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
