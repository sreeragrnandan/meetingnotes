"""Original background music for the demo video, synthesised from scratch (no samples, so no licence or copyright claims).
music.py <marks.json> <out.wav>: warm chords and a soft pluck; bass and a light beat join as the video's chapters start."""
import json
import sys
import wave

import numpy as np

SR, BPM = 44100, 96
BEAT = 60 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)

# D major: Dmaj9, Bm9, Gmaj9, A6 (bass note, chord)
CHORDS = [(38, [57, 61, 64, 66]), (35, [57, 61, 62, 66]), (31, [57, 59, 62, 66]), (33, [57, 59, 61, 64])]
MELODY = [(0, 78), (1.5, 76), (2.5, 73), (4, 74), (5.5, 73), (7, 69), (8, 71), (9.5, 74), (11, 78), (12, 76), (14, 73)]  # beats over 4 bars


def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1, t / attack) * np.exp(-t / decay)


def pluck(midi, dur=1.6):
    t = np.arange(int(dur * SR)) / SR
    f = hz(midi)
    tone = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * k * 1.6) for k, a in ((1, 1), (2, .5), (3, .24), (4, .12), (6, .05)))
    return tone * env(len(t), .004, .45)


def pad(midis, dur):
    n = int((dur + 1.2) * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for m in midis:
        for det, pan in ((-.06, .25), (.05, .75)):
            f = hz(m + det)
            v = sum(np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6)) / k ** 2.2 for k in range(1, 6))
            out += v[:, None] * [1 - pan, pan]
    return out * (np.minimum(1, t / .7) * np.minimum(1, (t[-1] - t) / 1.2))[:, None]


def bass(midi, dur):
    t = np.arange(int(dur * SR)) / SR
    f = hz(midi)
    return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / .015) * np.minimum(1, (t[-1] - t) / .08) * np.exp(-t / 1.4)


def kick():
    t = np.arange(int(.3 * SR)) / SR
    return np.sin(2 * np.pi * (46 * t + 60 * .03 * (1 - np.exp(-t / .03)))) * np.exp(-t / .1)


def noise(dur, decay):
    n = int(dur * SR)
    return np.diff(rng.normal(size=n + 1)) * env(n, .001, decay)


def main(marks_file, out_file):
    info = json.load(open(marks_file))
    total = info['duration']
    at = {m['name']: m['t'] for m in reversed(info['marks'])}
    mix = np.zeros((int((total + 4) * SR), 2))
    wet = np.zeros_like(mix)

    def add(t, sound, gain, pan=.5, send=.25):
        i = int(t * SR)
        s = sound if sound.ndim == 2 else sound[:, None] * [1 - pan, pan] * 1.41
        s = s[:max(0, len(mix) - i)] * gain
        mix[i:i + len(s)] += s
        wet[i:i + len(s)] += s * send

    near = lambda name: round(at[name] / BAR)
    beat_in, full_in, last = near('call'), near('board'), int(at['end'] / BAR)
    for b in range(last + 1):
        t, (root, chord) = b * BAR, CHORDS[b % 4]
        add(t, pad(chord, BAR), .030, send=.5)
        for i in range(8):  # arpeggio in eighths
            note = chord[[0, 2, 1, 3, 2, 1, 3, 2][i]] + (12 if i % 2 else 0)
            add(t + i * BEAT / 2, pluck(note), .10 if i % 4 else .13, .3 + .4 * (i % 2), .45)
        if b >= beat_in and b < last:
            add(t, bass(root + 12, 1.5 * BEAT), .085, send=0)
            add(t + 2.5 * BEAT, bass(root + 12, 1.4 * BEAT), .065, send=0)
            for k in (0, 2):
                add(t + k * BEAT, kick(), .13, send=0)
        if b >= full_in and b < last:
            for k in (1, 3):
                add(t + k * BEAT, noise(.16, .05), .045, .5, .4)
            for k in range(8):
                add(t + (k + .06 * (k % 2)) * BEAT / 2, noise(.05, .012), .02 if k % 2 else .03, .62, .1)
            if b % 8 >= 4 or b - full_in >= 8:
                for beat, note in MELODY:
                    if int(beat // 4) == b % 4:
                        add(t + (beat % 4) * BEAT, pluck(note, 2), .12, .58, .6)
    end = (last + 1) * BAR
    add(end, pad([50, 57, 61, 66], 3), .036, send=.6)  # closing Dmaj7
    for i, n in enumerate((62, 66, 69, 73, 78)):
        add(end + i * .09, pluck(n, 2.5), .09, .35 + .07 * i, .6)

    # pointer clicks and keys, very soft
    for m in info['marks']:
        if m['name'] == 'click':
            add(m['t'], noise(.03, .004), .10, send=.05)
        elif m['name'] == 'key':
            add(m['t'], noise(.02, .003), .035 * rng.uniform(.7, 1.1), send=.02)

    # room reverb
    n = int(1.8 * SR)
    ir = rng.normal(size=(n, 2)) * np.exp(-np.arange(n) / SR / .42)[:, None]
    ir = np.cumsum(ir - .12 * np.roll(ir, 1, 0), 0) * .02 + ir * .4
    ir -= ir.mean(0)
    ir /= np.sqrt((ir ** 2).sum(0))
    size = 1 << int(np.ceil(np.log2(len(wet) + n)))
    rev = np.fft.irfft(np.fft.rfft(wet, size, 0) * np.fft.rfft(ir, size, 0), size, 0)[:len(mix)]
    out = (mix + .8 * rev)[:int(total * SR)]
    fade = np.ones(len(out))
    k = int(1.8 * SR)
    fade[-k:] = np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    out *= fade[:, None]
    out = np.tanh(out / np.abs(out).max() * 1.1) * .8
    with wave.open(out_file, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype('<i2').tobytes())


if __name__ == '__main__':
    main(*sys.argv[1:3])
