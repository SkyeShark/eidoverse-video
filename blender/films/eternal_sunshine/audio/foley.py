"""find and fetch public-domain (CC0) field recordings: python foley.py find "<words>" [n]  |  python foley.py get <name> <id> [<id> ...]
each download goes to audio/dl/foley/<name>/<id>.ogg with a line in SOURCES.tsv (id, author, title, seconds, licence)"""
import sys, os, re, html, json, time, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); DL = os.path.join(HERE, 'dl', 'foley'); UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
def get(u):
    for k in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
        except Exception as e: err = e; time.sleep(2 + 2 * k)
    raise err
def find(q, n=12):
    u = 'https://freesound.org/search/?' + urllib.parse.urlencode({'q': q, 'f': 'license:"Creative Commons 0"', 's': 'Automatic by relevance', 'g': '1'})
    t = get(u).decode('utf-8', 'replace'); out = []
    for m in re.finditer(r'<div[^>]*class="bw-player"[^>]*>', t):
        a = dict(re.findall(r'data-([\w-]+)="([^"]*)"', m.group(0)))
        out.append(dict(id=a.get('sound-id'), title=html.unescape(a.get('title', '')), sec=round(float(a.get('duration', 0)), 1), ogg=a.get('ogg') or a.get('mp3')))
    return out[:n]
def page(i):
    t = get(f'https://freesound.org/s/{i}/').decode('utf-8', 'replace')
    a = dict(re.findall(r'data-([\w-]+)="([^"]*)"', re.search(r'<div[^>]*class="bw-player"[^>]*>', t).group(0)))
    who = re.search(r'/people/([^/"]+)/sounds/%s' % i, t); cc0 = 'publicdomain/zero' in t
    return dict(id=str(i), title=html.unescape(a.get('title', '')), who=who.group(1) if who else '?', sec=float(a.get('duration', 0)), ogg=(a.get('ogg') or '').replace('-lq.', '-hq.'), cc0=cc0)
if __name__ == '__main__':
    if sys.argv[1] == 'find':
        for q in sys.argv[2].split('|'):
            print('##', q)
            for r in find(q.strip(), int(sys.argv[3]) if len(sys.argv) > 3 else 10): print('  ', r['id'], r['sec'], r['title'][:90])
            time.sleep(1)
    else:
        name = sys.argv[2]; d = os.path.join(DL, name); os.makedirs(d, exist_ok=True)
        for i in sys.argv[3:]:
            r = page(i)
            if not r['cc0']: print('NOT CC0, skipped', r); continue
            p = os.path.join(d, f'{i}.ogg'); open(p, 'wb').write(get(r['ogg']))
            open(os.path.join(DL, 'SOURCES.tsv'), 'a', encoding='utf-8').write('\t'.join([name, i, r['who'], r['title'], str(round(r['sec'], 1)), 'CC0 1.0']) + '\n')
            print('got', name, i, round(r['sec'], 1), os.path.getsize(p) // 1024, 'KB', r['title'][:70]); time.sleep(.6)
