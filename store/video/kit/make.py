"""Makes the Chrome Web Store demo video:  python store/video/kit/make.py  ->  store/video/meeting-notes-demo.mp4 (1080p, 30 fps)
Needs Python with numpy, Node 22+, Chrome, and ffmpeg on PATH (or set FFMPEG). Edit the story in stage.js, the music in music.py."""
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

KIT = Path(__file__).resolve().parent
OUT = KIT.parent / 'meeting-notes-demo.mp4'
ffmpeg = os.environ.get('FFMPEG') or shutil.which('ffmpeg')
if not ffmpeg:
    sys.exit('ffmpeg not found: install it or set FFMPEG to its full path.')
work = Path(os.environ.get('WORK') or tempfile.mkdtemp(prefix='mn-video-'))
env = {**os.environ, 'FFMPEG': ffmpeg, 'WORK': str(work)}
subprocess.run(['node', str(KIT / 'render.mjs')], check=True, env=env)
subprocess.run([sys.executable, str(KIT / 'music.py'), str(work / 'marks.json'), str(work / 'music.wav')], check=True)
subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-i', str(work / 'video.mp4'), '-i', str(work / 'music.wav'), '-c:v', 'copy',
                '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(OUT)], check=True)
print('wrote', OUT, f'{OUT.stat().st_size / 1e6:.1f} MB')
