"""long vowels in my own voice, for the choir -> audio/voice/aw/<n>.wav"""
import os, random, numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.join(H, 'voice'); O = os.path.join(V, 'aw'); os.makedirs(O, exist_ok=True)
m = Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base', device_map='cuda:0', dtype=torch.bfloat16); pr = m.create_voice_clone_prompt(ref_audio=os.path.join(V, 'ref.wav'), ref_text=open(os.path.join(V, 'ref.txt'), encoding='utf-8').read().strip())
for k, say in enumerate(("Awwwwwwwww.", "Awe... Awwwwwwe.", "Ahhhhhhhhh.", "Mmmmmmmm.", "Oooooooooh.", "I am. I am. I am.", "I'm fine. I'm fine. I'm fine.")):
    for s in (1, 2, 3): random.seed(s); np.random.seed(s); torch.manual_seed(s * 31 + k); torch.cuda.manual_seed_all(s * 31 + k); w, fs = m.generate_voice_clone(text=say, language='English', voice_clone_prompt=pr, max_new_tokens=90); sf.write(os.path.join(O, f'{k}_{s}.wav'), np.asarray(w[0], np.float32), fs); print('NOTE', k, s, say, round(len(w[0]) / fs, 2), flush=True)
print('DONE')
