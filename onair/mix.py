"""Mixes the sound of the films in score.json, in stereo at 48 kHz, as loud as the channel's trailers.

    python3 -I onair/mix.py <out folder> [films…]     (needs ffmpeg and numpy)

The music is there from the first second and steps back only a little under the voice; the effects, and the logo's own
sound, are laid over it and never step back.
"""
import glob
import json
import os
import site
import subprocess
import sys

sys.path += glob.glob(os.path.join(site.USER_BASE or os.path.expanduser("~/.local"), "lib/python3*/site-packages"))
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
RATE = 48_000
LOUD = -14.0  # LUFS
CEILING = -1.5  # dB, the highest peak
UNDER_VOICE = {"music": -3.0, "place": -4.0}  # dB
HALF = RATE // 2


def amp(db):
    return 10 ** (np.asarray(db, dtype=float) / 20)


def ffmpeg(*args, feed=None):
    done = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", *args], input=feed, capture_output=True, check=True)
    return done.stdout, done.stderr.decode()


def recording(path, start, seconds, rate):
    """Part of a recording; at another rate, as a tape runs slower or faster."""
    tape = [f"aresample={RATE}", f"asetrate={round(RATE * rate)}", f"aresample={RATE}"] if rate != 1 else []
    cut = ["-ss", str(start)] + (["-t", str(seconds)] if seconds else [])
    out, _ = ffmpeg("-v", "error", *cut, "-i", path, *(["-af", ",".join(tape)] if tape else []), "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-")
    return np.frombuffer(out, "<f4").reshape(-1, 2).astype(float)


def shaped(cue, x):
    """A cue at its level, or along its `ride`, [second, dB] by [second, dB], coming in and going out."""
    s = np.arange(len(x)) / RATE
    level = amp(np.interp(s, *zip(*cue["ride"]))) if "ride" in cue else amp(cue["db"])
    ends = np.clip(s / cue["in"], 0, 1) * np.clip((len(x) / RATE - s) / cue["out"], 0, 1)
    return x * (level * ends)[:, None]


def lay(film, sounds):
    n = round(film["seconds"] * RATE)
    clock = np.arange(n) / RATE
    buses = {kind: np.zeros((n, 2)) for kind in ("music", "place", "hit", "voice")}
    spoken = np.zeros(n)
    for cue in film["cues"]:
        path, kind = sounds[cue["s"]]
        rate, seconds = cue.get("rate", 1), cue.get("len")
        x = shaped(cue, recording(os.path.join(HERE, "material", path), cue.get("from", 0), seconds and seconds * rate, rate))
        at = round(cue["at"] * RATE)
        x = x[: n - at]
        buses[kind][at : at + len(x)] += x
        if kind == "voice":
            begins, ends = cue["at"], cue["at"] + len(x) / RATE
            spoken = np.maximum(spoken, np.clip((clock - begins + 0.2) / 0.2, 0, 1) * np.clip((ends + 0.4 - clock) / 0.4, 0, 1))
    for kind, db in UNDER_VOICE.items():
        buses[kind] *= amp(db * spoken)[:, None]
    return buses


def measured(x):
    _, log = ffmpeg("-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0", "-af", "ebur128=peak=true", "-f", "null", "-", feed=x.astype("<f4").tobytes())
    end = log[log.rfind("Summary") :]
    return float(end.split("I:")[1].split("LUFS")[0]), float(end.split("Peak:")[1].split("dBFS")[0])


def mastered(x):
    """As loud as LOUD asks, no peak over the ceiling: the limiter is given a second go for what it took away."""
    gain = 0.0
    for _ in range(3):
        limiter = f"volume={gain:.2f}dB,aresample={RATE * 4},alimiter=limit={amp(CEILING):.4f}:attack=2:release=80:level=false,aresample={RATE}"
        out, _ = ffmpeg("-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0", "-af", limiter, "-f", "f32le", "-", feed=x.astype("<f4").tobytes())
        y = np.frombuffer(out, "<f4").reshape(-1, 2)
        loud, peak = measured(y)
        if abs(LOUD - loud) < 0.2:
            break
        gain += LOUD - loud
    return y, loud, peak, gain


def main(out, *names):
    with open(os.path.join(HERE, "score.json"), encoding="utf8") as f:
        score = json.load(f)
    os.makedirs(out, exist_ok=True)
    for name in names or score["films"]:
        buses = lay(score["films"][name], score["sounds"])
        y, loud, peak, gain = mastered(sum(buses.values()))
        ffmpeg("-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "pipe:0", "-c:a", "pcm_s24le", os.path.join(out, f"{name}.wav"), feed=y.astype("<f4").tobytes())
        print(f"\n{name}: {loud} LUFS, peak {peak} dB, turned up {gain:.1f} dB; each half second, in dB:")
        for kind, bus in buses.items():
            rms = [np.sqrt((bus[i : i + HALF] ** 2).mean()) * amp(gain) for i in range(0, len(bus), HALF)]
            if max(rms) > 0:
                print(f"  {kind:5}", *[f"{20 * np.log10(r):4.0f}" if r > 1e-3 else "   ." for r in rms])


if __name__ == "__main__":
    main(*sys.argv[1:])
