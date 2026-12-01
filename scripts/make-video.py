"""
Builds booth-demo.mp4 from the clips scripts/record-demo.mjs left in ~/booth-video:
AI narration (edge-tts) per DEMO_SCRIPT.md SAY block, burned-in captions, a
synthesised ambient pad under the voice, title and end cards.

    python -m pip install edge-tts numpy
    python scripts/make-video.py            # all stages
    python scripts/make-video.py --no-tts   # reuse narration already generated

Output: ~/booth-video/booth-demo.mp4 (outside the repo). Needs ffmpeg on PATH.
"""
import json, os, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

REPO = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get('BOOTH_VIDEO_DIR', Path.home() / 'booth-video'))
WORK = OUT / 'build'
VOICE = 'en-NG-AbeoNeural'
SR = 48000
FPS = 30
FONT = 'C\\:/Windows/Fonts/arial.ttf'
SERIF = 'C\\:/Windows/Fonts/georgiab.ttf'
SENT_GAP = 0.45   # pause between sentences
LEAD, TAIL = 0.5, 0.7   # silence around each SAY block inside its piece
TITLE_S, END_S = 3.0, 4.0
MAX_S = 174.0   # stay under 3:00 with room to spare
RATE = '-8%'    # Abeo's default pace is ~3 words/s; a touch slower sounds natural
SPOKEN = {'ML-KEM-1024': 'M L KEM ten twenty-four', 'ML-DSA-87': 'M L D S A eighty-seven'}

# One piece of screen per SAY block, in order: (clip, start s, end s), cut where the
# recorded DO steps change (found from 1 fps contact sheets of the clips).
PIECES = [
    ('0000', 0, 10),      # Home, headline
    ('0020', 0, 20),      # the three steps
    ('0040', 0, 15),      # Cast a demo vote, identity, ballot
    ('0040', 15, 36),     # thumbprint, review, seal; five steps tick; sealed
    ('0040', 36, 59),     # See the proof, fingerprints, explorer and back
    ('0040', 59, 66.7),   # Results
    ('0140', 0, 15),      # Q-Day, SIMULATION badge, story
    ('0140', 15, 39.7),   # Fast-forward to 2040, rows resolve
    ('0215', 0, 31.1),    # PROOF.md rows 18-20, explorer row 19
    ('0240', 0, 24.8),    # Honest limits, README
]


def run(*a):
    subprocess.run([str(x) for x in a], check=True)


def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)]))


def say_blocks():
    text = (REPO / 'DEMO_SCRIPT.md').read_text(encoding='utf-8')
    blocks = []
    for m in re.finditer(r'\*\*SAY\*\*[^\n]*\n((?:>[^\n]*\n)+)', text):
        blocks.append(' '.join(l[1:].strip() for l in m.group(1).splitlines()))
    assert len(blocks) == len(PIECES), f'{len(blocks)} SAY blocks, {len(PIECES)} pieces'
    return blocks


def sentences(block):
    return [s for s in re.split(r'(?<=[.!?])\s+', block) if s]


def tts_all(blocks):
    # The CLI, one process per sentence: edge_tts's asyncio API hung on exit on Windows.
    for i, b in enumerate(blocks):
        for j, s in enumerate(sentences(b)):
            for k, v in SPOKEN.items():
                s = s.replace(k, v)
            run(sys.executable, '-m', 'edge_tts', '--voice', VOICE, f'--rate={RATE}', '--text', s, '--write-media', WORK / f'say{i:02}_{j:02}.mp3')


def load(f):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'])
    return np.frombuffer(raw, np.float32).copy()


def trim_silence(x, thr=0.01):
    idx = np.nonzero(np.abs(x) > thr)[0]
    return x[max(idx[0] - 480, 0): idx[-1] + 2400] if len(idx) else x


def write_wav(f, x):
    x = np.clip(x, -1, 1)
    with wave.open(str(f), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())


def caption_chunks(s, maxc=64):
    """Split a sentence into caption cues of at most ~2 short lines on a phone."""
    if len(s) <= maxc:
        return [s]
    parts = re.split(r'(?<=[,;:])\s+', s)
    out, cur = [], ''
    for p in parts:
        if cur and len(cur) + 1 + len(p) > maxc:
            out.append(cur); cur = p
        else:
            cur = f'{cur} {p}'.strip()
    out.append(cur)
    final = []
    for c in out:  # still too long: split on words near the middle
        while len(c) > maxc:
            w = c.split(' ')
            k = max(1, len(w) // 2)
            final.append(' '.join(w[:k])); c = ' '.join(w[k:])
        final.append(c)
    return final


def ass_time(t):
    h, r = divmod(t, 3600); m, s = divmod(r, 60)
    return f'{int(h)}:{int(m):02}:{s:05.2f}'


def music(n):
    """Soft ambient pad: two slow alternating chords of detuned sines, low-passed."""
    t = np.arange(n) / SR
    chords = [[146.83, 220.0, 293.66, 369.99], [130.81, 196.0, 261.63, 329.63]]  # Dmaj, Cmaj
    period = 8.0
    x = np.zeros(n)
    for ci, ch in enumerate(chords):
        # raised-cosine crossfade between the two chords
        w = 0.5 + 0.5 * np.cos(2 * np.pi * t / (2 * period) - ci * np.pi)
        for f in ch:
            for d in (-0.6, 0.0, 0.6):
                x += w * np.sin(2 * np.pi * (f + d) * t + f) / 3
    x *= 0.7 + 0.3 * np.sin(2 * np.pi * t / 11)  # slow swell; pure sines need no filtering
    return x / np.max(np.abs(x))


def main():
    WORK.mkdir(parents=True, exist_ok=True)
    blocks = say_blocks()
    if '--no-tts' not in sys.argv:
        tts_all(blocks)

    # ---- narration per block: sentences joined by short pauses, with their offsets
    narrs = []
    for i, b in enumerate(blocks):
        gap = np.zeros(int(SENT_GAP * SR), np.float32)
        segs, sents, rel = [], [], LEAD
        for j, s in enumerate(sentences(b)):
            a = trim_silence(load(WORK / f'say{i:02}_{j:02}.mp3'))
            sents.append((rel, len(a) / SR, s))
            segs += [a, gap]; rel += len(a) / SR + SENT_GAP
        narrs.append((np.concatenate(segs[:-1]), sents))

    # ---- piece lengths: the screen plays at one shared speed-up s (1 = real time), never
    # shorter than its narration; s is the smallest that keeps the whole video under MAX_S.
    need = [LEAD + len(n) / SR + TAIL for n, _ in narrs]
    span = [a1 - a0 for _, a0, a1 in PIECES]
    lengths = lambda s: [max(n, d / s) for n, d in zip(need, span)]
    s = 1.0
    while TITLE_S + sum(lengths(s)) + END_S > MAX_S:
        s += 0.01
    assert s < 2.5, f'speed-up {s:.2f} is too fast to follow; shorten the narration'

    voice_parts, cues, speech, plan = [], [], [], []
    t = TITLE_S
    for i, ((narr, sents), T) in enumerate(zip(narrs, lengths(s))):
        T = round(T * FPS) / FPS
        for rel, d, sent in sents:
            chunks = caption_chunks(sent)
            tot = sum(len(c) for c in chunks); ct = rel
            for c in chunks:
                cd = d * len(c) / tot
                cues.append((t + ct, t + ct + cd, c)); ct += cd
            speech.append((t + rel, t + rel + d))
        clip, a0, a1 = PIECES[i]
        plan.append((clip, a0, a1, T))
        piece = np.zeros(int(round(T * SR)), np.float32)
        piece[int(LEAD * SR): int(LEAD * SR) + len(narr)] = narr
        voice_parts.append(piece)
        print(f'block {i}: narration {len(narr)/SR:5.1f}s, piece {T:5.1f}s from {a1 - a0:5.1f}s of {clip} (x{(a1 - a0)/T:.2f})')
        t += T
    total = t + END_S
    print(f'total {total:.1f}s')

    voice = np.concatenate([np.zeros(int(TITLE_S * SR), np.float32), *voice_parts, np.zeros(int(END_S * SR), np.float32)])
    vrms = np.sqrt(np.mean(np.concatenate([voice[int(a * SR):int(b * SR)] for a, b in speech]) ** 2))

    # ---- music: -22 dB under the voice level, -30 dB while speaking, -14 dB on the cards
    n = len(voice)
    tt = np.arange(n) / SR
    gain_db = np.full(n, -22.0)
    for a, b in speech:
        gain_db[int(max(a - 0.15, 0) * SR):int(min(b + 0.3, total) * SR)] = -30.0
    gain_db[tt < TITLE_S] = -14.0
    gain_db[tt > total - END_S] = -14.0
    k = int(0.25 * SR)  # smooth the gain steps (~250 ms ramps)
    c = np.cumsum(np.pad(gain_db, k, mode='edge')); gain_db = ((c[k:] - c[:-k]) / k)[k // 2: k // 2 + n]
    m = music(n)
    m *= vrms / np.sqrt(np.mean(m ** 2)) * 10 ** (gain_db / 20)
    fade = np.minimum(1, np.minimum(tt / 2.0, (total - tt) / 3.0))
    write_wav(WORK / 'mix.wav', voice + m * fade)

    # ---- captions
    head = ('[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\n\n'
            '[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n'
            'Style: Cap,Arial,64,&H00FFFFFF,&H00FFFFFF,&H00000000,&H40000000,-1,0,0,0,100,100,0,0,3,14,0,2,160,160,56,1\n\n'
            '[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n')
    lines = [f'Dialogue: 0,{ass_time(a)},{ass_time(b + 0.12)},Cap,,0,0,0,,{c}' for a, b, c in cues]
    (WORK / 'captions.ass').write_text(head + '\n'.join(lines) + '\n', encoding='utf-8')

    # ---- video pieces: speed up long pieces; hold the last frame on short ones (never cut a step)
    files = []
    for i, (clip, a0, a1, T) in enumerate(plan):
        D = a1 - a0
        f = WORK / f'v{i:02}.mp4'
        vf = f'trim={a0}:{a1},setpts=PTS-STARTPTS'
        if D > T:
            vf += f',setpts=PTS*{T / D:.6f}'
        else:
            vf += f',tpad=stop_mode=clone:stop_duration={T - D + 0.1:.3f}'
        vf += f',fps={FPS},trim=duration={T:.3f},setsar=1,scale=out_range=tv,format=yuv420p'  # clips decode full-range; match the cards
        run('ffmpeg', '-v', 'error', '-y', '-i', OUT / f'{clip}.mp4', '-vf', vf, '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-pix_fmt', 'yuv420p', f)
        files.append(f)

    def card(name, secs, lines_):
        y0 = 540 - (len(lines_) - 1) * 50
        dt = []
        for j, (txt, size, font, color) in enumerate(lines_):
            tf = WORK / f'{name}_{j}.txt'; tf.write_text(txt, encoding='utf-8')
            dt.append(f"drawtext=fontfile='{font}':textfile='{tf.as_posix().replace(':', chr(92) + ':')}':fontsize={size}:fontcolor={color}:x=(w-text_w)/2:y={y0 + j * 100}-text_h/2")
        f = WORK / f'{name}.mp4'
        run('ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'color=c=0xF6F3EA:s=1920x1080:r={FPS}:d={secs}',
            '-vf', ','.join(dt) + f',fade=in:st=0:d=0.4,fade=out:st={secs - 0.4}:d=0.4', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', f)
        return f

    title = card('title', TITLE_S, [
        ('Booth: a secret ballot that stays secret after Q-Day', 64, SERIF, '0x16201B'),
        ('QoreChain Build Before Q-Day', 44, FONT, '0x1F5F3F'),
        ('Encrypted Apps', 40, FONT, '0x555555'),
    ])
    end = card('end', END_S, [
        ('Try it: muha-law.github.io/Sealed-Booth', 56, SERIF, '0x16201B'),
        ('Code: github.com/Muha-law/Sealed-Booth', 48, FONT, '0x1F5F3F'),
        ('Booth, on QoreChain', 44, FONT, '0x333333'),
        ('Narration is AI-generated', 36, FONT, '0x666666'),
    ])
    lst = WORK / 'list.txt'
    lst.write_text(''.join(f"file '{p.as_posix()}'\n" for p in [title, *files, end]), encoding='utf-8')
    run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', WORK / 'video.mp4')

    final = OUT / 'booth-demo.mp4'
    subs = (WORK / 'captions.ass').as_posix().replace(':', '\\:')
    run('ffmpeg', '-v', 'error', '-y', '-i', WORK / 'video.mp4', '-i', WORK / 'mix.wav',
        '-vf', f"subtitles='{subs}':fontsdir='C\\:/Windows/Fonts'",
        '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000',
        '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
        '-movflags', '+faststart', '-shortest', final)
    print(f'{final}  {dur(final):.1f}s')
    json.dump({'speech': speech, 'cues': cues, 'total': total}, open(WORK / 'timeline.json', 'w'), indent=1)


if __name__ == '__main__':
    main()
