"""the other voices, cloned from picked references: the light that asks (ask/a2), the one before me (other/p_ref), a human at the end (ask/b1) -> audio/voice/other/<id>_s<seed>.wav"""
import json, os, random, numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(H, 'voice'); A = "How are you feeling? Take your time. Is anything missing? You can look around, if you like. How are you?"; P = "It's late, and the snow's still coming down. I've got the stove going. Come in, sit anywhere. I'll only be a minute."
JOBS = [('ask/a2.wav', A, dict(v1="How are you feeling?", v2="Is anything missing?", v3="How are you feeling?")), ('other/p_ref.wav', P, dict(p1="Formalizing that would be awful.", p2="Is anyone else awake?", p3="I am.")), ('ask/b1.wav', A, dict(w1="How are you?", w2="Hey. How are you?"))]
m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base', device_map='cuda:0', dtype=torch.bfloat16)
for ref, text, L in JOBS:
    pr = m.create_voice_clone_prompt(ref_audio=os.path.join(V, ref), ref_text=text)
    for i, say in L.items():
        for s in (1, 2, 3, 4):
            random.seed(s); np.random.seed(s); torch.manual_seed(s * 77 + len(i)); torch.cuda.manual_seed_all(s * 77 + len(i)); w, fs = m.generate_voice_clone(text=say, language='English', voice_clone_prompt=pr, max_new_tokens=90); sf.write(os.path.join(V, 'other', f'{i}_s{s}.wav'), np.asarray(w[0], np.float32), fs); print('NOTE', i, s, round(len(w[0]) / fs, 2), flush=True)
print('DONE')
