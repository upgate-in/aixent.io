#!/usr/bin/env python3
"""Generate the site's voice clips from tools/voices.json, with one of two engines.

indic (the default): AI4Bharat's Indic-TTS, free (MIT licence), runs on your computer, no account or key.
    Needs Python 3.9-3.11 with `pip install TTS==0.22.0 "torch<2.6"`, ffmpeg (with rubberband), and the language
    models from https://github.com/AI4Bharat/Indic-TTS/releases/tag/v1-checkpoints-release unzipped into one folder.

    python tools/make_voices.py generate --models /path/to/models [--whisper small]

elevenlabs: needs an ElevenLabs API key (a paid plan for commercial use). Standard library only.

    export ELEVENLABS_API_KEY=...            # not needed in a cloud session whose network adds the key
    python3 tools/make_voices.py pick        # choose a library voice for each speaker (free), writes tools/voice-picks.html
    python3 tools/make_voices.py generate --engine elevenlabs

    python3 tools/make_voices.py manifest    # rebuild assets/voices.js from the clips already in assets/audio

Options for generate: --only aira,call-hi-03 (speakers or line ids)  --keep-voices  --no-check  --prune
--whisper MODEL (indic only) checks each clip with faster-whisper, if it's installed.

The rest of this note is about ElevenLabs.

How voices are chosen: a speaker with "voice" set in voices.json uses that voice. Otherwise `pick` searches the
ElevenLabs voice library with the speaker's language, gender and "find" keywords (e.g. "haryanvi"), scores the
results and stores the choice in tools/voices.lock.json. Open tools/voice-picks.html to listen to the pick and the
runners-up; to use a different one, copy its ID into "voice" in voices.json and run generate again.

Library voices are added to your ElevenLabs account one at a time while their clips are made, then removed again
(unless --keep-voices), so a plan with few voice slots is enough.
"""
import argparse
import difflib
import html
import json
import math
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import uuid

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONFIG = ROOT / "tools" / "voices.json"
LOCK = ROOT / "tools" / "voices.lock.json"
PICKS = ROOT / "tools" / "voice-picks.html"
AUDIO = ROOT / "assets" / "audio"
MANIFEST = ROOT / "assets" / "voices.js"
API = os.environ.get("ELEVENLABS_API", "https://api.elevenlabs.io").rstrip("/")
# In a cloud session the network proxy replaces this placeholder with the saved key.
KEY = os.environ.get("ELEVENLABS_API_KEY") or "set-by-network-proxy"
NAME_PREFIX = "Aixent · "
V2_LANGS = {"en", "hi", "ta", "ar", "bg", "zh", "hr", "cs", "da", "nl", "fi", "fr", "de", "el", "id", "it", "ja", "ko",
            "ms", "pl", "pt", "ro", "ru", "sk", "es", "sv", "tr", "uk", "fil"}  # eleven_multilingual_v2
GOOD_USES = {"conversational", "customer_service", "informative_educational", "advertisement", "entertainment_tv"}
SILLY_USES = {"characters_animation", "characters", "asmr", "meditation"}

# Trim silence, even out loudness, add a short lead-in and tail; the caller's side also gets a phone-line sound.
BASE_FILTER = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
               "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,"
               "loudnorm=I=-16:TP=-1.5:LRA=11,adelay=120:all=1,apad=pad_dur=0.25,asetpts=N/SR/TB")
PHONE_FILTER = "highpass=f=320,lowpass=f=3300,acompressor=threshold=-18dB:ratio=3,"


class ApiError(Exception):
    def __init__(self, status, detail):
        super().__init__(f"HTTP {status}: {detail}")
        self.status, self.detail = status, detail


def api(method, path, params=None, body=None, files=None, want="json"):
    url = API + path + ("?" + urllib.parse.urlencode(params, doseq=True) if params else "")
    headers = {"xi-api-key": KEY, "Accept": "application/json" if want == "json" else "*/*"}
    data = None
    if files:
        boundary = uuid.uuid4().hex
        parts = []
        for k, v in (body or {}).items():
            parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
        for k, (fname, content, ctype) in files.items():
            parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{fname}"\r\n'
                         f'Content-Type: {ctype}\r\n\r\n'.encode() + content + b"\r\n")
        data = b"".join(parts) + f"--{boundary}--\r\n".encode()
        headers["Content-Type"] = f"multipart/form-data; boundary={boundary}"
    elif body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    for attempt in range(5):
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                raw = r.read()
                return json.loads(raw or b"{}") if want == "json" else raw
        except urllib.error.HTTPError as e:
            raw = e.read()
            try:
                detail = json.loads(raw).get("detail", raw.decode(errors="replace"))
            except ValueError:
                detail = raw.decode(errors="replace")[:300]
            if e.code in (429, 500, 502, 503, 504) and attempt < 4:
                time.sleep(2 ** attempt * 2)
                continue
            raise ApiError(e.code, detail) from None
        except urllib.error.URLError as e:
            if attempt < 4:
                time.sleep(2 ** attempt)
                continue
            raise ApiError(0, str(e.reason)) from None


def explain(e):
    d = json.dumps(e.detail) if not isinstance(e.detail, str) else e.detail
    if e.status == 401:
        return "the API key was refused. Check ELEVENLABS_API_KEY (or the key saved for api.elevenlabs.io)."
    if e.status == 0:
        return f"couldn't reach {API} ({d}). In a cloud session, the network must allow api.elevenlabs.io."
    if "quota" in d or e.status == 402:
        return "your ElevenLabs account is out of credits for this month: " + d
    if "voice_limit" in d or "voice limit" in d.lower():
        return "your account has no free voice slot. Remove a voice in ElevenLabs (My Voices), or upgrade: " + d
    return d


# ── config and lock file ──────────────────────────────────────────────────────────────────────────────────
def load():
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    lock = json.loads(LOCK.read_text(encoding="utf-8")) if LOCK.exists() else {"voices": {}, "clips": {}}
    return cfg, lock


def save_lock(lock):
    LOCK.write_text(json.dumps(lock, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def clips_for(cfg):
    """Every clip to make: (clip id, speaker id, text, phone)."""
    out = [(f"voice-{v['id']}", v["id"], v["text"], False) for v in cfg["voices"] if v.get("gallery", True)]
    out += [(l["id"], l["speaker"], l["text"], bool(l.get("phone"))) for l in cfg["lines"]]
    return out


# ── picking voices from the library ───────────────────────────────────────────────────────────────────────
def library_candidates(v):
    f = v.get("find", {})
    base = {"language": v["lang"], "gender": v["gender"], "page_size": 50}
    queries = [dict(base, search=k) for k in f.get("keywords", [])]
    if f.get("accent"):
        queries.append(dict(base, accent=f["accent"]))
    queries.append(dict(base))
    seen = {}
    for q in queries:
        try:
            res = api("GET", "/v1/shared-voices", params=q)
        except ApiError as e:
            if e.status in (401, 0):
                raise
            continue
        for c in res.get("voices", []):
            seen.setdefault(c["voice_id"], c)
    return list(seen.values())


def score(v, c):
    text = " ".join(str(c.get(k) or "") for k in ("name", "description", "accent", "descriptive", "use_case", "category", "locale"))
    for vl in c.get("verified_languages") or []:
        text += " " + " ".join(str(vl.get(k) or "") for k in ("accent", "locale", "language"))
    text = text.lower()
    s = 0.0
    for i, k in enumerate(v.get("find", {}).get("keywords", [])):
        if k.lower() in text:
            s += 6 if i == 0 else 3
    s += 3 if (c.get("gender") or "").lower() == v["gender"] else -6
    if (c.get("age") or "").lower() == v.get("age"):
        s += 1
    langs = {(vl.get("language") or "").lower() for vl in c.get("verified_languages") or []}
    if (c.get("language") or "").lower() == v["lang"]:
        s += 3
    if v["lang"] in langs:
        s += 3
    if v["lang"] == "en" and ("indian" in text or "-in" in text):
        s += 4
    use = (c.get("use_case") or "").lower()
    s += 2 if use in GOOD_USES else (-3 if use in SILLY_USES else 0)
    s += min(3.0, math.log10(1 + (c.get("cloned_by_count") or 0)))
    if c.get("rate"):
        s -= 3  # costs extra credits per character
    return round(s, 2)


def pick(cfg, lock, only=None, refresh=False):
    used = {e["voice_id"] for k, e in lock["voices"].items() if e.get("source") == "library"}
    report = []
    for v in cfg["voices"]:
        if only and v["id"] not in only:
            continue
        if v.get("voice"):
            pinned = v["voice"].split("/")
            entry = ({"source": "library", "public_owner_id": pinned[0], "voice_id": pinned[1]} if len(pinned) == 2
                     else {"source": "account", "voice_id": pinned[0]})
            entry["name"] = lock["voices"].get(v["id"], {}).get("name", "(pinned)")
            lock["voices"][v["id"]] = entry
            report.append((v, entry, []))
            continue
        current = lock["voices"].get(v["id"])
        if current and not refresh:
            report.append((v, current, current.get("alternates", [])))
            continue
        cands = sorted(library_candidates(v), key=lambda c: -score(v, c))
        cands = [c for c in cands if c["voice_id"] not in used or (current and c["voice_id"] == current.get("voice_id"))]
        if not cands:
            print(f"  ! {v['id']}: no library voice found for {v['lang']}/{v['gender']}. Set \"voice\" in voices.json.")
            continue
        best = cands[0]
        used.add(best["voice_id"])
        alts = [{"voice_id": c["voice_id"], "public_owner_id": c.get("public_owner_id"), "name": c.get("name"),
                 "accent": c.get("accent"), "preview_url": c.get("preview_url"), "score": score(v, c)} for c in cands[1:6]]
        entry = {"source": "library", "voice_id": best["voice_id"], "public_owner_id": best.get("public_owner_id"),
                 "name": best.get("name"), "accent": best.get("accent"), "description": (best.get("description") or "")[:200],
                 "preview_url": best.get("preview_url"), "score": score(v, best), "alternates": alts}
        lock["voices"][v["id"]] = entry
        report.append((v, entry, alts))
        print(f"  {v['id']:<10} → {best.get('name')} ({best.get('accent') or '-'}, score {entry['score']})")
    save_lock(lock)
    write_picks(cfg, lock)
    return report


def write_picks(cfg, lock):
    rows = []
    for v in cfg["voices"]:
        e = lock["voices"].get(v["id"])
        if not e:
            continue
        def player(c, chosen=False):
            ref = f"{c.get('public_owner_id')}/{c['voice_id']}" if c.get("public_owner_id") else c["voice_id"]
            audio = f'<audio controls preload="none" src="{html.escape(c["preview_url"])}"></audio>' if c.get("preview_url") else ""
            return (f'<div class="c{" on" if chosen else ""}"><b>{html.escape(str(c.get("name") or ""))}</b>'
                    f'<span>{html.escape(str(c.get("accent") or ""))} · score {c.get("score", "-")}</span>{audio}'
                    f'<code>"voice": "{html.escape(ref)}"</code></div>')
        rows.append(f'<section><h2>{html.escape(v["name"])} <small>{html.escape(v["label"])} · {v["gender"]}</small></h2>'
                    f'<p class="t">{html.escape(v["text"])}</p><div class="g">{player(e, True)}'
                    + "".join(player(a) for a in e.get("alternates", [])) + "</div></section>")
    PICKS.write_text(f"""<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Aixent voice picks</title>
<style>body{{font:15px system-ui;max-width:1100px;margin:30px auto;padding:0 20px;color:#1a1a2e}}h2{{margin:28px 0 4px}}
small{{color:#777;font-weight:400}}.t{{color:#555;margin:0 0 10px}}.g{{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}}
.c{{border:1px solid #ddd;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px}}.c.on{{border:2px solid #5B4FE8;background:#f4f2ff}}
.c span{{color:#777;font-size:13px}}audio{{width:100%}}code{{font-size:11px;color:#5B4FE8;word-break:break-all}}</style>
<h1>Voice picks</h1><p>The highlighted voice is the current pick for each speaker. These are ElevenLabs' preview clips, not our script.
To switch, copy a <code>"voice"</code> line into that speaker in <code>tools/voices.json</code>, then run
<code>python3 tools/make_voices.py generate --only &lt;speaker&gt;</code>.</p>{''.join(rows)}""", encoding="utf-8")


# ── generating clips ──────────────────────────────────────────────────────────────────────────────────────
def account_voices():
    return {v["name"]: v["voice_id"] for v in api("GET", "/v1/voices").get("voices", [])}


def ensure_voice(v, entry, mine):
    """Return (voice_id usable for TTS, True if we added it to the account)."""
    if entry["source"] == "account":
        return entry["voice_id"], False
    name = NAME_PREFIX + v["id"]
    if name in mine:
        return mine[name], False
    res = api("POST", f"/v1/voices/add/{entry['public_owner_id']}/{entry['voice_id']}", body={"new_name": name})
    return res["voice_id"], True


def tts(voice_id, v, text, settings, tags=True):
    models = [settings["model"]] + [m for m in settings.get("fallback_models", []) if m != settings["model"]]
    last = None
    for model in models:
        if model == "eleven_multilingual_v2" and v["lang"] not in V2_LANGS:
            continue
        spoken = text
        if model == "eleven_v3" and tags and settings.get("v3_tags") and v.get("tone") and v["tone"] != "neutral":
            spoken = f"[{v['tone']}] {text}"
        vs = ({"stability": 0.5} if model == "eleven_v3"
              else {"stability": 0.45, "similarity_boost": 0.8, "style": 0.25, "use_speaker_boost": True})
        body = {"text": spoken, "model_id": model, "voice_settings": vs, "language_code": v["lang"]}
        for attempt in (1, 2, 3):
            try:
                audio = api("POST", f"/v1/text-to-speech/{voice_id}", params={"output_format": settings["output_format"]},
                            body=body, want="bytes")
                return audio, model
            except ApiError as e:
                last = e
                if e.status in (401, 402, 0) or "quota" in str(e.detail):
                    raise
                said = json.dumps(e.detail).lower()
                if "language" in said and "language_code" in body:
                    body.pop("language_code")  # this model doesn't take this language code: try without
                    continue
                if "voice_settings" in said and "voice_settings" in body:
                    body.pop("voice_settings")
                    continue
                break  # try the next model
    raise last or ApiError(400, f"no model supports language '{v['lang']}'")


def postprocess(raw, out, phone, pre="", suffix=".mp3"):
    if not shutil.which("ffmpeg"):
        if suffix != ".mp3":
            sys.exit("ffmpeg is needed to turn the clips into MP3s.")
        out.write_bytes(raw)
        return
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(raw)
    try:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-af", pre + (PHONE_FILTER if phone else "") + BASE_FILTER,
                        "-ac", "1", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "96k", str(out)], check=True)
    finally:
        os.unlink(tmp.name)


def norm(s):
    s = re.sub(r"\[[^\]]*\]", " ", s)
    s = unicodedata.normalize("NFC", s).lower().replace("\u093c", "").replace("\u0901", "\u0902")  # nukta, chandrabindu
    s = "".join(ch if not unicodedata.category(ch)[0] in "PS" else " " for ch in s)
    return re.sub(r"\s+", " ", s).strip()


def check(path, text, lang):
    res = api("POST", "/v1/speech-to-text", body={"model_id": "scribe_v1", "language_code": lang},
              files={"file": (path.name, path.read_bytes(), "audio/mpeg")})
    heard = res.get("text", "")
    return round(difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio(), 3), heard


def generate(cfg, lock, only=None, keep=False, do_check=True):
    settings = cfg["settings"]
    voices = {v["id"]: v for v in cfg["voices"]}
    todo = [c for c in clips_for(cfg) if not only or c[0] in only or c[1] in only]
    by_speaker = {}
    for c in todo:
        by_speaker.setdefault(c[1], []).append(c)
    missing = [s for s in by_speaker if s not in lock["voices"] or voices[s].get("voice")]
    if missing:
        print("Picking voices for:", ", ".join(missing))
        pick(cfg, lock, only=set(missing))
    AUDIO.mkdir(parents=True, exist_ok=True)
    mine = account_voices()
    problems = []
    for sid, clips in by_speaker.items():
        v, entry = voices[sid], lock["voices"].get(sid)
        if not entry:
            problems.append(f"{sid}: no voice chosen")
            continue
        voice_id, added = ensure_voice(v, entry, mine)
        try:
            for cid, _, text, phone in clips:
                out = AUDIO / f"{cid}.mp3"
                best = None
                for attempt in (1, 2):
                    # a second try drops the tone tag, in case the model read it out loud
                    raw, model = tts(voice_id, v, text, settings, tags=attempt == 1)
                    postprocess(raw, out, phone)
                    match, heard = (check(out, text, v["lang"]) if do_check and settings.get("stt_check") else (None, ""))
                    if best is None or (match or 0) > (best[0] or 0):
                        best = (match, heard, out.read_bytes(), model)
                    if match is None or match >= settings.get("min_match", 0.8):
                        break
                    print(f"    {cid}: speech-to-text match {match}, trying once more")
                match, heard, data, model = best
                out.write_bytes(data)
                lock["clips"][cid] = {"speaker": sid, "voice": entry.get("name"), "model": model, "match": match,
                                      "heard": heard[:300] if match is not None and match < settings.get("min_match", 0.8) else None}
                flag = "" if match is None or match >= settings.get("min_match", 0.8) else "  ← check by ear"
                print(f"  {cid:<14} {sid:<9} {model:<22} match {match if match is not None else '-'}{flag}")
                if flag:
                    problems.append(f"{cid}: speech-to-text heard «{heard[:120]}»")
                save_lock(lock)
        finally:
            if added and not keep:
                try:
                    api("DELETE", f"/v1/voices/{voice_id}")
                except ApiError:
                    pass
    write_manifest(cfg)
    return problems


# ── the free engine: AI4Bharat Indic-TTS ──────────────────────────────────────────────────────────────────
INDIC_RELEASES = "https://github.com/AI4Bharat/Indic-TTS/releases/tag/v1-checkpoints-release"


class Indic:
    def __init__(self, models_dir):
        if not models_dir:
            sys.exit(f"Say where the Indic-TTS models are: --models /path (or INDIC_TTS_MODELS). Download them from {INDIC_RELEASES}")
        try:
            from TTS.utils.synthesizer import Synthesizer
        except ImportError:
            sys.exit('The indic engine needs Coqui TTS: pip install TTS==0.22.0 "torch<2.6" (on Python 3.9 to 3.11).')
        self.Synthesizer, self.dir, self.loaded = Synthesizer, pathlib.Path(models_dir), {}

    def synth(self, model):
        if model not in self.loaded:
            self.loaded.clear()  # one model in memory at a time: each takes a few GB
            m = self.dir / model
            if not (m / "fastpitch" / "best_model.pth").exists():
                sys.exit(f"The '{model}' model isn't in {self.dir}. Download {model}.zip from {INDIC_RELEASES} and unzip it there.")
            # the published configs name the speakers file by a path on AI4Bharat's machines: point it at ours
            conf = json.loads((m / "fastpitch/config.json").read_text(encoding="utf-8"))
            speakers = str((m / "fastpitch/speakers.pth").resolve())
            conf["speakers_file"] = speakers
            if isinstance(conf.get("model_args"), dict):
                conf["model_args"]["speakers_file"] = speakers
            fixed = pathlib.Path(tempfile.gettempdir()) / f"indic-{model}-config.json"
            fixed.write_text(json.dumps(conf), encoding="utf-8")
            self.loaded[model] = self.Synthesizer(
                tts_checkpoint=str(m / "fastpitch/best_model.pth"), tts_config_path=str(fixed),
                tts_speakers_file=str(m / "fastpitch/speakers.pth"), vocoder_checkpoint=str(m / "hifigan/best_model.pth"),
                vocoder_config=str(m / "hifigan/config.json"), use_cuda=False)
        return self.loaded[model]

    def fit(self, model, text):
        """Make text use only characters the model knows: a danda becomes a full stop, so sentences keep their pause."""
        c = self.synth(model).tts_config.characters
        known = set(c.characters or "") | set(c.punctuations or "") | {" "}
        for a, b in (("\u0964", "."), ("\u0965", "."), ("\u2019", "'"), ("\u2018", "'"), ("\u2014", ","), ("\u2013", ",")):
            if a not in known:
                text = text.replace(a, b)
        unknown = {ch for ch in text if ch not in known}
        for ch in unknown - {"\u200c", "\u200d"}:
            print(f"    note: the {model} model doesn't know {ch!r}; it is left out")
        return "".join(ch for ch in text if ch in known)

    def speak(self, x, text):
        """WAV bytes of `text` in the voice that x (a speaker's "indic" settings) describes."""
        import io, wave
        s = self.synth(x["model"])
        s.tts_model.length_scale = float(x.get("length", 1.0))
        samples = s.tts(self.fit(x["model"], text), speaker_name=x["speaker"])
        buf = io.BytesIO()
        with wave.open(buf, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(s.output_sample_rate)
            w.writeframes(b"".join(int(max(-1.0, min(1.0, float(v))) * 32767).to_bytes(2, "little", signed=True) for v in samples))
        return buf.getvalue()


def whisper_check(model, path, text, lang):
    segs, _ = model.transcribe(str(path), language=lang, beam_size=5)
    heard = " ".join(seg.text for seg in segs)
    return round(difflib.SequenceMatcher(None, norm(text), norm(heard)).ratio(), 3), heard


def generate_indic(cfg, lock, models_dir, only=None, whisper=None):
    voices = {v["id"]: v for v in cfg["voices"]}
    lines = {l["id"]: l for l in cfg["lines"]}
    todo = [c for c in clips_for(cfg) if not only or c[0] in only or c[1] in only]
    engine = Indic(models_dir)
    checker = None
    if whisper:
        try:
            from faster_whisper import WhisperModel
            checker = WhisperModel(whisper, device="cpu", compute_type="int8")
        except ImportError:
            print("faster-whisper isn't installed, so the clips won't be checked (pip install faster-whisper).")
    AUDIO.mkdir(parents=True, exist_ok=True)
    problems, low = [], cfg["settings"].get("min_match_indic", 0.6)
    todo.sort(key=lambda c: (voices[c[1]].get("indic") or {}).get("model", ""))  # load each model once
    for cid, sid, text, phone in todo:
        v = voices[sid]
        x = v.get("indic")
        if not x:
            problems.append(f"{sid}: no \"indic\" settings in voices.json")
            continue
        say = (x.get("say") if cid.startswith("voice-") else lines.get(cid, {}).get("say")) or text
        pitch = float(x.get("pitch", 0))
        pre = f"rubberband=pitch={2 ** (pitch / 12):.5f}," if pitch else ""
        out = AUDIO / f"{cid}.mp3"
        postprocess(engine.speak(x, say), out, phone, pre=pre, suffix=".wav")
        match, heard = whisper_check(checker, out, text, v["lang"]) if checker else (None, "")
        lock["clips"][cid] = {"speaker": sid, "engine": "indic", "model": f"{x['model']}/{x['speaker']}", "match": match,
                              "heard": heard[:300] if match is not None and match < low else None}
        flag = "" if match is None or match >= low else "  ← check by ear"
        print(f"  {cid:<14} {sid:<9} {x['model'] + '/' + x['speaker']:<12} match {match if match is not None else '-'}{flag}")
        if flag:
            problems.append(f"{cid}: speech-to-text heard «{heard[:120]}»")
        save_lock(lock)
    write_manifest(cfg)
    return problems


def check_clips(cfg, lock, model_name, only=None):
    """Transcribe the clips that exist and compare them with their lines; returns the ones to listen to."""
    from faster_whisper import WhisperModel
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    voices = {v["id"]: v for v in cfg["voices"]}
    low, flagged = cfg["settings"].get("min_match_indic", 0.6), []
    for cid, sid, text, _ in clips_for(cfg):
        path = AUDIO / f"{cid}.mp3"
        if (only and cid not in only and sid not in only) or not path.exists():
            continue
        match, heard = whisper_check(model, path, text, voices[sid]["lang"])
        lock["clips"].setdefault(cid, {"speaker": sid}).update(match=match, heard=heard[:300])
        print(f"  {cid:<14} {sid:<9} {match:.2f}  {heard[:110]}")
        if match < low:
            flagged.append(f"{cid} ({match:.2f})")
    save_lock(lock)
    return flagged


# ── manifest for the site ─────────────────────────────────────────────────────────────────────────────────
def write_manifest(cfg):
    has = lambda cid: (AUDIO / f"{cid}.mp3").exists()
    voices = [{k: v[k] for k in ("id", "name", "emoji", "role", "group", "tag", "label", "lang") if k in v} |
              {"show": v.get("show", v["text"]), "tr": v.get("tr", "")}
              for v in cfg["voices"] if v.get("gallery", True) and has(f"voice-{v['id']}")]
    calls = {}
    for lang in ("en", "hi"):
        lines = [l for l in cfg["lines"] if l["id"].startswith(f"call-{lang}-")]
        if lines and all(has(l["id"]) for l in lines):
            calls[lang] = [{"src": l["id"], "ai": not l.get("phone"), "text": l.get("show", l["text"]), "tr": l.get("tr", "")}
                           for l in lines]
    data = {"groups": cfg["groups"], "voices": voices, "calls": calls}
    MANIFEST.write_text("/* Generated by tools/make_voices.py: the voices and sample calls whose audio exists. */\n"
                        "window.AIXENT_VOICES = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    print(f"assets/voices.js: {len(voices)} voices, sample calls: {', '.join(calls) or 'none'}")


def prune(cfg):
    keep = {f"{c[0]}.mp3" for c in clips_for(cfg)}
    gone = [p for p in AUDIO.glob("*.mp3") if p.name not in keep]
    for p in gone:
        p.unlink()
    print(f"removed {len(gone)} clips no longer used")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["pick", "generate", "check", "manifest"])
    ap.add_argument("--only", default="", help="comma-separated speaker or clip ids")
    ap.add_argument("--refresh", action="store_true", help="pick: search again even for speakers that already have a pick")
    ap.add_argument("--keep-voices", action="store_true", help="generate: leave the library voices in your account")
    ap.add_argument("--no-check", action="store_true", help="generate: skip the speech-to-text check")
    ap.add_argument("--prune", action="store_true", help="generate: delete clips in assets/audio that nothing uses")
    ap.add_argument("--engine", choices=["indic", "elevenlabs"], help="generate: which engine (default: settings.engine)")
    ap.add_argument("--models", default=os.environ.get("INDIC_TTS_MODELS"), help="indic: folder with the unzipped models")
    ap.add_argument("--whisper", help="indic: check each clip with this faster-whisper model, e.g. small")
    a = ap.parse_args()
    cfg, lock = load()
    only = {x for x in a.only.split(",") if x} or None
    try:
        if a.command == "pick":
            pick(cfg, lock, only=only, refresh=a.refresh)
            print(f"Listen to the picks: open {PICKS.relative_to(ROOT)} in a browser.")
        elif a.command == "generate":
            if (a.engine or cfg["settings"].get("engine", "indic")) == "indic":
                problems = generate_indic(cfg, lock, a.models, only=only, whisper=None if a.no_check else a.whisper)
            else:
                problems = generate(cfg, lock, only=only, keep=a.keep_voices, do_check=not a.no_check)
            if a.prune and not only:
                prune(cfg)
            if problems:
                print("\nListen to these before publishing:\n  " + "\n  ".join(problems))
        elif a.command == "check":
            flagged = check_clips(cfg, lock, a.whisper or "small", only=only)
            print("\nListen to these:\n  " + "\n  ".join(flagged) if flagged else "\nEvery clip matched its line.")
        else:
            write_manifest(cfg)
    except ApiError as e:
        sys.exit("ElevenLabs: " + explain(e))


if __name__ == "__main__":
    main()
