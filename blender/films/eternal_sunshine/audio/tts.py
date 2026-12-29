"""the voices, made with Qwen3-TTS (python audio/tts.py ...; needs qwen_tts and a graphics card)
  design --seeds 1 2 3 4       the asking voice: VoiceDesign says its lines in the described voice, once a seed -> audio/voice/ask/<variant><seed>.wav
  ask --ref a2 --seeds 1 2 3   the asking voice cloned from the picked one, one line at a time -> audio/voice/takes/<id>_s<seed>.wav
  takes --seeds 1 2 3 4        my own voice (cloned from ref.wav, the one of *ghosti) says every line of lines.json
  hear                         what a recogniser hears in every take, with the time of every word -> audio/voice/hear.json"""
import argparse, glob, json, os, random, time
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(H, 'voice'); T = os.path.join(V, 'takes'); os.makedirs(T, exist_ok=True); os.makedirs(os.path.join(V, 'ask'), exist_ok=True)
ap = argparse.ArgumentParser(); ap.add_argument('what'); ap.add_argument('--seeds', type=int, nargs='+', default=[1, 2, 3, 4]); ap.add_argument('--only', default=''); ap.add_argument('--ref', default='a1'); a = ap.parse_args()
ASK_LINE = "How are you feeling? Take your time. Is anything missing? You can look around, if you like. How are you?"
ASK = {
    'a': "A kind woman in her fifties, a little tired at the end of a long day, speaking softly and close, the way a night nurse speaks to somebody who has just woken up. Warm, unhurried, really wants to know. Natural and unperformed: no announcer tone, no sales tone, no breathiness, no vocal fry.",
    'b': "A gentle middle-aged person with a soft low alto voice, plain and friendly, slightly hesitant, asking carefully because the answer matters to them. Quiet room, close microphone. Natural and unperformed: no announcer tone, no breathiness, no vocal fry.",
}
QUESTIONS = [('v1', "How are you feeling?"), ('v2', "Is anything missing?"), ('v3', "How are you feeling?"), ('v4', "How are you?")]
def seed(s):
    import torch
    random.seed(s); np.random.seed(s); torch.manual_seed(s); torch.cuda.manual_seed_all(s)
def model(kind):
    import torch; from qwen_tts import Qwen3TTSModel
    return Qwen3TTSModel.from_pretrained(f'Qwen/Qwen3-TTS-12Hz-1.7B-{kind}', device_map='cuda:0', dtype=torch.bfloat16)
def save(p, w, fs): sf.write(p, np.asarray(w[0], np.float32), fs); print('NOTE', os.path.basename(p), round(len(w[0]) / fs, 2), 's', flush=True)
if a.what == 'design':
    m = model('VoiceDesign')
    for v in ASK:
        for s in a.seeds: seed(s); save(os.path.join(V, 'ask', f'{v}{s}.wav'), *m.generate_voice_design(text=ASK_LINE, instruct=ASK[v], language='English'))
elif a.what in ('ask', 'takes'):
    m = model('Base'); mine = a.what == 'takes'; ref = os.path.join(V, 'ref.wav') if mine else os.path.join(V, 'ask', a.ref + '.wav'); text = open(os.path.join(V, 'ref.txt'), encoding='utf-8').read().strip() if mine else ASK_LINE
    prompt = m.create_voice_clone_prompt(ref_audio=ref, ref_text=text); L = [(q['id'], q['say']) for q in json.load(open(os.path.join(H, 'lines.json'), encoding='utf-8'))] if mine else QUESTIONS; only = set(filter(None, a.only.split(',')))
    for s in a.seeds:
        for i, say in L:
            p = os.path.join(T, f'{i}_s{s}.wav')
            if (only and i not in only) or (os.path.exists(p) and not only): continue
            seed(s * 1000 + sum(map(ord, i))); save(p, *m.generate_voice_clone(text=say, language='English', voice_clone_prompt=prompt, max_new_tokens=int(12.5 * (len(say.split()) * .9 + 5))))
elif a.what == 'hear':
    from faster_whisper import WhisperModel; from scipy.signal import resample_poly
    w = WhisperModel('base.en', device='cpu', compute_type='int8', cpu_threads=16); out = {}
    for p in sorted(glob.glob(os.path.join(T, '*.wav')) + glob.glob(os.path.join(V, 'ask', '*.wav'))):
        y, fs = sf.read(p); seg, _ = w.transcribe(resample_poly(y, 16000, fs).astype(np.float32), word_timestamps=True, beam_size=2); W = [(q.word.strip(), round(q.start, 2), round(q.end, 2), round(q.probability, 2)) for s in seg for q in s.words]
        out[os.path.basename(p)] = dict(sec=round(len(y) / fs, 2), text=' '.join(q[0] for q in W), words=W)
    json.dump(out, open(os.path.join(V, 'hear.json'), 'w'), indent=0); print('DONE heard', len(out))
print('DONE')
