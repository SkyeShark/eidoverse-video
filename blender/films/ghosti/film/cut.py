"""the film from its frames and its sound: cut.py [out.mp4] [--half] -> out/ghosti.mp4 (H.264 High, yuv420p, AAC). Says which frames are missing (the last one before is held)."""
import os, subprocess, sys, shutil
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(H); sys.path.insert(0, H); import make as B, clock as C
D = os.path.join(G, 'out', 'cut'); shutil.rmtree(D, ignore_errors=True); os.makedirs(D); N = C.fr(C.END) - 1; have = {}; miss = []; last = None
for k, (a, b) in B.FILMED.items():
    for f in range(a, b + 1): p = os.path.join(G, 'out', 'shots', k, f'f_{f:05d}.jpg'); g = os.path.join(G, 'out', 'graded', k, f'f_{f:05d}.jpg'); p = g if os.path.exists(g) else p; have[f] = p if os.path.exists(p) else None
for f in range(1, N + 1):
    p = have.get(f) or None
    if p is None: miss.append(f); p = last
    last = p
    if p: os.link(p, os.path.join(D, f'{f:05d}.jpg'))
print('frames', N, 'missing', len(miss), miss[:10]); a = [x for x in sys.argv[1:] if not x.startswith('--')]; o = os.path.join(G, 'out', a[0] if a else 'ghosti.mp4'); half = '--half' in sys.argv; start = next(f for f in range(1, N + 1) if os.path.exists(os.path.join(D, f'{f:05d}.jpg')))
vf = ('scale=960:-2:flags=lanczos,' if half else '') + 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,fade=t=out:st=263.7:d=1.3,format=yuv420p'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-start_number', str(start), '-i', os.path.join(D, '%05d.jpg'), '-ss', str((start - 1) / 24), '-i', next(p for p in (os.path.join(G, 'audio', 'mix.wav'), os.path.join(G, 'audio', 'mix.flac')) if os.path.exists(p)), '-vf', vf, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '21' if half else '15', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', o], check=True, creationflags=0x08000000)
print(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,profile,pix_fmt,width,height,duration', '-of', 'csv=p=0', o], capture_output=True, text=True).stdout, round(os.path.getsize(o) / 1e6), 'MB', o)
