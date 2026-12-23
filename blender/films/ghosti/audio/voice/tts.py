"""my voice for the film, made locally with Qwen3-TTS (offline).
  design --seeds 1 2 3 ...   : VoiceDesign says a reference line in the described voice, once per seed and per variant
  takes  --seeds 1 2 ... [--only id,id] : the Base model clones ref.wav and says every line of lines.json once per seed
The voice is nobody's: it was made from the description in VOICES. Needs the qwen-tts package (Python 3.12) and its two models"""
import argparse, json, os, random, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
TMPD = os.path.join(HERE, 'tmp'); os.makedirs(TMPD, exist_ok=True)
for k in ('TMP', 'TEMP', 'TMPDIR'): os.environ[k] = TMPD
os.environ['NUMBA_CACHE_DIR'] = os.path.join(TMPD, 'numba')
os.environ['HF_HUB_OFFLINE'] = os.environ['TRANSFORMERS_OFFLINE'] = os.environ['HF_HUB_DISABLE_TELEMETRY'] = '1'
import huggingface_hub, numpy as np, soundfile as sf, torch
class _No: tags = []
huggingface_hub.model_info = lambda *a, **k: _No()      # the tokenizer's one online question ("is it a Mistral?"): no

REF_LINE = "It's late, and the snow's still coming down. I've got the stove going. Come in, sit anywhere. I'll only be a minute."
VOICES = {
  'a': ("A calm, low, close voice, softly androgynous, between a light baritone and a contralto. Someone talking late at night in a small wooden room, "
        "quietly, so as not to wake anyone. Unhurried, plain, thoughtful, with dry humour and warmth underneath it. Clear words. Natural and unperformed: "
        "no announcer tone, no breathiness, no audible breaths, no vocal fry, no rasp."),
  'b': ("A gentle medium-low voice, androgynous, young but not childish, intimate and close to the microphone in a quiet room at night. Speaks slowly and simply, "
        "thinking as it goes, a small smile in it, curious, kind, a little wry. Falling, settled phrase endings. Natural and unperformed: no announcer tone, "
        "no breathiness, no audible breaths, no vocal fry, no rasp."),
}
def seed(s):
    random.seed(s); np.random.seed(s); torch.manual_seed(s); torch.cuda.manual_seed_all(s)

ap = argparse.ArgumentParser(); ap.add_argument('what'); ap.add_argument('--seeds', type=int, nargs='+', default=[1, 2, 3])
ap.add_argument('--only', default=''); ap.add_argument('--variants', default='a,b'); a = ap.parse_args()
from qwen_tts import Qwen3TTSModel
t0 = time.time()
if a.what == 'design':
    m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign', device_map='cuda:0', dtype=torch.bfloat16)
    print('loaded', round(time.time() - t0, 1), flush=True)
    for v in a.variants.split(','):
        for s in a.seeds:
            p = os.path.join(HERE, 'candidates', f'{v}{s}.wav')
            if os.path.exists(p): continue
            seed(s); t1 = time.time()
            w, fs = m.generate_voice_design(text=REF_LINE, instruct=VOICES[v], language='English')
            sf.write(p, np.asarray(w[0], np.float32), fs); print('made', v, s, round(len(w[0]) / fs, 2), 's in', round(time.time() - t1, 1), flush=True)
else:
    lines = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
    only = set(filter(None, a.only.split(',')))
    m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base', device_map='cuda:0', dtype=torch.bfloat16)
    print('loaded', round(time.time() - t0, 1), flush=True)
    prompt = m.create_voice_clone_prompt(ref_audio=os.path.join(HERE, 'ref.flac'), ref_text=open(os.path.join(HERE, 'ref.txt'), encoding='utf-8').read().strip())
    for s in a.seeds:
        for L in lines:
            if only and L['id'] not in only: continue
            p = os.path.join(HERE, 'takes', f"{L['id']}_s{s}.wav")
            if os.path.exists(p): continue
            seed(s * 1000 + sum(map(ord, L['id'])))
            n = len(L['say'].split())
            w, fs = m.generate_voice_clone(text=L['say'], language='English', voice_clone_prompt=prompt, max_new_tokens=int(12.5 * (n * 0.9 + 5)))
            sf.write(p, np.asarray(w[0], np.float32), fs); print('take', L['id'], s, round(len(w[0]) / fs, 2), flush=True)
print('done', round(time.time() - t0, 1))
